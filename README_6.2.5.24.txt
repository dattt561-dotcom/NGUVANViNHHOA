PHYSICS HUB 6.2.5.24 — FOCUS MODE / EXAM RUNNER VISIBILITY FIX
=============================================================

PATCH TYPE
----------
Frontend-only overlay patch for the existing PHYSICS HUB application.
Extract the ZIP into the existing repository root, preserving relative paths.
No SQL migration is included or required.

ROOT CAUSE AND REPAIR
---------------------
- #hvQuizAttempt was nested inside #tab-submit. In Focus Mode, CSS hiding the
  submit tab also hid the Exam Runner, leaving only #hvFocusBar visible.
- A new hv47EnsureRunnerRoot() helper creates #hvQuizAttempt if missing and
  always reparents it directly under document.body. It is invoked by both
  hvStartQuizRunner() and hv47RenderRunner().
- Visibility is forced by removing the hidden class, setting display:flex and
  z-index:2147483000. Runner CSS uses the same high z-index.
- Focus Mode classes hv-focus / hv-focus-mode are removed from body and
  documentElement when entering the Exam Runner.
- #hvFocusBar is hidden by both hidden class and inline display:none.
- The legacy initializer may schedule a later Focus Mode callback. A
  zero-delay repair callback is scheduled after the legacy initializer and
  runs after its callback to reassert the body-mounted runner.
- A runner generation guard prevents a stale callback from interfering with
  a subsequently opened runner. If the learner exits or render fails, the
  late callback restores legacy UI state rather than reviving a hidden page.
- On exit or error, #hvFocusBar has hidden removed and inline display reset to
  the empty string; Focus Mode classes are removed and the runner is hidden.
- hvStartQuizRunner() wraps rendering in try/catch. It restores the legacy
  panels and displays a useful toast if rendering throws.

PRESERVED FUNCTIONALITY
-----------------------
- Lexical/window state resolution for assignmentsData, submissionsData and
  currentAssignmentContext.
- Existing grouped TRUE_FALSE cards, four-cell SHORT_ANSWER grid, timer,
  quick-question navigation and submit controls.
- MathType/WMF mathLatex preservation and inline LaTeX rendering from 6.2.5.22.
- Teacher parser/AST and question-splitting logic were not modified.
- Existing Supabase and student-auth behavior were not modified.

FILES INCLUDED
--------------
- index.html
- sw.js
- js/core/03-supabase.js (carried forward unchanged from 6.2.5.22)
- js/core/04-ai-auth.js (carried forward unchanged from 6.2.5.22)
- js/pages/10-nav-tabs.js (carried forward unchanged from 6.2.5.22)
- js/pages/11-student-submit.js (carried forward unchanged from 6.2.5.22)
- js/pages/12-teacher-assignments.js (carried forward unchanged from 6.2.5.22)
- js/features/47-assignment-exam-sync.js
- tools/test-assignment-exam-sync.mjs
- tools/test-exam-parser-ast.mjs
- tools/test-supabase-cloud-first.mjs
- README_6.2.5.24.txt

CACHE VERSION
-------------
- Application version: 6.2.5.24
- Service-worker version: hv-6.2.5.24
- index.html and sw.js use the same SHA-1 fingerprint for feature 47.
- All 50 local CSS/JS resource references in index.html and sw.js match.

AUTOMATED VALIDATION
--------------------
- Node syntax checks: PASS for all included JavaScript and sw.js.
- test-assignment-exam-sync.mjs: PASS. Covers body reparenting, runner display
  and z-index, body/documentElement Focus Mode removal, Focus Bar hide/restore,
  delayed legacy Focus Mode callback repair, render exception recovery/toast,
  assignment/Auth flows, 18 MCQ + 4 grouped TF + 6 short-answer model,
  MathType image tokens and answer-key stripping.
- test-exam-parser-ast.mjs: PASS — 25 AST/UI/parser suites. Teacher parser and
  question-splitting implementation are preserved. Existing standalone short
  answer grid asset runtime remains excluded from this patch workspace.
- test-supabase-cloud-first.mjs: PASS — write/read wrappers, safe-view loading,
  payload mapper and learner state checks. Expected mocked RLS denial is logged.
- ZIP integrity: verified with ZipFile.testzip and unzip -t.

DEPLOYMENT
----------
Extract into the current source root, publish the EdgeOne frontend, then purge
EdgeOne cache / allow the new service worker hv-6.2.5.24 to take control.
No separate SQL needs to be executed. No Git commit or deployment was performed
as part of this patch build. Verify on an actual student account after publish.


6.2.5.24 overlay stacking fix: #hvQuizAttempt z-index 9500; #confirmModal and toast layers use z-index 2147483600!important while body.hv-runner-open is active.
