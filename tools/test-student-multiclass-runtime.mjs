import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const source = read('js/features/61-student-multiclass-runtime.js');
const queue = read('js/features/49-exam-submit-queue.js');
const submit = read('js/pages/11-student-submit.js');
const html = read('index.html');
const sql = read('supabase/migrations/20261217120000_student_multiclass_accounts.sql');

const storageMap = new Map();
const storage = {
  get length() { return storageMap.size; },
  key(i) { return [...storageMap.keys()][i] ?? null; },
  getItem(k) { return storageMap.has(k) ? storageMap.get(k) : null; },
  setItem(k, v) { storageMap.set(String(k), String(v)); },
  removeItem(k) { storageMap.delete(k); },
  clear() { storageMap.clear(); },
};
const document = {
  hidden: false, visibilityState: 'visible', body: { classList: { contains: () => false } },
  addEventListener() {}, querySelectorAll() { return []; }, getElementById() { return null; },
  createElement() { return { style: {}, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, removeAttribute() {} }; },
};
let rpcCount = 0;
const rpcResult = {
  hv_student_list_my_classes: [
    { class_id: 'C12', class_name: '12A1', class_code: 'LOP12-LI-K7A2', grade: 12, subject: 'Vật lí', teacher_name: 'GV An', student_id: 'HS12', status: 'active', pending_count: 2, assignment_count: 5 },
    { class_id: 'C11', class_name: '11A2', class_code: 'LOP11-SU-P3B8', grade: 11, subject: 'Lịch sử', teacher_name: 'GV Bình', student_id: 'HS11', status: 'active', pending_count: 1, assignment_count: 3 },
  ],
};
const db = {
  online: true,
  client: {
    async rpc(name, args) {
      rpcCount++;
      await Promise.resolve();
      return { data: rpcResult[name] ?? { ok: true }, error: null };
    },
    auth: {},
  },
  startRealtime() { return true; }, stopRealtime() {}, syncFromCloud: async () => ({ ok: true }),
};
const window = {
  document, navigator: { onLine: true }, localStorage: storage, sessionStorage: storage,
  SupabaseDB: db, currentUser: { authId: 'AUTH-X', role: 'student', name: 'Test Student', classId: null, studentId: null },
  addEventListener() {}, dispatchEvent() {}, showToast() {}, showApp() {}, hideAuth() {},
  setupNavigationByRole() {}, updateUserUI() {}, switchTab() {},
};
const context = {
  window, document, navigator: window.navigator, localStorage: storage, sessionStorage: storage,
  SupabaseDB: db, currentUser: window.currentUser, currentClassIdForUser: null,
  console, Map, Set, Array, Object, Promise, String, Number, RegExp, Math, Date, JSON,
  URL, URLSearchParams, AbortController, CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
  MutationObserver: class { observe() {} disconnect() {} },
  crypto: { randomUUID: () => 'tab-test' },
  setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
};
vm.createContext(context);
vm.runInContext(source, context, { filename: '61-student-multiclass-runtime.js' });

assert.equal(window.hvNormalizeClassCode('  lop 12 – Vật lí – k7a2  '), 'LOP12-VATLI-K7A2');
assert.match(window.hvGenerateClassCode('Lớp 12A1', 'LI'), /^LOP12-LI-[A-Z0-9]{4}$/);
const first = window.hvRpcDeduplicated('hv_student_list_my_classes', {});
const second = window.hvRpcDeduplicated('hv_student_list_my_classes', {});
assert.equal(first, second, 'identical in-flight RPCs share the same Promise');
const memberships = await window.hvStudentListMyClasses(true);
assert.equal(memberships.length, 2, 'one Auth account can receive multiple active class memberships');
assert.deepEqual([...window.currentUser.classIds], ['C12', 'C11']);
assert.equal(rpcCount, 1, 'membership list must use one deduplicated RPC call');

assert.match(source, /BroadcastChannel\('hv_physics_hub_sync'\)/);
assert.match(source, /hv_mc_leader_/);
assert.match(source, /Date\.now\(\) - lastAssignmentRefreshAt < 20000/);
assert.match(source, /hv_pending_join_class/);
assert.match(source, /hv_pending_exam_id/);
assert.match(source, /hvStudentOpenClass/);
assert.match(queue, /var studentId = authId\s*\?[\s\S]*?membership && \(membership\.student_id \|\| membership\.studentId\)/);
assert.match(submit, /hv_student_save_submission_membership/);
assert.match(submit, /hv_grade_and_submit_membership/);
assert.match(html, /id="hvDeepLinkPreflight"/);
assert.ok(html.indexOf('id="hvDeepLinkPreflight"') < html.indexOf('js/core/01-boot.js'), 'deep-link targets must be stored before router/bootstrap modules execute');
for (const name of ['class_memberships', 'hv_student_join_class', 'hv_student_list_my_classes', 'hv_student_leave_class', 'hv_grade_and_submit_membership', 'hv_student_save_submission_membership']) {
  assert.ok(sql.includes(name), 'SQL migration includes ' + name);
}
assert.match(sql, /SECURITY DEFINER/);
assert.match(sql, /auth\.uid\(\)/);
assert.match(sql, /UNIQUE\(auth_id, class_id\)/);
assert.match(sql, /DROP INDEX IF EXISTS public\.students_user_id_unique_62519/);
assert.match(sql, /Reuse the durable membership mapping first[\s\S]*?cm\.auth_id=v_uid AND cm\.class_id=v_class\.id FOR UPDATE/);
assert.match(sql, /UPDATE public\.students SET user_id=COALESCE\(user_id,v_uid\)/);
assert.doesNotMatch(sql, /GRANT SELECT ON public\.assignments TO authenticated/,
  'student feed must not grant direct access to answer-bearing assignments');
console.log('PASS: multi-class runtime, class-code normalization, RPC single-flight, per-account identity, deep-link preflight, leader/cache guards and Supabase membership/grading SQL contracts.');
