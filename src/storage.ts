export type Lap = {
  number: number
  total: number
  split: number
}

export type Session = {
  id: string
  finishedAt: string
  total: number
  laps: Lap[]
}

export type StoredData = {
  lastResult: Session | null
  history: Session[]
}

const STORAGE_KEY = 'laptap-data-v1'

export function formatTime(ms: number) {
  const safeMs = Math.max(0, ms)
  const minutes = Math.floor(safeMs / 60_000)
  const seconds = Math.floor((safeMs % 60_000) / 1_000)
  const hundredths = Math.floor((safeMs % 1_000) / 10)
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`
}

// A stopped-and-resumed stopwatch is still the same session until RESET.
export function updateHistory(history: Session[], session: Session): Session[] {
  return [session, ...history.filter((entry) => entry.id !== session.id)]
}

export function parseStoredData(raw: string | null): StoredData {
  try {
    const parsed = JSON.parse(raw ?? '') as Partial<StoredData>
    const lastResult = parsed.lastResult ?? null
    const history = Array.isArray(parsed.history) ? parsed.history : []
    return {
      lastResult,
      history: lastResult ? updateHistory(history, lastResult) : history,
    }
  } catch {
    return { lastResult: null, history: [] }
  }
}

export function loadStoredData(): StoredData {
  try {
    return parseStoredData(localStorage.getItem(STORAGE_KEY))
  } catch {
    return { lastResult: null, history: [] }
  }
}
