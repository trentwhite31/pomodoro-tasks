# Focus — Pomodoro & Tasks

A single-page Pomodoro timer paired with a daily task list, built with plain HTML, CSS, and JavaScript (no build step, no dependencies).

## Features

- **Pomodoro timer** with Focus (25 min), Short Break (5 min), and Long Break (15 min) modes, shown on an animated progress ring.
- **Daily task list** — add, check off, and clear completed tasks. Tasks are scoped to the current day and persist in `localStorage`.
- **Session tracking** — completed focus sessions count toward a daily total and a day-over-day streak.
- **Sound cue** when a timer finishes.

## Running it

No build tools required. Just open `index.html` in a browser, or serve the folder locally:

```bash
npx serve .
```

## Project structure

- `index.html` — markup
- `style.css` — styling
- `script.js` — timer logic, task list, and `localStorage` persistence
