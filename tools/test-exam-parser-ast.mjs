#!/usr/bin/env node
/**
 * AST-Based Self-Healing Exam Engine regression tests.
 * Run: node tools/test-exam-parser-ast.mjs
 * Browser-independent unit fixtures; Node built-ins only; no network / LLM.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const full=fs.readFileSync(path.resolve(here,'../js/pages/12-teacher-assignments.js'),'utf8');
const start=full.indexOf('function hvXmlDecode');
const end=full.indexOf('function hvCompressImage',start);
const astStart=full.indexOf('/* ======================================================================\n * PHYSICS HUB 6.2.5.11',end);
const runtimeStart=full.indexOf('/* Runtime adapters: AST -> exam builder / split-screen import workspace. */',astStart);
assert(start>=0&&end>start&&astStart>end&&runtimeStart>astStart,'Parser AST source boundaries missing.');
const parserSource=full.slice(start,end)+'\n'+full.slice(astStart,runtimeStart);
assert(!/HVAIRouter|ai-orchestrator|functions\.invoke|fetch\s*\(/i.test(parserSource),'Deterministic parser must not call AI/API/network.');

const context={
  window:{pdfjsLib:{OPS:{}}},console,performance:{now:()=>Date.now()},
  TextEncoder,TextDecoder,Uint8Array,Uint32Array,Uint16Array,Uint8ClampedArray,DataView,
  Blob,Response,URL,atob,btoa,DecompressionStream,
  document:{createElement:()=>({width:0,height:0,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:()=>{},drawImage:()=>{}}),toDataURL:()=> 'data:image/png;base64,AAAA'})},
  Map,Set,Math,Number,String,Array,Object,RegExp,JSON,Date,Promise,Error,Intl
};
vm.createContext(context);
vm.runInContext(parserSource+`\nglobalThis.__api={
  hvXmlTree,hvXmlChildren,hvXmlText,hvXmlAttr,hvDocxXmlToBlocks,hvDocxInlineText,hvDocxRunStyles,
  hvExamDeterministicParse,hvExamBuildTextAST,hvExamBuildHierarchicalAST,hvExamResolveVotes,hvExamVoteMCQ,
  hvExamInvariantAudit,hvExamPdfRunningHeaderFilter,hvPdfFindColumns,hvPdfRows,hvPdfRowsToText,
  hvPdfColorHex,hvPdfDetectGridTables,hvPdfComposeScriptRuns,hvExamParseAnswerKey,hvExamToTF,
  hvExamExportGoogleFormsQuiz,hvExamMixVariants,hvExamExportRunner,hvOMMLNodeToLatex,hvExamStyles,
  hvExamSplitInlineOptions,hvExamTableLooksLikeAnswer,hvResolveZipPath
};`,context);
const api=context.__api;

