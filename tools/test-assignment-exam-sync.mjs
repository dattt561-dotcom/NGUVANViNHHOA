import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const source = fs.readFileSync(path.join(here, '../js/features/47-assignment-exam-sync.js'), 'utf8');
const submitPage = fs.readFileSync(path.join(here, '../js/pages/11-student-submit.js'), 'utf8');
const cancelFunction = submitPage.match(/function cancelAssignmentContext\(\)\{([\s\S]*?)\n?\}/)?.[1] || '';
assert.doesNotMatch(cancelFunction, /currentAssignmentContext\s*=\s*null|window\.currentAssignmentContext\s*=\s*null/, 'cancelAssignmentContext must preserve assignment identity until the save outcome is known.');
assert.match(submitPage, /return \{ok:true,pendingSync:pendingSync,submission:newSub,assignmentId:newSub\.assignmentId\|\|null\}/, 'successful cloud or durable-offline student submission must return an explicit receipt.');
assert.ok(submitPage.includes('window.hvEnqueueExamSubmission(runnerPayload'), 'runner submission uses the durable offline queue.');
assert.ok(submitPage.indexOf('window.hvEnqueueExamSubmission(runnerPayload') < submitPage.indexOf("newSub.status = 'PENDING_SYNC'"), 'runner submission is queued before it is marked as pending sync.');
const toastLog = [];
const form = {
  loginEmail: { value: 'an@example.edu' },
  loginPassword: { value: 'StrongPassword123' },
  loginRoleCode: { value: 'LOP-12B-G8F5' },
  regStudentName: { value: 'Nguyễn Thị An' },
  regStudentEmail: { value: 'an@example.edu' },
  regStudentPassword: { value: 'StrongPassword123' },
  regStudentClassCode: { value: 'LOP-12B-G8F5' },
};
const selected = new Set(['tf-0', 'tf-1', 'tf-2', 'tf-3']);
const rows = [];
const rosterCells = ['HS_IMPORT_018', 'Nguyễn Thị An', '—', 'Chưa có tài khoản', '', ''].map((text) => ({ textContent: text, className: '', title: '' }));
rows.push({ querySelectorAll(selector) { return selector === 'td' ? rosterCells : []; }, querySelector() { return null; } });
const host = {
  querySelectorAll(selector) {
    if (selector !== 'tbody tr') return [];
    return rows;
  },
};
const classListFor = (initial = []) => {
  const values = new Set(initial);
  return { add: (...items) => items.forEach(x => values.add(x)), remove: (...items) => items.forEach(x => values.delete(x)), toggle: (item, force) => { if (force === undefined ? !values.has(item) : force) values.add(item); else values.delete(item); return values.has(item); }, contains: item => values.has(item) };
};
const runnerQuestionRoot = { querySelectorAll() { return []; } };
let resultListScrolled = false;
const resultSubmissionCard = { getAttribute(name) { return name === 'data-submission-id' ? 'SUB_RUNNER_SUCCESS' : null; }, scrollIntoView() { resultListScrolled = true; } };
const mySubmissionsList = { querySelectorAll(selector) { return selector === '[data-submission-id]' ? [resultSubmissionCard] : []; }, scrollIntoView() { resultListScrolled = true; } };
const tabSubmit = { id: 'tab-submit', children: [] };
const runnerRoot = {
  id: 'hvQuizAttempt', parentElement: tabSubmit,
  classList: classListFor(['hidden']), attributes: {}, innerHTML: '', style: {},
  setAttribute(name, value) { this.attributes[name] = value; },
  removeAttribute(name) { delete this.attributes[name]; },
  querySelector(selector) { return selector === '#hvQuizQuestionList' ? runnerQuestionRoot : null; },
  querySelectorAll() { return []; },
};
const deferredWindowTimers = [];
const focusBar = { id: 'hvFocusBar', classList: classListFor(), style: { display: 'block' }, attributes: {}, setAttribute(name, value) { this.attributes[name] = value; }, removeAttribute(name) { delete this.attributes[name]; } };
const document = {
  body: { classList: classListFor(['hv-focus']), children: [], appendChild(node) { node.parentElement = this; this.children.push(node); return node; } },
  documentElement: { classList: classListFor(['hv-focus-mode']) },
  head: { appendChild() {} },
  createElement(tag) { return { tagName: String(tag || 'div').toUpperCase(), id: '', textContent: '', className: '', style: {}, attributes: {}, setAttribute(name, value) { this.attributes[name] = value; }, classList: classListFor() }; },
  getElementById(id) { return id === 'hvQuizAttempt' ? runnerRoot : id === 'hvFocusBar' ? focusBar : id === 'mySubmissionsList' ? mySubmissionsList : id === 'cmStudentsView' ? host : (form[id] || null); },
  querySelectorAll() { return []; },
  querySelector(selector) {
    const m = selector.match(/name="tf-(\d+)"/);
    if (m && selected.has('tf-' + m[1])) return { checked: true };
    const e = selector.match(/textarea\[name="essay-(\d+)"\]/);
    if (e) return essayFields[Number(e[1])] || null;
    return null;
  },
};
const essayFields = {};
let mathRenderCount = 0;
let studentBroadcast = null;
let linkedRpc = null;
let activeClassId = 'C_12B';
let nextRealtimeCallback = null;
let startRealtimeCount = 0;
let signedIn = false;
let profileReads = 0;
let rowMapperInput = null;
let rowMapperOutput = null;
const fakeChannel = {
  callbacks: {},
  on(type, filter, callback) { this.callbacks[filter.event] = callback; return this; },
  subscribe(callback) { callback?.('SUBSCRIBED'); return this; },
  send(message) { return Promise.resolve({ status: 'ok', message }); },
};
const SupabaseDB = {
  online: true,
  row: {
    submissions(submission) {
      rowMapperInput = Object.assign({}, submission);
      rowMapperOutput = { student_id: submission.studentId || null, class_id: submission.classId || null };
      return rowMapperOutput;
    },
  },
  client: {
    auth: {
      async signUp() { return { data: null, error: { message: 'User already registered' } }; },
      async signInWithPassword({ email, password }) {
        assert.equal(email, 'an@example.edu');
        assert.equal(password, 'StrongPassword123');
        signedIn = true;
        return { data: { user: { id: 'auth-user-12b', email }, session: { access_token: 'token' } }, error: null };
      },
      async signOut() { signedIn = false; return { error: null }; },
    },
    from(table) {
      assert.equal(table, 'profiles');
      return {
        select() { return this; },
        eq(column, value) { assert.equal(column, 'id'); assert.equal(value, 'auth-user-12b'); return this; },
        async maybeSingle() {
          profileReads++;
          return { data: { id: 'auth-user-12b', role: 'student', email: 'an@example.edu', student_id: 'HS_IMPORT_018', class_id: 'C_12B', full_name: 'Nguyễn Thị An' }, error: null };
        },
      };
    },
    channel(name) { assert.equal(name, 'hv-assignment-sync-62519'); return fakeChannel; },
    async rpc(name, args) {
      if (name === 'claim_student_account') {
        linkedRpc = args;
        return { data: { ok: true, student_id: 'HS_IMPORT_018', student_name: 'Nguyễn Thị An', class_id: 'C_12B', teachers: [] }, error: null };
      }
      if (name === 'hv_teacher_class_roster') {
        return { data: [{ id: 'HS_IMPORT_018', name: 'Nguyễn Thị An', has_account: true }], error: null };
      }
      if (name === 'hv_student_record_exam_live_event') {
        return { data: { ok: true, event: args.p_event_type }, error: null };
      }
      throw new Error('Unexpected RPC ' + name);
    },
  },
  async syncFromCloud() { return true; },
  startRealtime() { startRealtimeCount++; return true; },
};
const window = {
  hvResolveStudentAuthEmail(name, classCode) { const raw=String(name||'').trim(); if(raw.includes('@')) return raw.toLowerCase(); if(raw==='Nguyễn Thị An') return 'an@example.edu'; return 'legacy.' + raw.toLowerCase().replace(/[^a-z0-9]+/g, '.') + '.' + String(classCode || '').toLowerCase().replace(/[^a-z0-9]+/g, '.') + '@student.physicshub.local'; },
  classTeachersData: undefined,
  startSubmitFromAssignment() { window.setTimeout(() => { document.body.classList.add('hv-focus'); document.documentElement.classList.add('hv-focus-mode'); focusBar.classList.remove('hidden'); focusBar.style.display = 'block'; }, 0); },
  assignmentsData: [],
  currentUser: null,
  currentClassIdForUser: null,
  cmClassId: activeClassId,
  __hvRegisterRole: 'student',
  __hvLoginRole: 'student',
  hvQuizCurrentAssignmentId: 'ASG_MIXED',
  escapeHtml: (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
  hvQuizInputName: (kind, index) => kind === 'mcq' ? 'mcq-' + index : kind === 'tf' ? 'tf-' + index : kind + '-' + index,
  hvQuizIsAnswered: () => false,
  hvQuizQuestionRefs: (a) => [...(a.mcqs || []).map((q, i) => ({ kind: 'mcq', index: i, label: 'Câu ' + (i + 1), text: q.text })), ...(a.tfs || []).map((q, i) => ({ kind: 'tf', index: i, label: 'Ý ' + (i + 1), text: q.text }))],
  hvRenderQuizQuestion(ref) { return 'legacy-' + ref.kind + '-' + ref.index; },
  hvQuizRichHTML(value) { return '<span>' + String(value || '') + '</span>'; },
  hvExamTextRichHTML(value) { return String(value || '').replace(/\$([^$]+)\$/g, '<span class="hv-exam-math-source">$' + '$1' + '$</span>'); },
  hvRenderExamMath() { mathRenderCount++; return Promise.resolve(true); },
  hvQuizUpdateSheet() {},
  hvRefreshStudentAssignmentsFromCloud(force) { nextRealtimeCallback = !!force; },
  switchTab(tabId) { window.lastSwitchedTab = tabId; },
  handleStudentSubmitHomework: async () => SupabaseDB.row.submissions({ id: 'SUB_TEST', studentId: null, classId: null, studentName: 'Nguyễn Thị An', content: '', mcqAnswers: {} }),
  renderCmStudents() { return true; },
  showToast(message, kind) { toastLog.push({ message, kind }); }, confirm: () => true,
  hideAuth() {}, showApp() {}, setupNavigationByRole() {}, updateUserUI() {},
  safeSetItem() {}, safeSessionSet() {}, isStudentRole: () => true, isTeacherRole: () => false,
  setTimeout(fn) { deferredWindowTimers.push(fn); return deferredWindowTimers.length; },
};
window.document = document;
const context = {
  window, document, console, SupabaseDB, Map, Set, Promise, Array, Object, String, Number, RegExp, JSON, Math, Date,
  setTimeout: (fn) => { fn(); return 1; },
  setInterval: () => 1,
  clearInterval: () => {},
  clearTimeout: () => {},
  currentUser: null,
  currentClassIdForUser: null,
  assignmentsData: [],
  submissionsData: [],
  currentAssignmentContext: null,
};
vm.runInNewContext(source, context, { filename: '47-assignment-exam-sync.js' });
const assignmentAwareStudentSubmit = window.handleStudentSubmitHomework;

// 1. Defensive classTeachersData binding prevents a ReferenceError in class assignment tab.
assert.ok(Array.isArray(window.classTeachersData));
assert.equal(window.SupabaseDB, SupabaseDB, 'feature 47 must recover and expose the lexical core SupabaseDB singleton when the window alias is missing');

// 2. Canonical `questions` (MCQ + one 4-statement TF card + short answer + essay) always means Exam Runner.
const assignment = {
  id: 'ASG_MIXED', type: 'Hỗn hợp', timeLimit: 45,
  questions: [
    { id: 'q-mcq', _parserSeq: 0, type: 'SINGLE_CHOICE', text: 'Chọn đáp án đúng', points: 1, options: [{ label: 'A', content: '$v=10$' }, { label: 'B', content: '12' }], correct_answers: ['A'] },
    { id: 'q-tf', _parserSeq: 1, type: 'TRUE_FALSE', text: 'Xét các phát biểu', points: 1, subitems: [
      { label: 'a', content: 'Phát biểu a', is_correct: true }, { label: 'b', content: 'Phát biểu b', is_correct: false },
      { label: 'c', content: 'Phát biểu c', is_correct: true }, { label: 'd', content: 'Phát biểu d', is_correct: false },
    ] },
    { id: 'q-short', _parserSeq: 2, type: 'SHORT_ANSWER', text: 'Tính kết quả', shared_context: 'Dữ kiện chung', correct_answer: '9,63', points: 1 },
    { id: 'q-essay', _parserSeq: 3, type: 'ESSAY', text: 'Giải thích hiện tượng', points: 2, answer: 'private' },
  ],
};
context.assignmentsData.push(assignment);
assert.equal(window.hvIsQuizAssignment(assignment), true);
const refs = window.hvQuizQuestionRefs(assignment);
assert.equal(refs.map((r) => r.kind).join(','), 'mcq,tfGroup,short,essay');
assert.equal(assignment.mcqs.length, 1);
assert.equal(assignment.tfs.length, 4);
assert.equal(assignment.shortAnswers.length, 1);
assert.equal(assignment.questions[0].correct_answers, undefined);
assert.equal(assignment.questions[1].subitems[0].is_correct, undefined);
assert.equal(assignment.questions[2].correct_answer, undefined);
assert.equal(assignment.questions[3].answer, undefined);
assert.match(window.hvRenderQuizQuestion(refs[1], 1), /Phát biểu a[\s\S]*Phát biểu d/);
assert.match(window.hvRenderQuizQuestion(refs[1], 1), /name="tf-0"/);
assert.match(window.hvRenderQuizQuestion(refs[1], 1), /name="tf-3"/);
assert.match(window.hvRenderQuizQuestion(refs[3], 3), /textarea name="essay-0"/);
assert.equal(window.hvQuizIsAnswered(refs[1]), true);
window.startSubmitFromAssignment('ASG_MIXED');
while (deferredWindowTimers.length) deferredWindowTimers.shift()();
assert.equal(runnerRoot.classList.contains('hidden'), false, 'Quiz assignments must open #hvQuizAttempt using lexical assignmentsData even when window.assignmentsData is empty.');
assert.equal(document.body.classList.contains('hv-runner-open'), true);
assert.equal(runnerRoot.parentElement, document.body, 'Exam Runner must be mounted directly under document.body, outside #tab-submit.');
assert.equal(runnerRoot.style.display, 'flex');
assert.equal(runnerRoot.style.zIndex, '9500', 'Exam Runner must stay below system confirmation/toast overlays.');
assert.ok(!source.includes('2147483000'), 'Runner must not retain the old near-maximum z-index.');
assert.match(source, /body\.hv-runner-open #confirmModal[\s\S]*?z-index:2147483600!important/);
assert.match(source, /body\.hv-runner-open #toastContainer[\s\S]*?z-index:2147483600!important/);
assert.equal(document.body.classList.contains('hv-focus'), false, 'opening the runner must disable body Focus Mode.');
assert.equal(document.documentElement.classList.contains('hv-focus-mode'), false, 'opening the runner must disable documentElement Focus Mode.');
assert.equal(focusBar.classList.contains('hidden'), true);
assert.equal(focusBar.style.display, 'none');
assert.equal(context.currentAssignmentContext, 'ASG_MIXED');
assert.equal(window.currentAssignmentContext, 'ASG_MIXED');
window.hvExitQuizRunner();
assert.equal(focusBar.classList.contains('hidden'), false, 'leaving the runner must restore Focus Bar visibility.');
assert.equal(focusBar.style.display, '', 'leaving the runner must clear the inline display override.');
assert.equal(runnerRoot.classList.contains('hidden'), true);
assert.equal(runnerRoot.style.display, 'none');
// Rendering failures must restore the old submit UI and surface a toast instead of leaving a blank page.
const originalRenderQuestion = window.hvRenderQuizQuestion;
window.hvRenderQuizQuestion = function () { throw new Error('simulated renderer failure'); };
assert.equal(window.hvStartQuizRunner('ASG_MIXED'), false);
assert.equal(runnerRoot.classList.contains('hidden'), true, 'render failure must close the partially mounted runner.');
assert.ok(toastLog.some(x => /simulated renderer failure/.test(x.message)), 'render failure must show a recoverable error toast.');
while (deferredWindowTimers.length) deferredWindowTimers.shift()();
assert.equal(document.body.classList.contains('hv-focus'), false, 'late Focus Mode callback must not re-hide the restored UI after a render error.');
assert.equal(focusBar.style.display, '');
window.hvRenderQuizQuestion = originalRenderQuestion;

// 2B. A successful cloud-save receipt closes the Exam Runner and opens the student's submitted-work/results list.
window.handleStudentSubmitHomework = async () => ({ ok: true, submission: { id: 'SUB_RUNNER_SUCCESS', assignmentId: 'ASG_MIXED' } });
assert.equal(window.hvStartQuizRunner('ASG_MIXED'), true);
while (deferredWindowTimers.length) deferredWindowTimers.shift()();
assert.equal(runnerRoot.classList.contains('hidden'), false);
assert.equal(await window.hvConfirmQuizSubmit(true), true, 'runner must treat the explicit save receipt as success');
assert.equal(runnerRoot.classList.contains('hidden'), true, 'a successful save must immediately close #hvQuizAttempt');
assert.equal(runnerRoot.style.display, 'none');
assert.equal(window.lastSwitchedTab, 'submit', 'after save the app must navigate to the student submitted-work/results screen');
assert.equal(context.currentAssignmentContext, null);
assert.equal(window.currentAssignmentContext, null);
while (deferredWindowTimers.length) deferredWindowTimers.shift()();
assert.equal(resultListScrolled, true, 'the latest saved submission must be brought into view');

// A failed or rejected save must leave the Exam Runner open so the learner can retry.
window.handleStudentSubmitHomework = async () => false;
assert.equal(window.hvStartQuizRunner('ASG_MIXED'), true);
while (deferredWindowTimers.length) deferredWindowTimers.shift()();
assert.equal(await window.hvConfirmQuizSubmit(true), false);
assert.equal(runnerRoot.classList.contains('hidden'), false, 'a failed save must not close the Exam Runner');
window.hvExitQuizRunner();
window.handleStudentSubmitHomework = assignmentAwareStudentSubmit;
selected.delete('tf-2');
assert.equal(window.hvQuizIsAnswered(refs[1]), false);
selected.add('tf-2');

// Aliases route to runner even for a legacy assignment record.
assert.equal(window.hvIsQuizAssignment({ type: 'EXAM_3_PART' }), true);
assert.equal(window.hvIsQuizAssignment({ type: 'MIXED' }), true);
const futureType = { id: 'ASG_FUTURE', questions: [{ type: 'FUTURE_TEXT_TYPE', text: 'Câu dạng mới' }] };
assert.equal(window.hvQuizQuestionRefs(futureType)[0].kind, 'essay', 'Unknown canonical question types must stay in the Exam Runner instead of falling back to the old whole-assignment essay textarea.');

// 3. Existing Auth account falls back to password sign-in and secure roster RPC linking.
await window.handleRegister({ preventDefault() {} });
assert.equal(signedIn, true);
assert.equal(linkedRpc.p_class_code, 'LOP-12B-G8F5');
assert.equal(linkedRpc.p_full_name, 'Nguyễn Thị An');
assert.equal(linkedRpc.p_email, 'an@example.edu');
assert.equal(profileReads, 1, 'registration must re-read the cloud profile after claim');
assert.equal(window.currentUser.studentId, 'HS_IMPORT_018');
assert.equal(window.currentUser.classId, 'C_12B');
assert.equal(context.currentUser.name, 'Nguyễn Thị An', 'register must set the lexical currentUser binding as well as window.currentUser');
assert.equal(context.currentClassIdForUser, 'C_12B', 'register must set the lexical class binding as well as window.currentClassIdForUser');
window.cmClassId = 'C_12B';
window.renderCmStudents();
assert.ok(toastLog.length > 0, 'registration and roster linkage should provide user feedback');
await new Promise((resolve) => setImmediate(resolve));
assert.match(rosterCells[3].innerHTML, /Đã kích hoạt/);
assert.match(rosterCells[2].innerHTML, /TK:/);


// 3B. Existing student sign-in also claims the account and verifies profiles from Supabase.
linkedRpc = null;
profileReads = 1;
await window.handleLogin({ preventDefault() {} });
assert.equal(linkedRpc, null, 'an already-linked profiles row must enter the class directly without an unnecessary claim RPC');
assert.equal(profileReads, 2, 'the registration and subsequent login each verify the existing profile once');
assert.equal(context.currentUser.studentId, 'HS_IMPORT_018', 'login must set lexical currentUser');
assert.equal(context.currentClassIdForUser, 'C_12B', 'login must set lexical currentClassIdForUser');

// 3B-1. A real student submission must carry identity into the Supabase row mapper.
// Simulate a tab where only the window aliases have the refreshed Auth identity.
context.currentUser = null;
context.currentClassIdForUser = null;
window.currentUser = { studentId: 'HS_IMPORT_018', classId: 'C_12B', name: 'Nguyễn Thị An' };
window.currentClassIdForUser = 'C_12B';
const mappedSubmission = await window.handleStudentSubmitHomework({ preventDefault() {} });
assert.equal(rowMapperInput.studentId, 'HS_IMPORT_018', 'runner submission wrapper must fill missing camelCase studentId from window.currentUser');
assert.equal(rowMapperInput.classId, 'C_12B', 'runner submission wrapper must fill missing camelCase classId from active window class context');
assert.equal(mappedSubmission.student_id, 'HS_IMPORT_018', 'mapped Supabase payload must never lose the student_id fallback');
assert.equal(mappedSubmission.class_id, 'C_12B', 'mapped Supabase payload must never lose the class_id fallback');
assert.match(submitPage, /const studentIdForClass\s*=\s*membership[\s\S]*?legacySameClass/, 'student submission must resolve identity from the selected class membership before cloud upsert');

// 3C. Production section counts: 18 MCQ + 4 grouped TF cards (4 statements each) + 6 short answers.
const largeQuestions = [];
for (let i = 0; i < 18; i++) {
  largeQuestions.push({ id: 'mcq-' + i, type: 'SINGLE_CHOICE', text: i === 0 ? 'Tính [img:$src1_rId1$] $v=10$' : 'Câu MCQ ' + (i + 1), points: 1, options: [{ content: '$F=ma$' }, { content: '12' }, { content: '13' }, { content: '14' }] });
}
for (let g = 0; g < 4; g++) {
  largeQuestions.push({ id: 'tf-' + g, type: 'TRUE_FALSE', text: 'Nhóm Đúng/Sai ' + (g + 1), points: 1, subitems: ['a', 'b', 'c', 'd'].map((label) => ({ label, content: 'Mệnh đề ' + label + ' $x=2$' })) });
}
for (let i = 0; i < 6; i++) {
  largeQuestions.push({ id: 'short-' + i, type: 'SHORT_ANSWER', text: 'Trả lời ngắn ' + (i + 1) + ' $m=2$' });
}
const largeExam = {
  id: 'ASG_18_4_6', title: 'Đề cấu trúc 18-4-6', type: 'Trắc nghiệm',
  readingPassage: 'Ngữ cảnh chung $v=12$ [img:$src1_rId1$]',
  examConfig: { sourceImages: [{ id: 'src1_rId1', parserImageId: 'src1_rId1', url: 'https://images.example.test/source-1.png' }] },
  questions: largeQuestions,
};
context.assignmentsData.push(largeExam);
window.hvQuizCurrentAssignmentId = largeExam.id;
const largeRefs = window.hvQuizQuestionRefs(largeExam);
assert.equal(largeRefs.length, 28, '18 MCQ + 4 TF groups + 6 short answers must render as 28 cards');
assert.equal(largeRefs.filter((r) => r.kind === 'mcq').length, 18);
const tfRefs = largeRefs.filter((r) => r.kind === 'tfGroup');
assert.equal(tfRefs.length, 4, 'four parent TRUE_FALSE questions must stay four cards');
assert.ok(tfRefs.every((r) => r.indices.length === 4), 'each TF card must contain statements a, b, c, d');
assert.equal(largeRefs.filter((r) => r.kind === 'short').length, 6);
assert.equal(largeRefs.filter((r) => r.kind === 'essay').length, 0, 'no ESSAY item means no essay card');
const mcqCard = window.hvRenderQuizQuestion(largeRefs[0], 0);
assert.match(mcqCard, /<img src="https:\/\/images\.example\.test\/source-1\.png"[^>]*class="max-w-full rounded-lg my-2"/);
assert.match(mcqCard, /hv-exam-math-source/, 'question body and A/B/C/D options must preserve sanitized math nodes for KaTeX');
assert.doesNotMatch(mcqCard, /\[img:\$src1_rId1\$\]/, 'raw inline image tokens must never reach student HTML');
const tfCard = window.hvRenderQuizQuestion(tfRefs[0], 18);
assert.match(tfCard, /Mệnh đề a[\s\S]*Mệnh đề b[\s\S]*Mệnh đề c[\s\S]*Mệnh đề d/);
assert.equal((tfCard.match(/class="hv-runner-tf-row"/g) || []).length, 4, 'one TF parent card must render exactly four statement rows');
const shortCard = window.hvRenderQuizQuestion(largeRefs[22], 22);
assert.equal((shortCard.match(/data-hv-short-cell="1"/g) || []).length, 4, 'short answer must contain four left-to-right character inputs');
assert.match(shortCard, /Ô 1[\s\S]*Ô 2[\s\S]*Ô 3[\s\S]*Ô 4/);
assert.match(window.hvQuizRichHTML('Ngữ cảnh $v=12$ [img:$src1_rId1$]', largeExam), /<img src="https:\/\/images\.example\.test\/source-1\.png"/);
assert.doesNotMatch(window.hvQuizRichHTML('[img:$missing$]', largeExam), /\[img:/, 'unresolved image markers are replaced by a loading element, not printed as raw text');
const mathWmfAssignment = { id: 'ASG_MATHTYPE', examConfig: { sourceImages: [{ id: 'eq-wmf-1', name: 'oleObject1.wmf', type: 'image/wmf', mathLatex: '\\overrightarrow{n}' }] } };
const mathWmfHTML = window.hvQuizRichHTML('Véc tơ [img:$eq-wmf-1$]của mặt S', mathWmfAssignment);
assert.match(mathWmfHTML, /\$\\overrightarrow\{n\}\$/,'WMF source entries with mathLatex must be rendered as KaTeX source, not treated as missing images.');
assert.doesNotMatch(mathWmfHTML, /hv-student-image-pending|Không tải được hình đính kèm/,'MathType WMF tokens must not trigger private image URL loading.');

// 4. The Realtime sender uses the dedicated low-payload broadcast channel.
const sent = await window.hvSendAssignmentRealtime('assignment-published', { id: 'ASG_MIXED', classId: 'C_12B' });
assert.equal(sent.status, 'ok');
assert.ok(startRealtimeCount >= 0);
fakeChannel.callbacks['assignment-published']({ payload: { classId: 'C_12B', id: 'ASG_MIXED' } });
await new Promise((resolve) => setImmediate(resolve));
assert.equal(nextRealtimeCallback, true);

console.log('PASS assignment/exam-sync suites: runner closes and opens saved-results list only after explicit successful save; failed save keeps runner open; student_id/class_id submission RLS fallback; lexical + window Auth state; 18 MCQ + 4 grouped TF cards × 4 statements + 6 short cards; image token mapping; KaTeX source spans; four-cell short grid; answer-key stripping; register/login claim verification; roster; Realtime.');
