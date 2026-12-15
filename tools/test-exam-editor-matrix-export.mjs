import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';

const root = path.resolve(new URL('..', import.meta.url).pathname);
const src = fs.readFileSync(path.join(root, 'js/features/50-exam-editor-matrix-export.js'), 'utf8');
const document = {
  addEventListener() {},
  getElementById() { return null; },
  querySelectorAll() { return []; },
  body: { classList: { add() {}, remove() {} } }
};
const window = { document, addEventListener() {}, showToast() {} };
const context = {
  window, document,
  mcqList: [], tfList: [], hvShortAnswerList: [], hvAssignmentSourceRaw: '',
  TextEncoder, Uint8Array, Map, Set, Array, Object, String, Number, Math, Date, JSON,
  Blob, URL, console, Promise, setTimeout, clearTimeout
};
vm.runInNewContext(src, context, { filename: '50-exam-editor-matrix-export.js' });
const core = window.HVExamEditorCore;
assert.ok(core, 'public test surface is installed');

// Matrix sampler: topic × cognitive level, unique picks and explicit shortage report.
const bank = [
  { key: 'a1', topic: 'Cơ học', level: 'NB', kind: 'mcq', id: 'a1' },
  { key: 'a2', topic: 'Cơ học', level: 'NB', kind: 'mcq', id: 'a2' },
  { key: 'a3', topic: 'Cơ học', level: 'TH', kind: 'mcq', id: 'a3' },
  { key: 'a4', topic: 'Cơ học', level: 'VD', kind: 'mcq', id: 'a4' },
  { key: 'b1', topic: 'Điện học', level: 'TH', kind: 'mcq', id: 'b1' },
  { key: 'tf-group', topic: 'Cơ học', level: 'VD', kind: 'tf', id: 'tf-group', items: [{ text: 'a' }, { text: 'b' }, { text: 'c' }, { text: 'd' }] }
];
const matrix = [
  { topic: 'Cơ học', NB: 1, TH: 1, VD: 2, VDC: 0 },
  { topic: 'Điện học', NB: 0, TH: 1, VD: 0, VDC: 0 }
];
const sample = core.sampleByMatrix(bank, matrix, () => 0.25);
assert.equal(sample.total, 5);
assert.equal(sample.missing.length, 0);
assert.equal(new Set(sample.selected.map(x => x.key)).size, 5, 'no item is selected twice');
const pickedTf = sample.selected.find(x => x.kind === 'tf');
assert.equal(pickedTf.items.length, 4, 'true/false card is sampled atomically');
const shortage = core.sampleByMatrix(bank, [{ topic: 'Cơ học', NB: 9 }], () => 0.5);
assert.equal(shortage.total, 0);
assert.deepEqual(JSON.parse(JSON.stringify(shortage.missing)), [{ topic: 'Cơ học', level: 'NB', requested: 9, available: 2 }]);

// TF grouping preserves shared parser card and statement order.
const groups = core.groupTrueFalse([
  { parserCardKey: 'tf-1', parserStatementIndex: 0, text: 'a' },
  { parserCardKey: 'tf-1', parserStatementIndex: 1, text: 'b' },
  { parserCardKey: 'tf-2', parserStatementIndex: 0, text: 'x' }
]);
assert.equal(groups.length, 2);
assert.deepEqual(JSON.parse(JSON.stringify(groups[0].items.map(x => x.item.text))), ['a', 'b']);

