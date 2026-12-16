import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { formatTime, loadStoredData, updateHistory, type Lap, type Session, type StoredData } from './storage'

const STORAGE_KEY = 'laptap-data-v1'
const LAP_LOCK_MS = 300

function LapRow({ lap }: { lap: Lap }) {
  return (
    <div className="lap-row">
      <strong><span>LAP</span>{String(lap.number).padStart(2, '0')}</strong>
      <div><span>Total</span>{formatTime(lap.total)}</div>
      <div><span>Split</span>{formatTime(lap.split)}</div>
    </div>
  )
}

function HistoryDialog({ history, currentId, storageError, onClose }: {
  history: Session[]
  currentId: string | null
  storageError: boolean
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    titleRef.current?.focus({ preventScroll: true })
    return () => { dialog?.close() }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="history-dialog"
      aria-labelledby="history-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <header className="history-header">
        <button className="history-back" type="button" onClick={onClose}>
          <span aria-hidden="true">‹</span> BACK
        </button>
        <h1 id="history-title" ref={titleRef} tabIndex={-1}>HISTORY</h1>
        <span className="history-count">{history.length}</span>
      </header>
      <div className="history-scroll">
        {storageError && <p className="storage-warning" role="status">端末に保存できませんでした。今回の記録はアプリを閉じるまで閲覧できます。</p>}
        {history.length === 0 ? (
          <p className="history-empty">まだ計測記録がありません。</p>
        ) : history.map((session) => (
          <details key={session.id} className="history-session" open={session.id === currentId || undefined}>
            <summary className="history-summary">
              <div>
                <span className="history-date">{new Date(session.finishedAt).toLocaleString(undefined, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}</span>
                <strong>{formatTime(session.total)}</strong>
              </div>
              <div className="history-meta">
                {session.id === currentId && <span>今回の記録</span>}
                <span>{session.laps.length} LAPS</span>
                <span className="history-chevron" aria-hidden="true">⌄</span>
              </div>
            </summary>
            <div className="history-laps">
              {session.laps.length === 0 ? <p className="history-no-laps">ラップ記録なし</p> : (
                [...session.laps].reverse().map((lap) => <LapRow key={lap.number} lap={lap} />)
              )}
            </div>
          </details>
        ))}
      </div>
    </dialog>
  )
}

function App() {
  const [initialData] = useState(loadStoredData)
  const [isRunning, setIsRunning] = useState(false)
  const [elapsed, setElapsed] = useState(initialData.lastResult?.total ?? 0)
  const [laps, setLaps] = useState<Lap[]>(initialData.lastResult?.laps ?? [])
  const [history, setHistory] = useState<Session[]>(initialData.history)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [storageError, setStorageError] = useState(false)

  const startAtRef = useRef(0)
  const elapsedBeforeStartRef = useRef(0)
  const elapsedRef = useRef(elapsed)
  const lapsRef = useRef(laps)
  const runningRef = useRef(false)
  const sessionIdRef = useRef(initialData.lastResult?.id ?? null)
  const historyRef = useRef(initialData.history)
  const historyButtonRef = useRef<HTMLButtonElement>(null)

  const persist = useCallback((session: Session | null) => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ lastResult: session, history: historyRef.current } satisfies StoredData),
      )
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }, [])

  const start = useCallback(() => {
    startAtRef.current = performance.now()
    elapsedBeforeStartRef.current = elapsedRef.current
    runningRef.current = true
    setIsRunning(true)
  }, [])

  const reset = useCallback(() => {
    if (runningRef.current) return
    elapsedRef.current = 0
    lapsRef.current = []
    elapsedBeforeStartRef.current = 0
    sessionIdRef.current = null
    setElapsed(0)
    setLaps([])
    persist(null)
  }, [persist])

  const stop = useCallback(() => {
    const finalElapsed = elapsedBeforeStartRef.current + performance.now() - startAtRef.current
    const session: Session = {
      id: sessionIdRef.current ?? crypto.randomUUID(),
      finishedAt: new Date().toISOString(),
      total: finalElapsed,
      laps: lapsRef.current,
    }
    sessionIdRef.current = session.id
    const nextHistory = updateHistory(historyRef.current, session)
    historyRef.current = nextHistory

    elapsedRef.current = finalElapsed
    runningRef.current = false
    setElapsed(finalElapsed)
    setIsRunning(false)
    setHistory(nextHistory)
    persist(session)
  }, [persist])

  const addLap = useCallback(() => {
    const total = elapsedBeforeStartRef.current + performance.now() - startAtRef.current
    const previousTotal = lapsRef.current.at(-1)?.total ?? 0
    const lap: Lap = {
      number: lapsRef.current.length + 1,
      total,
      split: total - previousTotal,
    }
    const nextLaps = [...lapsRef.current, lap]
    lapsRef.current = nextLaps
    setLaps(nextLaps)
  }, [])

  const handlePointerDown = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (historyOpen || !event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return
    event.preventDefault()

    if (runningRef.current) {
      const bounds = event.currentTarget.getBoundingClientRect()
      if (event.clientY < bounds.top + bounds.height / 2) {
        stop()
      } else if (performance.now() - startAtRef.current >= LAP_LOCK_MS) {
        addLap()
      }
      return
    }

    start()
  }, [addLap, historyOpen, start, stop])

  useEffect(() => {
    if (!isRunning) return
    let animationFrame = 0
    const update = () => {
      if (!runningRef.current) return
      const nextElapsed = elapsedBeforeStartRef.current + performance.now() - startAtRef.current
      elapsedRef.current = nextElapsed
      setElapsed(nextElapsed)
      animationFrame = requestAnimationFrame(update)
    }
    animationFrame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(animationFrame)
  }, [isRunning])

  const latestLap = laps.at(-1)
  const completedLaps = laps.slice(-3).reverse()

  return (
    <>
      <main
        aria-label={isRunning ? 'LapTap running stopwatch' : 'Tap anywhere to start LapTap'}
        className={`app ${isRunning ? 'is-running' : 'is-stopped'}`}
        onPointerDown={handlePointerDown}
      >
        {!isRunning && (
          <>
            <button className="reset-button" type="button"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={reset}
            >
              RESET
            </button>
            <button className="menu-button" type="button" aria-label="計測履歴" aria-haspopup="dialog" ref={historyButtonRef}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => { if (!runningRef.current) setHistoryOpen(true) }}
            >
              <span className="menu-icon" aria-hidden="true"><i /><i /><i /></span>
            </button>
          </>
        )}

        <div aria-hidden="true" className="tap-zone tap-zone--top">
          {isRunning && <span className="zone-label">STOP</span>}
        </div>

        <section className="display">
          <div className="brand-row">
            <span className="brand">LAPTAP</span>
            <span className={`status ${isRunning ? 'status--running' : ''}`}>
              {isRunning ? 'RUNNING' : elapsed > 0 ? 'STOPPED' : 'READY'}
            </span>
          </div>

          {!isRunning && <div className="start-prompt">TAP TO START</div>}

          <div className="time">{formatTime(elapsed)}</div>

          <div className="lap-panel">
            <div className="lap-panel__head">
              <span>{latestLap ? `${laps.length} LAPS` : 'LAP HISTORY'}</span>
              {latestLap && <strong>LAST {formatTime(latestLap.split)}</strong>}
            </div>
            <div className="lap-list">
              {completedLaps.length === 0 ? (
                <div className="empty">
                  <span>No laps yet</span>
                  <small>{isRunning ? '下半分をタップでLAP' : '記録したラップをここに表示'}</small>
                </div>
              ) : completedLaps.map((lap) => <LapRow key={lap.number} lap={lap} />)}
            </div>
          </div>
          {storageError && !isRunning && <div className="storage-warning" role="status">端末に保存できませんでした</div>}
        </section>

        <div aria-hidden="true" className="tap-zone tap-zone--bottom">
          {isRunning && <span className="zone-label">LAP</span>}
        </div>
      </main>
      {historyOpen && (
        <HistoryDialog history={history} currentId={sessionIdRef.current} storageError={storageError}
          onClose={() => {
            setHistoryOpen(false)
            requestAnimationFrame(() => historyButtonRef.current?.focus())
          }}
        />
      )}
    </>
  )
}

export default App
