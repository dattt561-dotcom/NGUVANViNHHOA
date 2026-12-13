PHYSICS HUB 6.2.5.22 — STUDENT EXAM RUNNER / MATHTYPE WMF FIX
============================================================

PATCH TYPE
----------
Frontend overlay patch for the existing PHYSICS HUB application. Extract the
ZIP into the existing repository root and preserve the relative file paths.
This is not a database reset or a full application export.

FILES INCLUDED
--------------
- index.html
- sw.js
- js/core/03-supabase.js
- js/core/04-ai-auth.js (carried forward unchanged from 6.2.5.21)
- js/pages/10-nav-tabs.js (carried forward unchanged from 6.2.5.21)
- js/pages/11-student-submit.js (carried forward unchanged from 6.2.5.21)
- js/pages/12-teacher-assignments.js
- js/features/47-assignment-exam-sync.js
- tools/test-assignment-exam-sync.mjs
- tools/test-exam-parser-ast.mjs
- tools/test-supabase-cloud-first.mjs

1. LEXICAL STATE / AZOTA EXAM RUNNER
-----------------------------------
- Feature 47 now resolves assignmentsData, submissionsData and
  currentAssignmentContext from the top-level lexical bindings first, then
  falls back to their matching window properties.
- Supabase core 03 publishes the live assignmentsData/submissionsData arrays
  to window after cloud pulls and when the singleton is exposed. It publishes
  the same arrays, not copies.
- The student start-submit bridge checks hvIsQuizAssignment and routes every
  matching assignment into #hvQuizAttempt. It explicitly unhides the runner
  after the legacy submit initializer and will not silently fall back to the
  legacy essay layout for a quiz assignment.
- The existing runner UI is retained: fixed topbar, timer, quick navigation,
  submit button, grouped four-statement TRUE_FALSE cards, and four left-to-right
  SHORT_ANSWER cells. The legacy split/normal panels remain hidden in runner.

2. MATHTYPE / WMF QUESTION CONTENT
---------------------------------
- When saving an assignment, sourceImages from the DOCX parser are merged with
  prior image metadata and newly uploaded inline-image references.
- For every sourceImages entry with mathLatex, [img:$imageId$] is replaced in
  the stored questions, mcqs, tfs and shortAnswers objects with inline $LaTeX$.
  A separating space is inserted only where adjacent Vietnamese text would
  otherwise touch the formula.
- WMF entries with mathLatex are retained through teacher sanitization, the
  Supabase assignments row mapper and student image-map hydration. A WMF entry
  with no mathLatex and no valid image URL/data URL is still excluded.
- When the learner renderer encounters a retained mathLatex entry it inserts
  the formula immediately for the existing KaTeX pipeline; it does not request
  an unsupported WMF raster preview or show “Không tải được hình đính kèm”.

3. TEACHER PARSER PRESERVATION
------------------------------
- No question-splitting/parser function was changed. The deterministic AST
  parser, answer-key resolver, teacher builder and grouped TF teacher editor
  remain as they were in 6.2.5.21.
- The MathType-to-LaTeX conversion is applied only at the cloud-save boundary
  after the teacher builder has produced the question objects.

DATA / SQL NOTES
----------------
- No SQL migration is included or required by this frontend patch.
- No student records, Auth users, assignments, submissions, grades, teacher
  answer keys, Storage buckets or Storage objects are modified by packaging.
- Existing sanitized student assignment view and class-scoped assessment-files
  Storage policies are consumed as before.

CACHE VERSION
-------------
- Application version: 6.2.5.22
- Service-worker version: hv-6.2.5.22
- The three JS files changed in this revision (core 03, page 12, feature 47)
  have matching SHA-1 fingerprints in index.html and sw.js. The service-worker
  cache namespace is incremented to force the new scripts to be fetched.

AUTOMATED TESTS
---------------
- tools/test-assignment-exam-sync.mjs: PASS — lexical state resolution, opening
  #hvQuizAttempt, 18/4/6 question composition, grouped TRUE_FALSE cards,
  MathType WMF rendering, inline image token mapping and Auth/Realtime flows.
- tools/test-exam-parser-ast.mjs: PASS — 25 parser/UI/AST suites; parser source
  and teacher question splitting remain unchanged.
- tools/test-supabase-cloud-first.mjs: PASS — write/read wrappers, safe view,
  assignment row mapping, WMF MathType metadata and learner loading states.
  SQL fixture assertions run when the prior migration fixture files are present;
  those SQL files are not part of this frontend-only patch.
- Node syntax checks pass for all changed JavaScript files and sw.js.

DEPLOYMENT / LIMITATIONS
------------------------
- Extract the patch into the existing source root, publish the EdgeOne static
  site, and purge the EdgeOne cache or wait for the new service worker to take
  control. No separate SQL needs to be run for this patch.
- No Git commit or frontend deployment was performed during this build.
- Tests use mocked DOM/Auth. Verify on a real student account with a DOCX exam
  that contains MathType/WMF equations, MCQ options, TRUE_FALSE statements and
  short-answer items after deployment.
