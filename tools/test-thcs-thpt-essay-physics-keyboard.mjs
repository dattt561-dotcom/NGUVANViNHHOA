import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'js/features/58-thcs-essay-physics-keyboard.js'), 'utf8');
const nodes = Object.create(null);
const document = {
  documentElement: {}, body: { classList: { add() {}, remove() {} }, appendChild() {} },
  addEventListener() {}, querySelector() { return null; },
  getElementById(id) { return nodes[id] || null; },
  createElement() { return { setAttribute() {}, addEventListener() {}, classList: { add() {}, remove() {}, toggle() {} }, querySelector() { return null; }, querySelectorAll() { return []; }, style: {}, appendChild() {} }; },
};
class MutationObserver { observe() {} disconnect() {} }
class FakeEvent { constructor(type, options = {}) { this.type = type; this.bubbles = !!options.bubbles; } }
const baseQuestions = [
  { id: 'q-mcq', _parserSeq: 0, type: 'SINGLE_CHOICE', text: 'Một câu trắc nghiệm', points: 2.5, options: [{label:'A',content:'F=ma'}], correct: 0, sourceImages: [{id:'img1',mathLatex:'\\frac{F}{m}'}], mathLatex: '\\frac{F}{m}' },
  { id: 'q-tf', _parserSeq: 1, type: 'TRUE_FALSE', text: 'Nhóm đúng sai', points: 3, subitems: [{label:'a',content:'I=U/R',is_correct:true}], sourceImages: [{id:'img2',url:'https://example.invalid/tf.png'}] },
  { id: 'q-short', _parserSeq: 2, type: 'SHORT_ANSWER', text: 'Tính vận tốc', points: 1.5, correct_answer: '12', shared_context: 'Dữ kiện chung', mathLatex: 'v=s/t' },
];
const window = {
  currentUser: { studentId: 'HS001', classId: '11A1' },
  hvExamBuildAssignmentQuestions() { return baseQuestions.map(q => structuredClone(q)); },
  setTimeout, clearTimeout, Event: FakeEvent, escapeHtml(value) { return String(value); },
  hvQuizUpdateSheet() {}, showToast() {},
};
const context = { window, document, MutationObserver, Event: FakeEvent, console, Promise, Set, Map, Date, Math, String, Number, Array, Object, RegExp, JSON, parseInt, isFinite, setTimeout, clearTimeout };
vm.runInNewContext(source, context);
const api = window.HVPhysicsEssay43;
assert.ok(api, 'THCS/THPT and Physics keyboard bridge exports test API');
assert.equal(window.__HV_PHYSICS_ESSAY_62543, true);

// Default level detection: explicit class wins, then title/content markers.
nodes.assignmentClass = { value: 'class-8a1', selectedOptions: [{ textContent: 'Lớp 8A1' }] };
nodes.assignmentTitle = { value: 'Kiểm tra chương 1' };
nodes.assignmentTopic = { value: 'Cơ học' };
nodes.assignmentDescription = { value: '' };
assert.equal(api.inferGradeLevel(), 'THCS', 'class 8A1 is THCS');
nodes.assignmentClass = { value: 'class-11a2', selectedOptions: [{ textContent: '11A2' }] };
assert.equal(api.inferGradeLevel(), 'THPT', 'class 11A2 is THPT');
nodes.assignmentClass = { value: '', selectedOptions: [] };
nodes.assignmentTitle.value = 'ĐỀ KIỂM TRA TỰ LUẬN';
assert.equal(api.inferGradeLevel(), 'THCS', 'explicit TỰ LUẬN title defaults to THCS');
nodes.assignmentTitle.value = 'Vật lí THPT - Trả lời ngắn';
assert.equal(api.inferGradeLevel(), 'THPT', 'explicit THPT + short-answer title is THPT');
nodes.assignmentClass = { value: '11A1', selectedOptions: [{ textContent: '11A1' }] };
nodes.assignmentTitle.value = 'TỰ LUẬN';
assert.equal(api.inferGradeLevel(), 'THPT', 'an explicit class 10-12 takes precedence over title marker');

// Three-part THCS: the final short-answer question becomes ESSAY, MCQ/TF keep all content.
api.setGradeLevel('THCS', true);
let converted = api.buildQuestionsForSave();
assert.equal(converted[0].type, 'SINGLE_CHOICE');
assert.equal(converted[0].points, 2.5);
assert.equal(converted[0].options[0].content, 'F=ma');
assert.equal(converted[0].options[0].label, 'A');
assert.equal(converted[0].mathLatex, '\\frac{F}{m}');
assert.equal(converted[0].sourceImages[0].id, 'img1');
assert.equal(converted[1].type, 'TRUE_FALSE');
assert.equal(converted[1].points, 3);
assert.equal(converted[1].subitems[0].content, 'I=U/R');
assert.equal(converted[1].sourceImages[0].url, 'https://example.invalid/tf.png');
assert.equal(converted[2].type, 'ESSAY');
assert.equal(converted[2].points, 1.5);
assert.equal(converted[2].text, 'Tính vận tốc');
assert.equal(converted[2].response_mode, 'LONG_FORM');
assert.equal(converted[2].shared_context, 'Dữ kiện chung');

