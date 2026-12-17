import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const runtime = read('js/features/61-student-multiclass-runtime.js');
const assignments = read('js/pages/12-teacher-assignments.js');
const roster = read('js/pages/13-classes-accounts.js');
const sql = read('supabase/migrations/20261217200000_multiclass_assignment_state_duplicate_names.sql');

// Assignment renderer contract: multi-class runtime owns the state and no-class learners get a clear empty state.
assert.match(runtime, /window\.__hvMultiClassStudentSyncActive\s*=\s*true/);
assert.match(assignments, /window\.hvSetStudentAssignmentCloudState\s*=\s*function\(classId,status,rows,err\)/);
assert.match(assignments, /if\(!window\.__hvMultiClassStudentSyncActive && \(hvStudentAssignmentCloudClassId!==classId \|\| hvStudentAssignmentCloudStatus==='idle' \|\| hvStudentAssignmentCloudStatus==='loading'\)\)/);
assert.match(assignments, /Em chưa tham gia lớp nào — vào mục Các lớp để nhập mã lớp/);
assert.match(runtime, /window\.hvSetStudentClassFilter\s*=\s*function/);

// A runtime VM proves that class filter/open-class handoffs update the bridge before rendering/navigation.
const store = new Map();
const localStorage = {
  getItem: (k) => store.has(k) ? store.get(k) : null,
  setItem: (k, v) => store.set(String(k), String(v)),
  removeItem: (k) => store.delete(k),
};
const mockDocument = {
  hidden: false,
  body: { classList: { contains: () => false } },
  addEventListener() {},
  querySelectorAll() { return []; },
  getElementById() { return null; },
  createElement() { return { style: {}, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, removeAttribute() {} }; },
};
const initialUser = {
  authId: 'AUTH-TEST', role: 'student', name: 'Duplicate Name', classId: 'C12', studentId: 'HS12',
  classMemberships: [
    { class_id: 'C12', student_id: 'HS12', class_name: '12A1' },
    { class_id: 'C11', student_id: 'HS11', class_name: '11A2' },
  ],
};
const bridgeEvents = [];
const dataRows = [
  { id: 'A12', classId: 'C12', title: 'Bài lớp 12' },
  { id: 'A11', classId: 'C11', title: 'Bài lớp 11' },
];
const db = {
  online: true,
  client: { rpc: async () => ({ data: [], error: null }), auth: {} },
  startRealtime() {}, stopRealtime() {},
  syncFromCloud: async () => ({ ok: true }),
};
const window = {
  document: mockDocument, navigator: { onLine: true }, localStorage, sessionStorage: localStorage,
  SupabaseDB: db, currentUser: initialUser, assignmentsData: dataRows,
  hvSetStudentAssignmentCloudState(...args) { bridgeEvents.push({ type: 'state', args }); },
  renderStudentAssignmentsFiltered() { bridgeEvents.push({ type: 'render' }); },
  switchTab(tab) { bridgeEvents.push({ type: 'tab', tab }); },
  addEventListener() {}, dispatchEvent() {}, showToast() {}, showApp() {}, hideAuth() {},
  setupNavigationByRole() {}, updateUserUI() {},
};
const context = {
  window, document: mockDocument, navigator: window.navigator, localStorage, sessionStorage: localStorage,
  SupabaseDB: db, currentUser: initialUser, currentClassIdForUser: 'C12', assignmentsData: dataRows,
  console: { warn() {} }, Map, Set, Array, Object, Promise, String, Number, RegExp, Math, Date, JSON,
  URL, URLSearchParams, AbortController,
  CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
  MutationObserver: class { observe() {} disconnect() {} },
  crypto: { randomUUID: () => 'tab-regression' },
  setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
};
vm.createContext(context);
vm.runInContext(runtime, context, { filename: '61-student-multiclass-runtime.js' });
assert.equal(window.__hvMultiClassStudentSyncActive, true);
window.hvGetActiveClassId = () => window.hvActiveClassFilter === 'ALL' ? window.currentClassIdForUser : window.hvActiveClassFilter;

bridgeEvents.length = 0;
window.hvSetStudentClassFilter('C11');
assert.deepEqual(bridgeEvents[0].args, ['C11', 'loaded', [dataRows[1]], ''], 'class filter must hand off the target class slice before render');
assert.equal(bridgeEvents[1].type, 'render');

bridgeEvents.length = 0;
window.hvStudentOpenClass('C12');
assert.deepEqual(bridgeEvents[0].args, ['C12', 'loaded', [dataRows[0]], ''], 'open-class must set selected class and rows before changing tab');
assert.equal(bridgeEvents[1].type, 'tab');
assert.equal(bridgeEvents[1].tab, 'assignments');

// The throttled branch still marks the currently selected class as loaded before rendering.
await window.hvRefreshStudentAssignmentsFromCloud(true);
bridgeEvents.length = 0;
await window.hvRefreshStudentAssignmentsFromCloud(false);
assert.equal(bridgeEvents[0].args[0], 'C12');
assert.equal(bridgeEvents[0].args[1], 'loaded');
assert.equal(bridgeEvents[1].type, 'render');

