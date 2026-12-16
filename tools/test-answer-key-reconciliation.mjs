import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../js/features/55-answer-key-context-bridge.js', import.meta.url), 'utf8');
function token(value) {
  const raw = String(value ?? '').trim().replace(/^\s*(?:đáp\s*án|answer)\s*[:：-]?\s*/i, '').replace(/[\s|]/g, '');
  if (/^[A-H](?:[,;/][A-H])*$/i.test(raw)) return {type:'mcq', token:raw.toUpperCase()};
  const tf = raw.toUpperCase().replace(/D/g, 'Đ').replace(/F/g, 'S');
  if (/^[ĐS]{4}$/.test(tf)) return {type:'tf', token:tf};
  if (/^-?\d+(?:[,.]\d+)?$/.test(raw)) return {type:'short', token:raw.replace(',', '.')};
  return null;
}

function createWindow() {
  let calls = 0;
  const window = {
    get parserCalls() { return calls; },
    hvExamDeterministicParse(_source, options = {}) {
      calls++;
      const records = [], codes = new Set();
      (options.tables || []).forEach(table => {
        const rows = table.rows || [];
        for (let ri = 0; ri < rows.length; ri++) {
          const row = Array.isArray(rows[ri]) ? rows[ri] : [rows[ri]];
          const headers = row.map((cell, col) => {
            const m = String(cell).match(/(?:Mã\s*đề|Ma\s*de|Exam\s*code)\s*[:#-]?\s*([A-Z0-9_-]+)/i);
            return m ? {col, code:m[1].toUpperCase()} : null;
          }).filter(Boolean);
          if (headers.length >= 2) {
            headers.forEach(h => codes.add(h.code));
            for (let r = ri + 1; r < rows.length; r++) {
              const cells = Array.isArray(rows[r]) ? rows[r] : [rows[r]];
              const number = Number(String(cells[0] || '').replace(/[^0-9]/g, ''));
              if (!number) continue;
              headers.forEach(h => {
                const parsed = token(cells[h.col]);
                if (parsed) records.push({number, type:parsed.type, token:parsed.token, code:h.code, origin:'answer-table'});
              });
            }
            break;
          }
          for (let i = 0; i + 1 < row.length; i += 2) {
            const number = Number(String(row[i]).replace(/[^0-9]/g, ''));
            const parsed = token(row[i + 1]);
            if (number && parsed) records.push({number, type:parsed.type, token:parsed.token, origin:'answer-table'});
          }
        }
      });
      const questions = Array.from({length:12}, (_, index) => ({
        id:'q-' + (index + 1), questionIndex:index + 1, sourceOrder:index, section_index:1,
        type:'SINGLE_CHOICE', correct_answers:[], warnings:[], conflicts:[], confidence_score:.9,
        options:[{label:'A'},{label:'B'},{label:'C'},{label:'D'}],
        answer_votes:index === 0 ? [{label:'A', source:'explicit-marker', weight:6}] : []
      }));
      return {questions, answerMap:{records, available_exam_codes:[...codes]}, warnings:[], conflicts:[], ast:options.ast || null, selected_exam_code:options.examCode || null};
    }
  };
  return window;
}

const makeSandbox = window => ({window, console, Set, Map, Array, String, Number, Math, RegExp, Object});
const window = createWindow();
vm.runInNewContext(source, makeSandbox(window), {filename:'55-answer-key-context-bridge.js'});
const api = window.HVAnswerKeyContextBridge;
assert.ok(api, 'bridge installs and exports the reconciliation API');
assert.equal(window.__HV_ANSWER_KEY_CONTEXT_BRIDGE_639, true);

// Multi-code tables retain exam-code identity and never report different codes as conflicts.
const multiCodeTable = {
  id:'multi-code-1', source:'docx', answerArea:true,
  rows:[['Câu','Mã đề 101','Mã đề 102'],['1','A','C'],['2','B','D'],['3','ĐSĐS','SĐĐS'],['4','2,5','3,75']]
};
const multi = api.extractMultiCodeAnswerPairs(multiCodeTable);
assert.deepEqual([...multi.codes], ['101','102']);
assert.deepEqual(multi.records.map(x => [x.number,x.type,x.token,x.code]), [
  [1,'mcq','A','101'],[1,'mcq','C','102'],[2,'mcq','B','101'],[2,'mcq','D','102'],
  [3,'tf','ĐSĐS','101'],[3,'tf','SĐĐS','102'],[4,'short','2.5','101'],[4,'short','3.75','102']
]);
assert.equal(multi.conflicts.length, 0, 'different answers in distinct codes are not conflicts');
const repeatedPairLayout = api.extractMultiCodeAnswerPairs({answerArea:true, rows:[
  ['', 'Mã đề 101', '', 'Mã đề 102'],
  ['1','A','2','C']
]});
assert.deepEqual(repeatedPairLayout.records.map(x => [x.number,x.token,x.code]), [[1,'A','101'],[2,'C','102']], 'repeated number/value groups must be scoped to their header code columns');
const synthetic = api.buildSyntheticCodeTable(multi.records, multi.codes);
assert.equal(synthetic.rows[0][1], 'Mã đề 101');
assert.equal(synthetic.rows[0][2], 'Mã đề 102');
assert.deepEqual(JSON.parse(JSON.stringify(synthetic.rows[1])), ['1','A','C']);

// A duplicate key within one exam code is a conflict scoped to that code only.
const codeConflict = api.extractMultiCodeAnswerPairs({answerArea:true, rows:[
  ['Câu','Mã đề 101','Mã đề 102'],['1','A','C'],['1','B','C']
]});
assert.equal(codeConflict.conflicts.length, 1);
assert.equal(codeConflict.conflicts[0].code, '101');
assert.deepEqual([...codeConflict.conflicts[0].tokens], ['A','B']);

// Integrated parsing must require explicit selection when multiple exam codes exist.
const multiWindow = createWindow();
vm.runInNewContext(source, makeSandbox(multiWindow), {filename:'multi-code-integration.js'});
const unselected = multiWindow.hvExamDeterministicParse('source', {tables:[multiCodeTable]});
assert.deepEqual([...unselected.available_exam_codes], ['101','102']);
assert.equal(unselected.importStructureDiagnostics.examCodeSelectionRequired, true);
assert.equal(unselected.importStructureDiagnostics.visualAnswerKeyConflicts, 0, 'do not compare visual marks against an arbitrary code');
const selectedWindow = createWindow();
vm.runInNewContext(source, makeSandbox(selectedWindow), {filename:'selected-code-integration.js'});
const selected = selectedWindow.hvExamDeterministicParse('source', {tables:[multiCodeTable], examCode:'102'});
assert.equal(selected.selected_exam_code, '102');
assert.equal(selected.importStructureDiagnostics.examCodeSelectionRequired, false);
assert.ok(selected.questions[0].conflicts.some(x => x.kind === 'visual-vs-answer-table'), 'explicit visual mark A conflicts with code 102 key C');
assert.equal(selected.questions[0].answer_status, 'CONFLICT_DETECTED');

// Multi-code duplicate conflicts are not applied to another selected code.
const otherCodeWindow = createWindow();
vm.runInNewContext(source, makeSandbox(otherCodeWindow), {filename:'code-scope-integration.js'});
const otherCode = otherCodeWindow.hvExamDeterministicParse('source', {
  tables:[{answerArea:true, rows:[['Câu','Mã đề 101','Mã đề 102'],['1','A','C'],['1','B','C']]}],
  examCode:'102'
});
assert.ok(!otherCode.questions[0].conflicts.some(x => x.kind === 'duplicate-answer-table'), 'code 101 duplicate does not contaminate code 102');

// Context explicitly located in a non-answer table is carried to the named questions only.
const tableContextParsed = {questions:[5,6,7].map((n,i)=>({id:'tq'+n,questionIndex:n,sourceOrder:i,section_index:2,warnings:[]})),warnings:[]};
const tableContext = api.attachSharedContexts(tableContextParsed, {ast:{blocks:[
  {type:'table',order:0,table:{answerArea:false,rows:[
    ['Dựa vào bảng số liệu sau để trả lời câu 5 và câu 6:'],
    ['Thời gian (s) | 0 | 1 | 2'],
    ['Quãng đường (m) | 0 | 3 | 6']
  ]}},
  {type:'paragraph',order:1,text:'Câu 5: Tính vận tốc.'},
  {type:'paragraph',order:2,text:'Câu 6: Tính quãng đường.'},
  {type:'paragraph',order:3,text:'Câu 7: Câu độc lập.'}
]}});
assert.equal(tableContext.attached, 2);
assert.equal(tableContext.tableContexts, 1);
assert.ok(tableContextParsed.questions[0].shared_context.includes('Quãng đường (m)'));
assert.equal(tableContextParsed.questions[1].shared_context, tableContextParsed.questions[0].shared_context);
assert.equal(tableContextParsed.questions[2].shared_context, undefined, 'table context must not leak past its declared target list');

// TextBox content flattened by the DOCX importer is split back into context lines.
const textboxParsed = {questions:[8,9,10].map((n,i)=>({id:'bq'+n,questionIndex:n,sourceOrder:i,section_index:3,warnings:[]})),warnings:[]};
const textboxContext = api.attachSharedContexts(textboxParsed, {ast:{blocks:[
  {type:'textbox',order:0,source:{kind:'docx',paragraph:true},text:'Sử dụng thông tin sau cho các câu 8 đến 9:\nMột vật có khối lượng 2 kg, bỏ qua ma sát.'},
  {type:'paragraph',order:1,text:'Câu 8: Tính lực.'},
  {type:'paragraph',order:2,text:'Câu 9: Tính gia tốc.'},
  {type:'paragraph',order:3,text:'Câu 10: Câu độc lập.'}
]}});
assert.equal(textboxContext.attached, 2);
assert.equal(textboxContext.textboxContexts, 1);
assert.equal(textboxParsed.questions[0].shared_context, textboxParsed.questions[1].shared_context);
assert.equal(textboxParsed.questions[2].shared_context, undefined);

// The cross-check treats explicit marks/underline as strong; style-only cues need two independent signals.
const visualParsed = {questions:[{id:'vq1',questionIndex:1,section_index:1,type:'SINGLE_CHOICE',
  answer_votes:[{label:'A',source:'explicit-marker'}],warnings:[],conflicts:[],confidence_score:.9}],
  answerMap:{records:[{number:1,type:'mcq',token:'B',code:'101'}]},warnings:[],conflicts:[]};
const visualAudit = api.auditVisualAnswerKeyConflicts(visualParsed,'101',['101','102']);
assert.equal(visualAudit.checked,1);
assert.equal(visualAudit.conflicts,1);
assert.equal(visualParsed.questions[0].answer_status,'CONFLICT_DETECTED');
const visualMatchParsed = {questions:[{id:'vq2',questionIndex:1,section_index:1,type:'SINGLE_CHOICE',answer_votes:[{label:'B',source:'underline'}],warnings:[],conflicts:[]}],answerMap:{records:[{number:1,type:'mcq',token:'B'}]},warnings:[],conflicts:[]};
assert.equal(api.auditVisualAnswerKeyConflicts(visualMatchParsed,null,[]).matches,1);
const weakVisualOnly = {questions:[{id:'weak',questionIndex:1,section_index:1,type:'SINGLE_CHOICE',answer_votes:[{label:'A',source:'bold-outlier'}],warnings:[],conflicts:[]}],answerMap:{records:[{number:1,type:'mcq',token:'B'}]},warnings:[],conflicts:[]};
assert.equal(api.auditVisualAnswerKeyConflicts(weakVisualOnly,null,[]).checked,0, 'one weak formatting cue must not create a conflict');

console.log('PASS: multi-code table extraction and code-scoped conflicts, explicit exam-code selection, table/TextBox shared contexts, and visual-mark vs answer-key reconciliation.');

// End-to-end adapter integration with the real deterministic parser (not the test stub).
const teacherSource = fs.readFileSync(new URL('../js/pages/12-teacher-assignments.js', import.meta.url), 'utf8');
const parserStart = teacherSource.indexOf('function hvXmlDecode');
const parserEnd = teacherSource.indexOf('function hvCompressImage', parserStart);
const astStart = teacherSource.indexOf('/* ======================================================================\n * PHYSICS HUB 6.2.5.52', parserEnd);
const runtimeStart = teacherSource.indexOf('/* Runtime adapters: AST -> exam builder / split-screen import workspace. */', astStart);
assert.ok(parserStart >= 0 && parserEnd > parserStart && astStart > parserEnd && runtimeStart > astStart, 'real parser source sections found');
const parserSource = teacherSource.slice(parserStart, parserEnd) + '\n' + teacherSource.slice(astStart, runtimeStart);
function createNativeContext() {
  const nativeWindow = {pdfjsLib:{OPS:{}}};
  const nativeContext = {
    window:nativeWindow, console, performance:{now:()=>Date.now()},
    TextEncoder, TextDecoder, Uint8Array, Uint32Array, Uint16Array, Uint8ClampedArray, DataView,
    Blob, Response, URL, atob, btoa, DecompressionStream,
    document:{createElement:()=>({width:0,height:0,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:()=>{},drawImage:()=>{}}),toDataURL:()=> 'data:image/png;base64,AAAA'})},
    escapeHtml:value=>String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'),
    Map,Set,Math,Number,String,Array,Object,RegExp,JSON,Date,Promise,Error,Intl
  };
  vm.createContext(nativeContext);
  vm.runInContext(parserSource + '\nwindow.hvExamDeterministicParse = hvExamDeterministicParse;', nativeContext, {filename:'teacher-parser-extract.js'});
  vm.runInContext(source, nativeContext, {filename:'answer-key-bridge-native-integration.js'});
  return {context:nativeContext, window:nativeWindow};
}
const native = createNativeContext();
const nativeKeyTable = {id:'native-multi',source:'docx',answerArea:true,rows:[
  ['Câu','Mã đề 101','Mã đề 102'],['1','A','C']
]};
const nativeSource = 'PHẦN I. Trắc nghiệm\nCâu 1. Chọn đáp án.\n[x] A. Alpha\nB. Beta\nC. Gamma\nD. Delta';
const nativeNoCode = native.window.hvExamDeterministicParse(nativeSource,{tables:[nativeKeyTable]});
assert.equal(nativeNoCode.importStructureDiagnostics.examCodeSelectionRequired,true);
assert.ok(nativeNoCode.questions[0].warnings.includes('EXAM_CODE_SELECTION_REQUIRED'));
const nativeCode = native.window.hvExamDeterministicParse(nativeSource,{tables:[nativeKeyTable],examCode:'102'});
assert.equal(nativeCode.selected_exam_code,'102');
assert.ok(nativeCode.questions[0].conflicts.some(x=>x.kind==='answer-source' || x.kind==='visual-vs-answer-table'), 'native parser must reconcile explicit option mark against selected code answer');
assert.equal(nativeCode.questions[0].answer_status,'CONFLICT_DETECTED');