// Multi-code mixing: fixed question stays in its slot, answer keys follow option permutation,
// and semantic options such as "Tất cả" remain pinned at the end.
const questions = [
  { id: 'fixed', type: 'ESSAY', text: 'Câu cố định', fixed_order: true, points: 1 },
  { id: 'q1', type: 'SINGLE_CHOICE', text: 'Chọn đúng', options: [
    { label: 'A', content: 'Sai 1' }, { label: 'B', content: 'Đúng' },
    { label: 'C', content: 'Sai 2' }, { label: 'D', content: 'Tất cả các phương án trên' }
  ], correct_answers: ['B'], points: 1 },
  { id: 'q2', type: 'MULTIPLE_CHOICE', text: 'Chọn nhiều', options: [
    { label: 'A', content: 'Đúng A' }, { label: 'B', content: 'Sai B' }, { label: 'C', content: 'Đúng C' }
  ], correct_answers: ['A', 'C'], points: 2 },
  { id: 'q3', type: 'SHORT_ANSWER', text: 'Nhập số', correct_answer: '2,4|2,40', points: 1 },
  { id: 'q4', type: 'ESSAY', text: 'Tự luận', points: 2 },
  { id: 'tf-rotate', type: 'TRUE_FALSE', text: 'Nhóm Đ/S đảo mệnh đề', points: 2, subitems: [
    { label: 'a', content: 'Mệnh đề 1', is_correct: true, points: 0.5 },
    { label: 'b', content: 'Mệnh đề 2', is_correct: false, points: 0.5 },
    { label: 'c', content: 'Mệnh đề 3', is_correct: true, points: 0.5 },
    { label: 'd', content: 'Mệnh đề 4', is_correct: false, points: 0.5 }
  ] }
];
const variants = core.mixVariants(questions, 4, 20261214);
assert.equal(variants.length, 4);
assert.ok(variants.every(v => v.questions[0].id === 'fixed'), 'fixed question remains at its original position');
assert.ok(new Set(variants.map(v => v.questions.map(q => q.id).join('|'))).size > 1, 'question orders vary across codes');
assert.ok(new Set(variants.map(v => v.questions.find(q => q.id === 'tf-rotate').subitems.map(st => st.content).join('|'))).size > 1, 'true/false statements vary across codes');
for (const variant of variants) {
  const q1 = variant.questions.find(q => q.id === 'q1');
  assert.equal(q1.options.at(-1).content, 'Tất cả các phương án trên');
  assert.equal(q1.options.find(o => o.is_correct).content, 'Đúng');
  assert.ok(q1.correct_answers.includes(q1.options.find(o => o.content === 'Đúng').label));
  const q2 = variant.questions.find(q => q.id === 'q2');
  assert.deepEqual(JSON.parse(JSON.stringify(q2.options.filter(o => o.is_correct).map(o => o.content).sort())), ['Đúng A', 'Đúng C']);
  const tf = variant.questions.find(q => q.id === 'tf-rotate');
  assert.deepEqual(JSON.parse(JSON.stringify(tf.subitems.map(st => st.label))), ['a', 'b', 'c', 'd']);
  const tfState = tf.subitems.map(st => [st.content, st.is_correct, st.points]).sort((a, b) => a[0].localeCompare(b[0]));
  assert.deepEqual(JSON.parse(JSON.stringify(tfState)), [
    ['Mệnh đề 1', true, 0.5], ['Mệnh đề 2', false, 0.5], ['Mệnh đề 3', true, 0.5], ['Mệnh đề 4', false, 0.5]
  ]);
}

