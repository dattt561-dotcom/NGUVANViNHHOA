#!/usr/bin/env node
/**
 * End-to-end import pipeline tests: DOCX XML -> blocks -> analyze -> apply -> workspace.
 * Node-only DOM harness; no network or AI/API calls.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const full=fs.readFileSync(path.join(root,'js/pages/12-teacher-assignments.js'),'utf8');
const documentIntelligenceSource=fs.readFileSync(path.join(root,'js/features/52-document-intelligence.js'),'utf8');
function extract(startToken){
  const start=full.indexOf(startToken);assert.ok(start>=0,'Missing source '+startToken);
  const brace=full.indexOf('{',start);assert.ok(brace>start,'Missing body '+startToken);
  let depth=0,quote=null,escaped=false,lineComment=false,blockComment=false;
  for(let i=brace;i<full.length;i++){
    const c=full[i],n=full[i+1];
    if(lineComment){if(c==='\n')lineComment=false;continue;}
    if(blockComment){if(c==='*'&&n==='/'){blockComment=false;i++;}continue;}
    if(quote){if(escaped){escaped=false;continue;}if(c==='\\'){escaped=true;continue;}if(c===quote)quote=null;continue;}
    if(c==='/'&&n==='/'){lineComment=true;i++;continue;}
    if(c==='/'&&n==='*'){blockComment=true;i++;continue;}
    if(c==='"'||c==="'"||c==='`'){quote=c;continue;}
    if(c==='{')depth++;
    else if(c==='}'&&--depth===0){
      let end=i+1;while(/[\s;]/.test(full[end]||''))end++;
      return full.slice(start,end);
    }
  }
  throw new Error('Unclosed function '+startToken);
}
const parserStart=full.indexOf('function hvXmlDecode');
const parserEnd=full.indexOf('function hvCompressImage',parserStart);
const astStart=full.indexOf('/* ======================================================================\n * PHYSICS HUB 6.2.5.56',parserEnd);
const runtimeStart=full.indexOf('/* Runtime adapters: AST -> exam builder / split-screen import workspace. */',astStart);
assert(parserStart>=0&&parserEnd>parserStart&&astStart>parserEnd&&runtimeStart>astStart,'Parser engine sections not found');
const parserSource=full.slice(parserStart,parserEnd)+'\n'+full.slice(astStart,runtimeStart);
const pipelineSource=[
  extract('hvAnalyzeAssignmentSource = function(options) {'),
  extract('function hvExamNormalizeParserQuestionKeys(parsed){'),
  extract('function hvExamAllocatePoints10(questions){'),
  extract('hvApplyParsedQuestions = function(parsed) {'),
  extract('function hvOpenExamImportWorkspace(parsed){')
].join('\n');

