import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../js/features/48-import-format-adapters.js', import.meta.url), 'utf8');
const fakePdfCanvas = { getContext() { return {}; } };
let pdfOcrReceived = null;
const window = { hvExtractAssignmentText: async (file) => {
  if (/\.pdf$/i.test(file.name)) {
    await window.Tesseract.recognize(fakePdfCanvas, 'vie+eng');
    return { text: 'BASE:scan.pdf', tables: [], images: [], warnings: [] };
  }
  return { text: 'BASE:' + file.name, tables: [], images: [], warnings: [] };
} };
vm.runInNewContext(source, { window, console, Set, Map, String, Number, RegExp, Math, Array, Object, Promise });
const api = window.HVExamImportFormatAdapters;
assert.ok(api, 'format adapter API exported');

const tex = String.raw`\begin{ex}
Tính $1+1$.
\choice
{\True $2$}
{$3$}
{$4$}
{$5$}
\loigiai{Vì $1+1=2$.}
\end{ex}`;
const texResult = api.texToText(tex);
assert.ok(texResult && /Câu 1/.test(texResult.text), 'LaTeX ex environment converted');
assert.match(texResult.text, /A\. \[x\]/, 'correct LaTeX choice preserved');
assert.match(texResult.text, /Lời giải:/, 'LaTeX explanation preserved');
assert.match(texResult.text, /\$1\+1\$/, 'inline math preserved');

const qti = `<?xml version="1.0"?>
<assessmentItem identifier="item1"><responseDeclaration identifier="RESPONSE"><correctResponse><value>optB</value></correctResponse></responseDeclaration>
<itemBody><p>Gia tốc là gì?</p><choiceInteraction responseIdentifier="RESPONSE"><simpleChoice identifier="optA">Vận tốc</simpleChoice><simpleChoice identifier="optB">Độ biến thiên vận tốc theo thời gian</simpleChoice></choiceInteraction></itemBody></assessmentItem>`;
const qtiResult = api.qtiToText(qti);
assert.ok(qtiResult && /Câu 1/.test(qtiResult.text), 'QTI assessmentItem converted');
assert.match(qtiResult.text, /B\. \[x\]/, 'QTI correct choice preserved');
assert.match(qtiResult.text, /Gia tốc là gì/, 'QTI prompt preserved');

const moodle = `<quiz><question type="multichoice"><name><text>Gia tốc</text></name><questiontext format="html"><text><![CDATA[<p>Gia tốc được xác định bằng?</p>]]></text></questiontext><answer fraction="0"><text><![CDATA[<p>Quãng đường / thời gian</p>]]></text></answer><answer fraction="100"><text><![CDATA[<p>Độ biến thiên vận tốc / thời gian</p>]]></text></answer></question></quiz>`;
const moodleResult = api.moodleToText(moodle);
assert.ok(moodleResult && /Câu 1/.test(moodleResult.text), 'Moodle multichoice converted');
assert.match(moodleResult.text, /B\. \[x\]/, 'Moodle fraction=100 retained');
assert.match(moodleResult.text, /Gia tốc được xác định bằng/, 'Moodle question text preserved');

const wrappedTex = await window.hvExtractAssignmentText({ name: 'sample.tex', text: async () => tex });
assert.ok(/Câu 1/.test(wrappedTex.text), 'upload extractor routes .tex through adapter');
const wrappedQti = await window.hvExtractAssignmentText({ name: 'sample.xml', text: async () => qti });
assert.ok(/Câu 1/.test(wrappedQti.text), 'upload extractor routes QTI XML by content');

const qti12 = `<questestinterop><item ident="q1"><presentation><material><mattext>Điện trở được tính bằng?</mattext></material><response_lid ident="resp"><render_choice><response_label ident="A"><material><mattext>R = U.I</mattext></material></response_label><response_label ident="B"><material><mattext>R = U/I</mattext></material></response_label></render_choice></response_lid></presentation><resprocessing><respcondition><conditionvar><varequal respident="resp">B</varequal></conditionvar><setvar action="Set">100</setvar></respcondition></resprocessing></item></questestinterop>`;
const qti12Result = api.qti12ToText(qti12);
assert.ok(qti12Result && /Câu 1/.test(qti12Result.text), 'QTI 1.2 questestinterop converted');
assert.match(qti12Result.text, /B\. \[x\]/, 'QTI 1.2 correct answer retained');
const fallback = await window.hvExtractAssignmentText({ name: 'ordinary.txt', text: async () => 'ignored' });
assert.equal(fallback.text, 'BASE:ordinary.txt', 'non-target formats retain existing extractor');

// PDF scan detection + scoped OCR interception: PDF.js identifies scan pages first,
// then only the PDF OCR canvas is passed through the preprocessing hook.
window.hvEnsure = async () => {};
window.pdfjsLib = {
  GlobalWorkerOptions: {},
  getDocument() {
    return { promise: Promise.resolve({
      numPages: 2,
      async getPage(pageNo) { return { getTextContent: async () => ({ items: pageNo === 1 ? [{ str: 'Trang nay co day du noi dung van ban text layer de doc.' }] : [] }), cleanup() {} }; },
      async destroy() {},
    }) };
  },
};
const scanPdf = { name: 'scan.pdf', arrayBuffer: async () => new ArrayBuffer(8) };
assert.equal(await api.detectPdfScanPages(scanPdf), true, 'PDF with a textless page is routed through scan OCR preprocessing');
const originalRecognize = async (source, language) => { pdfOcrReceived = { source, language }; return { data: { text: 'OCR text' } }; };
window.Tesseract = { recognize: originalRecognize };
const preparedCanvas = { prepared: true };
await api.withPdfScanPreprocessing(
  () => window.Tesseract.recognize(fakePdfCanvas, 'vie+eng'),
  async () => preparedCanvas
);
assert.equal(pdfOcrReceived.source, preparedCanvas, 'PDF OCR canvas is replaced by the preprocessed image');
assert.equal(pdfOcrReceived.language, 'vie+eng');
assert.equal(window.Tesseract.recognize, originalRecognize, 'Tesseract API is restored after the PDF parse');
const routedPdf = await window.hvExtractAssignmentText(scanPdf);
assert.match(routedPdf.warnings.join(' '), /PDF scan đã được tiền xử lý/, 'PDF scan parser reports preprocessing');

console.log('PASS: LaTeX / QTI / Moodle import, PDF scan OCR preprocessing, answer markers, math preservation and legacy fallback.');