// Native parser AST table context and DOCX TextBox paragraphs are post-processed without core changes.
const nativeContext = createNativeContext();
const contextAst = {blocks:[
  {type:'table',order:0,table:{answerArea:false,rows:[
    ['Dựa vào bảng số liệu sau để trả lời câu 1 và câu 2:'],['Thời gian | 0 | 1'],['Quãng đường | 0 | 5']
  ]}},
  {type:'paragraph',order:1,text:'Câu 1: Tính vận tốc.'},
  {type:'paragraph',order:2,text:'Câu 2: Tính quãng đường.'}
]};
const nativeContextParsed = nativeContext.window.hvExamDeterministicParse('Câu 1: Tính vận tốc.\nCâu 2: Tính quãng đường.',{ast:contextAst});
assert.ok(nativeContextParsed.questions.every(q=>q.shared_context && q.shared_context.includes('Quãng đường')));

console.log('PASS: 6.2.5.44 integration against the real teacher parser for code selection, direct-mark conflicts, and table-based shared context.');

const docxTextboxXml = `<w:document xmlns:w="w" xmlns:wp="wp" xmlns:wps="wps" xmlns:r="r"><w:body>
<w:p><w:r><w:drawing><wp:anchor><wps:txbx><w:txbxContent>
<w:p><w:r><w:t>Sử dụng thông tin sau cho các câu 11 và 12:</w:t></w:r></w:p>
<w:p><w:r><w:t>Một vật chuyển động trên mặt phẳng ngang, bỏ qua ma sát.</w:t></w:r></w:p>
</w:txbxContent></wps:txbx></wp:anchor></w:drawing></w:r></w:p>
<w:p><w:r><w:t>Câu 11: Tính lực tác dụng.</w:t></w:r></w:p><w:p><w:r><w:t>Câu 12: Tính gia tốc của vật.</w:t></w:r></w:p>
</w:body></w:document>`;
const actualDocxTextbox = nativeContext.context.hvDocxXmlToBlocks(docxTextboxXml);
const actualTextboxParsed = nativeContext.window.hvExamDeterministicParse(actualDocxTextbox.text, {ast:actualDocxTextbox.ast,tables:actualDocxTextbox.tables});
assert.equal(actualTextboxParsed.questions.length,2);
assert.ok(actualTextboxParsed.questions.every(q=>q.shared_context && q.shared_context.includes('bỏ qua ma sát')),
  'actual DOCX TextBox paragraphs must feed the shared-context bridge without changing the core parser');

console.log('PASS: actual DOCX TextBox XML extraction attaches bounded context to the intended question group.');
