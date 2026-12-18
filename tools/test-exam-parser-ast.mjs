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
const astStart=full.indexOf('/* ======================================================================\n * PHYSICS HUB 6.2.5.56',end);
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
  hvExamExportGoogleFormsQuiz,hvExamMixVariants,hvExamExportRunner,hvOMMLNodeToLatex,hvOMMLSymbol,hvExamOptionSignals,hvExamParseInlineAnswerLine,hvExamStyles,
  hvExamSplitInlineOptions,hvExamTakeTruthMarker,hvExamTFStyleMarked,hvExamTableHTML,hvExamLooksLikeAnswerKeyLine,hvExamTableLooksLikeAnswer,hvResolveZipPath,parseAnswerTables,hvExamMapAnswerTableRecords,hvExamNormalizeLatex,
  hvCfbReadStream,hvMtefToLatex,hvMtefLegacyToLatex,hvExtractMtefLatex,hvExamRichHTML,hvExamPreviewStemHTML,hvExamStripStyle,hvExamSplitDocxParagraph,hvExamDisplayText,hvExamTextRichHTML,hvRenderExamMath,hvExamQuestionStart,hvExamQuestionStartMatch,hvExamPostFlattenBlocks,hvExamMathSourceHTML,sanitizeLatexForKatex,hvMtefMapChar
};`,context);
const api=context.__api;

// Suite 26 — per-question numeric answers remain attached to the question, not the answer tail.
const inlineShortSource=`PHẦN I. Tính toán
Câu 1. Tính giá trị của x.
Đáp án: 15
Câu 2. Tính vận tốc trung bình.
Kết quả: 23,1
PHẦN II. Tự luận
Câu 1. Giải thích hiện tượng cảm ứng điện từ.`;
const inlineShort=api.hvExamDeterministicParse(inlineShortSource,{});
const shortInlineQuestions=inlineShort.questions.filter(q=>q.type==='SHORT_ANSWER');
assert.equal(shortInlineQuestions.length,2,'Question-level numeric answers must not cause the next question/section to be truncated.');
assert.equal(shortInlineQuestions[0].correct_answer,'15');
assert.equal(shortInlineQuestions[1].correct_answer,'23.1','Decimal comma must normalize to a dot.');
assert(shortInlineQuestions.every(q=>q.answer_status==='RESOLVED'&&q.confidence_score>=.95),'Inline numeric answers should resolve at 95% confidence.');
assert.equal(inlineShort.questions.filter(q=>q.type==='ESSAY').length,1,'A later essay question must remain in the body after numeric answers.');
assert(!inlineShort.warnings.includes('ANSWER_COUNT_MISMATCH'),'Resolved inline answers must not produce a false answer count mismatch.');
assert.deepEqual(JSON.parse(JSON.stringify(api.hvExamParseInlineAnswerLine('KQ: 23,1'))).token,'23.1');

const inlineAnswerDocx=api.hvDocxXmlToBlocks('<w:document xmlns:w="w"><w:body><w:p><w:r><w:t>Câu 1. Tính x.</w:t></w:r></w:p><w:p><w:r><w:t>Đáp án: 15</w:t></w:r></w:p><w:p><w:r><w:t>Câu 2. Tính v.</w:t></w:r></w:p><w:p><w:r><w:t>Kết quả: 23,1</w:t></w:r></w:p></w:body></w:document>');
const inlineAnswerDocxParsed=api.hvExamDeterministicParse(inlineAnswerDocx.text,{ast:inlineAnswerDocx.ast,tables:inlineAnswerDocx.tables});
assert.equal(inlineAnswerDocxParsed.questions.length,2,'DOCX inline answer paragraphs must not truncate subsequent questions.');
assert.deepEqual(Array.from(inlineAnswerDocxParsed.questions,q=>q.correct_answer),['15','23.1']);
const inlineAnswerPdf=api.hvExamBuildPdfAST([{page:1,blocks:[{text:'Câu 1. Tính x.'},{text:'Đáp án: 15'},{text:'Câu 2. Tính v.'},{text:'Kết quả: 23,1'}]}],[],[],[]);
const inlineAnswerPdfParsed=api.hvExamDeterministicParse('',{ast:inlineAnswerPdf});
assert.deepEqual(Array.from(inlineAnswerPdfParsed.questions,q=>q.correct_answer),['15','23.1'],'PDF page blocks must use the same inline answer contract.');

// Suite 27 — a single highlighted option stands out against the default color baseline.
const highlightedQuestion={options:[
  {label:'A',styles:[]},{label:'B',styles:[]},{label:'C',styles:['color=ff0000']},{label:'D',styles:[]}
]};
const highlightedVote=api.hvExamVoteMCQ(highlightedQuestion,[]);
assert.deepEqual(Array.from(highlightedVote.correct_answers),['C'],'The unique red option must be selected against three default-color options.');
assert(highlightedVote.confidence>=.87,'A decisive color outlier must carry at least 87% confidence.');

// Suite 28 — OMML ASCII operators, escaped braces/backslash, double-struck symbols, and KaTeX inline matching.
assert.equal(api.hvOMMLSymbol('=+-*/<>()[],;:|!\''),'=+-*/<>()[],;:|!\'','ASCII math operators and punctuation must remain literal.');
assert.equal(api.hvOMMLSymbol('\\{}'),'\\setminus \\{\\}','Backslash and braces must become safe TeX tokens.');
const doubleStruckXml=api.hvXmlTree('<m:oMath xmlns:m="m"><m:scr><m:scrPr><m:val m:val="double-struck"/></m:scrPr><m:e><m:r><m:t>R</m:t></m:r></m:e></m:scr></m:oMath>');
assert.equal(api.hvOMMLNodeToLatex(doubleStruckXml.children[0]),'\\mathbb{R}','OMML double-struck R must become mathbb R.');
const richMath=api.hvExamTextRichHTML('Miền xác định: $x\\in\\mathbb{R}$, hàm $\\sin x$, $\\tan x$, $\\ln x$ và $\\infty$.');
assert.equal((richMath.match(/hv-exam-math-source/g)||[]).length,5,'Inline regex must preserve n inside sin/tan/ln/infty and not swallow adjacent Vietnamese text.');
const tableCellsDocx=api.hvDocxXmlToBlocks('<w:document xmlns:w="w"><w:body><w:tbl><w:tr><w:tc><w:p><w:r><w:t>$x^2$</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>$\\infty$</w:t></w:r></w:p></w:tc></w:tr></w:tbl></w:body></w:document>');
assert.match(tableCellsDocx.text,/\$x\^2\$\s*\|\s*\$\\infty\$/,'DOCX table cell text must retain separators between independent formula cells.');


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

// DOCX legacy font conversion must work for direct run fonts, paragraph styles and document defaults.
context.window.HVDocumentIntelligence={convertLegacyVietnamese(value,font){return /VnTime/i.test(font)?String(value).replaceAll('Aµ','À'):/VNI-Times/i.test(font)?String(value).replaceAll('AØ','À'):String(value);}};
const directLegacy=api.hvDocxXmlToBlocks('<w:document xmlns:w="w"><w:body><w:p><w:r><w:rPr><w:rFonts w:ascii=".VnTime" w:hAnsi=".VnTime"/></w:rPr><w:t>Aµ</w:t></w:r></w:p></w:body></w:document>');
assert.equal(directLegacy.text,'À','DOCX direct run .VnTime must convert to Unicode.');
const styledLegacy=api.hvDocxXmlToBlocks('<w:document xmlns:w="w"><w:body><w:p><w:pPr><w:pStyle w:val="LegacyBody"/></w:pPr><w:r><w:t>Aµ</w:t></w:r></w:p></w:body></w:document>','<w:styles xmlns:w="w"><w:style w:type="paragraph" w:styleId="LegacyBody"><w:rPr><w:rFonts w:ascii=".VnTime" w:hAnsi=".VnTime"/></w:rPr></w:style></w:styles>');
assert.equal(styledLegacy.text,'À','DOCX paragraph style .VnTime must convert to Unicode.');
const defaultLegacy=api.hvDocxXmlToBlocks('<w:document xmlns:w="w"><w:body><w:p><w:r><w:t>Aµ</w:t></w:r></w:p></w:body></w:document>','<w:styles xmlns:w="w"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii=".VnTime"/></w:rPr></w:rPrDefault></w:docDefaults></w:styles>');
assert.equal(defaultLegacy.text,'À','DOCX document default .VnTime must convert to Unicode.');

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
assert.deepEqual(Array.from(api.hvExamSplitInlineOptions('Diện tích $S=ab$  A. Một  B. Hai  C. Ba  D. Bốn')),['Diện tích $S=ab$','A. Một','B. Hai','C. Ba','D. Bốn']);
assert.equal(api.hvExamSplitInlineOptions('Câu hỏi nói Mr. B. Smith gặp Dr. A. Jones lúc 8 a.m.').length,1,'Abbreviations must not be accepted as option boundaries without a layout separator.');
assert.deepEqual(Array.from(api.hvExamSplitInlineOptions('A⟦HVSTYLE:color=ff0000⟧. Rapid    B⟦HVSTYLE:bold⟧. Empty')),['A⟦HVSTYLE:color=ff0000⟧. Rapid','B⟦HVSTYLE:bold⟧. Empty'],'Uppercase labels split across Word style runs must still be recognized.');
assert.deepEqual(Array.from(api.hvExamSplitInlineOptions('a⟦HVSTYLE:color=ff0000⟧) First    b⟦HVU⟧) Second',true)),['a⟦HVSTYLE:color=ff0000⟧) First','b⟦HVU⟧) Second'],'Lowercase TF labels split across Word style/underline runs must remain separate.');
assert.deepEqual(Array.from(api.hvExamSplitInlineOptions('Choose the correct word. A⟦HVSTYLE:color=008000⟧. Rapid  B. Empty')),['Choose the correct word.','A⟦HVSTYLE:color=008000⟧. Rapid','B. Empty'],'An inline option sequence immediately after a sentence boundary should split while abbreviation protection stays active.');
assert.deepEqual(Array.from(api.hvExamSplitInlineOptions('a) Find the error in Mr. B. Smith    b) pronunciation at 8 a.m.',true)),['a) Find the error in Mr. B. Smith','b) pronunciation at 8 a.m.'],'Ordered lower labels after a visible layout separator should split without cutting abbreviations.');
assert.equal(api.hvExamTakeTruthMarker('Mệnh đề -> Đúng').content,'Mệnh đề');
assert.equal(api.hvExamTakeTruthMarker('Mệnh đề -> Đúng').is_correct,true);
assert.equal(api.hvExamTakeTruthMarker('Mệnh đề (Sai)').content,'Mệnh đề');
assert.equal(api.hvExamTakeTruthMarker('Mệnh đề (Sai)').is_correct,false);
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
const compactOptions=api.hvExamDeterministicParse('PHẦN I\nCâu 1. Chọn một.  A. Một  B. Hai  C. Ba  D. Bốn',{ });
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
assert.equal(api.hvMtefMapChar(0xEF08),' ','MathType spacing code U+EF08 must become an ordinary space.');
assert(Array.from({length:16},(_,i)=>api.hvMtefMapChar(0xEF00+i)).every(v=>v===' '),'Every U+EF00..U+EF0F MathType spacing/control code must become an ordinary space.');
assert.equal(api.hvMtefMapChar(0xE000),' ','The first unmapped private-use glyph must be scrubbed.');
assert.equal(api.hvMtefMapChar(0xE123),' ','Unmapped private-use glyphs must never escape into LaTeX.');
assert.equal(api.hvMtefMapChar(0xF8FF),' ','The last unmapped private-use glyph must be scrubbed.');
assert.equal(api.hvMtefMapChar(0x0008),' ','Unmapped control characters must become spaces.');
const puaMtef=Uint8Array.from([...mtefHeader,1,0,...mtefChar(49),...mtefChar(50),...mtefChar(48),...mtefChar(0xEF08),...mtefChar(99),...mtefChar(111),...mtefChar(115),...mtefChar(49),...mtefChar(48),0,0]);
assert.equal(api.hvMtefToLatex(puaMtef),'120 cos10','MTEF U+EF08 between a number and cos must be normalized to a normal space.');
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
assert.deepEqual(Object.entries(api.hvExamToTF('SĐS')),[['a',false],['b',true],['c',false]],'TF answer key supports any 2–8 marked statements, matching the parsed statement count.');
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
// Suite 16 — KaTeX source wrapping, PUA sanitization, trig command repair and safe fallback.
const mathRich=api.hvExamRichHTML('Từ thông $\\Phi=BScos\\alpha.$ và cảm ứng $\\dfrac{F}{I\\ell}$',[]);
assert((mathRich.match(/hv-exam-math-source/g)||[]).length===2,'All inline dollar-delimited formulas in rich preview text must become renderable KaTeX nodes.');
assert.equal(api.sanitizeLatexForKatex('120\\cos100\\pi t'),'120\\cos 100\\pi t','Commands already escaped before a numeric argument must receive exactly one space.');
assert.equal(api.sanitizeLatexForKatex('120\uEF08cos100\\pi t'),'120\\cos 100\\pi t','A PUA spacer between a numeric coefficient and an unescaped operator must not break the function token.');
assert.equal(api.sanitizeLatexForKatex('BS\\cot\\alpha'),'BS\\cot \\alpha','A MathType cot token must have a slash and a space before its argument.');
assert.equal(api.sanitizeLatexForKatex('BScot\\alpha'),'BS\\cot \\alpha','A missing command slash inside the BS token must be restored.');
assert.equal(api.sanitizeLatexForKatex('\\sin\\theta+cos x+tan y+arcsin z+ln t+log u+lg v'),'\\sin \\theta+\\cos x+\\tan y+\\arcsin z+\\ln t+\\log u+\\lg v','All supported named math operators must normalize to commands with spacing.');
assert.equal(api.sanitizeLatexForKatex('x\u0000\uEF08\uE123\uFFFDy'),'x    y','Control, MathType spacing, unknown PUA and replacement glyphs must be scrubbed.');
let katexCalls=[];context.window.katex={renderToString:(tex,opts)=>{katexCalls.push({tex,opts});return '<span class="katex">'+tex+'</span>';}};
const renderNode={textContent:'$\\Phi=BScot\\alpha.$',dataset:{hvDisplay:'0'},innerHTML:'',classList:{remove(){},add(){}}};
const renderRoot={textContent:'$\\Phi=BScot\\alpha.$',querySelector:()=>renderNode,querySelectorAll:()=>[renderNode]};
assert.equal(await api.hvRenderExamMath(renderRoot),true,'Preview math rendering should run even when auto-render is not available.');
assert.equal(katexCalls.length,1);assert.equal(katexCalls[0].tex,'\\Phi=BS\\cot \\alpha.');assert(renderNode.innerHTML.includes('katex'));assert.equal(renderNode.dataset.hvRendered,'1');assert.equal(katexCalls[0].opts.throwOnError,true,'KaTeX parse failures must reach the safe fallback.');
let fallbackClasses=[];const brokenNode={textContent:'$\\unsupportedmacro{z}$',dataset:{hvDisplay:'0'},innerHTML:'',classList:{remove(...v){fallbackClasses.push(['remove',...v]);},add(...v){fallbackClasses.push(['add',...v]);}}};
const brokenRoot={textContent:'$\\unsupportedmacro{z}$',querySelector:()=>brokenNode,querySelectorAll:()=>[brokenNode]};
context.window.katex.renderToString=()=>{throw new Error('KaTeX parse failure');};
assert.equal(await api.hvRenderExamMath(brokenRoot),true,'A malformed rare formula should still complete safe preview rendering.');
assert.equal(brokenNode.textContent,'\\unsupportedmacro{z}','Fallback must show clean plain text instead of red KaTeX error markup.');
assert.equal(brokenNode.dataset.hvRendered,'1');assert(fallbackClasses.some(x=>x[0]==='add'&&x[1]==='hv-exam-math-fallback'));
const errorMarkupNode={textContent:'$120\uEF08cos100\uE123$',dataset:{hvDisplay:'0'},innerHTML:'',classList:{remove(){},add(){}}};
const errorMarkupRoot={textContent:'$120\uEF08cos100\uE123$',querySelector:()=>errorMarkupNode,querySelectorAll:()=>[errorMarkupNode]};
context.window.katex.renderToString=()=>'<span class=\"katex-error\">red error</span>';
assert.equal(await api.hvRenderExamMath(errorMarkupRoot),true,'KaTeX error markup must trigger the plain-text fallback even without an exception.');
assert.equal(errorMarkupNode.textContent,'120\\cos 100','Fallback text must be sanitized and must not retain PUA characters or red markup.');

// Suite 17 — Section instruction paragraphs are not question boundaries; valid question labels are case-insensitive.
const examInstruction='PHẦN I. Thí sinh trả lời từ câu 1 đến câu 18. Mỗi câu hỏi thí sinh chỉ chọn một phương án.';
assert.equal(api.hvExamQuestionStart(examInstruction),null,'Lower-case "câu 18" inside section instructions must not be classified as a question.');
assert.equal(api.hvExamQuestionStartMatch(examInstruction),null);
assert(api.hvExamQuestionStartMatch('Câu 18: Câu hỏi cuối')!==null);
assert(api.hvExamQuestionStartMatch('câu 18: chữ thường')!==null,'Question labels must be recognized case-insensitively.');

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

// Suite 20 — Full 3-part/28-answer DOCX fixture; both answer tables immediately after ĐÁP ÁN are captured and resolved.
const xmlEsc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const pXml=t=>'<w:p><w:r><w:t>'+xmlEsc(t)+'</w:t></w:r></w:p>';
const tblXml=rows=>'<w:tbl>'+rows.map(row=>'<w:tr>'+row.map(cell=>'<w:tc>'+pXml(cell)+'</w:tc>').join('')+'</w:tr>').join('')+'</w:tbl>';
const mcqGrid=Array.from({length:18},(_,i)=>String.fromCharCode(65+(i%4)));
const mixedGrid=['SĐĐS','SĐĐS','ĐSSĐ','ĐSĐS','9,63','2,4','2,08','0,01','0,5','311'];
const shortValues=['9,63','2,4','2,08','0,01','0,5','311'];
let fullXml='<w:document xmlns:w="w" xmlns:wp="wp" xmlns:a="a" xmlns:r="r"><w:body>'+pXml(examInstruction);
for(let n=1;n<=18;n++){
  if(n===12)fullXml+='<w:p><w:r><w:drawing><wp:anchor><wp:positionH><wp:posOffset>54565558318500</wp:posOffset></wp:positionH><a:blip r:embed="rIdQ12"/></wp:anchor></w:drawing></w:r><w:r><w:t>Câu 12: Thân câu 12.</w:t></w:r></w:p>';
  else if(n===13)fullXml+='<w:p><w:r><w:drawing><wp:anchor><a:blip r:embed="rIdQ13"/></wp:anchor></w:drawing></w:r><w:r><w:t>Câu 13: Thân câu 13.</w:t></w:r></w:p>';
  else fullXml+=pXml('Câu '+n+': Thân câu '+n+'.');
  fullXml+=pXml('A. Alpha  B. Beta  C. Gamma  D. Delta');
}
fullXml+=pXml('PHẦN II. Đúng sai')+pXml('Sử dụng thông tin sau cho Câu 1 và Câu 2:')+pXml('[Hình dùng chung]');
for(let n=1;n<=4;n++)fullXml+=pXml('Câu '+n+': Đánh giá bốn nhận định.')+pXml('a) Mệnh đề a b) Mệnh đề b c) Mệnh đề c d) Mệnh đề d');
fullXml+=pXml('PHẦN III. Trả lời ngắn')+pXml('Câu 1: Tính giá trị 1.')+pXml('Câu 2: Tính giá trị 2.')+pXml('Câu 3: Tính giá trị 3.')+pXml('Sử dụng thông tin sau cho Câu 4 và Câu 5:')+pXml('Dữ liệu chung cho phần III.')+pXml('Câu 4: Tính giá trị 4.')+pXml('Câu 5: Tính giá trị 5.')+pXml('Câu 6: Tính giá trị 6.')+pXml('HẾT')+pXml('ĐÁP ÁN')+tblXml([mcqGrid])+tblXml([mixedGrid])+'</w:body></w:document>';
const fullDocx=api.hvDocxXmlToBlocks(fullXml);
assert.equal(fullDocx.tablesAfterDapAn.length,2,'Both w:tbl nodes after ĐÁP ÁN must be captured in body order.');
assert.equal(fullDocx.parsedAnswerTables.records.length,28,'Step A must parse the isolated post-marker table list before Step B question-content trimming.');
assert.equal(fullDocx.ast.tablesAfterDapAn.length,2,'The dedicated XML answer-table list must travel with the retained AST.');
const fullParsed=api.hvExamDeterministicParse(fullDocx.text,{ast:fullDocx.ast,tables:fullDocx.tables});
assert.equal(fullParsed.questions.length,28,'Parser must keep 18 + 4 + 6 distinct questions.');
assert.equal(fullParsed.questions.filter(q=>q.section_index===1&&['SINGLE_CHOICE','MULTIPLE_CHOICE'].includes(q.type)).length,18);
assert.equal(fullParsed.questions.filter(q=>q.section_index===2&&q.type==='TRUE_FALSE').length,4);
assert.equal(fullParsed.questions.filter(q=>q.section_index===3&&q.type==='SHORT_ANSWER').length,6);
assert.equal(fullParsed.answerMap.records.length,28,'The two fixed-grid tables must resolve all 28 keys.');
assert.deepEqual([fullParsed.tableDiagnostics.fixedGrid.mcqCount,fullParsed.tableDiagnostics.fixedGrid.tfCount,fullParsed.tableDiagnostics.fixedGrid.shortCount],[18,4,6]);
assert.deepEqual(Array.from(fullParsed.answerMap.records.slice(0,18),r=>r.token),mcqGrid);
assert.deepEqual(Array.from(fullParsed.answerMap.records.slice(18,22),r=>r.token),mixedGrid.slice(0,4));
assert.deepEqual(Array.from(fullParsed.answerMap.records.slice(22),r=>r.token),shortValues.map(v=>v.replace(',','.')));
assert(fullParsed.questions.filter(q=>q.section_index===1).every(q=>q.correct_answers.length===1&&q.options.some(o=>o.is_correct)),'Every Part I card must have its matching option pre-ticked.');
assert(fullParsed.questions.filter(q=>q.section_index===2).every(q=>q.subitems.length===4&&q.subitems.every(x=>typeof x.is_correct==='boolean')),'Every Part II card must tick all four a/b/c/d statements.');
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

// Suite 22 — Regression guards: restored horizontal options, trig spacing, XML post-marker tables.
assert.deepEqual(Array.from(api.hvExamSplitInlineOptions('A. Alpha     B. Beta     C. Gamma     D. Delta')),['A. Alpha','B. Beta','C. Gamma','D. Delta'],'All four horizontal choices must stay separate, as in 6.2.5.13.');
assert.equal(api.hvExamNormalizeLatex('\\Phi=BScot\\alpha+\\sin\\theta+\\cos x+\\tan y+\\cot[]\\alpha'),'\\Phi=BS\\cot \\alpha+\\sin \\theta+\\cos x+\\tan y+\\cot \\alpha','Trigonometric commands must have exactly one visible separator before their argument, including broken empty brackets.');
const answerMarkerXml='<w:document xmlns:w="w"><w:body>'+pXml('Câu 1: Nội dung.')+pXml('HẾT')+pXml('ĐÁP ÁN')+tblXml([mcqGrid])+tblXml([mixedGrid])+'</w:body></w:document>';
const answerMarkerDoc=api.hvDocxXmlToBlocks(answerMarkerXml);
assert.equal(answerMarkerDoc.tables.length,2,'HẾT must not cause XML table nodes to be dropped from document.xml.');
assert.equal(answerMarkerDoc.tablesAfterDapAn.length,2,'Step A must collect every w:tbl after the ĐÁP ÁN paragraph before Step B filters question content.');
assert.equal(api.parseAnswerTables(answerMarkerDoc.tablesAfterDapAn).records.length,28,'Dedicated parseAnswerTables() must resolve all 28 fixed-grid keys.');
const featurePath=path.resolve(here,'../js/features/46-exam-workflow.js');
let hvGridBundleTested=false,featureSource='';
if(fs.existsSync(featurePath)){
  featureSource=fs.readFileSync(featurePath,'utf8');
  assert(!/hv-assignment-wizard|hvWizardMount|hvWizardLaunch|Bước 1: Đề thi|Bước 2: Cấu hình/i.test(featureSource),'The vertical wizard regression must not reappear.');
}else{
  const indexSource=fs.readFileSync(path.resolve(here,'../index.html'),'utf8');
  assert(/js\/features\/46-exam-workflow\.js\?v=/.test(indexSource),'The unchanged short-answer feature asset must remain loaded by index.html.');
  assert(!/hv-assignment-wizard|hvWizardMount|hvWizardLaunch|Bước 1: Đề thi|Bước 2: Cấu hình/i.test(full),'The page-12 workspace must not reintroduce the vertical wizard.');
}
assert(!/pendingAssignmentAttachments\.push\(\{name:im\.name/.test(full),'Parser inline images must never be copied into learner attachments.');
// Suite 23 — Execute the short-answer grid component when its unchanged bundle is available.
if(featureSource){
  const featureContext={window:{},document:{head:{appendChild(){}},createElement(){return {id:'',textContent:'',style:{},classList:{add(){},remove(){}},setAttribute(){},dataset:{}};},getElementById(){return null;},querySelector(){return null;},querySelectorAll(){return []; }},console,Map,Set,Math,Number,String,Array,Object,RegExp,JSON,Date,Promise};
  featureContext.window.window=featureContext.window;
  vm.runInNewContext(featureSource,featureContext,{timeout:3000});
  const gridLayout=featureContext.window.hvShortGridCellLayout;
  assert.equal(typeof gridLayout,'function','The live feature bundle must export its actual grid layout function.');
  const showCells=value=>Array.from(gridLayout(value),ch=>ch===' '?'_':ch);
  assert.deepEqual(showCells('311'),['3','1','1','_'],'Three-digit answers must fill the first three cells, leaving the last cell blank.');
  assert.deepEqual(showCells('2,4'),['2',',','4','_'],'A short decimal-comma answer must remain left aligned.');
  assert.deepEqual(showCells('9,63'),['9',',','6','3'],'Four-character answers must fill all cells in order.');
  assert.deepEqual(showCells('-0,5'),['-','0',',','5'],'A negative decimal answer must fill all four cells from the left.');
  assert.equal(featureContext.window.hvShortGridNormalize('9.63'),'9,63','A dot decimal must normalize to a comma.');
  assert(!/hv-assignment-wizard|hvWizardMount|hvWizardLaunch|Bước 1: Đề thi|Bước 2: Cấu hình/i.test(featureSource),'The vertical wizard regression must not reappear.');
  hvGridBundleTested=true;
}
// Suite 24 — Assignment publish hardening: canonical class IDs, mixed aliases, lean payload and student refresh.
const assignmentHelpersStart=full.indexOf('function hvAssignmentTypeInfo');
const assignmentHelpersEnd=full.indexOf('async function handleSaveAssignment',assignmentHelpersStart);
assert(assignmentHelpersStart>=0&&assignmentHelpersEnd>assignmentHelpersStart,'Assignment publish helpers must be present before the save handler.');
const assignmentHelpersContext={
  classesData:[
    {id:'C_12B_OLD',name:'12B',code:'LOP-12B-OLD',teacherCode:'T1'},
    {id:'C_12B_ACTIVE',name:'12B',code:'LOP-12B-G8F5',teacherCode:'T2'}
  ],
  currentUser:{teacherCode:'T2'},
  getVisibleClassIds:()=>['C_12B_ACTIVE'],
  getClassLabel:id=>id==='C_12B_ACTIVE'?'12B — Cô Thảo Vật Lí':'12B — Giáo viên khác',
  Array,Object,String,Number,RegExp,JSON
};
vm.runInNewContext(full.slice(assignmentHelpersStart,assignmentHelpersEnd)+`
globalThis.__assignmentHelpers={hvAssignmentTypeInfo,hvResolveAssignmentClassId,hvSanitizeAssignmentCloudPayload};`,assignmentHelpersContext,{timeout:3000});
const assignmentHelpers=assignmentHelpersContext.__assignmentHelpers;
for(const alias of ['HỖN HỢP','MIXED','EXAM_3_PART']){
  const flags=assignmentHelpers.hvAssignmentTypeInfo(alias);
  assert.equal(flags.canonical,'Hỗn hợp',alias+' must be normalized to the canonical Mixed type.');
  assert(flags.mcq&&flags.tf&&flags.short,alias+' must preserve MCQ, TF and short-answer sections.');
}
assert.equal(assignmentHelpers.hvResolveAssignmentClassId('C_12B_ACTIVE'),'C_12B_ACTIVE','A canonical UUID-like class key must be preserved.');
assert.equal(assignmentHelpers.hvResolveAssignmentClassId('12B — Cô Thảo Vật Lí'),'C_12B_ACTIVE','A display label must resolve to the unique visible class primary key, not be stored as text.');
assert.equal(assignmentHelpers.hvResolveAssignmentClassId('12B'),'C_12B_ACTIVE','A duplicate class name must resolve only against the teacher-visible class set.');
const leanPayload=assignmentHelpers.hvSanitizeAssignmentCloudPayload({
  id:'ASG_TEST',title:'Bài hỗn hợp',classId:'C_12B_ACTIVE',type:'Hỗn hợp',
  originalDocument:'VERY_LARGE_SOURCE_DOCUMENT',sourceRaw:'RAW_XML',
  description:'Đề bài đã biên tập',mcqs:[{text:'Câu 1',rawFile:{bytes:'x'},dataUrl:'data:image/png;base64,AAAA'}],
  attachments:[{name:'oleObject.wmf',path:'class/oleObject.wmf',type:'image/wmf'},{name:'diagram.png',path:'class/diagram.png',type:'image/png'}],
  sourceImageRefs:{ole:'class/oleObject.wmf',diagram:'class/diagram.png'}
});
assert(!('originalDocument' in leanPayload)&&!('sourceRaw' in leanPayload),'Raw document text/XML must never enter assignment payload.');
assert(!('rawFile' in leanPayload.mcqs[0])&&!('dataUrl' in leanPayload.mcqs[0]),'Inline binaries/data URLs must be removed from question JSON.');
assert.deepEqual(JSON.parse(JSON.stringify(leanPayload.attachments)).map(x=>x.name),['diagram.png'],'WMF and parser-only attachments must be excluded from learner attachments.');
assert.deepEqual(JSON.parse(JSON.stringify(leanPayload.sourceImageRefs)),{diagram:'class/diagram.png'},'WMF source refs must be excluded from the assignment JSON.');
const publishBody=full.slice(full.indexOf('async function handleSaveAssignment'),full.indexOf('function deleteAssignment',full.indexOf('async function handleSaveAssignment')));
assert(publishBody.includes("await SupabaseDB.upsert('assignments',cloudRow)"),'Publishing must write the prepared payload to Supabase before changing local data.');
assert(publishBody.includes('Assignment publish failed')&&publishBody.includes('Giao bài thất bại'),'Supabase write errors must be logged and shown to the teacher.');
assert(publishBody.indexOf("await SupabaseDB.upsert('assignments',cloudRow)")<publishBody.indexOf('assignmentsData.unshift'),'Local state must update only after Supabase upsert succeeds.');
assert(publishBody.includes('const savedQuestions=hvAssignmentReplaceMathImageTokens(hvExamBuildAssignmentQuestions(),mathLatexById)')&&publishBody.includes('questions:savedQuestions'),'Publishing must preserve the canonical questions array and resolve MathType image tokens before it is sent to Supabase.');
assert(publishBody.includes('mcqs:savedMcqs')&&publishBody.includes('tfs:savedTfs')&&publishBody.includes('shortAnswers:savedShortAnswers'),'MCQ, true/false and short-answer legacy views must receive the same MathType token conversion.');
const mathHelpersStart=full.indexOf('function hvAssignmentMathImageMap');
const mathHelpersEnd=full.indexOf('function hvSanitizeAssignmentCloudPayload',mathHelpersStart);
assert(mathHelpersStart>=0&&mathHelpersEnd>mathHelpersStart,'MathType cloud-save helpers must be defined before payload sanitization.');
const mathHelperContext={Map,Array,Object,String,RegExp};
vm.createContext(mathHelperContext);
vm.runInContext(full.slice(mathHelpersStart,mathHelpersEnd)+'\nglobalThis.__mathApi={hvAssignmentMathImageMap,hvAssignmentReplaceMathImageTokens};',mathHelperContext);
const mathMap=mathHelperContext.__mathApi.hvAssignmentMathImageMap([{id:'rIdEquation7',name:'oleObject7.wmf',type:'application/x-mathtype',mathLatex:'\\overrightarrow{n}'}]);
const normalizedMath=mathHelperContext.__mathApi.hvAssignmentReplaceMathImageTokens({questions:[{text:'Xét [img:$rIdEquation7$]của mặt S',options:[{content:'[img:$rIdEquation7$]'}]}],mcqs:[{text:'[img:$rIdEquation7$]'}]},mathMap);
assert.equal(normalizedMath.questions[0].text,'Xét $\\overrightarrow{n}$ của mặt S','LaTeX token replacement must insert spaces around Vietnamese words to prevent broken math atoms.');
assert.equal(normalizedMath.questions[0].options[0].content,'$\\overrightarrow{n}$','Nested answer options must also receive MathType token replacement.');
const mathPreserved=assignmentHelpers.hvSanitizeAssignmentCloudPayload({sourceImages:[{id:'eq-wmf',name:'equation.wmf',type:'image/wmf',mathLatex:'\\frac{a}{b}'},{id:'bad-wmf',name:'preview.wmf',type:'image/wmf'}]});
assert.deepEqual(Array.from(mathPreserved.sourceImages,im=>im.id),['eq-wmf'],'WMF entries with extracted MathType LaTeX must be kept; WMF entries without a renderable source must be discarded.');
assert(full.includes('function hvExamBuildAssignmentQuestions()')&&full.includes('return hvExamStripStudentAnswerKeys(questions)'),'The stored questions array must have student answer keys stripped before reaching the learner view.');
assert(full.includes('var classTeachersData ='),'The assignment page must defensively declare classTeachersData before any class/Realtime callback can run.');
const indexHtml=fs.readFileSync(path.resolve(here,'../index.html'),'utf8'),serviceWorker=fs.readFileSync(path.resolve(here,'../sw.js'),'utf8');
assert(indexHtml.includes('js/features/47-assignment-exam-sync.js?v=')&&serviceWorker.includes('47-assignment-exam-sync.js?v='),'The new Exam Runner/Auth/Realtime bridge must be loaded and precached.');
assert(indexHtml.includes('content="6.2.5.60"')&&serviceWorker.includes("hv-6.2.5.60"),'The service-worker cache version must be bumped for the teacher and student clients.');
assert(full.includes('loadStudentAssignments(classId)')&&full.includes('},10000);'),'Student assignments must be refreshed periodically from the same secured Supabase view fallback.');
// Suite 25 — Student visibility must distinguish an empty class from a legacy/stale Auth session.
const accessCheckStart=full.indexOf('async function hvCheckStudentAssignmentAccess');
const accessCheckEnd=full.indexOf('function hvRenderStudentAssignmentAccessNotice',accessCheckStart);
assert(accessCheckStart>=0&&accessCheckEnd>accessCheckStart,'Student Auth/class visibility guard must be installed before refresh.');
const accessCheckSource=full.slice(accessCheckStart,accessCheckEnd);
function makeAccessCheckContext({authId='AUTH_STUDENT',sessionId='AUTH_STUDENT',profileClass='C_12B_ACTIVE',expectedClass='C_12B_ACTIVE',role='student',profileError=null}={}){
  const context={
    currentUser:authId?{role:'student',authId,classId:expectedClass}: {role:'student',classId:expectedClass},
    currentClassIdForUser:expectedClass,
    Date,String,
    SupabaseDB:{client:{
      auth:{getSession:async()=>({data:{session:sessionId?{user:{id:sessionId}}:null}})},
      from:(table)=>table==='profiles'
        ?({select:()=>({eq:()=>({maybeSingle:async()=>({data:profileError?null:{role,class_id:profileClass},error:profileError})})})})
        :({select:()=>({eq:()=>({eq:()=>({eq:()=>({limit:async()=>({data:profileError?[]:(profileClass===expectedClass?[{class_id:expectedClass}]:[]),error:profileError})})})})})})
    }}
  };
  vm.runInNewContext(accessCheckSource+'\nglobalThis.__check=hvCheckStudentAssignmentAccess;',context,{timeout:3000});
  return context;
}
assert.equal(await makeAccessCheckContext().__check(true),'','A valid Auth student profile linked to the active class must pass visibility checks.');
assert((await makeAccessCheckContext({authId:'AUTH_STUDENT',sessionId:null}).__check(true)).includes('hết hạn'),'An expired/missing Auth session must not be mistaken for an empty assignment list.');
assert((await makeAccessCheckContext({authId:null}).__check(true)).includes('chưa liên kết'),'Legacy sessions without a Supabase Auth identity must receive an explicit recovery message.');
assert((await makeAccessCheckContext({profileClass:'C_OLD_CLASS'}).__check(true)).includes('chưa tham gia lớp'),'A stale legacy class_id must not override active class_memberships.');
assert((await makeAccessCheckContext({role:'parent'}).__check(true)).includes('hồ sơ học sinh'),'A non-student profile cannot use the student assignment view.');
const refreshBody=full.slice(full.indexOf('async function hvRefreshStudentAssignmentsFromCloud'),full.indexOf('(function hvInstallStudentAssignmentRefresh',full.indexOf('async function hvRefreshStudentAssignmentsFromCloud')));
assert(refreshBody.includes('await hvCheckStudentAssignmentAccess(!!force)'),'Student refresh must verify Auth/profile/class binding before querying.');
assert(refreshBody.includes('await SupabaseDB.loadStudentAssignments(classId)'),'Student refresh must SELECT the secured class-filtered view directly from Supabase.');
assert(!/\.from\(['"]assignments['"]\)/.test(refreshBody),'Student refresh must never read the teacher-only assignments table directly.');
console.log('PASS 28 legacy AST/UI suites: parser and two-column workspace preserved; assignment upsert/error handling; canonical class IDs; MIXED aliases; lean payload; secure student refresh and stale-auth diagnostics; 28 answer keys; KaTeX.'+(hvGridBundleTested?' Short-answer grid runtime also verified.':' Short-answer grid asset unchanged; runtime test skipped because that existing asset is not included in this patch workspace.'));


// Suite 29 — final grouped-statistics table remains a live question table, not an answer key tail.
const groupedStatsDocx=api.hvDocxXmlToBlocks(`<w:document xmlns:w="w"><w:body>
<w:p><w:r><w:t>PHẦN III. Trả lời ngắn</w:t></w:r></w:p>
<w:p><w:r><w:t>Câu 6. Tính giá trị trung bình của mẫu số liệu ghép nhóm.</w:t></w:r></w:p>
<w:tbl>
<w:tr><w:tc><w:p><w:r><w:t>Điểm số</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>[4;5)</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>[5;6)</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>[6;7)</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>[7;8)</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>[8;9)</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>[9;10)</w:t></w:r></w:p></w:tc></w:tr>
<w:tr><w:tc><w:p><w:r><w:t>Số học sinh</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>4</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>8</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>14</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>14</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>6</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>4</w:t></w:r></w:p></w:tc></w:tr>
</w:tbl><w:p><w:r><w:t>Tính số trung bình từ bảng số liệu trên.</w:t></w:r></w:p><w:p><w:r><w:t>Đáp án: 1,79</w:t></w:r></w:p>
</w:body></w:document>`);
assert.equal(api.hvExamTableLooksLikeAnswer(groupedStatsDocx.tables[0].rows),false,'Grouped intervals and statistical labels must override numeric answer-key heuristics.');
const groupedParsed=api.hvExamDeterministicParse(groupedStatsDocx.text,{ast:groupedStatsDocx.ast,tables:groupedStatsDocx.tables});
assert.equal(groupedParsed.questions.length,1,'Question after a final grouped-frequency table must not be swallowed.');
assert.equal(groupedParsed.questions[0].correct_answer,'1.79','Final inline decimal answer must remain attached and normalize commas.');
assert.equal(groupedParsed.questions[0].tables.length,1,'Statistical table must remain a structured table on the question.');
assert.match(api.hvExamPreviewStemHTML(groupedParsed.questions[0],[]),/<table/,'Question preview must render a semantic HTML table.');
assert.equal(api.hvExamLooksLikeAnswerKeyLine('[4;5) [5;6) [6;7)', ''),false);
assert.equal(api.hvExamLooksLikeAnswerKeyLine('4 8 14 14 6 4', 'Điểm số [4;5) [5;6) [6;7)'),false,'The numeric frequency row under interval headers is not an answer key.');

// Suite 30 — marked true/false subitems: style metadata is retained and style-outlier logic fills unmarked items as false.
const styleTfDocx=api.hvDocxXmlToBlocks(`<w:document xmlns:w="w"><w:body>
<w:p><w:r><w:t>PHẦN II. Đúng/Sai</w:t></w:r></w:p>
<w:p><w:r><w:t>Câu 1. Đọc tư liệu và xác định các nhận định sau.</w:t></w:r></w:p>
<w:p><w:r><w:rPr><w:color w:val="FF0000"/></w:rPr><w:t>a) Nhận định thứ nhất.</w:t></w:r></w:p>
<w:p><w:r><w:t>b) Nhận định thứ hai.</w:t></w:r></w:p>
<w:p><w:r><w:t>c) Nhận định thứ ba.</w:t></w:r></w:p>
<w:p><w:r><w:t>d) Nhận định thứ tư.</w:t></w:r></w:p>
</w:body></w:document>`);
const styleTfParsed=api.hvExamDeterministicParse(styleTfDocx.text,{ast:styleTfDocx.ast,tables:styleTfDocx.tables});
assert.equal(styleTfParsed.questions[0].answer_source,'style-tf');
assert.equal(styleTfParsed.questions[0].answer_status,'RESOLVED');
assert.equal(styleTfParsed.questions[0].confidence_score,.90);
assert.deepEqual(Array.from(styleTfParsed.questions[0].subitems,s=>s.is_correct),[true,false,false,false]);
assert(api.hvExamTFStyleMarked(['underline']));
assert(api.hvExamTFStyleMarked(['color=c00000']));
assert(api.hvExamTFStyleMarked(['color=0055ff']));
assert(api.hvExamTFStyleMarked(['highlight=yellow']));
assert(api.hvExamTFStyleMarked(['fill=ff0000']));
assert.equal(api.hvExamTakeTruthMarker('Mệnh đề (Đ)').is_correct,true);
assert.equal(api.hvExamTakeTruthMarker('Mệnh đề [S]').is_correct,false);
assert.equal(api.hvExamTakeTruthMarker('Mệnh đề ✓').is_correct,true);
assert.equal(api.hvExamTakeTruthMarker('Mệnh đề ✗').is_correct,false);

// Suite 31 — table renderer keeps rows/cells instead of flattening them into pipe-delimited prose.
const tableHtml=api.hvExamTableHTML([{rows:[['Khoảng','Tần số'],['[4;5)','4']]}],[]);
assert.match(tableHtml,/<table/);assert.match(tableHtml,/<th/);assert.match(tableHtml,/<td/);assert.match(tableHtml,/overflow-x:auto/);
console.log('PASS 31 AST/UI suites: grouped statistics tables, inline answers, TF style inference, semantic HTML table renderer and legacy suites.');
