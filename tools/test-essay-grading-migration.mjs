import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const migration = read('supabase/migrations/20261215060000_thcs_thpt_essay_keyboard_grading.sql');
const gradeEngine = read('supabase/migrations/20261213190000_exam_engine_server_grading.sql');

// Old public RPC contracts are not redefined by the additive 6.2.5.43 migration.
for (const fn of ['hv_grade_and_submit', 'hv_teacher_grade_exam_essay', 'hv_student_get_exam_result']) {
  assert.doesNotMatch(migration, new RegExp('CREATE\\s+OR\\s+REPLACE\\s+FUNCTION\\s+public\\.' + fn + '\\b', 'i'), fn + ' signature remains untouched');
  assert.match(gradeEngine, new RegExp('CREATE\\s+OR\\s+REPLACE\\s+FUNCTION\\s+public\\.' + fn + '\\s*\\(', 'i'), fn + ' exists in the original grading migration');
}
assert.match(gradeEngine, /hv_grade_and_submit\(p_token uuid, p_payload jsonb\)/);
assert.match(gradeEngine, /hv_teacher_grade_exam_essay\(\s*p_submission_id text, p_score numeric, p_comment text DEFAULT ''/);
assert.match(gradeEngine, /hv_student_get_exam_result\(p_token uuid, p_submission_id text\)/);
assert.match(gradeEngine, /p_payload - 'student_id' - 'student_name' - 'class_id'/, 'existing submit RPC stores all other p_payload fields, including essayAttachments');

// New teacher/student APIs and per-question grade storage.
assert.match(migration, /CREATE TABLE IF NOT EXISTS private\.hv_submission_essay_item_grades/);
assert.match(migration, /CREATE OR REPLACE FUNCTION public\.hv_teacher_get_exam_essay_detail\(p_submission_id text\)/);
assert.match(migration, /CREATE OR REPLACE FUNCTION public\.hv_teacher_grade_exam_essay_items\(p_submission_id text, p_scores jsonb\)/);
assert.match(migration, /CREATE OR REPLACE FUNCTION public\.hv_student_get_exam_essay_detail\(p_token uuid, p_submission_id text\)/);
assert.match(migration, /'essayAttachments'/);
assert.match(migration, /'objective_visible',true/);
assert.match(migration, /'objective_earned'/);
assert.match(migration, /'objective_max'/);
assert.match(migration, /teacher_comment/);
assert.match(migration, /status='GRADED'/);
assert.match(migration, /'PENDING_ESSAY'/);

// Numeric validation and role/class scope are mandatory on every teacher operation.
assert.match(migration, /v_score < 0 OR v_score > v_points/);
assert.ok((migration.match(/public\.hv_my_role\(\) NOT IN \('teacher','superadmin'\)/g) || []).length >= 2);
assert.ok((migration.match(/public\.hv_class_owned_by_me\(v_sub\.class_id\)/g) || []).length >= 2);
assert.match(migration, /FOR UPDATE/);

// Only authenticated students can write into their own Storage folder; teacher reads are class scoped.
assert.match(migration, /CREATE POLICY "Physics Hub students upload own essay images" ON storage\.objects/);
assert.match(migration, /CREATE POLICY "Physics Hub read own or assigned essay images" ON storage\.objects/);
assert.match(migration, /bucket_id='assessment-files'/);
assert.match(migration, /storage\.foldername\(name\)\)\[1\]='student-essays'/);
assert.match(migration, /p\.student_id::text=\(storage\.foldername\(name\)\)\[3\]/);
assert.match(migration, /GRANT EXECUTE ON FUNCTION public\.hv_student_get_exam_essay_detail\(uuid,text\) TO anon, authenticated/);
assert.match(migration, /COMMIT;/);
console.log('PASS: essay grading migration is additive, preserves all three legacy RPC signatures, secures per-item grading and Storage, and exposes provisional objective score.');
