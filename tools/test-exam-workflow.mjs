import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const workflowSource = read('js/features/46-exam-workflow.js');
const migration = read('supabase/migrations/20261213190000_exam_engine_server_grading.sql');
const supabaseCore = read('js/core/03-supabase.js');
const studentPage = read('js/pages/11-student-submit.js');
const runner = read('js/features/47-assignment-exam-sync.js');

const controls = new Map();
const document = {
  getElementById(id) { return controls.get(id) || null; },
  querySelector() { return null; },
};
const window = {};
vm.runInNewContext(workflowSource, {
  window, document, console,
  Number, String, Math, Date, Array, Map, Set, Promise,
});

assert.equal(window.hvShortGridNormalize(' -1.2x '), '-1,2');
assert.deepEqual(Array.from(window.hvShortGridCellLayout('2,4')), ['2', ',', '4', ' ']);

for (const [id, value] of Object.entries({
  assignmentStartTime: '', assignmentEndTime: '', assignmentMaxAttempts: '0',
  assignmentAttemptScoreMode: 'highest', assignmentShowScoreMode: 'never',
  assignmentShowAnswerMode: 'never', assignmentAnswerThreshold: '5',
  assignmentMcqScoringMode: 'all_or_nothing',
})) controls.set(id, { value, checked: false });
controls.set('assignmentHideWrongAnswerKey', { value: '', checked: true });
controls.set('assignmentShuffleQuestions', { value: '', checked: false });
controls.set('assignmentShuffleOptions', { value: '', checked: false });
window.hvExamWorkflowApplyForm({});
const legacyDefaults = window.hvExamWorkflowReadForm();
assert.equal(legacyDefaults.max_attempts, 0, 'legacy assignments without attempt config stay unlimited');
assert.equal(legacyDefaults.show_score_mode, 'never', 'legacy assignments do not start publishing scores by default');
assert.equal(legacyDefaults.show_answer_mode, 'never', 'legacy assignments do not start publishing answers by default');
window.hvExamWorkflowApplyForm({ max_attempts: 3, show_score_mode: 'after_all', show_answer_mode: 'threshold', answer_threshold: 7.5, shuffle_questions: true });
const configured = window.hvExamWorkflowReadForm();
assert.equal(configured.max_attempts, 3);
assert.equal(configured.show_score_mode, 'after_all');
assert.equal(configured.show_answer_mode, 'threshold');
assert.equal(configured.answer_threshold, 7.5);
assert.equal(configured.shuffle_questions, true);

const ctt = window.hvComputeExamCTT([
  { status: 'GRADED', score: 9, question_results: [
    { type: 'mcq', index: 0, correct: true },
    { type: 'tf_group', statements: [{ index: 0, correct: true }, { index: 1, correct: false }] },
  ] },
  { status: 'GRADED', score: 3, question_results: [
    { type: 'mcq', index: 0, correct: false },
    { type: 'tf_group', statements: [{ index: 0, correct: false }, { index: 1, correct: true }] },
  ] },
  { status: 'PENDING_ESSAY', score: null, question_results: [{ type: 'mcq', index: 0, correct: true }] },
]);
const mcq0 = ctt.find((x) => x.question === 'MCQ-0');
assert.equal(mcq0.attempts, 2, 'pending essay results are excluded from CTT');
assert.equal(mcq0.p_value, 0.5);
assert.equal(mcq0.discrimination, 1);
const tf0 = ctt.find((x) => x.question === 'TF-0');
assert.equal(tf0.p_value, 0.5);
assert.equal(tf0.discrimination, 1);

