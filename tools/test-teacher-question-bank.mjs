import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'js/features/53-teacher-question-bank.js'), 'utf8');
const migration = fs.readFileSync(path.join(root, 'supabase/migrations/20261214100000_teacher_question_bank.sql'), 'utf8');

function boot() {
  const document = {
    addEventListener() {},
    getElementById() { return null; },
    querySelector() { return null; },
    createElement() { return { setAttribute() {}, addEventListener() {}, querySelector() { return null; } }; },
    body: { appendChild() {} }
  };
  const window = {
    currentUser: { role: 'teacher' },
    navigator: { onLine: true },
    crypto: null,
    addEventListener() {},
    setTimeout(fn) { fn(); },
    isTeacherRole() { return true; },
    showToast() {}
  };
  const mcqList = [
    { text: 'Câu MCQ', options: ['A', 'B', 'C', 'D'], correct: 2, points: 1.5, hvMatrixTopic: 'Cơ học', hvCognitiveLevel: 'VD', parserSeq: 2, answerKey: 'secret', dataUrl: 'data:secret' }
  ];
  const tfList = [
    { text: 'Mệnh đề a', parentText: 'Nhóm 1', parserCardKey: 'tf-1', parserSeq: 3, statementLabel: 'a', correct: true, hvMatrixTopic: 'Điện học', hvCognitiveLevel: 'TH' },
    { text: 'Mệnh đề b', parentText: 'Nhóm 1', parserCardKey: 'tf-1', parserSeq: 3, statementLabel: 'b', correct: false, hvMatrixTopic: 'Điện học', hvCognitiveLevel: 'TH' }
  ];
  const hvShortAnswerList = [
    { text: 'Câu trả lời ngắn', correctAnswer: '9,8', points: 2, hvMatrixTopic: 'Dao động', hvCognitiveLevel: 'NB' }
  ];
  window.mcqList = mcqList;
  window.tfList = tfList;
  window.hvShortAnswerList = hvShortAnswerList;
  const context = { window, document, mcqList, tfList, hvShortAnswerList, console, Map, Set, Math, Number, Array, Object, String, JSON, Date, Promise, TextEncoder, Uint8Array, Intl, setTimeout() {}, clearTimeout() {} };
  vm.createContext(context);
  vm.runInContext(source, context, { filename: '53-teacher-question-bank.js' });
  return { window, context, mcqList, tfList, hvShortAnswerList };
}

test('cloud bank exports a safe sanitizer and captures MCQ, grouped TF and short-answer rows', () => {
  const { window } = boot();
  const core = window.HVTeacherQuestionBankCore;
  assert.ok(core);
  const rows = core.currentQuestionRows();
  assert.equal(rows.length, 3);
  assert.deepEqual(Array.from(rows, x => x.question_type), ['mcq', 'tf', 'short']);
  assert.equal(rows[0].topic, 'Cơ học');
  assert.equal(rows[0].cognitive_level, 'VD');
  assert.equal(rows[1].question_payload.items.length, 2, 'true/false statements remain atomic as one group');
  assert.equal(rows[2].question_payload.question.correctAnswer, '9,8');
  assert.equal(JSON.stringify(rows).includes('data:secret'), false);
  assert.equal(JSON.stringify(rows).includes('answerKey'), false);
});

test('normalizes cognitive levels and stable serialization independent of object key order', () => {
  const core = boot().window.HVTeacherQuestionBankCore;
  assert.equal(core.normalizeLevel('vdc'), 'VDC');
  assert.equal(core.normalizeLevel('invalid'), 'TH');
  assert.equal(core.stableJson({ z: 1, a: { y: 2, b: 3 } }), core.stableJson({ a: { b: 3, y: 2 }, z: 1 }));
  assert.equal(core.fallbackHash('hello'), core.fallbackHash('hello'));
});

test('insert adds complete question groups to the editor and assigns unique group IDs/sequences', () => {
  const { window } = boot();
  const bank = window.HVTeacherQuestionBank;
  const insertedMcq = bank.insert({ id: '1', question_type: 'mcq', topic: 'Nhiệt học', cognitive_level: 'VD', question_payload: { kind: 'mcq', question: { text: 'MCQ cloud', options: ['A', 'B'], correct: 1 } } });
  assert.equal(insertedMcq, 1);
  assert.equal(window.mcqList.length, 2);
  assert.equal(window.mcqList[1].hvMatrixTopic, 'Nhiệt học');
  assert.equal(window.mcqList[1].parserSeq, 3);

  const insertedTf = bank.insert({ id: '2', question_type: 'tf', topic: 'Quang học', cognitive_level: 'TH', question_payload: { kind: 'tf', items: [{ text: 'a', correct: true }, { text: 'b', correct: false }] } });
  assert.equal(insertedTf, 2);
  assert.equal(window.tfList.length, 4);
  assert.equal(window.tfList[2].parserSeq, window.tfList[3].parserSeq);
  assert.equal(window.tfList[2].parserCardKey, window.tfList[3].parserCardKey);

  const insertedShort = bank.insert({ id: '3', question_type: 'short', topic: 'Sóng', cognitive_level: 'NB', question_payload: { kind: 'short', question: { text: 'Short cloud', correctAnswer: '2' } } });
  assert.equal(insertedShort, 1);
  assert.equal(window.hvShortAnswerList.length, 2);
});


test('migration creates an additive private table protected by owner-scoped teacher RLS', () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS public\.hv_teacher_question_bank/i);
  assert.match(migration, /ALTER TABLE public\.hv_teacher_question_bank ENABLE ROW LEVEL SECURITY/i);
  assert.match(migration, /ALTER TABLE public\.hv_teacher_question_bank FORCE ROW LEVEL SECURITY/i);
  assert.match(migration, /owner_id = auth\.uid\(\)/i);
  assert.match(migration, /public\.hv_my_role\(\) IN \('teacher', 'superadmin'\)/i);
  assert.match(migration, /UNIQUE \(owner_id, content_hash\)/i);
  assert.match(migration, /GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public\.hv_teacher_question_bank TO authenticated/i);
  assert.match(migration, /REVOKE ALL ON TABLE public\.hv_teacher_question_bank FROM PUBLIC, anon/i);
  assert.equal(/DROP TABLE|TRUNCATE TABLE|DELETE FROM public\.(assignments|submissions|profiles)/i.test(migration), false);
});
