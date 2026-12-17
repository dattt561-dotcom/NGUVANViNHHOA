import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../js/features/49-exam-submit-queue.js', import.meta.url), 'utf8');
const records = new Map();
let rpcCalls = [];
let toasts = [];
let rpcMode = 'ok';
let workerSyncRegistered = false;

const fakeDb = {
  objectStoreNames: { contains: (name) => name === 'pending_by_account' },
  createObjectStore() {},
  close() {},
  transaction() {
    const tx = { oncomplete: null, onerror: null, onabort: null, objectStore: () => store };
    const finish = () => setTimeout(() => tx.oncomplete?.(), 0);
    const store = {
      put(value) { const request = {}; queueMicrotask(() => { records.set(value.queueKey || value.id, value); request.result = value.queueKey || value.id; request.onsuccess?.(); finish(); }); return request; },
      getAll() { const request = {}; queueMicrotask(() => { request.result = Array.from(records.values()); request.onsuccess?.(); finish(); }); return request; },
      delete(id) { const request = {}; queueMicrotask(() => { records.delete(id); request.result = undefined; request.onsuccess?.(); finish(); }); return request; },
    };
    return tx;
  },
};
const indexedDB = {
  open() {
    const request = {};
    queueMicrotask(() => { request.result = fakeDb; request.onsuccess?.(); });
    return request;
  },
};

const window = {
  indexedDB,
  navigator: {
    onLine: true,
    serviceWorker: { ready: Promise.resolve({ sync: { register: async () => { workerSyncRegistered = true; } } }), addEventListener() {} },
  },
  currentUser: null,
  submissionsData: [],
  SupabaseDB: {
    client: {
      async rpc(name, args) {
        rpcCalls.push({ name, args });
        if (rpcMode === 'error') return { data: null, error: { message: 'network timeout' } };
        return { data: { ok: true, submission_id: args.p_payload.id, status: 'GRADED', score_visible: true, score: 8.5, answers_visible: false, question_results: [] }, error: null };
      },
    },
    online: true,
  },
  addEventListener() {}, dispatchEvent() {},
  saveLocalData() {}, broadcastRT() {},
  renderMySubmissionsList() {}, renderStudentAssignmentsFiltered() {},
  showToast(message) { toasts.push(message); },
};
const document = { hidden: false, body: { classList: { contains() { return false; } } }, getElementById() { return null; }, addEventListener() {} };
class CustomEvent { constructor(type) { this.type = type; } }

vm.runInNewContext(source, { window, document, console, Promise, Date, String, Array, Object, Math, Set, Map, CustomEvent, indexedDB, setTimeout() { return 1; }, clearTimeout() {} });
await Promise.resolve(); // let the initial identity probe run while no learner is signed in

const unsafePayload = {
  id: 'SUB-OFFLINE-1', assignment_id: 'EXAM-1', class_id: '10A1', content: 'Bài làm', type: 'Bài kiểm tra',
  topic: 'Chương 1', attachments: [], mcqAnswers: { 0: 1 },
  essayAttachments: { essay_0: [{ name: 'work.jpg', type: 'image/jpeg', size: 24000, essayIndex: 0, dataUrl: 'data:image/jpeg;base64,' + 'A'.repeat(32000) }], essay_9: [{ name: 'bad.jpg', dataUrl: 'data:image/png;base64,NOPE' }] },
  answerKey: { 0: 0 }, correct_answers: { 0: 'A' }, p_token: 'must-not-persist', student_id: 'FORGED',
};
const safe = window.HVExamSubmitQueue.sanitizePayload(unsafePayload);
assert.deepEqual(Object.keys(safe).sort(), ['assignment_id', 'attachments', 'class_id', 'content', 'essayAttachments', 'id', 'idempotency_key', 'mcqAnswers', 'student_id', 'topic', 'type'].sort());
assert.equal(safe.answerKey, undefined, 'answer keys must never be persisted by the offline queue');
assert.equal(safe.p_token, undefined, 'session tokens must never be persisted by the offline queue');
assert.equal(safe.essayAttachments.essay_0[0].type, 'image/jpeg', 'compressed essay photo fallback is retained');
assert.equal(safe.essayAttachments.essay_9, undefined, 'unsafe image MIME payloads are rejected');
window.currentUser = { authId: 'AUTH-1', studentId: 'HS001', classId: '10A1', classMemberships: [{ class_id: '10A1', student_id: 'HS001', status: 'active' }], name: 'Nguyễn An', sessionToken: null };

await window.hvEnqueueExamSubmission(unsafePayload, { title: 'Kiểm tra chương 1' });
assert.equal(records.size, 1, 'offline submission is written durably to IndexedDB');
assert.equal(records.get('AUTH-1:SUB-OFFLINE-1').studentId, 'HS001');
assert.equal(records.get('AUTH-1:SUB-OFFLINE-1').payload.student_id, 'HS001', 'forged client student_id is replaced by the active membership roster id');
assert.equal(records.get('AUTH-1:SUB-OFFLINE-1').payload.answerKey, undefined);
assert.equal(records.get('AUTH-1:SUB-OFFLINE-1').payload.essayAttachments.essay_0[0].dataUrl.length, 32023, 'essay image remains durable in IndexedDB queue');
await new Promise((resolve) => setTimeout(resolve, 0));
assert.ok(workerSyncRegistered, 'Background Sync is registered when supported');

// Simulate localStorage cleanup while the durable IndexedDB queue survives.
window.submissionsData.length = 0;
rpcMode = 'error';
let failed = await window.hvFlushExamSubmissionQueue();
assert.equal(failed.flushed, 0);
assert.equal(records.size, 1, 'failed server sync keeps the record for retry');
assert.equal(records.get('AUTH-1:SUB-OFFLINE-1').attempts, 1);

rpcMode = 'ok';
let synced = await window.hvFlushExamSubmissionQueue();
assert.equal(synced.flushed, 1);
assert.equal(records.size, 0, 'server-confirmed submission is removed from IndexedDB');
assert.equal(rpcCalls[0].name, 'hv_grade_and_submit_membership');
assert.equal(rpcCalls[0].args.p_payload.id, 'SUB-OFFLINE-1', 'retries keep the exact idempotent submission id');
assert.equal(window.submissionsData[0].status, 'GRADED');
assert.equal(window.submissionsData[0].score, 8.5);
assert.equal(window.submissionsData[0].pendingSync, false);
assert.equal(window.submissionsData[0].studentName, 'Nguyễn An', 'confirmed queue rows can be rehydrated after localStorage loss');
assert.equal(window.submissionsData[0].assignmentId, 'EXAM-1');
assert.equal(window.submissionsData[0].essayAttachments.essay_0[0].offlineFallback, true, 'essay photo is restored with a local submission receipt');

const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
assert.match(sw, /e\.tag === 'hv-exam-submissions'[\s\S]*?flush-exam-submissions/, 'Background Sync delegates queue flush to an authenticated active page.');
assert.doesNotMatch(sw, /fetch\([^)]*hv_grade_and_submit/i, 'Service Worker must never replay authenticated grading RPCs itself.');
console.log('PASS: durable offline exam queue, answer-key/token exclusion, idempotent server retry, local rehydration and credential-free Background Sync relay.');
