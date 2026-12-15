import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../js/features/55-answer-key-context-bridge.js', import.meta.url), 'utf8');
const parseToken = value => {
  const token = String(value ?? '').trim().replace(/^\s*(?:đáp\s*án|answer)\s*[:：-]?\s*/i, '').replace(/[\s|]/g, '');
  if (/^[A-H](?:[,;/][A-H])*$/i.test(token)) return {type:'mcq', token:token.toUpperCase()};
  const tf = token.toUpperCase().replace(/D/g, 'Đ').replace(/F/g, 'S');
  if (/^[ĐS]{4}$/.test(tf)) return {type:'tf', token:tf};
  if (/^-?\d+(?:[,.]\d+)?$/.test(token)) return {type:'short', token:token.replace(',', '.')};
  return null;
};

function makeWindow() {
  let calls = 0;
  const window = {
    get parserCalls() { return calls; },
    hvExamDeterministicParse(sourceText, options = {}) {
      calls++;
      const records = [];
      (options.tables || []).filter(t => t && (t.answerArea || t.looksLikeAnswer || t.afterDapAn)).forEach(table => {
        (table.rows || []).forEach(row => {
          const cells = Array.isArray(row) ? row : [row];
          for (let i = 0; i + 1 < cells.length; i += 2) {
            const number = Number(String(cells[i]).replace(/[^0-9]/g, ''));
            const parsed = parseToken(cells[i + 1]);
            if (number && parsed) records.push({number, type:parsed.type, token:parsed.token, origin:table.source || 'table'});
          }
        });
      });
      const questions = [1,2,3,4].map((n, index) => ({
        id:'q-' + n, questionIndex:n, sourceOrder:index, section_index:1,
        type:'SINGLE_CHOICE', correct_answers:[], warnings:[], conflicts:[], confidence_score:.9
      }));
      return {questions, answerMap:{records}, warnings:[], conflicts:[], ast:options.ast || null};
    }
  };
  return window;
}

const window = makeWindow();
const sandbox = {window, console, Set, Map, Array, String, Number, Math, RegExp, Object};
vm.runInNewContext(source, sandbox, {filename:'55-answer-key-context-bridge.js'});
const api = window.HVAnswerKeyContextBridge;
assert.ok(api, 'bridge API installs');
assert.equal(window.__HV_ANSWER_KEY_CONTEXT_BRIDGE_639, true);
vm.runInNewContext(source, sandbox, {filename:'55-answer-key-context-bridge.js'});
assert.equal(window.parserCalls, 0, 'loading the bridge twice must not call or wrap the parser twice');

// Hidden 2x2 answer grid: each cell contains a line-broken number/key pair.
const hiddenTable = {
  id:7, source:'docx', answerArea:true,
  rows:[
    ['Câu 1:\nA', 'Câu 2:\nC'],
    ['Câu 3:\nB', 'Câu 4:\nD']
  ]
};
const hidden = api.extractHiddenAnswerPairs(hiddenTable);
assert.deepEqual(JSON.parse(JSON.stringify(hidden.records.map(x => [x.number, x.type, x.token]))), [
  [1,'mcq','A'], [2,'mcq','C'], [3,'mcq','B'], [4,'mcq','D']
]);
const horizontalGrid = api.extractHiddenAnswerPairs({answerArea:true, rows:[['1','2'],['A','C']]});
assert.deepEqual(JSON.parse(JSON.stringify(horizontalGrid.records.map(x => [x.number, x.type, x.token]))), [[1,'mcq','A'],[2,'mcq','C']], '2x2 horizontal number/answer rows must not create false short-answer records');

const ast = {blocks:[
  {type:'paragraph', text:'Sử dụng thông tin sau cho các câu 1 đến 3:'},
  {type:'paragraph', text:'Một vật chuyển động thẳng đều trên mặt phẳng ngang. Bỏ qua ma sát.'},
  {type:'paragraph', text:'Câu 1. Vận tốc của vật là bao nhiêu?'},
  {type:'paragraph', text:'A. 2 m/s'},
  {type:'paragraph', text:'Câu 2. Sau 2 s vật đi được quãng đường nào?'},
  {type:'paragraph', text:'Câu 3. Đại lượng nào không đổi?'}
]};
const parsed = window.hvExamDeterministicParse('source', {tables:[hiddenTable], ast});
assert.equal(window.parserCalls, 2, 'the existing resolver is retried only when hidden cell pairs were omitted');
assert.deepEqual(parsed.answerMap.records.map(x => [x.number, x.token]), [[1,'A'],[2,'C'],[3,'B'],[4,'D']]);
assert.equal(parsed.hiddenAnswerTableBridge.normalizedRecords, 4);
assert.equal(parsed.questions[0].shared_context, 'Sử dụng thông tin sau cho các câu 1 đến 3:\nMột vật chuyển động thẳng đều trên mặt phẳng ngang. Bỏ qua ma sát.');
assert.equal(parsed.questions[1].shared_context, parsed.questions[0].shared_context);
assert.equal(parsed.questions[2].shared_context, parsed.questions[0].shared_context);
assert.equal(parsed.questions[3].shared_context, undefined, 'the context range must not leak to the next question');
assert.equal(parsed.shared_context_groups.length, 1);

// Explicit list syntax is supported without guessing a range.
assert.deepEqual(JSON.parse(JSON.stringify(api.parseContextTargets('Dựa vào dữ kiện sau, trả lời câu 2, câu 4 và câu 5:'))), [2,4,5]);
assert.deepEqual(JSON.parse(JSON.stringify(api.parseContextTargets('Dùng bảng số liệu sau cho câu 3–5:'))), [3,4,5]);
assert.equal(api.parseContextTargets('Câu 2 có đáp án A và B.'), null, 'a normal question sentence is not a shared-context heading');

// A source table with an established simple number/value row is not normalized twice.
const standardTable = {id:8, source:'docx', answerArea:true, rows:[['1','A'],['2','B'],['3','C'],['4','D']]};
const secondWindow = makeWindow();
vm.runInNewContext(source, {window:secondWindow, console, Set, Map, Array, String, Number, Math, RegExp, Object}, {filename:'55-answer-key-context-bridge-standard.js'});
const standard = secondWindow.hvExamDeterministicParse('source', {tables:[standardTable]});
assert.equal(secondWindow.parserCalls, 1, 'ordinary two-column answer tables should use the native resolver unchanged');
assert.equal(standard.importStructureDiagnostics.normalizedAnswerKeys, 0);

// Conflicting repeated values are surfaced as a review conflict, never auto-selected.
const conflictingTable = {id:9, source:'docx', answerArea:true, rows:[['1: A\n1: C']]};
const thirdWindow = makeWindow();
vm.runInNewContext(source, {window:thirdWindow, console, Set, Map, Array, String, Number, Math, RegExp, Object}, {filename:'55-answer-key-context-bridge-conflict.js'});
const conflicted = thirdWindow.hvExamDeterministicParse('source', {tables:[conflictingTable]});
assert.ok(conflicted.questions[0].conflicts.some(x => x.kind === 'duplicate-answer-table'));
assert.equal(conflicted.questions[0].answer_status, 'CONFLICT_DETECTED');
assert.ok(conflicted.warnings.some(x => x.startsWith('CONFLICT_DETECTED')));

console.log('PASS: hidden 2x2 answer-key normalization, native-table no-op, duplicate-key conflict protection, and bounded shared-context range/list attachment.');