// Suite 1 — DOCX XML AST preserves order, nested content, superscript/subscript, OMML and images.
const docxXml=`<w:document xmlns:w="w" xmlns:m="m" xmlns:r="r" xmlns:a="a"><w:body>
<w:p><w:r><w:t>PHẦN I. Trắc nghiệm</w:t></w:r></w:p>
<w:p><w:r><w:t>Câu 1. Hạt nhân </w:t></w:r><w:r><w:t>U</w:t></w:r><w:r><w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:t>235</w:t></w:r><w:r><w:rPr><w:vertAlign w:val="subscript"/></w:rPr><w:t>92</w:t></w:r><w:r><w:t> có năng lượng </w:t></w:r><m:oMath><m:f><m:num><m:r><m:t>m</m:t></m:r></m:num><m:den><m:r><m:t>n</m:t></m:r></m:den></m:f></m:oMath></w:p>
<w:p><w:r><w:t>A. Một</w:t></w:r></w:p><w:p><w:r><w:t>B. Hai</w:t></w:r></w:p><w:p><w:r><w:t>C. Ba</w:t></w:r></w:p><w:p><w:r><w:t>D. Bốn</w:t></w:r></w:p>
<w:p><w:r><w:t>PHẦN II. Đúng sai</w:t></w:r></w:p>
<w:p><w:r><w:t>Sử dụng thông tin sau cho Câu 1 và Câu 2:</w:t></w:r></w:p><w:p><w:r><w:t>Cho một thí nghiệm vật lí trong từ trường đều.</w:t></w:r></w:p>
<w:p><w:r><w:t>Câu 1. Chọn đúng hoặc sai.</w:t></w:r></w:p><w:p><w:r><w:t>a) Ý thứ nhất b) Ý thứ hai c) Ý thứ ba d) Ý thứ tư</w:t></w:r></w:p>
<w:p><w:r><w:t>PHẦN III. Trả lời ngắn</w:t></w:r></w:p><w:p><w:r><w:t>Câu 1. Tính giá trị A.</w:t></w:r></w:p><w:p><w:r><w:t>Câu 2. Tính giá trị B.</w:t></w:r></w:p><w:p><w:r><w:t>HẾT</w:t></w:r></w:p><w:p><w:r><w:t>Giám thị không giải thích thêm.</w:t></w:r></w:p>
<w:tbl><w:tr><w:tc><w:p><w:r><w:t>1</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>2</w:t></w:r></w:p></w:tc></w:tr><w:tr><w:tc><w:p><w:r><w:t>A</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>B</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
<w:tbl><w:tr><w:tc><w:p><w:r><w:t>1</w:t></w:r></w:p></w:tc></w:tr><w:tr><w:tc><w:p><w:r><w:t>SĐĐS</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
<w:tbl><w:tr><w:tc><w:p><w:r><w:t>1</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>2</w:t></w:r></w:p></w:tc></w:tr><w:tr><w:tc><w:p><w:r><w:t>9,63</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>2,4</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
</w:body></w:document>`;
const docx=api.hvDocxXmlToBlocks(docxXml);
assert.equal(docx.ast.type,'exam-document');
assert(docx.ast.blocks.some(b=>b.type==='table'));
assert.match(docx.text,/U\^\{235\}_\{92\}/,'Vertical align superscript/subscript must survive.');
assert.match(docx.text,/\$\\frac\{m\}\{n\}\$/,'OMML fraction should convert to LaTeX.');
const isotopeBlock=docx.ast.blocks.find(b=>b.type==='paragraph'&&b.text.includes('U^{235}'));
assert(isotopeBlock?.runs.some(r=>r.verticalAlign==='superscript'&&r.text==='235'),'DOCX AST must retain w:vertAlign metadata at run level.');
assert(isotopeBlock?.runs.some(r=>r.verticalAlign==='subscript'&&r.text==='92'),'DOCX AST must retain subscript metadata at run level.');
assert.equal(docx.tables.length,3);

// Suite 2 — Hierarchical grammar: three sections, one TF card with four subitems, shared context.
const parsed=api.hvExamDeterministicParse(docx.text,{ast:docx.ast,tables:docx.tables});
assert.equal(parsed.schema_version,'physics-hub-exam-ast/1.0');
assert.equal(parsed.sections.length,3);
assert.deepEqual(Array.from(parsed.sections,s=>s.section_index),[1,2,3]);
assert.equal(parsed.questions.filter(q=>['SINGLE_CHOICE','MULTIPLE_CHOICE'].includes(q.type)).length,1);
const tf=parsed.questions.find(q=>q.type==='TRUE_FALSE');
assert(tf,'TRUE_FALSE card should be a single parent question.');
assert.equal(tf.subitems.length,4,'Four a/b/c/d statements must stay in one card.');
assert.equal(tf.group_context.includes('thí nghiệm vật lí'),true,'Shared context should be attached to target group.');
assert.equal(parsed.groups[0].questions[0].id,tf.id,'QuestionGroup should contain nested question nodes, not only text lines or detached IDs.');
assert.deepEqual(Array.from(tf.subitems,s=>s.is_correct),[false,true,true,false]);
const shorts=parsed.questions.filter(q=>q.type==='SHORT_ANSWER');
assert.deepEqual(Array.from(shorts,q=>q.correct_answer),['9.63','2.4']);
assert(!parsed.questions.some(q=>q.text.includes('Giám thị không giải thích thêm')));
const noEndMarker=api.hvExamDeterministicParse('PHẦN I\nCâu 1. Chọn đáp án.\nA. Một\nB. Hai\nC. Ba\nD. Bốn\n1-B',{});
assert.deepEqual(Array.from(noEndMarker.questions[0].correct_answers),['B'],'A compact text answer key at the tail must be detected even without HẾT.');