// End-to-end serialization checks: real ZIP containers, QTI content, DOCX package and Forms source.
const qtiQuestions = [
  variants[0].questions.find(q => q.id === 'q1'),
  { id: 'tf', type: 'TRUE_FALSE', text: 'Nhóm Đ/S', shared_context: 'Dữ kiện chung', points: 2, subitems: [
    { label: 'a', content: 'Mệnh đề đúng', is_correct: true, points: 1 },
    { label: 'b', content: 'Mệnh đề chưa rõ', is_correct: null, points: 1 }
  ] },
  { id: 'short', type: 'SHORT_ANSWER', text: 'Tính giá trị', correct_answer: '2,4|2,40', points: 1 }
];
const qti = core.buildQtiPackage({ code: '901', title: 'Đề kiểm thử', questions: qtiQuestions });
const docx = core.buildDocx({ code: '901', title: 'Đề kiểm thử', questions: qtiQuestions });
assert.equal(String.fromCharCode(...qti.slice(0, 4)), 'PK\x03\x04');
assert.equal(String.fromCharCode(...docx.slice(0, 4)), 'PK\x03\x04');
const gs = core.buildGoogleAppsScript([{ code: '901', title: 'Đề kiểm thử', questions: qtiQuestions }]);
const bundleBytes = core.createZip(core.createExportEntries(variants));
assert.match(gs, /FormApp\.create/);
assert.match(gs, /setIsQuiz\(true\)/);
assert.match(gs, /Number\(st\.points\) \|\|/, 'Google Forms keeps per-statement true/false points');
assert.match(gs, /createChoice\("Đúng"/);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hv-exam-export-'));
const qtiPath = path.join(tmp, 'test.qti.zip');
const docxPath = path.join(tmp, 'test.docx');
const gsPath = path.join(tmp, 'google-forms.js');
const bundlePath = path.join(tmp, 'multi-code.zip');
fs.writeFileSync(qtiPath, qti);
fs.writeFileSync(docxPath, docx);
fs.writeFileSync(gsPath, gs);
fs.writeFileSync(bundlePath, bundleBytes);
execFileSync('unzip', ['-t', qtiPath], { stdio: 'pipe' });
execFileSync('unzip', ['-t', docxPath], { stdio: 'pipe' });
execFileSync('unzip', ['-t', bundlePath], { stdio: 'pipe' });
const qtiList = execFileSync('unzip', ['-Z1', qtiPath], { encoding: 'utf8' });
const bundleList = execFileSync('unzip', ['-Z1', bundlePath], { encoding: 'utf8' });
assert.match(bundleList, /GOOGLE_FORMS\/PHYSICS_HUB_CREATE_FORMS\.gs/);
assert.match(bundleList, /TEACHER_ONLY\/ANSWER_KEYS\.txt/);
assert.match(bundleList, /DOCX\/PHYSICS_HUB_101\.docx/);
assert.match(bundleList, /QTI\/PHYSICS_HUB_QTI_101\.zip/);
assert.match(qtiList, /imsmanifest\.xml/);
assert.match(qtiList, /test\.xml/);
assert.match(qtiList, /items\/ITEM_002_1\.xml/);
const qtiTf = execFileSync('unzip', ['-p', qtiPath, 'items/ITEM_002_1.xml'], { encoding: 'utf8' });
assert.ok(qtiTf.includes('<correct identifier="RESPONSE"/>'), 'known TF response has a correct-answer declaration');
assert.match(qtiTf, /Mệnh đề đúng/);
const qtiShort = execFileSync('unzip', ['-p', qtiPath, 'items/ITEM_003.xml'], { encoding: 'utf8' });
assert.match(qtiShort, /2,40/);
assert.match(qtiShort, /<or>/, 'accepted short-answer alternatives are retained');
execFileSync(process.execPath, ['--check', gsPath], { stdio: 'pipe' });
if (process.env.KEEP_TEST_EXPORTS) console.log('TEST_EXPORT_DIR=' + tmp); else fs.rmSync(tmp, { recursive: true, force: true });

// Editor payload builder emits only structured question formats from the current builder state.
context.mcqList = [{ text: 'MCQ', options: ['A1', 'B1', 'C1', 'D1'], correct: 1, points: 1 }];
context.tfList = [
  { parserCardKey: 'tf-x', parserSeq: 9, parserStatementIndex: 0, text: 'a', parentText: 'Nhóm', correct: true, points: 0.5 },
  { parserCardKey: 'tf-x', parserSeq: 9, parserStatementIndex: 1, text: 'b', parentText: 'Nhóm', correct: false, points: 0.5 }
];
context.hvShortAnswerList = [{ text: 'Short', correctAnswer: '3,14|3.14', points: 1 }];
const built = core.buildQuestionsFromEditor();
assert.equal(built.length, 3);
assert.equal(built[0].correct_answers[0], 'B');
assert.equal(built[1].subitems.length, 2);
assert.equal(built[2].correct_answer, '3,14|3.14');

console.log('PASS: 6.2.5.43 Editor/Matrix/Multi-Code export unit and package tests');
