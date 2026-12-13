PHYSICS HUB 6.2.5.25 — STUDENT SUBMISSION ID / RLS PAYLOAD FIX
============================================================

PATCH TYPE
----------
Frontend-only incremental patch based on PHYSICS HUB 6.2.5.24.
Extract into the existing repository root and preserve relative paths.
No SQL migration is included or required.

ROOT CAUSE AND REPAIR
---------------------
1) js/pages/11-student-submit.js
   - The newSub object now includes:
       studentId: (currentUser || window.currentUser)?.studentId || null
   - The base submission object therefore carries the learner roster ID before
     calling SupabaseDB.row.submissions(newSub).

2) js/features/47-assignment-exam-sync.js
   - The Exam Runner's db.row.submissions wrapper resolves the active user from
     the lexical currentUser binding first, then window.currentUser.
   - If the submission is missing studentId/student_id, it fills studentId from
     the signed-in user's studentId/student_id.
   - If the submission is missing classId/class_id, it fills classId from the
     lexical/window currentClassIdForUser, then the user's classId/class_id.
   - The legacy Supabase row mapper receives the normalized camelCase fields.
     The wrapper also verifies the returned row contains student_id and
     class_id when the authenticated context provides them.
   - Existing explicit student/class IDs are retained. The code does not invent
     identity values when neither the submission nor the signed-in context has
     them; such a session should be treated as incomplete rather than assigned
     to an arbitrary student.

3) CACHE
   - Application/meta version: 6.2.5.25
   - Service-worker version: hv-6.2.5.25
   - Updated SHA-1 asset fingerprints:
       js/pages/11-student-submit.js       22ae73dc
       js/features/47-assignment-exam-sync.js 4b7c1d8b
   - index.html and sw.js contain identical 50/50 local CSS/JS resource refs.

PRESERVED FUNCTIONALITY
-----------------------
- 6.2.5.24 Exam Runner mounting, Focus Mode recovery and overlay z-index fix.
- 6.2.5.22 image/MathType LaTeX rendering and WMF mathLatex preservation.
- Grouped TRUE_FALSE cards, four-cell SHORT_ANSWER grid, exam timer,
  navigation and submission answer payload.
- Teacher parser/AST and question-splitting logic are not modified.
- No Supabase schema, RLS policy, student data, score, submission history,
  Storage bucket or shared learning-material data is modified by this patch.

FILES INCLUDED
--------------
- index.html
- sw.js
- js/core/03-supabase.js
- js/core/04-ai-auth.js
- js/pages/10-nav-tabs.js
- js/pages/11-student-submit.js
- js/pages/12-teacher-assignments.js
- js/features/47-assignment-exam-sync.js
- tools/test-assignment-exam-sync.mjs
- tools/test-exam-parser-ast.mjs
- tools/test-supabase-cloud-first.mjs
- README_6.2.5.25.txt

AUTOMATED VALIDATION
--------------------
- Node syntax checks: PASS for all included JS and sw.js files.
- test-assignment-exam-sync.mjs: PASS. Includes a regression test where the
  lexical currentUser/currentClassIdForUser are null but window.currentUser and
  window.currentClassIdForUser are populated. Confirms mapped Supabase payload
  contains non-null student_id and class_id.
- test-exam-parser-ast.mjs: PASS — 25 parser/AST/UI suites. Teacher parser and
  question splitting remain unchanged.
- test-supabase-cloud-first.mjs: PASS — cloud write/read guards, safe student
  assignment view and payload mapper tests. Expected mocked RLS-denial log is
  emitted by the negative test case.
- index.html/sw.js manifest: PASS — 50 matching local assets.
- ZIP integrity: verified with Python ZipFile.testzip and unzip -t.

DEPLOYMENT
----------
Extract into the current source root, publish the EdgeOne frontend, then purge
EdgeOne cache / allow service worker hv-6.2.5.25 to take control.
No SQL needs to be run. No Git commit or deployment was performed as part of
this patch build. Verify an actual learner submission after publication.