function escapeHtml(value){return String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
function xmlEscape(value){return String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function paragraph(text){return `<w:p><w:r><w:t>${xmlEscape(text)}</w:t></w:r></w:p>`;}
function textRun(text){return `<w:r><w:t xml:space="preserve">${xmlEscape(text)}</w:t></w:r>`;}
function tabRun(){return '<w:r><w:tab/></w:r>';}
function underlineBlankRun(){return '<w:r><w:rPr><w:u w:val="single"/></w:rPr><w:t xml:space="preserve">   </w:t></w:r>';}
function underlineTextRun(text){return `<w:r><w:rPr><w:u w:val="single"/></w:rPr><w:t xml:space="preserve">${xmlEscape(text)}</w:t></w:r>`;}
function paragraphRuns(...runs){return `<w:p>${runs.join('')}</w:p>`;}
function table(rows){return `<w:tbl>${rows.map(row=>`<w:tr>${row.map(cell=>`<w:tc><w:p><w:r><w:t>${xmlEscape(cell)}</w:t></w:r></w:p></w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>`;}
function docx(nodes){return `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${nodes.join('')}</w:body></w:document>`;}

function makeHarness({throwOnText='',throwOnApply=false,throwOnWorkspace=false,throwOnParse=false}={}){
  const logs={error:[],warn:[],toast:[]};
  class El{
    constructor(id=''){this.id=id;this.value='';this.textContent='';this.innerHTML='';this.checked=false;this.hidden=false;this.disabled=false;this.dataset={};this.classList={remove(){},add(){},toggle(){}};}
    querySelectorAll(){return [];}
    querySelector(){return null;}
  }
  const ids=['assignmentDescription','assignmentTitle','assignmentType','assignmentAnswerKey','assignmentRubricGuide','assignmentTopic','analyzeAssignmentBtn','assignmentParserStatus','hvImportTitle','hvImportStats','hvImportReviewCount','hvImportExamCodeWrap','hvImportExamCodeSelect','hvImportSourceText','hvImportQuestionList','hvImportDistribution','hvImportJumpReview','hvImportOnlyReview'];
  const elements=new Map(ids.map(id=>[id,new El(id)]));
  const list=elements.get('hvImportQuestionList');
  const rootEl=new El('hvExamImportWorkspace');
  rootEl.querySelector=(selector)=>elements.get(String(selector).replace(/^#/,''))||null;
  rootEl.querySelectorAll=()=>[];
  rootEl.classList={remove(){},add(){}};
  const document={
    getElementById(id){return id==='hvExamImportWorkspace'?rootEl:(elements.get(id)||null);},
    createElement(){return new El('created');},
    querySelector(){return null;},head:{appendChild(){}},body:{appendChild(){}}
  };
  elements.get('assignmentTitle').value='E2E fixture';
  elements.get('assignmentType').value='Hỗn hợp';
  const window={pdfjsLib:{OPS:{}},hvShortAnswerList:[],hvAssignmentSourceImages:[],hvAssignmentInlineImages:[],HV_EXAM_ON_SURGICAL_HEAL:null};
  const context={
    window,document,console:{error:(...args)=>logs.error.push(args),warn:(...args)=>logs.warn.push(args),log(){}},
    performance:{now:()=>Date.now()},TextEncoder,TextDecoder,Uint8Array,Uint32Array,Uint16Array,Uint8ClampedArray,DataView,
    Blob,Response,URL,atob,btoa,DecompressionStream,Map,Set,Math,Number,String,Array,Object,RegExp,JSON,Date,Promise,Error,Intl,
    escapeHtml,showToast:(...args)=>logs.toast.push(args),
    hvExamWorkspaceEnsure:()=>rootEl,hvExamImportSetPane:()=>{},
    onAssignTypeChange(){},renderMCQBuilder(){},renderTFBuilder(){},renderAssignmentAttachList(){},
    renderShortAnswerBuilder(){},hvRenderExamMath(){return Promise.resolve(false);},
    hvMCQHasCorrect(q){return Array.isArray(q?.correct)?q.correct.length>0:Number.isInteger(q?.correct)&&q.correct>=0;},
    hvAssignmentSourceRaw:'',hvAssignmentSourceAST:null,hvAssignmentSourceTables:[],hvAssignmentSourceImages:[],hvAssignmentSourceWarnings:[],hvAssignmentInlineImages:[],
    mcqList:[],tfList:[],hvShortAnswerList:[]
  };
  vm.createContext(context);
  vm.runInContext(documentIntelligenceSource,context,{filename:'52-document-intelligence.js'});
  vm.runInContext(parserSource,context,{filename:'physics-hub-parser.js'});
  const realPreview=context.hvExamPreviewStemHTML;
  context.hvExamPreviewStemHTML=function(q,images){if(throwOnText&&String(q?.text||'').includes(throwOnText))throw new Error('SIMULATED_CARD_RENDER_FAILURE');return realPreview(q,images);};
  vm.runInContext(pipelineSource,context,{filename:'physics-hub-import-pipeline.js'});
  if(throwOnApply)context.hvApplyParsedQuestions=function(){throw new Error('SIMULATED_APPLY_FAILURE');};
  if(throwOnWorkspace)context.hvOpenExamImportWorkspace=function(){throw new Error('SIMULATED_WORKSPACE_FAILURE');};
  if(throwOnParse)context.hvExamDeterministicParse=function(){throw new Error('SIMULATED_PARSE_FAILURE');};
  return {context,window,logs,elements,list,rootEl};
}
function runPipeline(xml, opts={}){
  const h=makeHarness(opts),blocks=h.context.hvDocxXmlToBlocks(xml);
  h.context.hvAssignmentSourceRaw=blocks.text;
  h.context.hvAssignmentSourceTables=blocks.tables;
  h.context.hvAssignmentSourceAST=blocks.ast;
  h.context.hvAssignmentSourceImages=blocks.imageRefs||[];
  h.context.hvAnalyzeAssignmentSource({ast:blocks.ast,tables:blocks.tables,tablesAfterDapAn:blocks.tablesAfterDapAn,images:blocks.imageRefs||[],openWorkspace:true});
  const parsed=h.window.hvLastParsedExam;
  assert(parsed&&Array.isArray(parsed.questions),'Analyze must preserve a parsed question array');
  return {h,blocks,parsed};
}
function stats(parsed){
  const q=parsed.questions||[],types={mcq:0,tf:0,short:0,essay:0},letters={A:0,B:0,C:0,D:0},tf={true:0,false:0};
  for(const x of q){
    if(['SINGLE_CHOICE','MULTIPLE_CHOICE'].includes(x.type))types.mcq++;
    else if(x.type==='TRUE_FALSE'){types.tf++;for(const st of x.subitems||[]){if(st.is_correct===true)tf.true++;else if(st.is_correct===false)tf.false++;}}
    else if(x.type==='SHORT_ANSWER')types.short++;else if(x.type==='ESSAY')types.essay++;
    for(const a of x.correct_answers||[])if(letters[a]!=null)letters[a]++;
  }
  return {total:q.length,...types,letters,tf,warnings:[...new Set([...(parsed.warnings||[]),...q.flatMap(x=>x.warnings||[])])]};
}

// 1. Mixed exam: inline key is not an answer-tail delimiter; final grouped-data table and 1.79 remain attached.
const mixedXml=docx([
  paragraph('PHẦN I. Trắc nghiệm'),paragraph('Câu 1. Chọn nhận định đúng.'),paragraph('A. Phương án A'),paragraph('B. Phương án B'),paragraph('C. Phương án C'),paragraph('D. Phương án D'),paragraph('Đáp án: B'),
  paragraph('Câu 2. Xác định các nhận định sau đúng hay sai.'),paragraph('a) Mệnh đề thứ nhất. -> Đúng'),paragraph('b) Mệnh đề thứ hai. -> Sai'),
  paragraph('PHẦN III. Trả lời ngắn'),paragraph('Câu 6. Tính giá trị đại diện của bảng ghép nhóm sau.'),
  table([['Điểm số','[4;5)','[5;6)','[6;7)','[7;8)','[8;9)','[9;10)'],['Số học sinh','4','8','14','14','6','4']]),paragraph('Đáp án: 1,79')
]);
const mixed=runPipeline(mixedXml),mixedStats=stats(mixed.parsed);
assert.equal(mixed.parsed.questions.length,3,'Inline answer must not truncate following question');
assert.equal(mixed.parsed.questions[0].correct_answers[0],'B','Inline MCQ answer should remain attached to Q1');
const q6=mixed.parsed.questions.find(q=>q.questionIndex===6)||mixed.parsed.questions[1];
assert.equal(q6.type,'SHORT_ANSWER','Numeric inline answer should classify as short answer');
assert.equal(q6.correct_answer,'1.79','Comma decimal must normalize to dot');
assert.equal(q6.tables.length,1,'Grouped table must remain attached to current question');
assert.equal(mixedStats.total,3);
assert.equal(mixedStats.tf.true,1,'Inline Đúng marker should be preserved in the TF group');
assert.equal(mixedStats.tf.false,1,'Inline Sai marker should be preserved in the TF group');

// 2. Standalone terminal answer heading plus structured question/answer rows.
const answerTableXml=docx([
  paragraph('PHẦN I. Trắc nghiệm'),paragraph('Câu 1. Chọn đáp án câu một.'),paragraph('A. Một'),paragraph('B. Hai'),paragraph('C. Ba'),paragraph('D. Bốn'),
  paragraph('Câu 2. Chọn đáp án câu hai.'),paragraph('A. Một'),paragraph('B. Hai'),paragraph('C. Ba'),paragraph('D. Bốn'),paragraph('BẢNG ĐÁP ÁN'),
  table([['Số câu','1','2'],['Đáp án','B','A']])
]);
const answerTable=runPipeline(answerTableXml),answerTableStats=stats(answerTable.parsed);
assert.equal(answerTable.blocks.tablesAfterDapAn.length,1,'Standalone BẢNG ĐÁP ÁN should identify the answer table');
assert.equal(answerTable.parsed.questions.length,2);
assert.equal(answerTable.parsed.questions[0].correct_answers[0],'B');
assert.equal(answerTable.parsed.questions[1].correct_answers[0],'A');

// 3. Multiple exam codes: answer records must remain code-scoped until teacher selects one.
const multiCodeXml=docx([
  paragraph('PHẦN I. Trắc nghiệm'),paragraph('Câu 1. Chọn đáp án.'),paragraph('A. Một'),paragraph('B. Hai'),paragraph('C. Ba'),paragraph('D. Bốn'),
  paragraph('Câu 2. Chọn đáp án.'),paragraph('A. Một'),paragraph('B. Hai'),paragraph('C. Ba'),paragraph('D. Bốn'),paragraph('BẢNG ĐÁP ÁN'),
  table([['Câu','Mã đề 101','Mã đề 102'],['1','A','C'],['2','B','D']])
]);
const multiCode=runPipeline(multiCodeXml),multiCodeStats=stats(multiCode.parsed);
assert.deepEqual(Array.from(multiCode.parsed.available_exam_codes),['101','102']);
assert.equal(multiCode.parsed.selected_exam_code,null,'No exam code may be selected automatically');
assert(multiCode.parsed.questions.every(q=>(q.warnings||[]).includes('EXAM_CODE_SELECTION_REQUIRED')),'Unselected multi-code records must not be applied to questions');

// 4. Academic/statistical tables from different subject contexts are retained as data, never answer tables.
const academicXml=docx([
  paragraph('Câu 1. Hóa học: Tính lượng chất trong thí nghiệm.'),table([['Nồng độ (mol)','Số mol','Thể tích (cm³)'],['0,2','0,5','250']]),paragraph('Đáp án: 0,5'),
  paragraph('Câu 2. Vật lí: Dựa vào kết quả đo.'),table([['Thời gian (s)','Vận tốc (m/s)','Điện áp (V)'],['2','4','12']]),paragraph('Đáp án: 4'),
  paragraph('Câu 3. Sinh học: Đọc bảng sinh trưởng.'),table([['Giai đoạn','Chiều cao (cm)','Khối lượng (g)'],['1','12','20'],['2','16','25']]),paragraph('Đáp án: 16'),
  paragraph('Câu 4. Địa lí/Sử: Dựa vào thống kê theo năm.'),table([['Năm','Dân số','Sản lượng','Doanh thu','Tỷ lệ (%)'],['2020','90','12','30','4,5'],['2021','92','14','32','5,1']]),paragraph('Đáp án: 2021')
]);
const academic=runPipeline(academicXml),academicStats=stats(academic.parsed);
assert.equal(academic.blocks.tablesAfterDapAn.length,0,'Academic tables must not be classified as terminal answer tables');
assert.equal(academic.parsed.questions.length,4);
assert(academic.parsed.questions.every(q=>q.tables.length===1),'Each academic data table must attach to its current question');
assert.deepEqual(Array.from(academic.parsed.questions.map(q=>q.correct_answer)),['0.5','4','16','2021']);

// 5. One intentionally broken question card is contained; the rest of the parsed questions survive.
const cardErrorXml=docx([
  paragraph('Câu 1. SIMULATED_CARD_ERROR nội dung cần kiểm tra.'),
  paragraph('Câu 2. Câu còn lại phải tiếp tục hiển thị.'),paragraph('A. Phương án A'),paragraph('B. Phương án B')
]);
const cardError=runPipeline(cardErrorXml,{throwOnText:'SIMULATED_CARD_ERROR'}),cardErrorStats=stats(cardError.parsed);
assert.equal(cardError.parsed.questions.length,2,'A workspace card failure must not replace the question list by one ESSAY');
assert.match(cardError.h.list.innerHTML,/CARD LỖI|Câu 1 · Cần rà soát thủ công/,'The failed card should degrade to a safe minimal card');
assert.match(cardError.h.list.innerHTML,/Câu còn lại phải tiếp tục hiển thị/,'A healthy card after a broken one must remain visible');
assert.equal(cardError.h.logs.error.length,0,'No uncaught parse/apply/workspace console errors should occur in the card-isolation test');
assert.equal(cardError.h.logs.warn.length,1,'The injected single-card failure must be captured as a warning, not escape the map');

// Stage guards: post-parse failures retain the full AST question array; only parse failure may use ESSAY fallback.
const applyFailure=runPipeline(answerTableXml,{throwOnApply:true});
assert.equal(applyFailure.parsed.questions.length,2,'Apply exception must not replace parsed questions with one ESSAY');
assert(applyFailure.parsed.warnings.some(x=>String(x).includes('[stage=apply] SIMULATED_APPLY_FAILURE')));
assert.equal(applyFailure.h.logs.error[0]?.[0],'[PhysicsHub][apply]');
const workspaceFailure=runPipeline(answerTableXml,{throwOnWorkspace:true});
assert.equal(workspaceFailure.parsed.questions.length,2,'Workspace exception must retain all parsed questions');
assert(workspaceFailure.parsed.warnings.some(x=>String(x).includes('[stage=workspace] SIMULATED_WORKSPACE_FAILURE')));
assert.match(workspaceFailure.h.list.innerHTML,/Hiển thị tối giản do workspace gặp lỗi/,'Workspace failure should render safe minimal cards');
assert.equal(workspaceFailure.h.logs.error[0]?.[0],'[PhysicsHub][workspace]');
const parseFailure=runPipeline(answerTableXml,{throwOnParse:true});
assert.equal(parseFailure.parsed.questions.length,1,'Only a genuine parse exception may fall back to the original text as one ESSAY');
assert.equal(parseFailure.parsed.questions[0].type,'ESSAY');
assert.equal(parseFailure.parsed.questions[0].confidence_score,.1);
assert.equal(parseFailure.parsed.questions[0].confidence,.1);
assert.equal(parseFailure.parsed.source_error.stage,'parse');
assert.equal(parseFailure.h.logs.error[0]?.[0],'[PhysicsHub][parse]');

// 6. English: 18 MCQs, DOCX tabbed two-column option pairs, preserved underline blanks, and exact 10-point allocation.
const english18Nodes=[paragraph('PHẦN I. English multiple choice'),paragraph('Question 1. Complete the sentence:') ,paragraphRuns(underlineBlankRun()),paragraphRuns(textRun('A. rapid'),tabRun(),textRun('C. crowded')),paragraphRuns(textRun('B. empty'),tabRun(),textRun('D. busy'))];
english18Nodes.push(paragraph('Question 2. Select the option from a borderless table.'),table([['A. swift\tC. slow'],['B. idle\tD. fast']]));
for(let n=3;n<=18;n++)english18Nodes.push(paragraph(`Question ${n}. Select the correct option.`),paragraph('A. first  B. second  C. third  D. fourth'));
const english18=runPipeline(docx(english18Nodes)),english18Qs=english18.parsed.questions;
assert.equal(english18Qs.length,18,'English multiple-choice source must yield 18/18 questions');
assert(english18Qs.every(q=>q.type==='SINGLE_CHOICE'),'All 18 English questions should remain MCQ');
assert.deepEqual(Array.from(english18Qs[0].options.map(o=>o.label)),['A','B','C','D'],'Tabbed A/C and B/D layout must be restored into A/B/C/D order');
assert.match(english18Qs[0].options[0].content,/rapid/,'Option A must retain rapid');
assert.match(english18Qs[0].options[2].content,/crowded/,'Option C must retain crowded');
assert.match(english18Qs[0].text,/_{6}/,'A DOCX underline whitespace run must be preserved as six underscores');
const english18Total=english18Qs.reduce((sum,q)=>sum+Number(q.points||0),0);
assert.equal(Number(english18Total.toFixed(2)),10,'18 MCQs must total exactly 10.00 points');
assert(english18Qs.slice(0,17).every(q=>Number(q.points)===.56),'First 17 questions should receive 0.56 points');
assert.equal(Number(english18Qs[17].points),.48,'Rounding remainder should be placed on the final question');
assert.deepEqual(Array.from(english18Qs[1].options.map(o=>o.label)),['A','B','C','D'],'Two-column borderless table cells must split every inline option label');
assert.match(english18Qs[1].options[0].content,/swift/,'Table option A text must remain attached');
assert.match(english18Qs[1].options[2].content,/slow/,'Table option C text must remain attached');
assert.match(english18.h.list.innerHTML,/0\.56 điểm/,'Import workspace cards must display per-question points');
assert.match(english18.h.elements.get('hvImportStats').textContent,/10\.00\/10 điểm/,'Import workspace must display the total 10.00/10');

// 7. English underlined-part / find-the-error / pronunciation: underlines remain visible but never guess a key.
const englishUnderlineXml=docx([
  paragraph('PHẦN I. English'),paragraph('Question 1. Find the error in the underlined part. Mr. B. Smith met Dr. A. Jones at 8 a.m. in the U.S.'),paragraph('A. She'),paragraphRuns(textRun('B. '),underlineTextRun('has')),paragraph('C. went'),paragraph('D. yesterday'),
  paragraph('Question 2. Choose the word with a different sound in the underlined part.'),paragraph('A. cat'),paragraphRuns(textRun('B. '),underlineTextRun('school')),paragraph('C. call'),paragraph('D. cake')
]);
const englishUnderline=runPipeline(englishUnderlineXml);
assert.equal(englishUnderline.parsed.questions.length,2,'Find-error and pronunciation questions must remain separate');
assert(englishUnderline.parsed.questions.every(q=>q.type==='SINGLE_CHOICE'),'Underlined-part questions should remain MCQ');
assert(englishUnderline.parsed.questions.every(q=>(q.correct_answers||[]).length===0),'Underline in an English error/pronunciation prompt must not be treated as an answer key');
assert.match(englishUnderline.h.list.innerHTML,/<u class="hv-exam-preserved-underline">has<\/u>/,'Underlined text inside an option must render as underline');
assert.match(englishUnderline.h.list.innerHTML,/<u class="hv-exam-preserved-underline">school<\/u>/,'Pronunciation underline must remain visible');
assert.equal(englishUnderline.h.context.hvExamSplitInlineOptions('Mr. B. Smith met Dr. A. Jones at 8 a.m. in the U.S.').length,1,'Abbreviations must not be split as option labels');

// 8. English cloze: inline (1), [2], and ___(2)___ markers remain inside shared reading context.
const cloze=runPipeline(docx([
  paragraph('Read the passage and complete the text.'),paragraph('Many animals adapt to climate. The missing words are (1) ______ and [2] ___(2)___ in the final sentence.'),
  paragraph('Question 1. Choose the best word for blank (1).'),paragraph('A. rapid  B. slowly  C. crowded  D. empty')
]));
assert.equal(cloze.parsed.questions.length,1,'Cloze tokens (1), [2], and ___(2)___ must not be split into phantom questions');
assert.match(cloze.parsed.questions[0].shared_context,/\(1\) ______/,'Cloze blank (1) should remain in shared context');
assert.match(cloze.parsed.questions[0].shared_context,/\[2\] ___\(2\)___/,'Indexed cloze blank should remain intact in shared context');

// 9. Math/physics mixed exam with explicit section quotas, a TF group, short-answer table and inline formula.
const mathPhysics=runPipeline(docx([
  paragraph('PHẦN I. Trắc nghiệm (3,0 điểm)'),paragraph('Câu 1. Chọn định luật phù hợp.'),paragraph('A. Định luật A'),paragraph('B. Định luật B'),paragraph('C. Định luật C'),paragraph('D. Định luật D'),
  paragraph('Câu 2. Chọn biểu thức đúng.'),paragraph('A. F = ma  B. F = mv  C. F = m/a  D. F = a/m'),
  paragraph('PHẦN II. Đúng/Sai (4,0 điểm)'),paragraph('Câu 3. Xác định các nhận định sau.'),paragraph('a) Lực là đại lượng vectơ. -> Đúng'),paragraph('b) Công thức F = ma luôn đúng trong cơ học cổ điển. -> Đúng'),paragraph('c) Đơn vị lực là jun. -> Sai'),paragraph('d) Khối lượng có đơn vị kg. -> Đúng'),
  paragraph('PHẦN III. Trả lời ngắn (3,0 điểm)'),paragraph('Câu 4. Dựa vào bảng số liệu, tính giá trị cần tìm theo công thức $F=ma$.'),table([['Khối lượng (kg)','Gia tốc (m/s²)','Lực (N)'],['2','3','6'],['4','2','8']]),paragraph('Đáp án: 6')
]));
assert.equal(mathPhysics.parsed.questions.length,4,'Mixed math/physics question count must be retained');
assert.deepEqual(Array.from(mathPhysics.parsed.questions.map(q=>q.type)),['SINGLE_CHOICE','SINGLE_CHOICE','TRUE_FALSE','SHORT_ANSWER']);
assert.equal(mathPhysics.parsed.questions[0].points,1.5,'Part I 3.0 points must be split over two MCQs');
assert.equal(mathPhysics.parsed.questions[1].points,1.5);
assert.equal(mathPhysics.parsed.questions[2].points,4,'True/false statements must be scored as one grouped question');
assert.equal(mathPhysics.parsed.questions[3].points,3,'Short-answer part should keep its explicit 3-point quota');
assert.equal(Number(mathPhysics.parsed.questions.reduce((sum,q)=>sum+Number(q.points||0),0).toFixed(2)),10);
assert.equal(mathPhysics.parsed.questions[3].tables.length,1,'Physics data table must remain attached to its question');
assert.match(mathPhysics.parsed.questions[3].text,/F=ma/,'Inline formula must remain in the question text');

// 10. Chemistry/biology: experimental data tables are retained as academic data, not misread as answer-key tables.
const chemBio=runPipeline(docx([
  paragraph('Câu 1. Hóa học: Dựa vào bảng thí nghiệm và phương trình 2H₂ + O₂ → 2H₂O, điền giá trị ______.'),
  table([['Lần đo','Nồng độ (mol/L)','Thể tích (mL)'],['1','0,2','100'],['2','0,4','100']]),paragraph('Đáp án: 0,4'),
  paragraph('Câu 2. Sinh học: Dựa vào bảng sinh trưởng, hoàn thành kết luận ______.'),
  table([['Ngày','Chiều cao (cm)','Khối lượng (g)'],['1','3','1,2'],['2','5','1,8']]),paragraph('Đáp án: tăng')
]));
assert.equal(chemBio.parsed.questions.length,2,'Chemistry and biology questions must both survive');
assert(chemBio.parsed.questions.every(q=>q.tables.length===1),'Both experimental tables must remain attached to their questions');
assert.equal(chemBio.blocks.tablesAfterDapAn.length,0,'Experimental tables must not be reclassified as answer tables');
assert.match(chemBio.parsed.questions[0].text,/2H₂ \+ O₂/,'Chemical equation must be preserved');
assert.match(chemBio.parsed.questions[0].text,/______/, 'Fill-in blank must be preserved');

// 11. Literature/history/geography shared reading context with a), b), c) remains ESSAY, never TF.
const readingEssay=runPipeline(docx([
  paragraph('Đọc đoạn trích sau và trả lời các câu hỏi:'),paragraph('Đoạn trích: Tư liệu lịch sử và bối cảnh địa lí được trình bày trong văn bản này.'),
  paragraph('Câu 1. Phân tích nội dung đoạn trích.'),paragraph('a) Xác định phương thức biểu đạt chính.'),paragraph('b) Nêu nội dung lịch sử được phản ánh.'),paragraph('c) Liên hệ đặc điểm địa lí của khu vực.')
]));
assert.equal(readingEssay.parsed.questions.length,1);
assert.equal(readingEssay.parsed.questions[0].type,'ESSAY','a), b), c) in reading comprehension must remain essay sub-ideas');
assert.equal(readingEssay.parsed.questions[0].subitems.length,0,'Essay sub-ideas must not be converted into TF statements');
assert.match(readingEssay.parsed.questions[0].shared_context,/Tư liệu lịch sử/,'Shared reading passage must remain attached');
assert.match(readingEssay.parsed.questions[0].text,/a\) Xác định[\s\S]*b\) Nêu nội dung[\s\S]*c\) Liên hệ/,'All three essay sub-ideas must remain in their original question');
assert(readingEssay.parsed.questions[0].warnings.includes('PARSER_STRUCTURE_UNCERTAIN_REVIEW_REQUIRED'),'Uncertain free-form structure must receive a review flag');

// 12b. Word emits label text and punctuation in different styled runs. The labels
// must survive style markers; the original style metadata must remain available
// to the answer resolver, including the truth marker attached to a TF statement.
const splitRunLabels=runPipeline(docx([
  paragraph('PHẦN II. Đúng/Sai'),paragraph('Câu 1. Xét các nhận định sau.'),
  paragraphRuns(textRun('a'),'<w:r><w:rPr><w:color w:val="FF0000"/></w:rPr><w:t>) Nước sôi ở 100 độ C ở áp suất chuẩn. -&gt; Đúng</w:t></w:r>'),
  paragraphRuns(textRun('b'),'<w:r><w:rPr><w:b/></w:rPr><w:t>) Nước đóng băng ở 10 độ C. -&gt; Sai</w:t></w:r>'),
  paragraph('PHẦN I. Trắc nghiệm'),paragraph('Câu 2. Chọn từ đúng.'),
  paragraphRuns(textRun('A'),'<w:r><w:rPr><w:color w:val="008000"/></w:rPr><w:t>. rapid</w:t></w:r>'),
  paragraph('B. empty'),paragraph('C. crowded'),paragraph('D. busy')
]));
assert.equal(splitRunLabels.parsed.questions.length,2,'Split Word runs must not lose or merge adjacent questions.');
const splitTf=splitRunLabels.parsed.questions.find(q=>q.type==='TRUE_FALSE');
assert(splitTf,'Lowercase a)/b) labels split across Word runs must still become a TF card inside PHẦN II.');
assert.deepEqual(Array.from(splitTf.subitems.map(x=>x.label)),['a','b']);
assert.deepEqual(Array.from(splitTf.subitems.map(x=>x.is_correct)),[true,false],'Inline Đúng/Sai markers must auto-select the respective statements.');
assert(splitTf.subitems.some(x=>(x.styles||[]).includes('color=ff0000')),'Run styling must survive label-marker normalization.');
const splitMcq=splitRunLabels.parsed.questions.find(q=>q.type==='SINGLE_CHOICE');
assert(splitMcq,'Uppercase A. label split across Word runs must remain a multiple-choice question.');
assert.deepEqual(Array.from(splitMcq.options.map(x=>x.label)),['A','B','C','D']);
assert.match(splitMcq.options[0].content,/rapid/,'Option text after a split styled label must remain attached.');
assert(splitMcq.options[0].styles.includes('color=008000'),'Option color style must be retained after the label marker is removed.');

// A Word run-split a)/b) inside an essay section must remain essay prose, not be promoted to TF.
const splitEssayRuns=runPipeline(docx([
  paragraph('PHẦN III. Tự luận'),paragraph('Câu 3. Đọc đoạn trích và trả lời.'),
  paragraph('Đoạn trích: Một tư liệu lịch sử có nội dung độc lập.'),
  paragraphRuns(textRun('a'),'<w:r><w:rPr><w:color w:val="FF0000"/></w:rPr><w:t>) Xác định nội dung chính của tư liệu.</w:t></w:r>'),
  paragraphRuns(textRun('b'),'<w:r><w:rPr><w:i/></w:rPr><w:t>) Phân tích ý nghĩa của sự kiện.</w:t></w:r>')
]));
assert.equal(splitEssayRuns.parsed.questions.length,1,'Split essay sublabels must stay in a single question.');
assert.equal(splitEssayRuns.parsed.questions[0].type,'ESSAY','Split Word sublabels in a free-response section must not become TRUE_FALSE.');
assert.match(splitEssayRuns.parsed.questions[0].text,/a\) Xác định[\s\S]*b\) Phân tích/,'Both Word-split essay subideas must be retained.');
assert.equal(splitEssayRuns.parsed.questions[0].subitems.length,0,'Essay subideas must not create TF subitems.');

// 12. Legacy assignment scoring: raw max 18 points is displayed as 10-point normalized per-question scores.
function extractFrom(source,startToken){
  const start=source.indexOf(startToken);assert.ok(start>=0,'Missing helper '+startToken);const brace=source.indexOf('{',start);let depth=0,quote=null,escaped=false,line=false,block=false;
  for(let i=brace;i<source.length;i++){const c=source[i],n=source[i+1];if(line){if(c==='\n')line=false;continue;}if(block){if(c==='*'&&n==='/'){block=false;i++;}continue;}if(quote){if(escaped){escaped=false;continue;}if(c==='\\'){escaped=true;continue;}if(c===quote)quote=null;continue;}if(c==='/'&&n==='/'){line=true;i++;continue;}if(c==='/'&&n==='*'){block=true;i++;continue;}if(c==='"'||c==="'"||c==='`'){quote=c;continue;}if(c==='{')depth++;else if(c==='}'&&--depth===0)return source.slice(start,i+1);}
  throw new Error('Unclosed helper '+startToken);
}
const syncSource=fs.readFileSync(path.join(root,'js/features/47-assignment-exam-sync.js'),'utf8');
const syncContext={window:{},Map,Math,Number,String,Array,Object};vm.createContext(syncContext);vm.runInContext(extractFrom(syncSource,'function hv47AssignmentRawMaxPoints(assignment)')+'\n'+extractFrom(syncSource,'function hv47ScalePointsToTen(assignment,rawPoints)')+'\nwindow.hv47AssignmentRawMaxPoints=hv47AssignmentRawMaxPoints;window.hv47ScalePointsToTen=hv47ScalePointsToTen;',syncContext);
const legacy18={questions:Array.from({length:18},()=>({type:'SINGLE_CHOICE',points:1}))};
assert.equal(syncContext.window.hv47AssignmentRawMaxPoints(legacy18),18,'Legacy 18×1 assignment must retain raw max for normalization');
assert.equal(Number(syncContext.window.hv47ScalePointsToTen(legacy18,1).toFixed(2)),.56,'Each legacy question point must display as 0.56/10');
const reviewSource=fs.readFileSync(path.join(root,'js/pages/11-student-submit.js'),'utf8');
const reviewContext={Map,Math,Number,String,Array,Object};vm.createContext(reviewContext);vm.runInContext(extractFrom(reviewSource,'function hvStudentReviewRawMaxPoints(assignment)')+'\n'+extractFrom(reviewSource,'function hvStudentReviewScoreFactor(assignment)')+'\n'+extractFrom(reviewSource,'function hvStudentReviewScaledPoint(value,assignment)'),reviewContext);
assert.equal(Number(reviewContext.hvStudentReviewScaledPoint(1,legacy18).toFixed(2)),.56,'Legacy student review must scale each question earned point to 0.56');
const serverGrading=fs.readFileSync(path.join(root,'supabase/migrations/20261213190000_exam_engine_server_grading.sql'),'utf8');
assert.match(serverGrading,/round\(10\s*\*\s*v_earned\s*\/\s*v_max,\s*2\)/i,'Server grading must normalize total legacy raw points to a score out of 10');

for(const [name,result] of Object.entries({mixed,answerTable,multiCode,academic})){assert.equal(result.h.logs.error.length,0,`${name} pipeline must have zero stage/console errors`);}
assert.equal(cardError.h.logs.error.length,0,'Card-level failures must not leak as console errors');
const summaries={mixed:mixedStats,answerTable:answerTableStats,multiCode:multiCodeStats,academic:academicStats,cardError:cardErrorStats};
console.log('PASS E2E: generic import coverage + 7 required multi-subject/legacy scoring scenarios + parse/apply/workspace fault injection; only parse failure creates ESSAY fallback; isolated card failure retains every other question.');
console.log(JSON.stringify({...summaries,stageFailures:{applyRetained:applyFailure.parsed.questions.length,workspaceRetained:workspaceFailure.parsed.questions.length,parseFallback:parseFailure.parsed.questions.length}},null,2));
