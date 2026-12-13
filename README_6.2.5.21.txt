PHYSICS HUB 6.2.5.21 — STUDENT EXAM RUNNER / INLINE MEDIA FIX
============================================================

PATCH TYPE
----------
Frontend overlay patch for the existing PHYSICS HUB project. Extract the ZIP
into the existing repository root and preserve these relative paths. This is
not a database reset or a full application export.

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

STUDENT AUTH / FIRST-LOGIN UI
-----------------------------
- Registration and password-login both set the lexical currentUser and
  currentClassIdForUser bindings and their matching window properties.
- isStudentRole(), isTeacherRole(), updateUserUI() and
  setupNavigationByRole() resolve the user from the live lexical binding or
  window.currentUser. Navigation and profile UI therefore update immediately
  after first login, without requiring a page reload.

IMAGES / LATEX
--------------
- Teacher inline parser-image references are persisted as metadata in
  exam_config.sourceImages and exam_config.sourceImageRefs. Existing image
  mappings are merged when editing an assignment, not discarded on an update.
- The image token [img:$...$] is converted into an image element. Inline images
  stored in the private assessment-files bucket are loaded with signed URLs;
  direct HTTP(S) URLs and valid image data URLs are also supported.
- Image-reference discovery includes question stems, MCQ options, common
  contexts, TRUE_FALSE statements, short-answer contexts, reading passage and
  assignment description.
- Student question and answer DOM is typeset with the existing
  sanitizeLatexForKatex / KaTeX pipeline after insertion. Formula typesetting
  starts immediately and does not wait for private Storage signed-URL requests.

QUESTION GROUPING / EXAM RUNNER
-------------------------------
- The teacher AST/parser and question-splitting logic are not modified.
- Canonical questions continue to drive the student model. Each TRUE_FALSE
  parent question is one card containing its a/b/c/d statements, not four
  independent question cards.
- SHORT_ANSWER uses four left-to-right input cells. The existing 46-exam-workflow
  short-answer normalization and answer pipeline is retained.
- Expected exam composition is 18 MCQ cards + 4 TRUE_FALSE group cards (four
  statements per group) + 6 SHORT_ANSWER cards. ESSAY items, if present, use
  their own answer card. If there is no ESSAY item, the legacy "Đề bài & dữ
  kiện" panel and legacy free-text answer area remain hidden in the runner.
- The runner uses clean white question cards, three named section headings,
  quick question navigation, a fixed top toolbar, timer and submit action.

DATA / SQL NOTES
----------------
- The existing hv_student_assignments_625 view already exposes attachments,
  questions and exam_config. The existing assessment-files bucket has
  class-scoped SELECT policy for signed image downloads.
- No SQL migration is included or required by this frontend patch. No student
  records, Auth accounts, assignments, submissions, grades or teacher answer
  keys are rewritten by this patch.
- Existing teacher parser/splitting functions and the remote 46-exam-workflow.js
  asset are unchanged.

CACHE VERSION
-------------
- Application version: 6.2.5.21
- Service-worker version: hv-6.2.5.21
- SHA-1 prefixes for all six changed JS assets are synchronized between
  index.html and sw.js. The service worker cache name changes to force clients
  to request the new frontend assets.

AUTOMATED TESTS
---------------
- tools/test-assignment-exam-sync.mjs: PASS — lexical/window Auth state,
  18/4/6 question composition, one-card/four-statement TRUE_FALSE grouping,
  inline image token mapping, formula source nodes, 4-cell short answer,
  answer-key stripping, registration/login claim verification and Realtime.
- tools/test-exam-parser-ast.mjs: PASS — 25 parser/UI/AST suites. The existing
  parser runtime remains unchanged.
- tools/test-supabase-cloud-first.mjs: PASS — Supabase write/read wrappers,
  safe student view, assignment metadata mapping and SQL/RLS checks.
- Node syntax checks pass for each changed JavaScript file and sw.js.

DEPLOYMENT / LIMITATIONS
------------------------
- Deploy the overlay to the EdgeOne static root and purge the EdgeOne cache,
  or ensure the new service worker activates on the client.
- No Git commit or deployment was performed from this patch build.
- Automated tests use mocked DOM/Auth and do not replace a real browser test
  using a student account and an assignment containing private inline images.
  Verify one real assignment on a phone after deployment, including a signed
  image, inline formula, grouped TRUE_FALSE answers and the four short-answer
  cells.