// Suite 3 — Inline subitems, same-line A/B/C/D, run style signals and source conflict voting.
const conflictXml=`<w:document xmlns:w="w"><w:body>
<w:p><w:r><w:t>PHẦN I</w:t></w:r></w:p><w:p><w:r><w:t>Câu 1. Chọn đáp án.</w:t></w:r></w:p><w:p><w:r><w:rPr><w:u w:val="single"/></w:rPr><w:t>[x] A. Alpha</w:t></w:r></w:p><w:p><w:r><w:t>B. Beta</w:t></w:r></w:p><w:p><w:r><w:t>C. Gamma</w:t></w:r></w:p><w:p><w:r><w:t>D. Delta</w:t></w:r></w:p>
</w:body></w:document>`;
const conflictDoc=api.hvDocxXmlToBlocks(conflictXml);
const conflictTable={id:1,answerArea:true,rows:[['1'],['B']]};
const conflictParsed=api.hvExamDeterministicParse(conflictDoc.text,{ast:conflictDoc.ast,tables:[conflictTable]});
assert.equal(conflictParsed.questions[0].options.length,4,'Inline choices must become four structured options.');
assert.equal(conflictParsed.questions[0].answer_status,'CONFLICT_DETECTED','Direct option marker vs answer table must surface conflict.');
assert(conflictParsed.conflicts.some(c=>c.code==='CONFLICT_DETECTED'));

const styleXml=`<w:document xmlns:w="w"><w:body><w:p><w:r><w:t>PHẦN I</w:t></w:r></w:p><w:p><w:r><w:t>Câu 1. Chọn một.</w:t></w:r></w:p>
<w:p><w:r><w:t>A. A</w:t></w:r></w:p><w:p><w:r><w:t>B. B</w:t></w:r></w:p>
<w:p><w:r><w:rPr><w:b/><w:u w:val="single"/><w:color w:val="FF0000"/></w:rPr><w:t>C. C</w:t></w:r></w:p><w:p><w:r><w:t>D. D</w:t></w:r></w:p>
</w:body></w:document>`;
const style=api.hvDocxXmlToBlocks(styleXml),styleParsed=api.hvExamDeterministicParse(style.text,{ast:style.ast,tables:style.tables});
assert.deepEqual(Array.from(styleParsed.questions[0].correct_answers),['C'],'Underline/color/bold vote should detect the one style outlier.');

const multiAnswerQuestion={id:'multi-answer',type:'SINGLE_CHOICE',section_index:1,questionIndex:7,options:[{label:'A',content:'Alpha',styles:[]},{label:'B',content:'Beta',styles:[]},{label:'C',content:'Gamma',styles:[]},{label:'D',content:'Delta',styles:[]}],correct_answers:[],warnings:[],conflicts:[],explanation:'',sourceOrder:7};
api.hvExamResolveVotes([multiAnswerQuestion],{records:[{type:'mcq',number:7,token:'A,C',sectionIndex:1}],available_exam_codes:[]},{});
assert.equal(multiAnswerQuestion.type,'MULTIPLE_CHOICE','Two valid keys in the same answer-table signal must form a multiple-answer MCQ, not a conflict.');
assert.deepEqual(Array.from(multiAnswerQuestion.correct_answers),['A','C']);

const explanationQuestion={id:'explain-answer',type:'SINGLE_CHOICE',section_index:1,questionIndex:3,options:[{label:'A',content:'A',styles:[]},{label:'B',content:'B',styles:[]},{label:'C',content:'C',styles:[]},{label:'D',content:'D',styles:[]}],correct_answers:[],warnings:[],conflicts:[],explanation:'Lời giải: Chọn B vì định luật bảo toàn.',sourceOrder:3};
api.hvExamResolveVotes([explanationQuestion],{records:[],available_exam_codes:[]},{});
assert.deepEqual(Array.from(explanationQuestion.correct_answers),['B'],'Explanation conclusion is a valid low-confidence answer signal.');

// Suite 4 — Answer resolver does not guess repeated section indices without section mapping.
const duplicateQuestions=[
  {type:'SINGLE_CHOICE',section_index:1,questionIndex:1,options:[{label:'A'},{label:'B'}],correct_answers:[],warnings:[],sourceOrder:1},
  {type:'SINGLE_CHOICE',section_index:3,questionIndex:1,options:[{label:'A'},{label:'B'}],correct_answers:[],warnings:[],sourceOrder:2}
];
const duplicateRecords={records:[{type:'mcq',number:1,token:'A',sectionIndex:null}],available_exam_codes:[],mcq:[{type:'mcq',number:1,token:'A'}],tf:[],short:[]};
api.hvExamResolveVotes(duplicateQuestions,duplicateRecords,{});
assert(duplicateQuestions.every(q=>q.warnings.includes('AMBIGUOUS_ANSWER_KEY')),'Ambiguous duplicate question numbers must not be guessed across sections.');