// Toggle back to THPT: only the final section returns to SHORT_ANSWER 4-box type.
api.setGradeLevel('THPT', true);
converted = api.buildQuestionsForSave();
assert.equal(converted[0].type, 'SINGLE_CHOICE');
assert.equal(converted[1].type, 'TRUE_FALSE');
assert.equal(converted[2].type, 'SHORT_ANSWER');
assert.equal(converted[2].correct_answer, '12');

// Explicit section metadata restricts grade conversion to the highest section only.
const sectionQuestions = [
  { id:'part1-short', type:'SHORT_ANSWER', section_index:1, points:0.5, text:'Số liệu phần I' },
  { id:'part2-tf', type:'TRUE_FALSE', section_index:2, points:1, text:'Đúng sai' },
  { id:'part3-short', type:'SHORT_ANSWER', section_index:3, points:1.5, text:'Trả lời ngắn' },
];
baseQuestions.splice(0, baseQuestions.length, ...sectionQuestions.map(q => ({...q})));
api.setGradeLevel('THCS', true);
converted = api.buildQuestionsForSave();
assert.equal(converted[0].type, 'SHORT_ANSWER', 'non-final section answer is never converted');
assert.equal(converted[1].type, 'TRUE_FALSE');
assert.equal(converted[2].type, 'ESSAY', 'only last section becomes ESSAY');

// Two-part and 100% essay patterns work; all-essay documents are not dropped.
baseQuestions.splice(0, baseQuestions.length,
  { id:'mcq', type:'SINGLE_CHOICE', points:2, text:'MCQ' },
  { id:'essay', type:'ESSAY', points:2.25, text:'Giải thích hiện tượng' }
);
api.setGradeLevel('THCS', true);
converted = api.buildQuestionsForSave();
assert.equal(converted[0].type, 'SINGLE_CHOICE');
assert.equal(converted[1].type, 'ESSAY');
baseQuestions.splice(0, baseQuestions.length,
  { id:'essay1', type:'ESSAY', points:1.5, text:'Câu 1' },
  { id:'essay2', type:'ESSAY', points:2, text:'Câu 2' }
);
converted = api.buildQuestionsForSave();
assert.equal(converted[0].type, 'ESSAY');
assert.equal(converted[1].type, 'ESSAY', '100% essay THCS remains ESSAY');

// Physics keyboard categories, symbols, caret insertion and immediate input propagation.
assert.ok(api.keyboardGroups.math.includes('≤') && api.keyboardGroups.math.includes('⊥'));
assert.ok(api.keyboardGroups.indices.includes('10⁻³') && api.keyboardGroups.indices.includes('m/s²'));
assert.ok(api.keyboardGroups.greek.includes('α') && api.keyboardGroups.greek.includes('Ω'));
assert.ok(api.keyboardGroups.units.includes('P = U·I') && api.keyboardGroups.units.includes('F⃗'));
const field = {
  value: 'Tóm tắt: ', selectionStart: 9, selectionEnd: 9,
  focus() { this.focused = true; }, setSelectionRange(a,b) { this.selectionStart=a; this.selectionEnd=b; },
  dispatchEvent(e) { this.lastEvent=e; return true; },
};
api.insertAtCaret(field, 'F = m·a');
assert.equal(field.value, 'Tóm tắt: F = m·a');
assert.equal(field.selectionStart, field.value.length);
assert.equal(field.focused, true);
assert.equal(field.lastEvent.type, 'input');
assert.equal(api.imageDraftKey('EXAM-9'), 'HS001::EXAM-9');

// Static keyboard controls preserve pointer focus and allow native Vietnamese keyboard.
assert.match(source, /onpointerdown="event\.preventDefault\(\)"/);
assert.match(source, /setAttribute\('inputmode', open \? 'none' : 'text'\)/);
assert.match(source, /🌐 Gõ tiếng Việt/);
assert.match(source, /type=\"file\" accept=\"image\/\*\" capture=\"environment\" multiple data-hv-essay-photo-input/);
assert.match(source, /maxEdge = 1400/);
assert.match(source, /encode\(w, 0\.78\)/);
console.log('PASS: THPT/THCS detection, final-section-safe conversions, 2/3-part and 100% ESSAY, per-question points/content preservation, Physics keyboard and caret insertion, and essay photo workflow guards.');
