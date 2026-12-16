# LapTap

**A tap-based stopwatch for track and field training.**

[Open app](https://quirune.github.io/LapTap/) · [日本語](#日本語)

## Overview

LapTap minimizes the need to look at a screen while timing athletes. Large touch areas replace small stopwatch controls, making one-handed operation easier.

## Motivation

While timing athletes during track and field practice, I need to keep my eyes on the runners rather than search for small buttons on a screen. I built LapTap to make starting, stopping and recording laps possible without looking closely at the display.

## Features

- Tap to start or resume; tap the upper half to stop and the lower half to record a lap while running.
- Large stopwatch display with cumulative and split times.
- Newest visible laps on the stopwatch; all laps and previous sessions in the history menu.
- Local persistence of the latest result and completed sessions.
- Installable PWA with offline asset caching.

## Usage

| State | Action | Result |
| --- | --- | --- |
| Stopped | Tap anywhere except RESET and the top-right history menu | Start or resume |
| Running | Tap upper half | Stop |
| Running | Tap lower half | Record lap |
| Stopped | Open top-right menu | Browse current and previous sessions |
| Stopped | Tap RESET | Clear current result |

On iPhone or iPad, open the app in Safari and select Share → Add to Home Screen.

## Implementation

React, TypeScript, Vite, CSS, vite-plugin-pwa and Web Storage API. Timing uses `performance.now()` independently of rendering; `requestAnimationFrame` updates the display. A 300 ms lap-input lock after starting reduces accidental input. Sessions are stored locally. Stopping and resuming updates the same session until RESET; RESET clears only the active stopwatch.

## Development

```bash
git clone https://github.com/quirune/LapTap.git
cd LapTap
npm ci
npm run dev
npm run build
```

GitHub Actions builds and deploys `dist/` to GitHub Pages, with an npm security audit before deployment.

## Limitations

No CSV export, cloud sync or simultaneous timing of multiple athletes. Offline support depends on successful service-worker installation; device-specific verification is not documented.

---

## 日本語

**走者から目を離さずに操作するための、陸上練習向けストップウォッチ。**

[アプリを開く](https://quirune.github.io/LapTap/)

### 開発のきっかけ

陸上練習でタイムを取るとき、走者を見ているためスマートフォンの画面を見続けることができません。画面を見なくても計測を操作できるように、LapTapを制作しました。

### 特徴・使い方

- 停止中はRESET・右上のメニュー以外の画面全体（ラップ欄を含む）をタップして開始・再開。
- 計測中は上半分で停止、下半分でラップ記録。
- 計測画面には収まる分のラップを新しい順に表示。右上のメニューから今回・過去の全ラップを閲覧可能。
- 計測結果を端末内に保存。停止・再開は同じ記録を更新し、RESETを押すと次の計測を開始できる。過去の記録は残る。
- PWA対応。Safariの共有メニューからホーム画面に追加可能。

### 技術・設計

React・TypeScript・Viteを使用。`performance.now()`で経過時間を計算し、`requestAnimationFrame`で表示を更新します。開始後300msのラップ入力制限で誤操作を抑制します。

### 制限

CSV出力、クラウド同期、複数走者の同時計測は未実装です。端末別のオフライン動作検証結果は未掲載です。

## License

No open-source license has been selected. All rights reserved.
