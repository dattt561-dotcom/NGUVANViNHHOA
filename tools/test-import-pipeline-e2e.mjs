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
  extract('hvApplyParsedQuestions = function(parsed) {'),
  extract('function hvOpenExamImportWorkspace(parsed){')
].join('\n');

function escapeHtml(value){return String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
function xmlEscape(value){return String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function paragraph(text){return `<w:p><w:r><w:t>${xmlEscape(text)}</w:t></w:r></w:p>`;}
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

for(const [name,result] of Object.entries({mixed,answerTable,multiCode,academic})){assert.equal(result.h.logs.error.length,0,`${name} pipeline must have zero stage/console errors`);}
assert.equal(cardError.h.logs.error.length,0,'Card-level failures must not leak as console errors');
const summaries={mixed:mixedStats,answerTable:answerTableStats,multiCode:multiCodeStats,academic:academicStats,cardError:cardErrorStats};
console.log('PASS E2E: 5 generic DOCX scenarios + parse/apply/workspace fault injection; only parse failure creates ESSAY fallback; isolated card failure retains every other question.');
console.log(JSON.stringify({...summaries,stageFailures:{applyRetained:applyFailure.parsed.questions.length,workspaceRetained:workspaceFailure.parsed.questions.length,parseFallback:parseFailure.parsed.questions.length}},null,2));
