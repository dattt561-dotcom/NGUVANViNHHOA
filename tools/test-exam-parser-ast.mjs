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
const astStart=full.indexOf('/* ======================================================================\n * PHYSICS HUB 6.2.5.12',end);
const runtimeStart=full.indexOf('/* Runtime adapters: AST -> exam builder / split-screen import workspace. */',astStart);
assert(start>=0&&end>start&&astStart>end&&runtimeStart>astStart,'Parser AST source boundaries missing.');
assert.equal((full.match(/function hvExamDeterministicParse\s*\(/g)||[]).length,1,'There must be exactly one canonical parser entry point.');
assert.equal((full.match(/function hvAnalyzeAssignmentSource\s*\(/g)||[]).length,0,'The legacy declaration must not override the AST-aware assignment.');
assert.equal((full.match(/hvAnalyzeAssignmentSource\s*=\s*function/g)||[]).length,1,'There must be one AST-aware UI analysis adapter.');
assert.equal((full.match(/function hvApplyParsedQuestions\s*\(/g)||[]).length,0,'The legacy question adapter must not override the AST importer.');
assert.equal((full.match(/hvApplyParsedQuestions\s*=\s*function/g)||[]).length,1,'There must be one hierarchical AST importer.');
assert.equal((full.match(/renderTFBuilder\s*=\s*function/g)||[]).length,0,'The stale TF renderer override must not replace the grouped-card renderer.');
const parserSource=full.slice(start,end)+'\n'+full.slice(astStart,runtimeStart);
assert(!/HVAIRouter|ai-orchestrator|functions\.invoke|fetch\s*\(/i.test(parserSource),'Deterministic parser must not call AI/API/network.');

const context={
  window:{pdfjsLib:{OPS:{}}},console,performance:{now:()=>Date.now()},
  TextEncoder,TextDecoder,Uint8Array,Uint32Array,Uint16Array,Uint8ClampedArray,DataView,
  Blob,Response,URL,atob,btoa,DecompressionStream,
  document:{createElement:()=>({width:0,height:0,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:()=>{},drawImage:()=>{}}),toDataURL:()=> 'data:image/png;base64,AAAA'})},
  escapeHtml:s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;').replace(/'/g,'&#39;'),
  Map,Set,Math,Number,String,Array,Object,RegExp,JSON,Date,Promise,Error,Intl
};
vm.createContext(context);
vm.runInContext(parserSource+`\nglobalThis.__api={
  hvXmlTree,hvXmlChildren,hvXmlText,hvXmlAttr,hvDocxXmlToBlocks,hvDocxInlineText,hvDocxRunStyles,
  hvExamDeterministicParse,hvExamBuildTextAST,hvExamBuildHierarchicalAST,hvExamResolveVotes,hvExamVoteMCQ,
  hvExamInvariantAudit,hvExamPdfRunningHeaderFilter,hvExamBuildPdfAST,hvExamGroupTFBuilderCards,hvPdfFindColumns,hvPdfRows,hvPdfRowsToText,
  hvPdfColorHex,hvPdfDetectGridTables,hvPdfComposeScriptRuns,hvExamParseAnswerKey,hvExamToTF,
  hvExamExportGoogleFormsQuiz,hvExamMixVariants,hvExamExportRunner,hvOMMLNodeToLatex,hvExamStyles,
  hvExamSplitInlineOptions,hvExamOptionSignals,hvExamOutlierOption,hvExamNormalizeLatex,hvExamPackShortAnswerKeys,hvExamUnpackShortAnswerKeys,hvExamHydrateShortAnswerKeys,hvExamExpectedShortAnswer,hvExamTableLooksLikeAnswer,hvResolveZipPath,
  hvCfbReadStream,hvMtefToLatex,hvMtefLegacyToLatex,hvExtractMtefLatex,hvExamRichHTML,hvExamPreviewStemHTML,hvExamStripStyle,hvExamSplitDocxParagraph,hvExamDisplayText,hvExamTextRichHTML,hvRenderExamMath,hvExamQuestionStart,hvExamQuestionStartMatch,hvExamPostFlattenBlocks,hvExamMathSourceHTML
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
<w:p><w:r><w:t>Câu 2. Xét hiện tượng thứ hai.</w:t></w:r></w:p><w:p><w:r><w:t>a) Ý hai-a b) Ý hai-b c) Ý hai-c d) Ý hai-d</w:t></w:r></w:p>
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
assert(docx.tables.every(t=>t.answerArea),'Tables that follow the HẾT marker must be retained as answer tables.');
const breaksXml=`<w:document xmlns:w="w"><w:body><w:p><w:r><w:t>alpha</w:t><w:br/><w:t>beta</w:t><w:cr/><w:t>gamma</w:t></w:r></w:p></w:body></w:document>`;
assert.equal(api.hvDocxXmlToBlocks(breaksXml).text,'alpha\nbeta\ngamma','w:br and w:cr must survive as line boundaries.');

// Suite 2 — Hierarchical grammar: three sections, one TF card with four subitems, shared context.
const parsed=api.hvExamDeterministicParse(docx.text,{ast:docx.ast,tables:docx.tables});
assert.equal(parsed.schema_version,'physics-hub-exam-ast/1.0');
assert.equal(parsed.sections.length,3);
assert.deepEqual(Array.from(parsed.sections,s=>s.section_index),[1,2,3]);
assert.equal(parsed.questions.filter(q=>['SINGLE_CHOICE','MULTIPLE_CHOICE'].includes(q.type)).length,1);
const tfCards=parsed.questions.filter(q=>q.type==='TRUE_FALSE');
assert.equal(tfCards.length,2,'Two separate true/false questions must stay two separate cards.');
const tf=tfCards[0];
assert(tf,'TRUE_FALSE card should be a single parent question.');
assert.equal(tf.subitems.length,4,'Four a/b/c/d statements must stay in one card.');
assert.equal(tfCards[1].subitems.length,4,'The second true/false question must retain its own four subitems.');
assert.deepEqual(Array.from(tfCards[1].subitems,s=>s.label),['a','b','c','d'],'True/false statement source order must not be sorted or rewritten.');
assert.equal(tf.group_context.includes('thí nghiệm vật lí'),true,'Shared context should be attached to target group.');
assert.equal(parsed.groups[0].questions[0].id,tf.id,'QuestionGroup should contain nested question nodes, not only text lines or detached IDs.');
assert.equal(parsed.groups[0].questions.length,2,'Shared context group must own both target questions.');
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
const underlineLabelXml=`<w:document xmlns:w="w"><w:body><w:p><w:r><w:t>PHẦN I</w:t></w:r></w:p><w:p><w:r><w:t>Câu 1. Chọn một.</w:t></w:r></w:p>
<w:p><w:r><w:rPr><w:u w:val="single"/></w:rPr><w:t>A.</w:t></w:r><w:r><w:t> A</w:t></w:r></w:p><w:p><w:r><w:t>B. B</w:t></w:r></w:p><w:p><w:r><w:t>C. C</w:t></w:r></w:p><w:p><w:r><w:t>D. D</w:t></w:r></w:p></w:body></w:document>`;
const underlineLabelDoc=api.hvDocxXmlToBlocks(underlineLabelXml),underlineLabelParsed=api.hvExamDeterministicParse(underlineLabelDoc.text,{ast:underlineLabelDoc.ast,tables:underlineLabelDoc.tables});
assert.deepEqual(Array.from(underlineLabelParsed.questions[0].correct_answers),['A'],'Underline applied only to the option label must still be detected.');
const wordCircleXml=`<w:document xmlns:w="w"><w:body><w:p><w:r><w:t>PHẦN I</w:t></w:r></w:p><w:p><w:r><w:t>Câu 1. Chọn một.</w:t></w:r></w:p>
<w:p><w:r><w:rPr><w:encloseCharacters w:val="circle"/></w:rPr><w:t>A.</w:t></w:r><w:r><w:t> Đáp án A</w:t></w:r></w:p><w:p><w:r><w:t>B. Phương án B</w:t></w:r></w:p><w:p><w:r><w:t>C. Phương án C</w:t></w:r></w:p><w:p><w:r><w:t>D. Phương án D</w:t></w:r></w:p></w:body></w:document>`;
const wordCircleDoc=api.hvDocxXmlToBlocks(wordCircleXml),wordCircleParsed=api.hvExamDeterministicParse(wordCircleDoc.text,{ast:wordCircleDoc.ast,tables:wordCircleDoc.tables});
assert.deepEqual(Array.from(wordCircleParsed.questions[0].correct_answers),['A'],'Word w:encloseCharacters circle formatting must mark the enclosed option.');
const italicXml=`<w:document xmlns:w="w"><w:body><w:p><w:r><w:t>PHẦN I</w:t></w:r></w:p><w:p><w:r><w:t>Câu 1. Chọn một.</w:t></w:r></w:p>
<w:p><w:r><w:t>A. A</w:t></w:r></w:p><w:p><w:r><w:t>B. B</w:t></w:r></w:p><w:p><w:r><w:rPr><w:i/></w:rPr><w:t>C. C</w:t></w:r></w:p><w:p><w:r><w:t>D. D</w:t></w:r></w:p></w:body></w:document>`;
const italic=api.hvDocxXmlToBlocks(italicXml),italicParsed=api.hvExamDeterministicParse(italic.text,{ast:italic.ast,tables:italic.tables});
assert.deepEqual(Array.from(italicParsed.questions[0].correct_answers),['C'],'Italic-only style outlier should be eligible as an answer signal.');
const compactOptions=api.hvExamDeterministicParse('PHẦN I\nCâu 1. Chọn một. A. Một B. Hai C. Ba D. Bốn',{ });
assert.equal(compactOptions.questions[0].options.length,4,'A-H options sharing one line must be split into distinct options.');
assert.deepEqual(Array.from(api.hvExamSplitInlineOptions('Câu 1. Tính giá trị A.')),['Câu 1. Tính giá trị A.'],'A terminal capital letter and period in a short-answer stem must not be split as an option.');


const multiAnswerQuestion={id:'multi-answer',type:'SINGLE_CHOICE',section_index:1,questionIndex:7,options:[{label:'A',content:'Alpha',styles:[]},{label:'B',content:'Beta',styles:[]},{label:'C',content:'Gamma',styles:[]},{label:'D',content:'Delta',styles:[]}],correct_answers:[],warnings:[],conflicts:[],explanation:'',sourceOrder:7};
api.hvExamResolveVotes([multiAnswerQuestion],{records:[{type:'mcq',number:7,token:'A,C',sectionIndex:1}],available_exam_codes:[]},{});
assert.equal(multiAnswerQuestion.type,'MULTIPLE_CHOICE','Two valid keys in the same answer-table signal must form a multiple-answer MCQ, not a conflict.');
assert.deepEqual(Array.from(multiAnswerQuestion.correct_answers),['A','C']);

const explanationQuestion={id:'explain-answer',type:'SINGLE_CHOICE',section_index:1,questionIndex:3,options:[{label:'A',content:'A',styles:[]},{label:'B',content:'B',styles:[]},{label:'C',content:'C',styles:[]},{label:'D',content:'D',styles:[]}],correct_answers:[],warnings:[],conflicts:[],explanation:'Lời giải: Chọn B vì định luật bảo toàn.',sourceOrder:3};
api.hvExamResolveVotes([explanationQuestion],{records:[],available_exam_codes:[]},{});
assert.deepEqual(Array.from(explanationQuestion.correct_answers),['B'],'Explanation conclusion is a valid low-confidence answer signal.');

// Suite 22 — Inline answer styles/markers and KaTeX-safe trigonometric operators.
const styleOptions = labels => labels.map((label, i) => ({label, raw:label+'. option', styles:[], explicit:false}));
let marked = api.hvExamDeterministicParse('PHẦN I\nCâu 1. Chọn một.\n*A. Đáp án A\nB. Phương án B\nC. Phương án C\nD. Phương án D',{});
assert.deepEqual(Array.from(marked.questions[0].correct_answers),['A'],'A leading asterisk must mark the option correct.');
marked = api.hvExamDeterministicParse('PHẦN I\nCâu 1. Chọn một.\n[x] A. Đáp án A\nB. Phương án B\nC. Phương án C\nD. Phương án D',{});
assert.deepEqual(Array.from(marked.questions[0].correct_answers),['A'],'[x] must mark the option correct.');
marked = api.hvExamDeterministicParse('PHẦN I\nCâu 1. Chọn một.\nⒶ Đáp án A\nⒷ Phương án B\nⒸ Phương án C\nⒹ Phương án D',{});
assert.deepEqual(Array.from(marked.questions[0].options, o => o.label),['A','B','C','D'],'Circled Unicode option letters must be normalized to A-D.');
assert.deepEqual(Array.from(marked.questions[0].correct_answers),[],'If every option label is circled, the circles are labels rather than answer marks.');
const enclosedCircleXml=`<w:document xmlns:w="w"><w:body>${'<w:p><w:r><w:t>PHẦN I</w:t></w:r></w:p>'}<w:p><w:r><w:t>Câu 1. Chọn một.</w:t></w:r></w:p><w:p><w:r><w:rPr><w:encloseCharacters w:val="circle"/></w:rPr><w:t>A.</w:t></w:r><w:r><w:t> Đáp án A</w:t></w:r></w:p>${['B. Phương án B','C. Phương án C','D. Phương án D'].map(t=>'<w:p><w:r><w:t>'+t+'</w:t></w:r></w:p>').join('')}</w:body></w:document>`;
const enclosedDoc=api.hvDocxXmlToBlocks(enclosedCircleXml);
assert(enclosedDoc.text.includes('enclosed-circle'),'Word w:encloseCharacters must survive DOCX extraction as an inline style marker.');
const enclosedParsed=api.hvExamDeterministicParse(enclosedDoc.text,{ast:enclosedDoc.ast});
assert.deepEqual(Array.from(enclosedParsed.questions[0].correct_answers),['A'],'A uniquely enclosed in a Word circle must be detected as the marked answer.');
marked = api.hvExamDeterministicParse('PHẦN I\nCâu 1. Chọn một.\nⒶ Đáp án A\nB. Phương án B\nC. Phương án C\nD. Phương án D',{});
assert.deepEqual(Array.from(marked.questions[0].correct_answers),['A'],'A unique circled Unicode option must mark that option correct.');
const signal = (styles) => labels => labels.map((label,i)=>({label,raw:label+'. option',styles:styles[i],explicit:false}));
const fourLabels=['A','B','C','D'];
let sty=signal([['underline'],[],[],[]])(fourLabels);
assert(api.hvExamOptionSignals(sty[0],sty).some(x=>x.source==='underline'),'A unique underline on either the option label or full line must be a signal.');
assert.equal(sty.flatMap(o=>api.hvExamOptionSignals(o,sty)).filter(x=>x.source==='underline').length,1,'Underline shared by all four options must not mark all answers.');
for (const [kind,styles] of [
  ['color-outlier',[['color=ff0000'],[],[],[]]],
  ['highlight-outlier',[['highlight=yellow'],[],[],[]]],
  ['shading-outlier',[['fill=ffff00'],[],[],[]]],
  ['bold-outlier',[['bold'],[],[],[]]]
]) {
  sty=signal(styles)(fourLabels);
  assert(api.hvExamOptionSignals(sty[0],sty).some(x=>x.source===kind),'Must detect unique '+kind+' option.');
}
sty=signal([['bold'],['bold'],['bold'],[]])(fourLabels);
assert.equal(sty.flatMap(o=>api.hvExamOptionSignals(o,sty)).filter(x=>x.source==='bold-outlier').length,0,'Three bold options must not cause the single plain option to be treated as correct.');
assert.equal(api.hvExamOutlierOption(sty),null,'Generic style outlier must not reverse a three-bold/one-plain baseline.');
assert.equal(api.hvExamNormalizeLatex('\\Phi=BScot\\alpha'), '\\Phi=BS\\cot\\alpha','Legacy BScot must become BS\\cot.');
assert.equal(api.hvExamNormalizeLatex('sin x + cos y + tan z + cot a'), '\\sin x + \\cos y + \\tan z + \\cot a','Bare trigonometric operators must receive LaTeX control slashes.');
const shortStemEndA=api.hvExamDeterministicParse('PHẦN III\nCâu 1. Tính giá trị A.',{});
assert.equal(shortStemEndA.questions[0].type,'ESSAY','A final A. in a short-answer stem must not produce a phantom MCQ option.');
const packedShortKey=api.hvExamPackShortAnswerKeys('Ghi chú của GV', [{text:'Câu 1',correctAnswer:'9,63'},{text:'Câu 2',correctAnswer:'311'}]);
const unpackedShortKey=api.hvExamUnpackShortAnswerKeys(packedShortKey);
assert.equal(unpackedShortKey.text,'Ghi chú của GV');
assert.deepEqual(Array.from(unpackedShortKey.answers),['9,63','311']);
const safeShortAssignment={answerKey:packedShortKey,shortAnswers:[{text:'Câu 1',points:1},{text:'Câu 2',points:1}]};
const hydratedShorts=api.hvExamHydrateShortAnswerKeys(safeShortAssignment);
assert.deepEqual(Array.from(hydratedShorts,q=>q.correctAnswer),['9,63','311']);
assert(!safeShortAssignment.shortAnswers.some(q=>Object.hasOwn(q,'correctAnswer')),'Teacher hydration must not mutate the public student question data.');
assert.equal(api.hvExamExpectedShortAnswer(safeShortAssignment,1),'311');
const workflow=fs.readFileSync(path.resolve(here,'../js/features/46-exam-workflow.js'),'utf8');
const bubbleStart=workflow.indexOf('function hvShortNormalize('),bubbleEnd=workflow.indexOf('function hvShortGridHTML(',bubbleStart);
assert(bubbleStart>=0&&bubbleEnd>bubbleStart,'The short-answer bubble helpers must remain available.');
const bubbleContext={String,Array,Number,Math,RegExp,JSON};vm.createContext(bubbleContext);
vm.runInContext(workflow.slice(bubbleStart,bubbleEnd)+'\nglobalThis.__bubble={hvShortNormalize,hvShortCells,hvShortCompose,hvShortAllowed};',bubbleContext);
const bubble=bubbleContext.__bubble;
assert.deepEqual(Array.from(bubble.hvShortCells('9,63')),['9',',','6','3']);
assert.deepEqual(Array.from(bubble.hvShortCells('9.63')),['9',',','6','3'],'A typed decimal point must normalize to the comma cell.');
assert.deepEqual(Array.from(bubble.hvShortCells('2,4')),['2',',','4',' ']);
assert.deepEqual(Array.from(bubble.hvShortCells('311')),[' ','3','1','1'],'Three-digit integer keys must occupy columns 2–4.');
assert.deepEqual(Array.from(bubble.hvShortCells('-12')),['-','1','2',' '],'Negative signs must remain in column one.');
assert.equal(bubble.hvShortCompose([' ','3','1','1']),'311');
assert.deepEqual(Array.from(bubble.hvShortAllowed(0)),['-','0','1','2','3','4','5','6','7','8','9']);
assert(bubble.hvShortAllowed(1).includes(',')&&bubble.hvShortAllowed(2).includes(',')&&!bubble.hvShortAllowed(3).includes(','));
assert.match(full,/answerKey:hvExamPackShortAnswerKeys\(answerKey,hvShortAnswerList\)/,'Short-answer keys must be kept in the pre-existing protected answer_key field.');
assert.match(full,/const \{correctAnswer,answer,\.\.\.publicQuestion\}=q/,'Public shortAnswers must omit correctAnswer before storage in assignment data.');
assert.match(workflow,/hvShortGridHTML\('teacher'/,'The teacher answer editor must render the 4-column bubble grid.');
assert.match(workflow,/hvShortGridHTML\('student'/,'The student attempt page must render the same 4-column bubble grid.');
assert.match(workflow,/values\['short_'\s*\+\s*i\]/,'Student bubble answers must enter the existing mcqAnswers submission payload.');
assert.match(workflow,/data-wiz-step=\"1\"[\s\S]*?data-wiz-step=\"2\"[\s\S]*?data-wiz-step=\"3\"/,'The assignment workflow must expose all three separate steps.');
assert.match(workflow,/window\.open\(hvWizardUrl\(mode,\s*id\),\s*'_blank'\)/,'The assignment wizard must open in a separate browser tab/window.');
assert.match(workflow,/id=\"hvWizardSourceBody\"/,'Step 1 must show the original extracted exam document beside the editable answer builder.');
assert.match(workflow,/fallbackShorts[\s\S]*hvExamHydrateShortAnswerKeys/,'The full-screen same-tab fallback must restore packed short-answer keys when popups are blocked.');
assert(!workflow.includes('placeholder=\"·\"'),'Empty answer cells must remain visibly blank rather than display a dot placeholder.');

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
const underlinedPdf=api.hvPdfRowsToText([{y:100,items:[{text:'B. answer',x0:10,x1:50,width:40,y:100,height:10,fontName:'F1'}]}],[{kind:'horizontal',x0:8,x1:52,y:98.5}]);
assert(underlinedPdf.includes('HVSTYLE:underline'),'PDF vector line geometry must infer underline as an answer signal.');
const pdfGrid=api.hvPdfDetectGridTables([{y:110,items:[{text:'A. answer',x0:15,x1:55,width:40,y:110,height:10,fontName:'F1'},{text:'B. other',x0:65,x1:105,width:40,y:110,height:10,fontName:'F1'}]},{y:90,items:[{text:'C. next',x0:15,x1:55,width:40,y:90,height:10,fontName:'F1'},{text:'D. last',x0:65,x1:105,width:40,y:90,height:10,fontName:'F1'}]}],[{kind:'horizontal',x0:10,x1:110,y:120},{kind:'horizontal',x0:10,x1:110,y:100},{kind:'horizontal',x0:10,x1:110,y:80},{kind:'horizontal',x0:14,x1:56,y:108.5},{kind:'vertical',x:10,y0:80,y1:120},{kind:'vertical',x:60,y0:80,y1:120},{kind:'vertical',x:110,y0:80,y1:120}]);
assert(pdfGrid[0].rows.flat().some(cell=>cell.includes('HVSTYLE:underline')),'Inline PDF style signals must survive grid-table reconstruction, not only plain page text.');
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

// Suite 10 — Anchored drawings: geometry is not prose; keep every preview/OLE relation and textbox.
const anchorXml=`<w:document xmlns:w="w" xmlns:wp="wp" xmlns:a="a" xmlns:r="r" xmlns:o="o"><w:body>
<w:p><w:r><w:drawing><wp:anchor><wp:positionH><wp:posOffset>54565558318500</wp:posOffset></wp:positionH><wp:positionV><wp:posOffset>123456789</wp:posOffset></wp:positionV><a:blip r:embed="rIdImg1"/><a:blip r:embed="rIdImg2"/><w:object><o:OLEObject r:id="rIdOle1"/></w:object><w:txbxContent><w:p><w:r><w:t>Textbox context</w:t></w:r></w:p></w:txbxContent></wp:anchor></w:drawing></w:r><w:r><w:t>Câu 8: Câu hỏi có hình neo</w:t></w:r></w:p>
<w:p><w:r><w:drawing><wp:inline><a:blip r:embed="rIdInline1"/></wp:inline></w:drawing><w:t>Inline image follows</w:t></w:r></w:p>
</w:body></w:document>`;
const anchorDoc=api.hvDocxXmlToBlocks(anchorXml);
assert(!anchorDoc.text.includes('54565558318500')&&!anchorDoc.text.includes('123456789'),'DrawingML offsets must never leak into question text.');
assert.deepEqual(Array.from(anchorDoc.imageRefs),['rIdImg1','rIdImg2','rIdInline1'],'All inline/anchored image relationships must be retained.')
assert.deepEqual(Array.from(anchorDoc.oleIds),['rIdOle1'],'Embedded OLE relationship must be retained.');
assert.equal(anchorDoc.olePairs[0].previewId,'rIdImg1','OLE and its first preview must be associated.');
assert(anchorDoc.text.includes('Textbox context'),'Textbox text must remain readable.');
assert(anchorDoc.text.includes('[img:$rIdImg1$]'),'Anchor image that precedes a question must attach to the newly created question.');

// Suite 11 — MTEF v5 structural parsing: native CHAR and fraction template.
const cstrBytes=s=>Array.from(new TextEncoder().encode(s)).concat(0);
const mtefHeader=[5,1,1,5,0,...cstrBytes('MathType'),0];
const mtefChar=code=>[2,0,128,code&255,(code>>8)&255];
const lineWithChar=code=>[1,0,...mtefChar(code),0];
const simpleMtef=Uint8Array.from([...mtefHeader,...lineWithChar(120),0]);
assert.equal(api.hvMtefToLatex(simpleMtef),'x','MTEF v5 CHAR must become LaTeX text.');
const fractionMtef=Uint8Array.from([...mtefHeader,1,0,3,0,11,0,0,...lineWithChar(120),...lineWithChar(121),0,0,0]);
assert.equal(api.hvMtefToLatex(fractionMtef),'\\dfrac{x}{y}','MTEF fraction TMPL must preserve numerator and denominator.');
const nativeHeader=new Uint8Array(28+simpleMtef.length);const nativeView=new DataView(nativeHeader.buffer);nativeView.setUint16(0,28,true);nativeView.setUint32(2,0x00020000,true);nativeView.setUint32(8,simpleMtef.length,true);nativeHeader.set(simpleMtef,28);
assert.equal(api.hvExtractMtefLatex(nativeHeader),'x','Equation Native 28-byte header must be unwrapped before MTEF parsing.');
const legacyHeader=[3,1,1,3,0];
const legacySimple=Uint8Array.from([...legacyHeader,1,2,0,120,0,0,0]);
assert.equal(api.hvMtefLegacyToLatex(legacySimple),'x','Legacy MTEF v3 CHAR must decode common text glyphs.');
const legacyV4=Uint8Array.from([4,...legacySimple.slice(1)]);
assert.equal(api.hvMtefLegacyToLatex(legacyV4),'x','Legacy MTEF v4 CHAR must decode common text glyphs.');
const legacyFraction=Uint8Array.from([...legacyHeader,1,3,14,0,0,1,2,0,120,0,0,1,2,0,121,0,0,0,0,0]);
assert.equal(api.hvMtefLegacyToLatex(legacyFraction),'\\frac{x}{y}','Legacy MTEF v3 fraction template must preserve its slots.');

assert.equal(api.hvMtefToLatex(Uint8Array.from([5,1,1,5,0,...cstrBytes('MathType'),0,1,0,2,0,128,0x00,0xD8,0,0,0])) ,null,'Malformed/unmapped binary formula must fail closed, not emit guessed content.');

// Suite 12 — No fake formula placeholders; real image tags render as real media, decoded OLE as math.
assert.equal(api.hvExamStripStyle('[!m:$MathType_1$]'),'[img:$MathType_1$]');
const formulaHtml=api.hvExamRichHTML('Công thức [img:$ole1$]',[{id:'ole1',mathLatex:'\\frac{x}{y}'}]);
assert(formulaHtml.includes('<span class="hv-exam-math hv-exam-math-source" data-hv-display="0">$\\frac{x}{y}$</span>'));
const imageHtml=api.hvExamRichHTML('[img:$img1$]',[{id:'img1',dataUrl:'data:image/png;base64,AAAA'}]);
assert(imageHtml.includes('<img src="data:image/png;base64,AAAA"'));
assert(!imageHtml.includes('Thiếu hình')&&!imageHtml.includes('Đối tượng nhúng'));
assert(!api.hvExamDisplayText('Text [img:$img1$]').includes('[Hình:')&&!api.hvExamDisplayText('Text [img:$img1$]').includes('[img:$'),'Plain-text editing surfaces must not expose a fake image placeholder.');

// Suite 13 — More answer-table layouts, compact typed keys, exact four-part TF mapping, and audit warnings.
const verticalRows=api.hvExamParseAnswerKey('',[{id:'vertical-rows',answerArea:true,source:'docx',rows:[['1','9,63'],['2','2,4'],['3','311']]}]);
assert.deepEqual(Array.from(verticalRows.records,r=>[r.number,r.type,r.token]),[[1,'short','9,63'],[2,'short','2,4'],[3,'short','311']]);
const verticalColumn=api.hvExamParseAnswerKey('',[{id:'vertical-column',answerArea:true,source:'docx',rows:[['1'],['A'],['2'],['B']]}]);
assert.deepEqual(Array.from(verticalColumn.mcq,r=>[r.number,r.token]),[[1,'A'],[2,'B']]);
const typed=api.hvExamParseAnswerKey('1A 2B 3-C 4:SĐĐS',[]);
assert(typed.records.some(r=>r.number===1&&r.type==='mcq'&&r.token==='A'));
assert(typed.records.some(r=>r.number===4&&r.type==='tf'&&r.token==='SĐĐS'));
assert.deepEqual(Object.entries(api.hvExamToTF('SĐĐS')),[['a',false],['b',true],['c',true],['d',false]]);
assert.equal(api.hvExamToTF('SĐS'),null,'TF answer key requires exactly four marks.');
const missingAuditQuestions=[
 {id:'ma1',section_index:1,questionIndex:1,type:'SINGLE_CHOICE',options:[{label:'A'},{label:'B'}],warnings:[],conflicts:[]},
 {id:'tf1',section_index:2,questionIndex:1,type:'TRUE_FALSE',subitems:[{label:'a'},{label:'b'},{label:'c'},{label:'d'}],warnings:[],conflicts:[]},
 {id:'sa1',section_index:3,section_title:'PHẦN III Trả lời ngắn',questionIndex:1,type:'ESSAY',options:[],subitems:[],warnings:[],conflicts:[]}
];
const auditMismatch=api.hvExamInvariantAudit(missingAuditQuestions,{records:[{type:'mcq',number:1,token:'A'}],mcq:[{type:'mcq',number:1,token:'A'}],tf:[],short:[]},{});
assert(auditMismatch.warnings.includes('ANSWER_COUNT_MISMATCH'));
assert(!missingAuditQuestions[0].warnings.includes('ANSWER_COUNT_MISMATCH'),'A category whose answer count matches must not be flagged.');
assert(missingAuditQuestions[1].warnings.includes('ANSWER_COUNT_MISMATCH')&&missingAuditQuestions[2].warnings.includes('ANSWER_COUNT_MISMATCH'),'Every question in a section with missing answer records must carry an actionable review warning.');
const whollyMissing=[{id:'only-mcq',section_index:1,type:'SINGLE_CHOICE',options:[{label:'A'},{label:'B'}],warnings:[],conflicts:[]},{id:'only-tf',section_index:2,type:'TRUE_FALSE',subitems:[{label:'a'},{label:'b'},{label:'c'},{label:'d'}],warnings:[],conflicts:[]}];
const whollyMissingAudit=api.hvExamInvariantAudit(whollyMissing,{records:[],available_exam_codes:[],mcq:[],tf:[],short:[]},{});
assert(whollyMissingAudit.warnings.includes('ANSWER_COUNT_MISMATCH')&&whollyMissing.every(q=>q.warnings.includes('ANSWER_COUNT_MISMATCH')),'When all answer records are absent, every affected section must be flagged.');
const codeAudit=api.hvExamInvariantAudit([{id:'code-q',section_index:1,type:'SINGLE_CHOICE',options:[{label:'A'},{label:'B'}],warnings:[],conflicts:[]}],multiKeys,{examCode:'102'});
assert.equal(codeAudit.answer_counts.mcq,1,'Invariant auditing must count only the selected exam-code answer stream.');
assert(!codeAudit.warnings.includes('ANSWER_COUNT_MISMATCH'));

// Suite 15 — Four imported true/false statements render as one logical question card.
const tfBuilderGroups=api.hvExamGroupTFBuilderCards([
  {parserCardKey:'tf-parent-1',parentText:'Câu 1. Đánh giá thí nghiệm',sharedContext:'Dựa vào hình thí nghiệm',statementLabel:'a'},
  {parserCardKey:'tf-parent-1',parentText:'Câu 1. Đánh giá thí nghiệm',statementLabel:'b'},
  {parserCardKey:'tf-parent-1',parentText:'Câu 1. Đánh giá thí nghiệm',statementLabel:'c'},
  {parserCardKey:'tf-parent-1',parentText:'Câu 1. Đánh giá thí nghiệm',statementLabel:'d'},
  {text:'Mệnh đề nhập thủ công'}
]);
assert.equal(tfBuilderGroups.length,2,'One imported TRUE_FALSE question must correspond to one builder card.');
assert.equal(tfBuilderGroups[0].items.length,4,'The single card must contain all four a-d statements.');
assert.equal(tfBuilderGroups[0].sharedContext,'Dựa vào hình thí nghiệm','Shared context must survive adapter grouping for the UI.');
assert.deepEqual(Array.from(tfBuilderGroups[0].items,x=>x.item.statementLabel),['a','b','c','d'],'Statement order is invariant.');

// Suite 14 — PDF AST keeps geometrically detected tables in their true page position.
const pdfBodyTable={id:'body-grid',page:1,source:'pdf-vector-grid',answerArea:false,looksLikeAnswer:false,
  box:{x0:40,x1:320,y0:610,y1:700},rows:[['A. Phương án A','B. Phương án B'],['C. Phương án C','D. Phương án D']]};
const pdfAnswerTable={id:'answer-grid',page:2,source:'pdf-vector-grid',answerArea:true,looksLikeAnswer:true,
  box:{x0:40,x1:320,y0:610,y1:700},rows:[['1'],['B']]};
const orderedPdf=api.hvExamBuildPdfAST([
  {page:1,layout:'single-column',blocks:[
    {text:'PHẦN I. Trắc nghiệm',box:{x0:40,x1:300,y0:780,y1:800}},
    {text:'Câu 1. Chọn phương án đúng.',box:{x0:40,x1:300,y0:730,y1:748}},
    {text:'A. Phương án A',box:{x0:45,x1:150,y0:660,y1:675}}
  ],tables:[pdfBodyTable]},
  {page:2,layout:'single-column',blocks:[
    {text:'HẾT',box:{x0:40,x1:80,y0:780,y1:795}},
    {text:'Giám thị không giải thích thêm',box:{x0:40,x1:250,y0:740,y1:755}}
  ],tables:[pdfAnswerTable]}
],[pdfBodyTable,pdfAnswerTable],[],[]);
const pdfBlockKinds=orderedPdf.blocks.map(b=>b.type==='table'?'table:'+b.table.id:'text:'+b.text);
assert(pdfBlockKinds.indexOf('table:body-grid')<pdfBlockKinds.indexOf('text:HẾT'),'Body table must remain before end marker in PDF reading order.');
assert(pdfBlockKinds.indexOf('text:HẾT')<pdfBlockKinds.indexOf('table:answer-grid'),'Final answer table must remain after end marker in PDF reading order.');
const orderedPdfParsed=api.hvExamBuildHierarchicalAST(orderedPdf,{tables:orderedPdf.tables});
assert.equal(orderedPdfParsed.questions.length,1,'PDF body question and table options must form one question.');
assert.deepEqual(Array.from(orderedPdfParsed.questions[0].options,o=>o.label),['A','B','C','D'],'The body PDF table must flatten into its MCQ options.');
assert(orderedPdfParsed.answerMap.records.some(r=>r.number===1&&r.token==='B'),'Only the answer table after HẾT should populate the final answer map.');

// Suite 9 — Parser is deterministic and has no AI/HTTP dependency.
const again=api.hvExamDeterministicParse(docx.text,{ast:docx.ast,tables:docx.tables});
assert.deepEqual(Array.from(again.questions,q=>q.id),Array.from(parsed.questions,q=>q.id));
assert(!/HVAIRouter|ai-orchestrator|fetch\s*\(/i.test(parserSource));
// Suite 16 — KaTeX source wrapping + renderToString on every dynamic question/option preview node.
const mathRich=api.hvExamRichHTML('Từ thông $\\Phi=BScos\\alpha.$ và cảm ứng $\\dfrac{F}{I\\ell}$',[]);
assert((mathRich.match(/hv-exam-math-source/g)||[]).length===2,'All inline dollar-delimited formulas in rich preview text must become renderable KaTeX nodes.');
let katexCalls=[];context.window.katex={renderToString:(tex,opts)=>{katexCalls.push({tex,opts});return '<span class="katex">'+tex+'</span>';}};
const renderNode={textContent:'$\\Phi=BScos\\alpha.$',dataset:{hvDisplay:'0'},innerHTML:'',classList:{remove(){},add(){}}};
const renderRoot={textContent:'$\\Phi=BScos\\alpha.$',querySelector:()=>renderNode,querySelectorAll:()=>[renderNode]};
assert.equal(await api.hvRenderExamMath(renderRoot),true,'Preview math rendering should run even when auto-render is not available.');
assert.equal(katexCalls.length,1);assert.equal(katexCalls[0].tex,'\\Phi=BScos\\alpha.');assert(renderNode.innerHTML.includes('katex'));assert.equal(renderNode.dataset.hvRendered,'1');

// Suite 17 — Lower-case prose mentioning "câu 18" is never a question boundary; question labels are case-sensitive.
const examInstruction='PHẦN I. Thí sinh trả lời từ câu 1 đến câu 18. Mỗi câu hỏi thí sinh chỉ chọn một phương án.';
assert.equal(api.hvExamQuestionStart(examInstruction),null,'Lower-case "câu 18" inside section instructions must not be classified as a question.');
assert.equal(api.hvExamQuestionStartMatch(examInstruction),null);
assert(api.hvExamQuestionStartMatch('Câu 18: Câu hỏi cuối')!==null);
assert.equal(api.hvExamQuestionStartMatch('câu 18: chữ thường'),null,'Only uppercase Câu/Bài/Question starts are recognized.');

// Suite 18 — Post-flatten splitting and floating picture transfer into Câu 12/Câu 13.
const splitParagraph=api.hvExamSplitDocxParagraph('Câu 11: Thân câu 11. [img:$image12$]Câu 12: Thân câu 12.\n[img:$image13$]\nCâu 13: Thân câu 13.');

assert(splitParagraph.some(x=>x.startsWith('Câu 11:'))&&splitParagraph.some(x=>x.startsWith('[img:$image12$] Câu 12:'))&&splitParagraph.some(x=>x.startsWith('[img:$image13$] Câu 13:')),'Images adjacent to the new question label must move forward with the new stem.');
const movedImages=api.hvExamPostFlattenBlocks([{type:'paragraph',id:'q11',text:'Câu 11: Thân câu 11.'},{type:'paragraph',id:'img12',text:'[img:$image12$]'},{type:'paragraph',id:'q12',text:'Câu 12: Thân câu 12.'}]);
assert.equal(movedImages.length,2);assert(movedImages[1].text.startsWith('[img:$image12$] Câu 12:'),'An anchor stored in a separate w:p must be attached to the next question.');

// Suite 19 — Shared context is a separate QuestionGroup, not appended to the previous prompt.
const sharedText='PHẦN I\nCâu 4: Câu trước.\nSử dụng thông tin sau cho Câu 5 và Câu 6:\n[img:$context$] Dữ liệu dùng chung.\nCâu 5: Câu năm.\nCâu 6: Câu sáu.';
const sharedParsed=api.hvExamDeterministicParse(sharedText,{});
const q4=sharedParsed.questions.find(q=>q.questionIndex===4),q5=sharedParsed.questions.find(q=>q.questionIndex===5),q6=sharedParsed.questions.find(q=>q.questionIndex===6);
assert(!q4.text.includes('Sử dụng thông tin'),'Shared context must not leak into the previous question.');
assert(q5.shared_context?.includes('Dữ liệu dùng chung')&&q6.shared_context?.includes('Dữ liệu dùng chung'),'Shared context must attach to both explicitly named questions.');
assert(q5.shared_context.includes('[img:$context$]'),'Images preceding shared context must stay in that context.');

// Suite 20 — Full 3-part/28-answer DOCX fixture; exact 18-cell + 10-cell answer tables under nested Word wrappers.
const xmlEsc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const pXml=t=>'<w:p><w:r><w:t>'+xmlEsc(t)+'</w:t></w:r></w:p>';
const tblXml=rows=>'<w:tbl>'+rows.map(row=>'<w:tr>'+row.map(cell=>'<w:tc>'+pXml(cell)+'</w:tc>').join('')+'</w:tr>').join('')+'</w:tbl>';
const mcqCells=Array.from({length:18},(_,i)=>String.fromCharCode(65+(i%4)));
const tfKeys=['SĐĐS','SĐĐS','ĐSSĐ','ĐSĐS'];
const shortValues=['9,63','2,4','2,08','0,01','0,5','311'];
const mixedCells=tfKeys.concat(shortValues);
let fullXml='<w:document xmlns:w="w" xmlns:wp="wp" xmlns:a="a" xmlns:r="r"><w:body>'+pXml(examInstruction);
for(let n=1;n<=18;n++){
  if(n===12)fullXml+='<w:p><w:r><w:drawing><wp:anchor><wp:positionH><wp:posOffset>54565558318500</wp:posOffset></wp:positionH><a:blip r:embed="rIdQ12"/></wp:anchor></w:drawing></w:r><w:r><w:t>Câu 12: Thân câu 12.</w:t></w:r></w:p>';
  else if(n===13)fullXml+='<w:p><w:r><w:drawing><wp:anchor><a:blip r:embed="rIdQ13"/></wp:anchor></w:drawing></w:r><w:r><w:t>Câu 13: Thân câu 13.</w:t></w:r></w:p>';
  else fullXml+=pXml('Câu '+n+': Thân câu '+n+'.');
  fullXml+=pXml('A. Alpha B. Beta C. Gamma D. Delta');
}
fullXml+=pXml('PHẦN II. Đúng sai')+pXml('Sử dụng thông tin sau cho Câu 1 và Câu 2:')+pXml('[Hình dùng chung]');
for(let n=1;n<=4;n++)fullXml+=pXml('Câu '+n+': Đánh giá bốn nhận định.')+pXml('a) Mệnh đề a b) Mệnh đề b c) Mệnh đề c d) Mệnh đề d');
fullXml+=pXml('PHẦN III. Trả lời ngắn')+pXml('Câu 1: Tính giá trị 1.')+pXml('Câu 2: Tính giá trị 2.')+pXml('Câu 3: Tính giá trị 3.')+pXml('Sử dụng thông tin sau cho Câu 4 và Câu 5:')+pXml('Dữ liệu chung cho phần III.')+pXml('Câu 4: Tính giá trị 4.')+pXml('Câu 5: Tính giá trị 5.')+pXml('Câu 6: Tính giá trị 6.')+pXml('HẾT')+pXml('ĐÁP ÁN')+
  '<w:sdt><w:sdtContent>'+tblXml([mcqCells])+'</w:sdtContent></w:sdt>'+ 
  '<w:customXml>'+tblXml([mixedCells])+'</w:customXml>'+'</w:body></w:document>';
const fullDocx=api.hvDocxXmlToBlocks(fullXml);
assert.equal(fullDocx.tablesAfterDapAn.length,2,'Both w:tbl nodes after ĐÁP ÁN must be captured, including nested w:sdt/customXml wrappers.');
assert.equal(fullDocx.tablesAfterDapAn[0].rows[0].length,18,'The first answer table must preserve all 18 cells.');
assert.equal(fullDocx.tablesAfterDapAn[1].rows[0].length,10,'The second answer table must preserve all 10 cells.');
const fullParsed=api.hvExamDeterministicParse(fullDocx.text,{ast:fullDocx.ast,tables:fullDocx.tables});
assert.equal(fullParsed.questions.length,28,'Parser must keep 18 + 4 + 6 distinct questions.');
assert.equal(fullParsed.questions.filter(q=>q.section_index===1&&['SINGLE_CHOICE','MULTIPLE_CHOICE'].includes(q.type)).length,18);
assert.equal(fullParsed.questions.filter(q=>q.section_index===2&&q.type==='TRUE_FALSE').length,4);
assert.equal(fullParsed.questions.filter(q=>q.section_index===3&&q.type==='SHORT_ANSWER').length,6);
assert.equal(fullParsed.answerMap.records.length,28,'Two exact-layout answer tables must resolve all 28 keys.');
assert.equal(fullParsed.answerMap.fixedLayout.kind,'THPT_18_4_6');
assert(fullParsed.questions.filter(q=>q.section_index===1).every(q=>q.correct_answers.length===1&&q.options.some(o=>o.is_correct)),'Every Part I card must have its matching option pre-ticked.');
const expectedTF=[[false,true,true,false],[false,true,true,false],[true,false,false,true],[true,false,true,false]];
assert.deepEqual(Array.from(fullParsed.questions.filter(q=>q.section_index===2),q=>Array.from(q.subitems,s=>s.is_correct)),expectedTF,'The four S/Đ answer strings must map to a,b,c,d in order.');
assert.deepEqual(Array.from(fullParsed.questions.filter(q=>q.section_index===3),q=>q.correct_answer),['9.63','2.4','2.08','0.01','0.5','311']);
assert.equal(fullParsed.tableDiagnostics.answerTableCount,2);
assert(!fullParsed.questions.find(q=>q.section_index===1&&q.questionIndex===11).text.includes('Câu 12'),'Question 11 must not consume Question 12.');
assert(fullParsed.questions.some(q=>q.section_index===1&&q.questionIndex===12&&q.text.includes('[img:$rIdQ12$]')),'The image immediately before Câu 12 must be attached to Câu 12.');
assert(!fullParsed.questions.find(q=>q.section_index===3&&q.questionIndex===3).text.includes('Sử dụng thông tin'),'Part III shared context must not remain attached to Câu 3.');
assert(fullParsed.questions.find(q=>q.section_index===3&&q.questionIndex===4).shared_context?.includes('Dữ liệu chung'),'Part III shared context must attach to Câu 4 and Câu 5.');

// Suite 21 — Shared context is displayed above each question stem in the left Preview and builder.
const contextFirstHtml=api.hvExamPreviewStemHTML({text:'Câu 5: Bài toán dùng chung.',shared_context:'Sử dụng thông tin sau cho Câu 5 và Câu 6: [img:$shared$] Dữ liệu vật lí.'},[{id:'shared',dataUrl:'data:image/png;base64,AAAA'}]);
assert(contextFirstHtml.indexOf('Sử dụng thông tin sau')>=0&&contextFirstHtml.indexOf('Sử dụng thông tin sau')<contextFirstHtml.indexOf('Câu 5:'),'Shared context must appear before the target question stem in the preview card.');
assert(contextFirstHtml.includes('<img src="data:image/png;base64,AAAA"'),'Images embedded in shared context must render as real images.');
assert.equal((full.match(/hvExamPreviewStemHTML\(q,hvAssignmentSourceImages\)/g)||[]).length,2,'Both MCQ/short-answer preview cards and TRUE_FALSE card overrides must use the same context-first renderer.');
const mcqBuilderAt=full.indexOf('function renderMCQBuilder');
const mcqBuilderEnd=full.indexOf('function renderTFBuilder',mcqBuilderAt);
const mcqBuilderSource=full.slice(mcqBuilderAt,mcqBuilderEnd);
assert(mcqBuilderSource.indexOf('q.sharedContext?')<mcqBuilderSource.indexOf('<div class="flex items-start gap-2">'),'The MCQ builder must show shared context before the question editor.');
assert(full.includes('hvRenderExamMath(root);'),'The dynamically created Preview must trigger KaTeX rendering after cards are inserted.');

console.log('PASS 22 AST/UI suites: ordered DOCX/XML/OMML/vertAlign/textbox/anchors; MTEF v3/v4/v5/Equation Native; exact 18+10 answer tables/28 keys; THPT bubble-answer data; inline styles/markers; KaTeX trig normalization; question splitting/context-first; PDF geometry; invariant auditor; exporters; deterministic execution.');
