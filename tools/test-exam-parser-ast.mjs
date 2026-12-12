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
  hvExamSplitInlineOptions,hvExamTableLooksLikeAnswer,hvResolveZipPath,
  hvCfbReadStream,hvMtefToLatex,hvMtefLegacyToLatex,hvExtractMtefLatex,hvExamRichHTML,hvExamStripStyle,hvExamSplitDocxParagraph,hvExamDisplayText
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
const italicXml=`<w:document xmlns:w="w"><w:body><w:p><w:r><w:t>PHẦN I</w:t></w:r></w:p><w:p><w:r><w:t>Câu 1. Chọn một.</w:t></w:r></w:p>
<w:p><w:r><w:t>A. A</w:t></w:r></w:p><w:p><w:r><w:t>B. B</w:t></w:r></w:p><w:p><w:r><w:rPr><w:i/></w:rPr><w:t>C. C</w:t></w:r></w:p><w:p><w:r><w:t>D. D</w:t></w:r></w:p></w:body></w:document>`;
const italic=api.hvDocxXmlToBlocks(italicXml),italicParsed=api.hvExamDeterministicParse(italic.text,{ast:italic.ast,tables:italic.tables});
assert.deepEqual(Array.from(italicParsed.questions[0].correct_answers),['C'],'Italic-only style outlier should be eligible as an answer signal.');
const compactOptions=api.hvExamDeterministicParse('PHẦN I\nCâu 1. Chọn một. A. Một B. Hai C. Ba D. Bốn',{ });
assert.equal(compactOptions.questions[0].options.length,4,'A-H options sharing one line must be split into distinct options.');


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
assert(formulaHtml.includes('<span class="hv-exam-math">$\\frac{x}{y}$</span>'));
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
console.log('PASS 15 AST suites: ordered DOCX/XML/OMML/vertAlign/textbox/anchors; MTEF v3/v4/v5/Equation Native; real image and formula rendering; hierarchical groups/TF cards; multi-source answers/conflicts; vertical/multi-code keys; PDF geometry; invariant auditor; canonical exporters; deterministic execution.');
