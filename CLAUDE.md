# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — Vite dev server, pinned to port 5173 (`strictPort: true`; it fails instead of picking another port if 5173 is busy)
- `npm run build` — production build to `dist/`
- `npm run lint` — ESLint (flat config: `@eslint/js` recommended + `react-hooks` + `react-refresh`)
- `npm run preview` — serve the built app

There is no test runner and no TypeScript; the codebase is plain JS/JSX (React 19, React Router 7).

## Environment

`supabase-client.js` (repo root, not under `src/`) creates the single Supabase client from `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY` in `.env` (gitignored). Files under `src/` import it with relative paths like `../../supabase-client`.

## Architecture

A daily routine / journaling app: morning routine → to-do list → night routine, plus a "Clarity Corner" thought-reframing journal and a monthly report built from that history.

### State is split between localStorage and Supabase

- **Daily routine progress lives in `App.jsx` and localStorage**, not in the database. `App.jsx` holds the completion flags (morning gratitude/verse, todo, night), the selected verse, the todos, the routine times, and dark mode / screen-reader mode. All of them are mirrored to `routine_*` localStorage keys. Pages receive this state and callbacks such as `onGratitudeFinish` and `onNightFinish` as props. No global store exists beyond `AuthContext`.
- **Daily reset:** `App.jsx` compares `toLocaleDateString()` with `routine_day_id` on mount and once a minute, and clears the daily flags and todos when the day changes. The root `<div>` is keyed on `dayIdentifier`, so the whole tree remounts on a new day.
- **Journal content goes to Supabase tables:** `daily_wins` (morning gratitude and night strengths), `daily_struggles` (night weaknesses), `clarity_corner` (thought entries; `entry_type` is `"standard"` or `"high_pressure"`), and `users`. `DangerSettingsZone` deletes from all of them. Each page inserts with `user_id` from `useAuth()`.
- **Per-user profile data** (display name, the "Why" page content) is stored in Supabase auth `user_metadata` through `supabase.auth.updateUser`, not in a table.

### Routine gating

`src/Utils/LockStatusEngine.js` `calculateLockStatuses()` is a pure function that returns `{morning, todo, night}`, each `"locked" | "unlocked" | "done"`. The morning routine unlocks at the configured morning time, the todo list unlocks after both morning steps are done, and the night routine unlocks after the todo list is done. `App.jsx` memoizes the result and passes it to `Navbar`, `Home` and the routine pages. `handleNavigationClick` blocks navigation to locked sections. Pages render read-only when their section is `"done"`.

### Auth and routing

`AuthContext` subscribes to `supabase.auth.onAuthStateChange` and renders nothing until the session resolves. Its `PASSWORD_RECOVERY` event drives `showResetModal`. In `App.jsx`, each protected route uses an inline `isLoggedIn ? <Page/> : <Navigate to="/login-and-sign-up"/>` check. `/settings` and `/login-and-sign-up` are public, and unknown paths redirect to `/`.

### Multi-step pages

The routine pages and `ClarityCorner` are step wizards. The page owns all form state and a current-step value and renders one step component at a time from `src/components/<feature>-components/`. It writes to Supabase only on the final step. Clarity Corner's `high_pressure` entry type takes a shorter path through `PressureCheckStep`.

### Monthly report

`MonthlyReport.jsx` fetches the user's rows from all three journal tables. `src/Utils/TextAnalyzer.js` derives the report cards from them with keyword-frequency heuristics (cognitive patterns, big wins, top perspectives and truths, suggested resources via `HelpfulLinksFilter.js`). Report cards live in `src/components/report-components/`.

### Conventions

- One CSS file per page in `src/css/`. Dark mode is a `.dark-mode` / `.light-mode` class on the app root, and page CSS overrides it with `.dark-mode .foo` selectors.
- Accessibility matters in this project: pages announce state changes through `sr-only` `aria-live` regions (`srAnnouncement` state), and an optional screen-reader mode is toggled in Settings.
- Icons are SVGs in `src/assets/`, rendered through `src/components/Icon.jsx` by name.
- `src/Utils/SelectableVerses.js` holds the static Bible verse list used by the morning routine.
- `blueprint for website/` holds a wireframe image and is not code.
