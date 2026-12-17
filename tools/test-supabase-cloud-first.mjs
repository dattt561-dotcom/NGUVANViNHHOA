import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const core = fs.readFileSync(path.join(here, '../js/core/03-supabase.js'), 'utf8');
const migrationPath = path.join(here, '../supabase/migrations/202612130001_cloud_assignments_and_student_claim.sql');
const aclMigrationPath = path.join(here, '../supabase/migrations/202612130002_assignments_acl_hardening.sql');
const hasSqlFixtures = fs.existsSync(migrationPath) && fs.existsSync(aclMigrationPath);
const migration = hasSqlFixtures ? fs.readFileSync(migrationPath, 'utf8') : '';
const aclMigration = hasSqlFixtures ? fs.readFileSync(aclMigrationPath, 'utf8') : '';
const page = fs.readFileSync(path.join(here, '../js/pages/12-teacher-assignments.js'), 'utf8');
const authPage = fs.readFileSync(path.join(here, '../js/core/04-ai-auth.js'), 'utf8');

const toasts = [];
let localWrites = 0;
const sandbox = {
  navigator: { onLine: true },
  console,
  showToast: (message, type) => toasts.push({ message, type }),
  showCloudStatus: () => {},
  SoundEngine: { play() {} },
  safeGetItem: () => '',
  safeSetItem: () => {},
  currentUser: { teacherCode: 'GV01' },
  setTimeout,
  clearTimeout,
  hvIdle: (fn) => fn(),
  saveLocalData: () => { localWrites++; },
  saveDiscussionToStorage() {},
  saveChatToStorage() {},
};
const start = core.indexOf('const SupabaseDB = ');
const end = core.indexOf('\n};\n\n/*', start);
assert.ok(start >= 0 && end > start, 'SupabaseDB object must be discoverable for isolated unit testing');
const literal = core.slice(start + 'const SupabaseDB = '.length, end + 2);
const db = vm.runInNewContext('(' + literal + ')', sandbox);

let mode = 'ok';
let lastTable = '';
let lastFilter = null;
const fakeClient = {
  from(table) {
    lastTable = table;
    return {
      upsert(rows) {
        return { select: async () => mode === 'error'
          ? { data: null, error: { message: 'RLS upsert denied', code: '42501' } }
          : mode === 'short'
            ? { data: [], error: null }
            : { data: rows.map((r) => ({ id: r.id })), error: null } };
      },
      insert(rows) {
        return { select: async () => mode === 'error'
          ? { data: null, error: { message: 'RLS insert denied', code: '42501' } }
          : { data: rows.map((r) => ({ id: r.id || 'new-id' })), error: null } };
      },
      update(values) {
        const builder = {
          eq(key, value) { lastFilter = { key, value }; return builder; },
          select: async () => mode === 'zero'
            ? { data: [], error: null }
            : mode === 'error'
              ? { data: null, error: { message: 'RLS update denied', code: '42501' } }
              : { data: [{ id: lastFilter && lastFilter.value }], error: null },
        };
        return builder;
      },
      select() {
        const builder = {
          eq(key, value) { lastFilter = { key, value }; return builder; },
          order: async () => mode === 'select-error'
            ? { data: null, error: { message: 'permission denied on view', code: '42501' } }
            : { data: [{ id: 'ASG1', class_id: lastFilter.value, title: 'Cloud assignment', questions: [], exam_config: {}, data: {} }], error: null },
        };
        return builder;
      },
    };
  },
};
db.client = fakeClient;
db.online = true;

// Upsert must throw the precise cloud error and reject "success with zero returned rows".
mode = 'error';
await assert.rejects(() => db.upsert('assignments', { id: 'ASG1' }), (e) => e && e.message === 'RLS upsert denied');
mode = 'short';
await assert.rejects(() => db.upsert('assignments', { id: 'ASG1' }), /không xác nhận đủ số dòng/i);

// INSERT errors propagate. UPDATE checks returned rows and rejects a zero-row result.
mode = 'error';
await assert.rejects(() => db.insert('students', { id: 'HS_IMPORT_abc' }), (e) => e && e.message === 'RLS insert denied');
await assert.rejects(() => db.update('profiles', { full_name: 'Test' }, { id: 'user-1' }), (e) => e && e.message === 'RLS update denied');
mode = 'zero';
await assert.rejects(() => db.update('profiles', { full_name: 'Test' }, { id: 'user-1' }), /không cập nhật dòng nào/i);
mode = 'ok';
const updated = await db.update('profiles', { full_name: 'Test' }, { id: 'user-1' });
assert.equal(updated.length, 1);

// Student assignment reads must hit only the sanitized cloud view, apply a class filter,
// and propagate SELECT failures without returning a local cache.
const cloudRows = await db.loadStudentAssignments('C_12B');
assert.equal(lastTable, 'hv_student_assignments_625');
assert.deepEqual(lastFilter, { key: 'class_id', value: 'C_12B' });
assert.equal(cloudRows[0].id, 'ASG1');
mode = 'select-error';
await assert.rejects(() => db.loadStudentAssignments('C_12B'), (e) => e && e.message === 'permission denied on view');