// Both success and failure paths publish state before the final render.
db.syncFromCloud = async () => ({ ok: true });
bridgeEvents.length = 0;
await window.hvRefreshStudentAssignmentsFromCloud(true);
assert.equal(bridgeEvents.at(-2).args[1], 'loaded');
assert.equal(bridgeEvents.at(-1).type, 'render');
db.syncFromCloud = async () => { throw new Error('offline-test'); };
bridgeEvents.length = 0;
await window.hvRefreshStudentAssignmentsFromCloud(true);
assert.equal(bridgeEvents.at(-2).args[1], 'error');
assert.equal(bridgeEvents.at(-1).type, 'render');

// Duplicate-name claim model mirrors the SQL contract for the two-user regression scenario.
const normalizeName = (v) => String(v || '').trim().replace(/\s+/g, ' ').toLowerCase();
function simulateJoin(uid, fullName, students, memberships, classId = 'CLASS-X') {
  const existingMembership = memberships.find((m) => m.user_id === uid && m.class_id === classId);
  if (existingMembership && students.some((s) => s.id === existingMembership.student_id && s.class_id === classId && (!s.user_id || s.user_id === uid))) {
    return existingMembership.student_id;
  }
  const own = students.find((s) => s.class_id === classId && s.user_id === uid);
  if (own) return own.id;
  const unclaimed = students.filter((s) => s.class_id === classId && s.user_id == null && normalizeName(s.name) === normalizeName(fullName));
  let student;
  if (unclaimed.length === 1) {
    student = unclaimed[0];
    student.user_id = uid;
  } else {
    student = {
      id: `HSM_${uid.replaceAll('-', '')}_${createHash('md5').update(classId).digest('hex')}`,
      name: fullName, class_id: classId, user_id: uid,
    };
    students.push(student);
  }
  memberships.push({ user_id: uid, class_id: classId, student_id: student.id, status: 'active' });
  return student.id;
}
const students = [];
const memberships = [];
const authAccounts = [
  { uid: 'AUTH-A', student_username: 'minhanh_a' },
  { uid: 'AUTH-B', student_username: 'minhanh_b' },
];
assert.notEqual(authAccounts[0].student_username, authAccounts[1].student_username);
const studentA = simulateJoin(authAccounts[0].uid, 'Nguyễn Minh Anh', students, memberships);
const studentB = simulateJoin(authAccounts[1].uid, 'Nguyễn Minh Anh', students, memberships);
assert.notEqual(studentA, studentB, 'two distinct Auth accounts with the same full name receive distinct student IDs');
assert.equal(students.length, 2);
assert.deepEqual(students.map((s) => s.name), ['Nguyễn Minh Anh', 'Nguyễn Minh Anh'], 'students.name remains the full display name');
assert.deepEqual(students.map((s) => s.user_id), ['AUTH-A', 'AUTH-B']);
assert.equal(memberships[0].student_id, studentA);
assert.equal(memberships[1].student_id, studentB);

// One unowned match is claimable; ambiguous unowned matches must not be guessed.
const singleUnowned = [{ id: 'LEGACY-1', name: 'Trần Minh Khang', class_id: 'CLASS-X', user_id: null }];
assert.equal(simulateJoin('AUTH-C', 'Trần Minh Khang', singleUnowned, []), 'LEGACY-1');
assert.equal(singleUnowned[0].user_id, 'AUTH-C');
const ambiguousUnowned = [
  { id: 'LEGACY-2A', name: 'Lê Gia Hân', class_id: 'CLASS-X', user_id: null },
  { id: 'LEGACY-2B', name: 'Lê Gia Hân', class_id: 'CLASS-X', user_id: null },
];
const ambiguousResult = simulateJoin('AUTH-D', 'Lê Gia Hân', ambiguousUnowned, []);
assert.notEqual(ambiguousResult, 'LEGACY-2A');
assert.notEqual(ambiguousResult, 'LEGACY-2B');
assert.equal(ambiguousUnowned.filter((s) => s.user_id === 'AUTH-D').length, 1);

// SQL invariants: only unowned rows are name-matched; zero/many matches create a private HSM row.
assert.match(sql, /DROP FUNCTION IF EXISTS public\.hv_student_join_class\(text, text\)/);
assert.match(sql, /WHERE s\.class_id = v_class\.id\s+AND s\.user_id IS NULL\s+AND lower\(regexp_replace/);
assert.match(sql, /IF v_count = 1 THEN/);
assert.match(sql, /'HSM_' \|\| replace\(v_uid::text, '-', ''\) \|\| '_' \|\| md5\(v_class\.id\)/);
assert.doesNotMatch(sql, /Hồ sơ học sinh đã được tài khoản khác nhận/);
assert.match(sql, /VALUES\(v_student_id, v_name, v_class\.id, v_uid, v_email\)/);
assert.match(sql, /student_username text/);
assert.match(sql, /NOTIFY pgrst, 'reload schema';/);
assert.match(roster, /@'\+escapeHtml\(knownUsername\)/);
assert.match(roster, /'#'\+escapeHtml\(String\(s\.id\)\.slice\(-4\)\)/);
assert.match(roster, /hv_teacher_class_roster/);

console.log('PASS: class-filter/open-class/throttled/success/error cloud-state handoff; distinct student IDs for identical full names; teacher duplicate-name aliases; SQL patch invariants.');
