#!/usr/bin/env node
/**
 * Deterministic Physics Hub exam-parser regression tests.
 * Run: node tools/test-exam-parser.mjs
 * Uses only Node built-ins; no LLM/API/network calls.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const parserPath = path.resolve(here, '../js/pages/12-teacher-assignments.js');
const fullSource = fs.readFileSync(parserPath, 'utf8');
const start = fullSource.indexOf('function hvXmlDecode');
const end = fullSource.indexOf('function hvCompressImage', start);
assert(start >= 0 && end > start, 'Parser source boundaries not found.');
const parserSource = fullSource.slice(start, end);
assert(!/HVAIRouter|ai-orchestrator|functions\.invoke|\.invoke\(/i.test(parserSource), 'Parser must not call any AI/LLM endpoint.');

const context = {
  window: { pdfjsLib: { OPS: {} } }, console,
  TextEncoder, TextDecoder, Uint8Array, Uint32Array, Uint16Array, DataView,
  Blob, Response, URL, atob, btoa, DecompressionStream,
  document: { createElement: () => ({ width:0, height:0, getContext: () => ({ createImageData: (w,h) => ({data:new Uint8ClampedArray(w*h*4)}), putImageData: () => {}, drawImage: () => {} }), toDataURL: () => 'data:image/png;base64,AAAA' }) },
  Map, Set, Math, Number, String, Array, Object, RegExp, JSON, Date, Promise, Error, Intl
};
vm.createContext(context);
vm.runInContext(parserSource + `
globalThis.__api = {
  hvXmlTree, hvXmlChildren, hvXmlText, hvXmlAttr, hvDocxXmlToBlocks,
  hvExamDeterministicParse, hvExamParseAnswerKey, hvExamValueType,
  hvExamApplyAnswerRecords, hvExamToTF, hvPdfFindColumns, hvPdfRows,
  hvPdfRowsToText, hvPdfGetTextColorHints, hvPdfColorHex, hvPdfDetectGridTables, hvPdfExtractImages, hvExamTableLooksLikeAnswer, hvExamStyles, hvExamSplitInlineOptions, hvResolveZipPath
};`, context);
const api = context.__api;

const xml = `<?xml version="1.0"?>
<w:document xmlns:w="w" xmlns:m="m" xmlns:r="r" xmlns:a="a">
 <w:body>
  <w:p><w:r><w:t>PHẦN I. Trắc nghiệm nhiều phương án</w:t></w:r></w:p>
  <w:p><w:r><w:t>Câu 1. Giá trị biểu thức là </w:t></w:r><m:oMath><m:f><m:num><m:r><m:t>m</m:t></m:r></m:num><m:den><m:r><m:t>n</m:t></m:r></m:den></m:f></m:oMath></w:p>
  <w:tbl><w:tr><w:tc><w:p><w:r><w:t>A. 1</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>B. 2</w:t></w:r></w:p></w:tc></w:tr><w:tr><w:tc><w:p><w:r><w:t>C. 3</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>D. 4</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
  <w:p><w:r><w:t>Câu 2. Chọn phương án đúng.</w:t></w:r></w:p>
  <w:p><w:r><w:t>A. Một</w:t></w:r></w:p><w:p><w:r><w:t>B. Hai</w:t></w:r></w:p><w:p><w:r><w:t>C. Ba</w:t></w:r></w:p><w:p><w:r><w:t>D. Bốn</w:t></w:r></w:p>
  <w:p><w:r><w:t>PHẦN II. Đúng sai</w:t></w:r></w:p>
  <w:p><w:r><w:t>Câu 1. Các phát biểu sau.</w:t></w:r></w:p>
  <w:p><w:r><w:t>a) Ý a</w:t></w:r></w:p><w:p><w:r><w:t>b) Ý b</w:t></w:r></w:p><w:p><w:r><w:t>c) Ý c</w:t></w:r></w:p><w:p><w:r><w:t>d) Ý d</w:t></w:r></w:p>
  <w:p><w:r><w:t>PHẦN III. Trả lời ngắn</w:t></w:r></w:p>
  <w:p><w:r><w:t>Câu 1. Kết quả thứ nhất.</w:t></w:r></w:p><w:p><w:r><w:t>Câu 2. Kết quả thứ hai.</w:t></w:r></w:p>
  <w:p><w:r><w:t>HẾT</w:t></w:r></w:p>
  <w:p><w:r><w:t>Giám thị không giải thích thêm.</w:t></w:r></w:p>
  <w:tbl><w:tr><w:tc><w:p><w:r><w:t>1</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>2</w:t></w:r></w:p></w:tc></w:tr><w:tr><w:tc><w:p><w:r><w:t>A</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>C</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
  <w:tbl><w:tr><w:tc><w:p><w:r><w:t>1</w:t></w:r></w:p></w:tc></w:tr><w:tr><w:tc><w:p><w:r><w:t>SĐĐS</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
  <w:tbl><w:tr><w:tc><w:p><w:r><w:t>1</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>2</w:t></w:r></w:p></w:tc></w:tr><w:tr><w:tc><w:p><w:r><w:t>9,63</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>-12.5</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
 </w:body>
</w:document>`;

// 1) DOCX XML order, OMML, 2x2 option table flattening, answer tables and section reset.
const docx = api.hvDocxXmlToBlocks(xml);
assert.match(docx.text, /\$\\frac\{m\}\{n\}\$/, 'OMML fraction should be preserved as LaTeX.');
assert(docx.text.indexOf('Câu 1. Giá trị') < docx.text.indexOf('Câu 2.'), 'DOCX paragraph order lost.');
assert(docx.text.includes('A. 1\nB. 2\nC. 3\nD. 4'), '2x2 option table not flattened row-major.');
assert.equal(docx.tables.length, 4, 'Expected one option table and three answer tables.');
assert(api.hvExamTableLooksLikeAnswer([['Mã đề 101','Mã đề 102'],['1','A','1','B']]), 'Multi-code answer tables should be recognized without a printed answer title.');
assert(docx.tables.slice(1).every(t => t.answerArea), 'Answer tables after HẾT not flagged.');

const imageXml = `<w:document xmlns:w="w" xmlns:a="a" xmlns:r="r"><w:body><w:p><w:r><w:t>Hình bên dưới</w:t></w:r><w:r><w:drawing><a:blip r:embed="rId7"/></w:drawing></w:r></w:p></w:body></w:document>`;
const imageDoc = api.hvDocxXmlToBlocks(imageXml);
assert(imageDoc.text.includes('[img:$rId7$]') && imageDoc.imageRefs.includes('rId7'), 'DOCX inline image relationship marker lost.');
const parsed = api.hvExamDeterministicParse(docx.text, { tables: docx.tables });
assert(!parsed.questions.some(q => q.text.includes('Giám thị không giải thích thêm')), 'Text after HẾT must not enter the question body.');
assert.equal(parsed.sections.length, 3, 'Three sections should survive parsing.');
assert.deepEqual(Array.from(parsed.sections, s => s.section_index), [1, 2, 3]);
assert.equal(parsed.questions.filter(q => ['SINGLE_CHOICE', 'MULTIPLE_CHOICE'].includes(q.type)).length, 2);
assert.equal(parsed.questions.filter(q => q.type === 'TRUE_FALSE').length, 4);
assert.equal(parsed.questions.filter(q => q.type === 'SHORT_ANSWER').length, 2);
assert.deepEqual(Array.from(parsed.questions.filter(q => q.type === 'SINGLE_CHOICE'), q => q.correct_answers[0]), ['A', 'C']);
assert.deepEqual(Array.from(parsed.questions.filter(q => q.type === 'TRUE_FALSE'), q => q.is_correct), [false, true, true, false]);
assert.deepEqual(Array.from(parsed.questions.filter(q => q.type === 'SHORT_ANSWER'), q => q.correct_answer), ['9.63', '-12.5']);
const noEndMarkerDoc = api.hvDocxXmlToBlocks(`<w:document xmlns:w="w"><w:body>
<w:p><w:r><w:t>PHẦN I</w:t></w:r></w:p><w:p><w:r><w:t>Câu 1. Không có lựa chọn.</w:t></w:r></w:p>
<w:tbl><w:tr><w:tc><w:p><w:r><w:t>1</w:t></w:r></w:p></w:tc></w:tr><w:tr><w:tc><w:p><w:r><w:t>5,5</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
</w:body></w:document>`);
assert(noEndMarkerDoc.tables[0].answerArea, 'A last answer table without HẾT should be recognized after the last question.');
assert(!noEndMarkerDoc.text.includes('[HV_TABLE:'), 'Internal answer-table marker leaked into question text.');
const noEndParsed = api.hvExamDeterministicParse(noEndMarkerDoc.text, {tables:noEndMarkerDoc.tables});
assert.equal(noEndParsed.questions[0].type, 'SHORT_ANSWER', 'Essay should only be upgraded after a numeric answer key is mapped.');
const noAnswerParsed = api.hvExamDeterministicParse('PHẦN III. Trả lời ngắn\nCâu 1. Viết câu trả lời.', {tables:[]});
assert.equal(noAnswerParsed.questions[0].type, 'ESSAY', 'No-option questions should default to ESSAY until a short-answer key is found.');

// 2) Run-style answer resolution (bold/underline/red outlier) and direct [x] marker.
const styleXml = `<w:document xmlns:w="w"><w:body>
<w:p><w:r><w:t>PHẦN I</w:t></w:r></w:p><w:p><w:r><w:t>Câu 1. Chọn một.</w:t></w:r></w:p>
<w:p><w:r><w:t>A. Alpha</w:t></w:r></w:p><w:p><w:r><w:t>B. Beta</w:t></w:r></w:p>
<w:p><w:r><w:rPr><w:b/><w:u w:val="single"/><w:color w:val="FF0000"/></w:rPr><w:t>C. Gamma</w:t></w:r></w:p><w:p><w:r><w:t>D. Delta</w:t></w:r></w:p>
<w:p><w:r><w:t>Câu 2. Câu có đánh dấu.</w:t></w:r></w:p><w:p><w:r><w:t>[x] A. Đúng</w:t></w:r></w:p><w:p><w:r><w:t>B. Sai</w:t></w:r></w:p>
</w:body></w:document>`;
const styleDoc = api.hvDocxXmlToBlocks(styleXml);
const styleParsed = api.hvExamDeterministicParse(styleDoc.text, { tables: styleDoc.tables });
assert.equal(styleParsed.questions.length, 2);
assert.deepEqual(Array.from(styleParsed.questions[0].correct_answers), ['C']);
assert(styleParsed.questions[0].options.find(o => o.label === 'C').styles.includes('bold'));
assert(styleParsed.questions[0].options.find(o => o.label === 'C').styles.includes('underline'));
assert.deepEqual(Array.from(styleParsed.questions[1].correct_answers), ['A'], 'Leading [x] marker should stay attached to A option.');

// 3) PDF coordinate engine: whitespace gutter, page reading order and underline vectors.
const pdfItems = [];
for (let y = 700; y >= 500; y -= 20) {
  pdfItems.push({ text: 'L' + y, x0: 40, x1: 100, width: 60, y, height: 10, fontName: 'F1' });
  pdfItems.push({ text: 'R' + y, x0: 340, x1: 400, width: 60, y, height: 10, fontName: 'F1' });
}
const columns = api.hvPdfFindColumns(pdfItems, 600);
assert(columns && columns.left.length === 11 && columns.right.length === 11, 'PDF two-column gutter detection failed.');
assert(api.hvPdfRowsToText(api.hvPdfRows(columns.left, []), []).indexOf('L700') < api.hvPdfRowsToText(api.hvPdfRows(columns.left, []), []).indexOf('L500'));
const markedPdf = api.hvPdfRowsToText(api.hvPdfRows([{ text: 'B.', x0: 100, x1: 120, width: 20, y: 100, height: 10 }], [{ kind: 'horizontal', x0: 98, x1: 125, y: 98.5 }]), [{ kind: 'horizontal', x0: 98, x1: 125, y: 98.5 }]);
assert.match(markedPdf, /HVSTYLE:underline/, 'PDF underline vector was not detected.');
assert.equal(api.hvPdfColorHex([1, 0, 0]), 'ff0000', 'PDF RGB color conversion failed.');
const colorPage = { getOperatorList: async () => ({
  fnArray: [1, 3, 1, 3], argsArray: [[1, 0, 0], [], [0, 0, 1], []]
}) };
context.window.pdfjsLib.OPS = { setFillRGBColor: 1, showText: 3 };
assert.deepEqual(Array.from(await api.hvPdfGetTextColorHints(colorPage)), ['ff0000', '0000ff'], 'PDF text fill-color spans were not captured.');
const gridRows = api.hvPdfRows([
  {text:'1',x0:110,x1:120,width:10,y:180,height:10}, {text:'A',x0:210,x1:220,width:10,y:180,height:10},
  {text:'2',x0:110,x1:120,width:10,y:130,height:10}, {text:'B',x0:210,x1:220,width:10,y:130,height:10}
], []);
const gridLines = [100,200,300].map(x=>({kind:'vertical',x,y0:100,y1:200})).concat([100,150,200].map(y=>({kind:'horizontal',x0:100,x1:300,y})));
assert(api.hvPdfDetectGridTables(gridRows, gridLines).length > 0, 'PDF vector grid table was not reconstructed.');
assert(api.hvExamTableLooksLikeAnswer([['1','2'],['A','B']]), 'PDF horizontal answer tables without HẾT must be detectable from their structure.');
const pdfImageOps = { save: 10, restore: 11, transform: 12, paintImageXObject: 13 };
context.window.pdfjsLib.OPS = {...context.window.pdfjsLib.OPS, ...pdfImageOps};
const pdfImagePage = { objs: { get: () => ({width:2,height:2,data:new Uint8Array(12).fill(128)}) } };
const pdfImageResult = await api.hvPdfExtractImages(pdfImagePage, {fnArray:[12,13],argsArray:[[100,0,0,80,40,50],['image-1']]}, 1);
assert.equal(pdfImageResult.images.length, 1, 'PDF image XObject should be extracted to an image asset.');
assert.equal(pdfImageResult.items[0].text, '[img:$pdf1_img1$]', 'PDF image should be inserted as an inline reference.');
assert.equal(pdfImageResult.items[0].x0, 40, 'PDF image position should follow the page transform.');
assert.deepEqual(Array.from(api.hvExamSplitInlineOptions('a) Ý thứ nhất b) Ý thứ hai c) Ý thứ ba d) Ý thứ tư')), ['a) Ý thứ nhất', 'b) Ý thứ hai', 'c) Ý thứ ba', 'd) Ý thứ tư'], 'Inline lowercase true/false statements should split as four statements.');
assert.equal(api.hvExamSplitInlineOptions('A. Một B. Hai C. Ba D. Bốn').length, 4, 'Inline MCQ options must split into four choices.');

// 4) All answer-key table layouts: horizontal, vertical, TF characters per cells and exam-code variants.
const keys = api.hvExamParseAnswerKey('', [
  { id: 1, answerArea: true, rows: [['1', '2', '3'], ['A', 'B', 'C']] },
  { id: 2, answerArea: true, rows: [['1', 'A', '11', 'B', '21', 'C']] },
  { id: 3, answerArea: true, rows: [['1', 'S', 'Đ', 'Đ', 'S']] },
  { id: 4, answerArea: true, rows: [['Câu', 'Mã đề 101', 'Mã đề 102'], ['1', 'A', 'B'], ['2', 'C', 'D']] }
]);
assert(keys.available_exam_codes.includes('101') && keys.available_exam_codes.includes('102'));
assert(keys.records.some(r => r.code === '101' && r.number === 1 && r.token === 'A'));
assert(keys.records.some(r => r.code === '102' && r.number === 1 && r.token === 'B'));
assert(!keys.records.some(r => !r.code && r.number === 1 && r.token === 'B'), 'Multi-code tables must not leak untagged duplicate answers.');
assert(keys.records.some(r => r.type === 'tf' && r.token === 'SĐĐS'));
assert.deepEqual(JSON.parse(JSON.stringify(api.hvExamToTF('DĐSS'))), { a: true, b: true, c: false, d: false }, 'D should resolve as Đúng.');

// 5) Inline answer-key variants including 1-A, 1.A, 1A, decimal commas and negatives.
const inline = api.hvExamParseAnswerKey('ĐÁP ÁN\n1-A, 2.C, 3A, 4: 9,63, 5: -12.5', []);
assert(inline.records.some(r => r.number === 1 && r.token === 'A'));
assert(inline.records.some(r => r.number === 2 && r.token === 'C'));
assert(inline.records.some(r => r.number === 3 && r.token === 'A'));
assert(inline.records.some(r => r.number === 4 && r.type === 'short' && r.token === '9,63'));
assert(inline.records.some(r => r.number === 5 && r.type === 'short' && r.token === '-12.5'));

// 6) Same question number in different sections and same value: do not deduplicate across tables.
const repeated = api.hvExamParseAnswerKey('', [
  { id: 10, answerArea: true, rows: [['1'], ['A']] },
  { id: 11, answerArea: true, rows: [['1'], ['A']] }
]);
assert.equal(repeated.records.filter(r => r.number === 1 && r.type === 'mcq').length, 2, 'Repeated section keys were collapsed.');
const repeatedQuestions = [
  { section_index: 1, questionIndex: 1, sourceOrder: 1, source_key: '1:1', type: 'SINGLE_CHOICE', options: [{ label: 'A' }, { label: 'B' }], correct_answers: [], warnings: [], confidence: 0.5 },
  { section_index: 4, questionIndex: 1, sourceOrder: 4, source_key: '4:1', type: 'SINGLE_CHOICE', options: [{ label: 'A' }, { label: 'B' }], correct_answers: [], warnings: [], confidence: 0.5 }
];
api.hvExamApplyAnswerRecords(repeatedQuestions, repeated.records, null);
assert(repeatedQuestions.every(q => q.correct_answers[0] === 'A'), 'Repeated question indices did not receive their separate key records.');

// 7) Path normalization and output contract.
assert.equal(api.hvResolveZipPath('word/document.xml', 'media/image1.png'), 'word/media/image1.png');
assert.equal(api.hvResolveZipPath('word/document.xml', '/word/media/image1.png'), 'word/media/image1.png');
assert(parsed.sections.every(s => Array.isArray(s.questions)));
assert(parsed.questions.every(q => Array.isArray(q.warnings) && Number.isFinite(Number(q.confidence))));

console.log('PASS 9 suites: DOCX XML/OMML/3-part; style outliers/direct markers; PDF two-column/color/vector/grid; horizontal/vertical/multi-code answer keys; inline answer keys; TF splitting; repeated section indices; no-HẾT answer table; ZIP path normalization.');