// commit is the UI boundary: it reports error.message and returns false, not success.
mode = 'error';
const commitOk = await db.commit(() => db.upsert('assignments', { id: 'ASG2' }));
assert.equal(commitOk, false);
assert.ok(toasts.some((t) => t.type === 'error' && /RLS upsert denied/.test(t.message)));
assert.equal(localWrites, 0, 'failed cloud writes must not trigger any local persistence');

// Structured payload contains the exact new columns.
const mapped = db.row.assignments({
  id: 'ASG1', title: 'Exam', type: 'MIXED', classId: 'C_12B',
  questions: [{ type: 'MCQ', text: 'Question', options: ['A', 'B'] }],
  examConfig: { timeLimit: 45, allowLate: false, sourceImages: [{ id: 'src1_rId1', parserImageId: 'src1_rId1', bucket: 'assessment-files', path: 'C_12B/ASG1/source.png' }, { id: 'eq-wmf', parserImageId: 'eq-wmf', name: 'equation.wmf', type: 'image/wmf', mathLatex: '\\overrightarrow{n}' }] },
  sourceImageRefs: { src1_rId1: 'C_12B/ASG1/source.png' },
});
assert.equal(mapped.assignment_type, 'MIXED');
assert.equal(mapped.questions.length, 1);
assert.equal(mapped.exam_config.timeLimit, 45);
assert.equal(mapped.exam_config.sourceImages[0].id, 'src1_rId1', 'assignment row mapper must persist inline source image metadata in exam_config');
assert.equal(mapped.exam_config.sourceImages[1].mathLatex, '\\overrightarrow{n}', 'assignment row mapper must keep MathType LaTeX even when the source asset is WMF and has no browser URL');
assert.equal(mapped.exam_config.sourceImageRefs.src1_rId1, 'C_12B/ASG1/source.png');

// Static safety assertions for the SQL and student UI states.
if (hasSqlFixtures) {
  assert.match(migration, /CREATE POLICY assignments_teacher_update_62519[\s\S]*?USING[\s\S]*?WITH CHECK/i);
  assert.match(migration, /security_invoker\s*=\s*true/i);
  assert.match(migration, /GRANT SELECT ON public\.hv_student_assignments_625 TO authenticated/i);
  assert.match(aclMigration, /REVOKE ALL PRIVILEGES ON TABLE public\.assignments FROM PUBLIC, anon, authenticated/i);
  assert.match(aclMigration, /GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public\.assignments TO authenticated/i);
  assert.match(aclMigration, /REVOKE ALL PRIVILEGES ON TABLE public\.hv_student_assignments_625 FROM PUBLIC, anon, authenticated/i);
  assert.match(aclMigration, /GRANT SELECT ON TABLE public\.hv_student_assignments_625 TO authenticated/i);
  assert.match(aclMigration, /ALTER VIEW public\.hv_student_assignments_625 SET \(security_invoker = true\)/i);
  assert.match(migration, /CREATE OR REPLACE FUNCTION public\.claim_student_account/i);
  assert.match(migration, /REVOKE ALL ON FUNCTION public\.claim_student_account\(text, text, text\) FROM PUBLIC, anon/i);
  assert.match(migration, /s\.user_id IS NOT NULL[\s\S]*?profiles AS p/i);
}
assert.match(core, /window\.SupabaseDB\s*=\s*SupabaseDB/);
assert.match(core, /window\.assignmentsData=assignmentsData/);
assert.match(core, /window\.submissionsData=submissionsData/);
assert.match(core, /window\.supabase[\s\S]*?createClient/);
assert.match(page, /loadStudentAssignments\(classId\)/);
assert.match(page, /examConfig:\{timeLimit:[\s\S]*sourceImages:sourceImages[\s\S]*sourceImageRefs:sourceImageRefs/);
assert.match(page, /mcqImageText[\s\S]*sharedContext[\s\S]*shared_context/);
assert.match(page, /savedInline[\s\S]*sourceImageRefs[\s\S]*existingSourceImages/);
assert.match(page, /hvAssignmentReplaceMathImageTokens\(hvExamBuildAssignmentQuestions\(\),mathLatexById\)/);
assert.match(page, /sourceImagesById[\s\S]*mathLatex:mathLatex/);
assert.match(page, /Không tải được bài tập trên Cloud/);
assert.match(page, /Đang tải bài tập từ Supabase/);
assert.match(page, /hv_assignment_draft_/ , 'teacher drafts are stored only under an auth-scoped localStorage key');
assert.match(authPage, /SupabaseDB\.update\('profiles'/);
assert.doesNotMatch(authPage, /\.from\(['"]profiles['"]\)\.update\(/);

console.log('PASS Supabase cloud-first tests: write errors; no-row UPDATE; insert/upsert propagation; direct safe-view SELECT + class filter; SELECT error propagation; detailed Toast; assignment payload columns; lexical/window bridges; learner loading/error states.' + (hasSqlFixtures ? ' SQL/RLS/view/RPC guards.' : ' SQL migration fixture checks skipped (fixtures are not part of this frontend patch).'));
