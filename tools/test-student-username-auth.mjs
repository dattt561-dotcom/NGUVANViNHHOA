import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const index=read('index.html');
const auth=read('js/features/61-student-multiclass-runtime.js');
const authUi=read('js/core/04-ai-auth.js');
const assignments=read('js/pages/12-teacher-assignments.js');
const supabase=read('js/core/03-supabase.js');
const migration=read('supabase/migrations/20261217180000_student_username_auth_flow.sql');

// Student sign-in has only username + password and uses browser credential storage.
assert.match(index,/<input[^>]+id="loginEmail"[^>]+autocomplete="username"/);
assert.match(index,/<input[^>]+type="password"[^>]+id="loginPassword"[^>]+autocomplete="current-password"/);
assert.match(index,/Đăng nhập học sinh/);
assert.match(index,/email cũ/);
assert.match(auth,/student_username\)\s*\|\|\s*\(authUser\.user_metadata/);
assert.match(auth,/signInWithPassword\(\{ email: email, password: password \}\)/);
assert.match(auth,/normalizeStudentUsername\(key\) \|\| key\.trim\(\)/,'login canonicalizes accents and whitespace exactly like signup');
assert.match(auth,/lastStudentUsername/);
assert.doesNotMatch(auth,/localStorage\.setItem\([^\n]*(?:password|passwd|pwd)/i);
assert.match(supabase,/persistSession\s*:\s*true/);

// Registration asks for username, password and display name; phone is optional.
assert.match(index,/id="regStudentUsername" required minlength="4"/);
assert.match(index,/id="regStudentPassword" required minlength="6"/);
assert.match(index,/id="regStudentName" required/);
assert.match(index,/id="regStudentPhone"/);
assert.match(auth,/hs\.'\s*\+\s*slug\s*\+\s*'@student\.physicshub\.local'/);
assert.match(auth,/full_name:\s*name,\s*role:\s*'student',\s*student_username:\s*username/);
assert.match(auth,/Tên tài khoản này đã có người dùng, hãy chọn tên khác \(ví dụ thêm số phía sau\)\./);
assert.match(auth,/existing\.match === 'student_username'/,'username preflight must not mistake a phone-number match for a taken username');
assert.match(authUi,/window\.__hvRegisterRole='student'/);

// Login lookup is ordered email -> exact username -> phone >= 8 digits; full_name is absent.
const lookup=migration.slice(migration.indexOf('CREATE OR REPLACE FUNCTION public.hv_student_lookup_login_email'),migration.indexOf('$function$;',migration.indexOf('CREATE OR REPLACE FUNCTION public.hv_student_lookup_login_email'))+11);
assert.ok(lookup.indexOf("position('@' IN v_key)")<lookup.indexOf('student_username'));
assert.ok(lookup.indexOf('= v_username')<lookup.indexOf('v_digits :='));
assert.match(lookup,/length\(v_digits\)\s*>=\s*8/);
assert.doesNotMatch(lookup,/full_name|hv_student_resolve_login_email/i);
assert.match(migration,/DROP FUNCTION IF EXISTS public\.hv_student_join_class\(text, text\);/);
assert.match(migration,/student_username_canonical_uq/);
assert.ok(migration.includes("WHERE student_username ~ '^[a-z0-9]{4,40}$';"),'new canonical index only covers normalized usernames while legacy values remain migration-safe');
assert.match(migration,/Tên tài khoản này đã có người dùng, hãy chọn tên khác \(ví dụ thêm số phía sau\)\./,'database race protection uses the same duplicate-username message');
assert.match(migration,/DROP INDEX IF EXISTS public\.profiles_student_phone_uq/);

// Multi-class membership and assignment-state handoff remain wired after joining.
assert.match(assignments,/window\.hvSetStudentAssignmentCloudState\s*=\s*function/);
assert.match(assignments,/from\('class_memberships'\)/);
assert.match(assignments,/Em chưa tham gia lớp nào — vào mục Các lớp để nhập mã lớp/);
assert.match(assignments,/if\(!window\.__hvMultiClassStudentSyncActive && \(hvStudentAssignmentCloudClassId!==classId/);
assert.match(auth,/window\.hvSetStudentAssignmentCloudState\(String\(row\.class_id\), 'loading'/);
assert.match(auth,/window\.hvSetStudentClassFilter = function/);
assert.match(auth,/window\.__hvMultiClassStudentSyncActive = true/);
assert.match(auth,/window\.switchTab && window\.switchTab\('assignments'\)/);
assert.match(auth,/window\.hvRefreshStudentAssignmentsFromCloud\(true\)/);
assert.match(auth,/classMemberships/);

console.log('PASS: username-only student auth, unique canonical username, no full-name login fallback, multi-class join and assignment-state handoff.');
