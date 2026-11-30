CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Commands
npm run dev — Vite dev server, pinned to port 5173 (strictPort: true; it fails instead of picking another port if 5173 is busy)
npm run build — production build to dist/
npm run lint — ESLint (flat config: @eslint/js recommended + react-hooks + react-refresh)
npm run preview — serve the built app

There is no test runner and no TypeScript; the codebase is plain JS/JSX (React 19, React Router 7).

Environment

supabase-client.js (repo root, not under src/) creates the single Supabase client from VITE_SUPABASE_URL and VITE_SUPABASE_KEY in .env (gitignored). Files under src/ import it with relative paths like ../../supabase-client.

Architecture

A daily routine / journaling app: morning routine → to-do list → night routine, plus a "Clarity Corner" thought-reframing journal and a monthly report built from that history.

Journey is a Christian wellbeing planner. Clarity Corner is used to process thoughts, both ones you can reason with and ones you can't:

Standard path (thoughts you can reason with): a set of guided questions leads the user through writing the initial thought, asking whether it's true, evidence for and against, a friend's perspective and a biblical perspective.
High-pressure path (thoughts you can't reason with): a toggle lets the user log a thought quickly, then HelpfulLinksFilter.js matches keywords to suggest helpful videos for what they're experiencing, because people in overwhelm find it hard to think a thought through.

Both paths feed the monthly report. Entries are never sent to outside services; they are only stored in Supabase, so users can look back over the past month, track habits and improve over time.

State is split between localStorage and Supabase
Daily routine progress is drafted in App.jsx and localStorage, and uploaded to Supabase once the user finishes each section. For example, in the morning routine, gratitude and the morning verse are drafted in localStorage. When the user clicks Next or Finish Routine after both are done, that section uploads to Supabase and becomes read-only in the app. To-dos are the only exception: they become read-only once finished, but stay in localStorage only and reset each day.
App.jsx holds the completion flags (morning gratitude/verse, todo, night), the selected verse, the todos, the routine times, and dark mode / screen-reader mode. All of them are mirrored to routine_* localStorage keys. Pages receive this state and callbacks such as onGratitudeFinish and onNightFinish as props. No global store exists beyond AuthContext.
Daily reset: App.jsx compares toLocaleDateString() with routine_day_id on mount and once a minute, and clears the daily flags and todos when the day changes. The root <div> is keyed on dayIdentifier, so the whole tree remounts on a new day.
Journal content goes to Supabase tables: daily_wins (win_text; morning gratitude and night strengths), daily_struggles (struggle_text; night weaknesses), clarity_corner (thought entries; entry_type is "standard" or "high_pressure"), and users. DangerSettingsZone deletes from all of them. Each page inserts with user_id from useAuth().
Per-user profile data (display name, the "Why" page content) is stored in Supabase auth user_metadata through supabase.auth.updateUser, not in a table.
Routine gating

src/Utils/LockStatusEngine.js calculateLockStatuses() is a pure function that returns {morning, todo, night}, each "locked" | "unlocked" | "done". The morning routine unlocks at the configured morning time (default 09:00), the todo list unlocks after both morning steps are done, and the night routine unlocks after the todo list is done or once the configured night time arrives (default 18:00). App.jsx memoizes the result and passes it to Navbar, Home and the routine pages. handleNavigationClick blocks navigation to locked sections. Pages render read-only when their section is "done".

Auth and routing

AuthContext subscribes to supabase.auth.onAuthStateChange and renders nothing until the session resolves. Its PASSWORD_RECOVERY event drives showResetModal. In App.jsx, each protected route uses an inline isLoggedIn ? <Page/> : <Navigate to="/login-and-sign-up"/> check. /settings and /login-and-sign-up are public, and unknown paths redirect to /.

Multi-step pages

The routine pages and ClarityCorner are step wizards. The page owns all form state and a current-step value and renders one step component at a time from src/components/<feature>-components/. Standard flows write to Supabase only on the final step.

Clarity Corner's high-pressure path is different:

ThoughtDumpStep — when entryType === "high_pressure", Continue awaits handleFinalSubmit("", false). The second argument (goHome) is false, so it saves without navigating home. Continue is disabled while isSubmitting to prevent double saves.
PressureCheckStep — shows a validation blurb, YouTube video cards for the matched links, and the helplines. It has no input of its own. "Start again" calls onReset → handleReset, which clears the thought and returns to the first step.

ClarityCorner runs analyzeThoughtForLinks(rawThought) in a useMemo and passes links and isCrisis to PressureCheckStep.

Helpful links and helplines

src/components/HelpfulLinksFilter.js exports:

CRISIS_LINKS — an object { keywords, links } with UK helplines (Samaritans, Shout, NHS urgent mental health / 111 / 999, Find A Helpline).
analyzeThoughtForLinks(text) — returns { isCrisis, links }. If any crisis keyword matches (whole words, via matchesKeywords), it returns the crisis links. Otherwise it merges links from every matching HELPFUL_LINKS_LIBRARY category, falling back to the anxiety category if nothing matches.
Monthly report

MonthlyReport.jsx fetches the user's rows from three journal tables — daily_wins, daily_struggles and clarity_corner — using fetchMonthlyMetrics inside a useEffect, loading rows from the last 30 days each time the report opens. High-pressure entries are separated out (spirals) for the system overload card and the top suggested videos; standard entries feed the friend perspectives and biblical truths.

src/Utils/TextAnalyzer.js derives the report cards with keyword-frequency heuristics: cognitive patterns, big wins, top friend perspectives and biblical truths, and suggested resources via HelpfulLinksFilter.js. Phrases under 15 characters are ignored by runPhraseFrequencyAnalysis.

Thinking patterns (label, keywords, description, tip) live in src/Utils/ThinkingPatterns.js as patternIndicators. calculateTopPatterns matches whole words/phrases only, counts each entry once per pattern, and returns the top 3 as { word, count, description, tip }.

Report cards live in src/components/report-components/. RenewedThoughtsCard receives monthlyClarity, topFriendThemes and topBiblicalThemes; CognitivePatternsCard shows each pattern's description and tip.

Conventions
One CSS file per page in src/css/. Dark mode is a .dark-mode / .light-mode class on the app root, and page CSS overrides it with .dark-mode .foo selectors. Prefer CSS classes over inline styles.
Accessibility matters in this project: pages announce state changes through sr-only aria-live regions (srAnnouncement state), and an optional screen-reader mode is toggled in Settings.
Helplines must always be visible on the pressure-check step: at the top when crisis keywords are detected, at the bottom otherwise. Never hide them behind keyword matching alone.
Icons are SVGs in src/assets/, rendered through src/components/Icon.jsx by name.
src/Utils/SelectableVerses.js holds the static Bible verse list used by the morning routine.
blueprint for website/ holds a wireframe image and is not code.
Import paths must match file and folder names exactly, including capitals (Utils, ThinkingPatterns), because the deployed build runs on a case-sensitive system.
Working with me
Explain changes before making them, and let me write the code myself where practical. I'm learning, so walk through the why.
Don't read or edit .env or anything containing keys.