// Suite 5 — Multi-code keys require explicit selection, then apply chosen code only.
const multiTables=[{id:2,answerArea:true,rows:[['Câu','Mã đề 101','Mã đề 102'],['1','A','B']]}];
const multiKeys=api.hvExamParseAnswerKey('',multiTables);
assert.deepEqual(Array.from(multiKeys.available_exam_codes),['101','102']);
const multiQ=[{id:'q1',type:'SINGLE_CHOICE',section_index:1,questionIndex:1,options:[{label:'A',content:'Alpha',styles:[]},{label:'B',content:'Beta',styles:[]}],correct_answers:[],warnings:[],conflicts:[],explanation:'',sourceOrder:1}];
api.hvExamResolveVotes(multiQ,multiKeys,{});assert(multiQ[0].warnings.includes('EXAM_CODE_SELECTION_REQUIRED'));
api.hvExamResolveVotes(multiQ,multiKeys,{examCode:'102'});assert.deepEqual(Array.from(multiQ[0].correct_answers),['B']);

// Suite 6 — PDF geometric AST preserves two-column ordering, vector/table and running header filtering.
const pdfItems=[];for(let y=700;y>=500;y-=20){pdfItems.push({text:'L'+y,x0:40,x1:100,width:60,y,height:10,fontName:'F1'});pdfItems.push({text:'R'+y,x0:340,x1:400,width:60,y,height:10,fontName:'F1'});}
const cols=api.hvPdfFindColumns(pdfItems,600);assert(cols&&cols.left.length===11&&cols.right.length===11);
const scriptRuns=api.hvPdfComposeScriptRuns([{text:'U',x0:10,x1:18,y:100,height:10},{text:'235',x0:19,x1:32,y:104,height:6}]);
assert(scriptRuns[0].text.includes('^{235}'),'PDF superscript positioning should be recomposed.');
const pages=[1,2,3].map(page=>({page,blocks:[{text:'TRƯỜNG THCS VĨNH HÒA'},{text:'Câu '+page+'. Câu hỏi'},{text:'Trang '+page}]}));
const removed=api.hvExamPdfRunningHeaderFilter(pages);assert(removed.includes('truong thcs vinh hoa'));assert(pages.every(p=>p.blocks.length===1));

// Suite 7 — Local auditor repairs a broken split when the source block has a valid A-D run.
const broken={id:'heal1',type:'SINGLE_CHOICE',options:[{label:'A'},{label:'A'}],warnings:['OPTION_COUNT_MISMATCH'],source:{raw:'Câu 1. Nội dung\nA. Một\nB. Hai\nC. Ba\nD. Bốn'}};
const audit=api.hvExamInvariantAudit([broken],{mcq:[],tf:[],short:[]},{});
assert.deepEqual(Array.from(broken.options,o=>o.label),['A','B','C','D']);
assert(audit.healed.includes('heal1'));

// Suite 8 — Canonical JSON and downstream exporters.
const exported=api.hvExamExportGoogleFormsQuiz(parsed);assert.equal(exported.settings.quizSettings.isQuiz,true);assert(exported.items.length>0);
assert.equal(api.hvExamExportRunner(parsed).schema_version,'physics-hub-exam-ast/1.0');
assert.equal(api.hvExamMixVariants(styleParsed,3).length,3);
const mixedMulti=api.hvExamMixVariants({questions:[{type:'MULTIPLE_CHOICE',options:[{label:'A',content:'same'},{label:'B',content:'same'},{label:'C',content:'third'},{label:'D',content:'fourth'}],correct_answers:['A','C']}]},4);
assert(mixedMulti.every(v=>v.questions[0].correct_answers.length===2&&v.questions[0].options.filter(o=>o.is_correct).length===2),'Variant mixer must preserve two correct answers even when option contents are duplicated.');

// Suite 9 — Parser is deterministic and has no AI/HTTP dependency.
const again=api.hvExamDeterministicParse(docx.text,{ast:docx.ast,tables:docx.tables});
assert.deepEqual(Array.from(again.questions,q=>q.id),Array.from(parsed.questions,q=>q.id));
assert(!/HVAIRouter|ai-orchestrator|fetch\s*\(/i.test(parserSource));
console.log('PASS 9 AST suites: DOCX XML/OMML/vertAlign/textbox; hierarchical groups/TF cards; multi-signal conflicts; section-safe key matching; multi-code keys; PDF layout/script runs/header filter; surgical self-heal; canonical exporters; deterministic no-LLM execution.');