for (const fn of [
  'hv_grade_and_submit', 'hv_student_get_exam_result',
  'hv_teacher_get_assignment_grades', 'hv_teacher_regrade_assignment',
]) assert.match(migration, new RegExp('FUNCTION public\\.' + fn + '\\('), `migration must define ${fn}`);
assert.match(migration, /CREATE TABLE IF NOT EXISTS private\.hv_submission_grades/);
assert.match(migration, /REVOKE ALL PRIVILEGES ON TABLE private\.hv_submission_grades FROM PUBLIC, anon, authenticated/);
assert.doesNotMatch(migration, /GRANT\s+SELECT\s+ON\s+(?:TABLE\s+)?private\.hv_submission_grades/i);
assert.match(migration, /v_after_all := \(v_end_time IS NOT NULL AND v_end_time <= now\(\)\)/, 'after-all release must wait for the configured end time');
assert.doesNotMatch(migration.match(/v_after_all :=[^;]+;/)?.[0] || '', /p_submitted_count/, 'release uses the scheduled end time, so absent students cannot block class-wide release');
assert.match(migration, /pg_advisory_xact_lock\(pg_catalog\.hashtextextended/, 'attempt-count checks are serialized to prevent concurrent duplicate attempts');
assert.match(migration, /IS DISTINCT FROM v_student_id[\s\S]*?IS DISTINCT FROM v_assignment_id/, 'idempotent retries must verify full submission ownership');
assert.match(migration, /CREATE OR REPLACE FUNCTION public\.hv_teacher_grade_exam_essay/, 'teacher essay grading is performed by a scoped server RPC');
assert.match(migration, /UPDATE public\.submissions SET status='GRADED',score=NULL,comment=NULL/, 'essay feedback and score components remain in the private grade store until separately released');
assert.match(migration, /IF FOUND AND v_prior\.essay_score IS NOT NULL THEN/, 'teacher-entered essay grades are preserved during automatic regrade');
assert.match(migration, /essay_score numeric\(7,3\)/, 'the private grade store keeps the essay component separate');
assert.match(migration, /IF v_essay_max <= 0 THEN v_essay_max := 10; END IF;[\s\S]*?v_max := v_max \+ v_essay_max;/, 'the denominator includes both objective and essay point weights before manual grading');
assert.match(migration, /v_objective_max := greatest\(0,coalesce\(v_grade\.max_score,0\) - v_essay_max\)/, 'essay weight is removed from the full denominator to isolate objective maximum');
assert.match(migration, /v_objective_earned := greatest\(0,coalesce\(v_grade\.earned_score,0\) - CASE WHEN v_grade\.essay_score IS NOT NULL THEN \(v_essay_max \* v_grade\.essay_score \/ 10\.0\) ELSE 0 END\)/, 'revised essay grading removes the prior essay contribution before recomputing');
assert.match(migration, /v_total_earned := v_objective_earned \+ \(v_essay_max \* p_score \/ 10\.0\)/, 'essay points are weighted and added once to the objective subtotal');
assert.match(migration, /v_total_max := coalesce\(nullif\(v_grade->>'max_score',''\)::numeric,0\);/, 'whole-class regrade reuses denominator that already includes essay weight');
assert.match(migration, /'server_graded',g\.submission_id IS NOT NULL/, 'teacher grade feed marks private/server-graded submissions');
const retryRepair = migration.match(/IF NOT FOUND THEN\s*-- Recover an idempotent retry[\s\S]*?ON CONFLICT\(submission_id\) DO NOTHING;/)?.[0] || '';
assert.match(retryRepair, /v_existing\.data->'mcqAnswers'/, 'idempotent recovery grades only the persisted answer payload');
assert.doesNotMatch(retryRepair, /p_payload->'mcqAnswers'/, 'retry payload cannot rewrite a previously stored answer set');
assert.match(migration, /count\(DISTINCT value\) INTO v_unique_count/, 'duplicate answer selections cannot earn multiple-choice partial credit');
assert.match(migration, /Resolve the stable id before rejecting late submissions/, 'a retry after the deadline still gets the receipt for its committed submission');
assert.match(workflowSource, /hvTeacherRefreshAssignmentGrades/, 'teachers can refresh private server-side grades after signing back in');
assert.match(workflowSource, /window\.XLSX\.utils\.book_new\(\)/, 'CTT statistics now export to a real XLSX workbook when SheetJS is available');
assert.match(workflowSource, /Excel engine chưa khả dụng/, 'CTT retains a CSV fallback when the optional XLSX library cannot be loaded');
assert.match(workflowSource, /setPrivateRuntimeField\(sub, 'teacherScore', gradeResult\.score/, 'the teacher view receives the final combined score, not only the essay subscore');
assert.match(runner, /Bài thi chưa đến giờ mở/, 'the runner blocks opening before the configured start time');
assert.match(runner, /Bài thi đã đóng, không còn nhận lượt làm mới/, 'the runner blocks new attempts after the configured end/deadline');
assert.match(migration, /FROM PUBLIC, anon, authenticated, service_role/, 'private tables and RPC helpers revoke inherited direct role privileges');
assert.ok(migration.includes("IF (v_correct #>> '{}') !~ '^[0-7]$' THEN CONTINUE; END IF;"), 'unmarked or invalid MCQ keys must be excluded from automatic marking');
assert.match(migration, /partially keyed TRUE\/FALSE group is not scored/);
assert.match(migration, /'question_results',private\.hv_exam_filter_student_review\(v_grade\.question_results,v_score_visible,v_answer_visible,v_hide_wrong\)/, 'safe student review always contains learner responses, even while scores and keys are hidden');
assert.match(migration, /IF NOT p_answer_visible THEN[\s\S]*?v_item := v_item - 'expectedAnswer' - 'explanation' - 'correct' - 'matched'/, 'review strips keys and per-question correctness unless answer release is allowed');
assert.match(migration, /IF NOT p_score_visible THEN[\s\S]*?v_item := v_item - 'earned' - 'maxScore' - 'matched'/, 'hidden total score strips per-question point details');
assert.match(migration, /v_stat - 'expectedAnswer' - 'explanation' - 'correct'/, 'true-false correctness flags are also hidden until answer release');
assert.match(migration, /'essay_responses',[\s\S]*?'teacherComment',CASE WHEN v_score_visible THEN v_grade\.teacher_comment ELSE NULL END/, 'essay responses return student text, while teacher score/comment remain hidden until score release');
assert.match(migration, /REVOKE ALL ON FUNCTION private\.hv_exam_filter_student_review\(jsonb, boolean, boolean, boolean\)/, 'review-filter privilege signature matches its independent release flags');
assert.equal((migration.match(/hv_exam_filter_student_review\([^;]*v_score_visible,v_answer_visible,v_hide_wrong/g) || []).length, 2, 'both result RPCs apply independent score and answer visibility');
assert.match(migration, /IF FOUND AND v_prior\.essay_score IS NOT NULL THEN[\s\S]*?v_prior\.teacher_comment/, 'automatic regrade preserves existing manual essay-grade metadata');
assert.equal((migration.match(/ORDER BY s\.created_at (?:ASC|DESC) LIMIT 1/g) || []).length >= 4, true, 'first/latest attempt modes consider pending-essay attempts too');
assert.match(migration, /REVOKE ALL PRIVILEGES ON TABLE private\.hv_submission_grades FROM PUBLIC, anon, authenticated, service_role/);
const submissionsInsert = migration.match(/INSERT INTO public\.submissions\([\s\S]*?\n    \);/)?.[0] || '';
assert.match(submissionsInsert, /status,score,created_at,data\s*\)[\s\S]*?v_status,NULL,now\(\)/, 'the public submission row must not contain the private score');
assert.match(migration, /GRANT EXECUTE ON FUNCTION public\.hv_grade_and_submit\(uuid, jsonb\) TO anon, authenticated/);
assert.match(migration, /AND s\.score IS NULL[\s\S]*?AND s\.data \? 'mcqAnswers'/, 'teacher regrade must not overwrite historical/manual scores');
assert.match(supabaseCore, /status:s\.status \|\| \(\(s\.score!==null && s\.score!==undefined\) \? 'GRADED' : 'UNGRADED'\)/, 'cloud hydration must preserve PENDING_ESSAY');
assert.match(studentPage, /hv_student_get_exam_result/);
assert.match(studentPage, /newSub\.examGradeServer = true/, 'the student result view is marked as server-graded only after an explicit grading receipt');
assert.match(runner, /savedSubmission\.examGradeServer&&savedSubmissionId[\s\S]*hvStudentLoadExamResult/, 'a confirmed server-graded submission opens the secure result/review screen');
assert.match(studentPage, /data\.status==='PENDING_ESSAY'[\s\S]*Đang chờ chấm tự luận/, 'essay exams clearly show pending manual grading rather than a misleading hidden-score message');
assert.match(runner, /indexedDB\.open\('hv-exam-runner-v1'/, 'runner answers must use IndexedDB draft storage');
assert.match(runner, /function hv47DraftIdentity\(assignmentId\)[\s\S]*typeof currentUser !== 'undefined'[\s\S]*if\(!actor\)actor=window\.currentUser/, 'draft identity prefers lexical user then window fallback');
assert.match(runner, /shuffle_options\|\|optionConfig\.shuffleOptions/);
assert.ok(runner.includes("value=\"'+option.originalIndex+'\""), 'shuffled options retain original answer index values');
assert.match(runner, /submissionId:hv47EnsureSubmissionId\(\)/, 'offline drafts preserve a stable submission id across retries');
assert.match(runner, /runnerAnswers\.__optionOrder/, 'shuffled display option order is sent for readable review labels');
assert.match(runner, /hv47RunnerSubmitting=false;await hv47SaveRunnerDraft\(\)/, 'failed submits persist their stable attempt id and draft');
assert.match(runner, /if\(record\.endAt!==undefined\)hv47RunnerEndAt=Number\(record\.endAt\)\|\|0/, 'IndexedDB restores the remaining exam timer');
assert.match(runner, /else\{hv47RunnerStartedAt=Date\.now\(\);/, 'a new attempt receives its own start timestamp');
assert.match(studentPage, /id:\(window\.__hvExamSubmissionId\|\|'SUB_'\+Date\.now\(\)\)/, 'student submit handler reuses the runner attempt id');
assert.match(workflowSource, /hv_teacher_grade_exam_essay/, 'exam essay grading routes through the protected teacher RPC');
assert.match(workflowSource, /row\.server_graded === true/, 'teacher grade hydration distinguishes private scores from legacy submissions');
assert.match(workflowSource, /Object\.defineProperty\(target, key, \{ value: value, writable: true, configurable: true, enumerable: false \}\)/, 'private teacher grades stay runtime-only and are not serialized by local data saves');
assert.match(workflowSource, /sub\.examGradeServer === true && sub\.status !== 'PENDING_ESSAY' && sub\.essayScore == null/, 'objective-only private scores cannot be overwritten by the legacy grade form');
assert.match(workflowSource, /setPrivateRuntimeField\(sub, 'examGradeServer', true\)[\s\S]*?sub\.score = null/, 'essay updates retain their private total and keep public submissions.score null');
assert.match(workflowSource, /Điểm tổng hợp nội bộ/, 'teacher reading view displays its protected server-side total');
assert.match(workflowSource, /Không được ghi điểm qua biểu mẫu cũ/, 'private objective grading cannot fall through to generic score writes');
assert.doesNotMatch(workflowSource, /sub\.comment\s*=\s*sub\.teacherComment/, 'private teacher comments must not be copied into serializable public submission data');
assert.match(studentPage, /canScore&&hvStudentReviewHas\(q,'earned'\)&&hvStudentReviewHas\(q,'maxScore'\)/, 'per-question points are hidden when the total score policy is not yet released');
assert.match(studentPage, /position:fixed;inset:0;background:#f3f6f9;display:flex;flex-direction:column;z-index:9600/, 'student review is a full-screen, non-modal result surface');
assert.match(studentPage, /data-review-filter=\"all\"[\s\S]*?data-review-filter=\"mcq\"[\s\S]*?data-review-filter=\"tf_group\"[\s\S]*?data-review-filter=\"short\"[\s\S]*?data-review-filter=\"wrong\"/, 'review screen has all five requested quick filters');
assert.match(studentPage, /hvStudentReviewRich\(stem,assignment\)/, 'review question stems use rich-content HTML rendering');
assert.match(studentPage, /window\.hvStudentRenderRichMedia\(body,assignment\|\|\{\}\)/, 'review runs image and KaTeX rendering immediately after attaching content');
assert.match(studentPage, /hv-review-tf-table[\s\S]*?Nội dung ý[\s\S]*?Em chọn[\s\S]*?Đáp án/, 'true-false review renders a compact three-column statement table');
assert.doesNotMatch(studentPage, /hv-review-choice-strip|hv-review-choice-box/, 'MCQ review removes the redundant four-cell strip');
assert.match(studentPage, /function hvStudentReviewNormalizeOptions[\s\S]*?unique\.slice\(0,4\)/, 'MCQ review deduplicates and caps the original choice list at A-D');
assert.match(runner, /function hv47RunnerAnswerRoot\(\)[\s\S]*?getElementById\('hvQuizAttempt'\)[\s\S]*?classList\.contains\('hv-runner-open'\)[\s\S]*?hv47UniqueOptionIndices/, 'active runner is isolated and legacy submit uses its own form when runner is closed');
assert.match(runner, /scope\.querySelectorAll\('input\[name=\"tf-'/, 'true-false draft restore only targets inputs within the active runner');
assert.match(runner, /hv47ShortValue\(i,root\)/, 'short-answer capture reads the active runner instead of a hidden legacy form');
assert.doesNotMatch(runner, /window\.hvShortGridCellInput\('student'/, 'short-grid edits do not call a legacy global selector that could target a hidden form');
assert.doesNotMatch(runner, /document\.querySelectorAll\('input\[name=\"mcq-/, 'runner no longer captures hidden legacy MCQ radios outside the active exam surface');
assert.match(studentPage, /isFirstEssay=Number\(q\.index\)===0/, 'aggregate essay score and teacher comment are shown once instead of repeated on every essay question');
assert.match(studentPage, /q\.statements\.forEach\(st=>\{result\.total\+\+;result\.parts\.tf\.total\+\+;/, 'true-false statistics count the four individual statements, not one group as one question');
assert.match(studentPage, /const ratioText=answersVisible\?/, 'review hides correctness ratios when answer disclosure is disabled');

// Verify on a real module execution that a teacher-only RPC hydrates protected
// score details for rendering but excludes them from enumerable/local JSON data.
window.isTeacherRole = () => true;
window.SupabaseDB = {
  online: true,
  client: { rpc: async () => ({ data: { rows: [{
    submission_id: 'SUB_PRIVATE_TEST', status: 'GRADED', server_graded: true,
    score: 8.25, max_score: 10, earned_score: 8.25, essay_score: null,
    teacher_comment: 'private note', question_results: [{ correct: true, expectedAnswer: 'A' }]
  }] }, error: null }) }
};
window.assignmentsData = [{ id: 'EXAM_PRIVATE_TEST', mcqs: [{ text: 'q' }] }];
window.submissionsData = [{ id: 'SUB_PRIVATE_TEST', assignmentId: 'EXAM_PRIVATE_TEST', status: 'GRADED', score: null }];
const hydratedPrivateRows = await window.hvTeacherGetAssignmentGrades('EXAM_PRIVATE_TEST');
const hydratedPrivateSub = window.submissionsData[0];
assert.equal(hydratedPrivateRows.length, 1);
assert.equal(hydratedPrivateSub.teacherScore, 8.25);
assert.equal(hydratedPrivateSub.examGradeServer, true);
assert.equal(hydratedPrivateSub.questionResults[0].expectedAnswer, 'A');
assert.equal(Object.keys(hydratedPrivateSub).includes('teacherScore'), false, 'private teacher score is non-enumerable');
assert.equal(JSON.stringify(hydratedPrivateSub).includes('expectedAnswer'), false, 'private question keys are not serialized to local data');
assert.equal(hydratedPrivateSub.score, null, 'public submissions.score remains null');

console.log('PASS Exam Workflow tests: safe config defaults, 4-cell answer normalization, CTT p-value/discrimination, secured server grading migration, independent score/answer release, no public score/comment leakage, private teacher-grade hydration, PENDING_ESSAY and IndexedDB draft guards.');
