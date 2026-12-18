# Physics Hub 6.2.5.60 — Changelog

## Fix: Word split-run option and subitem labels
- Added `hvExamNormalizeSplitLabelLine` to remove only style/underline markers embedded between a label letter and `.` / `)` for matching.
- Updated `hvExamSplitInlineOptions` to accept `⟦HVSTYLE:...⟧` and `⟦HVU⟧` after uppercase/lowercase labels.
- Kept original fragment for `hvExamStyles(fragment)`, preserving red/green/bold/underline marks for answer resolution and display.
- Added end-to-end Word XML fixtures that split `a)`/`b)` and `A.` across runs, including a split-run ESSAY guard.
- Ensured essay subideas remain ESSAY and do not become TF unless the parser's explicit TF context/answer-key conditions are met.

## Fix: mandatory update channel
- Always render a textual update tab immediately when updater module starts.
- Probe app-root `index.html` based on the loaded updater module URL; fallback derives the current app directory for nested hosting paths.
- Add a cache-busting version probe with same-origin/no-store request and a bounded timeout.
- Persist required newer version in localStorage and restore the blocking state after reload until the installed version catches up.
- Keep the tab visible when latest, offline, or unable to check; retry remains available.
- Show a non-dismissible blocking overlay when a newer version exists; defer blocking/reload during an active exam.
- Preserve current route/query on update reload and ask Service Worker to update/activate before navigation.

## Release/build
- Version: `6.2.5.60`.
- Service Worker cache namespace: `hv-6.2.5.60`.
- 69/69 local CSS/JS MD5 references synchronized in `index.html` and `sw.js`.
- No Supabase SQL change.
