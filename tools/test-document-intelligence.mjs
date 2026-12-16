import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../js/features/52-document-intelligence.js', import.meta.url), 'utf8');
const window = {};
const document = {};
const sandbox = { window, document, console, Promise, Uint8Array, TextDecoder, TextEncoder, URL, Set, Map, Array, String, Number, Math, Date, RegExp };
vm.runInNewContext(source, sandbox, { filename: '52-document-intelligence.js' });
const api = window.HVDocumentIntelligence;
assert.ok(api, 'document intelligence API should install');
assert.equal(window.__HV_DOCUMENT_INTELLIGENCE_637, true, 'document intelligence idempotency guard should use one matching version key');
vm.runInNewContext(source, sandbox, { filename: '52-document-intelligence.js' });
assert.equal(window.HVDocumentIntelligence, api, 'loading the module twice must not wrap the import pipeline twice');
assert.equal(api.convertLegacyVietnamese('Aµ',' .VnTime '), 'À', 'TCVN3 conversion must use the explicit .VnTime font');
assert.equal(api.convertLegacyVietnamese('AØ','VNI-Times'), 'À', 'VNI conversion must use the explicit VNI-Times font');
assert.equal(api.convertLegacyVietnamese('AØ','Arial'), 'AØ', 'unknown fonts must never be guessed as VNI');
assert.equal(api.cleanExtractedText('A\u0000B\r\n  C'), 'A B\nC', 'control chars and line endings must be normalized without merging adjacent words');
assert.equal(api.sanitizeLatex('\\text{-}+\\text{;}+\\text{=}+\\left (x\\right )'), '-+;+=+'+'\\left(x\\right)', 'MathTeX literal operators and left/right wrappers must be normalized');

const frac = api.mathMLToLatex('<math xmlns="http://www.w3.org/1998/Math/MathML"><mfrac><mi>x</mi><mn>2</mn></mfrac></math>')[0];
assert.equal(frac, '\\frac{x}{2}');
const power = api.mathMLToLatex('<math><msup><mi>x</mi><mn>2</mn></msup><mo>≤</mo><mn>4</mn></math>')[0];
assert.ok(power.includes('{x}^{2}'), power);
assert.ok(power.includes('\\leq'), power);
const matrix = api.mathMLToLatex('<math><mtable><mtr><mtd><mi>a</mi></mtd><mtd><mi>b</mi></mtd></mtr><mtr><mtd><mi>c</mi></mtd><mtd><mi>d</mi></mtd></mtr></mtable></math>')[0];
assert.ok(matrix.includes('a & b'), matrix);
assert.ok(matrix.includes('c & d'), matrix);
const fenced = api.mathMLToLatex('<math><mfenced open="{" close="}"><mi>x</mi><mi>y</mi></mfenced></math>')[0];
assert.ok(fenced.includes('\\left\\{'), fenced);
assert.ok(fenced.includes('\\right\\}'), fenced);
const enclosed = api.mathMLToLatex('<math><menclose notation="box updiagonalstrike"><mi>x</mi></menclose></math>')[0];
assert.ok(enclosed.includes('\\boxed{'), enclosed);
assert.ok(enclosed.includes('\\cancel{'), enclosed);
const replaced = api.replaceMathML('<p>Diện tích <math><mfrac><mi>x</mi><mn>2</mn></mfrac></math></p>');
assert.equal(replaced, '<p>Diện tích $\\frac{x}{2}$</p>');

const blocks = [
  { id: 'L1', text: 'left top', box: { x0: 10, y0: 500, x1: 130, y1: 520 } },
  { id: 'L2', text: 'left lower', box: { x0: 10, y0: 440, x1: 130, y1: 460 } },
  { id: 'R1', text: 'right top', box: { x0: 300, y0: 500, x1: 430, y1: 520 } },
  { id: 'R2', text: 'right lower', box: { x0: 300, y0: 440, x1: 430, y1: 460 } }
];
const ordered = api.xyCutOrder(blocks, { width: 500, height: 700 });
assert.equal(ordered.length, 4, 'XY-Cut must retain all located blocks');
assert.deepEqual(ordered.map(x => x.id), ['L1', 'L2', 'R1', 'R2'], 'two-column reading should be left column then right column');
const mixed = [blocks[0], { id: 'OCR', text: 'unlocated OCR line' }, blocks[1], blocks[2], blocks[3]];
const mixedOut = api.xyCutOrder(mixed, { width: 500, height: 700 });
assert.equal(mixedOut.length, mixed.length, 'XY-Cut must never discard blocks without coordinates');
assert.ok(mixedOut.some(x => x.id === 'OCR'));
assert.deepEqual(mixedOut.map(x => x.id), mixed.map(x => x.id), 'mixed coordinate/OCR blocks should retain source order when a safe cut is unavailable');
const vertical = [
  { id: 'TOP1', box: { x0: 10, y0: 700, x1: 100, y1: 720 } },
  { id: 'TOP2', box: { x0: 10, y0: 650, x1: 100, y1: 670 } },
  { id: 'BOTTOM1', box: { x0: 10, y0: 80, x1: 100, y1: 100 } },
  { id: 'BOTTOM2', box: { x0: 10, y0: 30, x1: 100, y1: 50 } }
];
assert.deepEqual(api.xyCutOrder(vertical, { width: 120, height: 800 }).map(x => x.id), ['TOP1', 'TOP2', 'BOTTOM1', 'BOTTOM2'], 'vertical XY cut must emit visually higher PDF blocks first');

const docx = '<w:document xmlns:w="urn:w" xmlns:v="urn:v"><w:body>' +
  '<w:p><w:r><w:t>A. Alpha option content</w:t></w:r><w:r><w:pict><v:oval/></w:pict></w:r></w:p>' +
  '<w:p><w:r><w:t>B. Beta option content</w:t></w:r></w:p>' +
  '</w:body></w:document>';
const detected = api.detectDocxVmlMarks(docx);
assert.equal(detected.ovalCount, 1);
assert.equal(detected.marks[0].label, 'A');
assert.equal(detected.marks[0].context, 'Alpha option content');
const docxResult = { text: 'Câu 1\nA. Alpha option content\nB. Beta option content' };
api.applyDocxMarks(docxResult, docx);
assert.ok(docxResult.text.includes('[x] A. Alpha option content'));
assert.ok(!docxResult.text.includes('[x] B. Beta option content'));

// Word run-format cues: only a single distinctive option in the contiguous group is mapped.
const formattedDocx = '<w:document xmlns:w="urn:w"><w:body>' +
  '<w:p><w:r><w:t>A. Plain first option</w:t></w:r></w:p>' +
  '<w:p><w:r><w:rPr><w:highlight w:val="yellow"/></w:rPr><w:t>B. Highlighted second option</w:t></w:r></w:p>' +
  '<w:p><w:r><w:t>C. Plain third option</w:t></w:r></w:p>' +
  '</w:body></w:document>';
const formatMarks = api.detectDocxFormattingMarks(formattedDocx);
assert.equal(formatMarks.marks.length, 1);
assert.equal(formatMarks.marks[0].label, 'B');
assert.ok(formatMarks.marks[0].evidence.includes('highlight'));
const formattedResult = { text: 'A. Plain first option\nB. Highlighted second option\nC. Plain third option', warnings: [] };
api.applyDocxMarks(formattedResult, formattedDocx);
assert.ok(formattedResult.text.includes('[x] B. Highlighted second option'));
assert.ok(!formattedResult.text.includes('[x] A. Plain first option'));

const underlineDocx = '<w:document xmlns:w="urn:w"><w:body>' +
  '<w:p><w:r><w:rPr><w:u w:val="single"/></w:rPr><w:t>A. Underlined option</w:t></w:r></w:p>' +
  '<w:p><w:r><w:t>B. Normal option</w:t></w:r></w:p>' +
  '</w:body></w:document>';
const underlineMarks = api.detectDocxFormattingMarks(underlineDocx);
assert.equal(underlineMarks.marks.length, 1);
assert.equal(underlineMarks.marks[0].label, 'A');
assert.ok(underlineMarks.marks[0].evidence.includes('underline'));

const ambiguousDocx = '<w:document xmlns:w="urn:w"><w:body>' +
  '<w:p><w:r><w:rPr><w:highlight w:val="yellow"/></w:rPr><w:t>A. Highlight A</w:t></w:r></w:p>' +
  '<w:p><w:r><w:rPr><w:highlight w:val="yellow"/></w:rPr><w:t>B. Highlight B</w:t></w:r></w:p>' +
  '</w:body></w:document>';
const ambiguousMarks = api.detectDocxFormattingMarks(ambiguousDocx);
assert.equal(ambiguousMarks.marks.length, 0, 'two equally highlighted options must not produce a guessed answer');
assert.ok(ambiguousMarks.ambiguous > 0);

// DrawingML ellipse in a Word drawing layer: map only a single labeled option.
const drawingMlDocx = '<w:document xmlns:w="urn:w" xmlns:wp="urn:wp" xmlns:a="urn:a" xmlns:wps="urn:wps"><w:body>' +
  '<w:p><w:r><w:t>C. Circled by DrawingML ellipse</w:t></w:r><w:r><w:drawing><wp:inline><a:graphic><a:graphicData><wps:wsp><wps:spPr><a:prstGeom prst="ellipse"><a:avLst/></a:prstGeom></wps:spPr></wps:wsp></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>' +
  '<w:p><w:r><w:t>D. Plain option</w:t></w:r></w:p>' +
  '</w:body></w:document>';
const drawingMarks = api.detectDocxDrawingMarks(drawingMlDocx);
assert.equal(drawingMarks.shapeCount, 1);
assert.equal(drawingMarks.marks.length, 1);
assert.equal(drawingMarks.marks[0].label, 'C');
assert.equal(drawingMarks.marks[0].source, 'docx-drawingml-ellipse');
const drawingResult = { text: 'C. Circled by DrawingML ellipse\nD. Plain option', warnings: [] };
api.applyDocxMarks(drawingResult, drawingMlDocx);
assert.ok(drawingResult.text.includes('[x] C. Circled by DrawingML ellipse'));
assert.ok(!drawingResult.text.includes('[x] D. Plain option'));

// An ellipse without a unique answer label is retained as ambiguous, never guessed.
const unlabelledDrawing = '<w:document xmlns:w="urn:w" xmlns:a="urn:a"><w:body>' +
  '<w:p><w:r><w:t>Marked text without an option label</w:t><w:drawing><a:graphic><a:graphicData><a:prstGeom prst="ellipse"/></a:graphicData></a:graphic></w:drawing></w:r></w:p>' +
  '</w:body></w:document>';
const unlabelledDrawingMarks = api.detectDocxDrawingMarks(unlabelledDrawing);
assert.equal(unlabelledDrawingMarks.marks.length, 0);
assert.equal(unlabelledDrawingMarks.ambiguous, 1);

// Rectangles and other DrawingML presets are not treated as circled answer marks.
const nonEllipseDrawing = '<w:document xmlns:w="urn:w" xmlns:a="urn:a"><w:body>' +
  '<w:p><w:r><w:t>A. Not circled</w:t><w:drawing><a:graphic><a:graphicData><a:prstGeom prst="rect"/></a:graphicData></a:graphic></w:drawing></w:r></w:p>' +
  '</w:body></w:document>';
assert.equal(api.detectDocxDrawingMarks(nonEllipseDrawing).shapeCount, 0);
const wedgeEllipseDrawing = nonEllipseDrawing.replace('prst="rect"', 'prst="wedgeEllipse"');
assert.equal(api.detectDocxDrawingMarks(wedgeEllipseDrawing).shapeCount, 0, 'wedge ellipse is not a complete answer circle');

// Nested Word text boxes own their paragraphs; their formatting must not leak to the host paragraph.
const textboxDocx = '<w:document xmlns:w="urn:w" xmlns:wp="urn:wp" xmlns:a="urn:a" xmlns:wps="urn:wps"><w:body>' +
  '<w:p><w:r><w:drawing><wp:inline><a:graphic><a:graphicData><wps:wsp><wps:txbx><w:txbxContent>' +
  '<w:p><w:r><w:t>A. Textbox normal option</w:t></w:r></w:p>' +
  '<w:p><w:r><w:rPr><w:highlight w:val="yellow"/></w:rPr><w:t>B. Textbox highlighted option</w:t></w:r></w:p>' +
  '<w:p><w:r><w:t>C. Textbox normal option</w:t></w:r></w:p>' +
  '</w:txbxContent></wps:txbx></wps:wsp></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>' +
  '</w:body></w:document>';
const textboxMarks = api.detectDocxFormattingMarks(textboxDocx);
assert.equal(textboxMarks.marks.length, 1);
assert.equal(textboxMarks.marks[0].label, 'B');
const textboxResult = { text: 'A. Textbox normal option\nB. Textbox highlighted option\nC. Textbox normal option', warnings: [] };
api.applyDocxMarks(textboxResult, textboxDocx);
assert.ok(textboxResult.text.includes('[x] B. Textbox highlighted option'));
assert.ok(!textboxResult.text.includes('[x] A. Textbox normal option'));

const boldDocx = '<w:document xmlns:w="urn:w"><w:body>' +
  '<w:p><w:r><w:t>A. Normal</w:t></w:r></w:p>' +
  '<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>B. Bold option</w:t></w:r></w:p>' +
  '</w:body></w:document>';
assert.equal(api.detectDocxFormattingMarks(boldDocx).marks[0].label, 'B');

assert.equal(api.addCircleMarker('⟦HVSTYLE:bold⟧A. Choice', 'A'), '⟦HVSTYLE:bold⟧[x] A. Choice');
assert.equal(api.addHighlightMarker('⟦HVSTYLE:bold⟧B. Choice', 'B'), '⟦HVSTYLE:bold⟧⟦HVSTYLE:highlight=vector-mark⟧B. Choice');

const OPS = { setFillRGBColor: 1, constructPath: 2, moveTo: 3, curveTo: 4, lineTo: 5, rectangle: 6, closePath: 7, fill: 8, stroke: 9 };
const circleOps = [OPS.moveTo, OPS.curveTo, OPS.curveTo, OPS.curveTo, OPS.curveTo, OPS.closePath];
const circleArgs = [50, 78, 65.5, 78, 78, 65.5, 78, 50, 78, 34.5, 65.5, 22, 50, 22, 34.5, 22, 22, 34.5, 22, 50, 22, 65.5, 34.5, 78, 50, 78];
const circleMarks = api.detectPdfVectorMarks({ fnArray: [OPS.constructPath, OPS.stroke], argsArray: [[circleOps, circleArgs], []] }, OPS);
assert.equal(circleMarks.length, 1);
assert.equal(circleMarks[0].kind, 'circle');
assert.equal(circleMarks[0].box.x0, 22);
const secondCircleArgs = circleArgs.map((value, index) => index % 2 === 0 ? value + 100 : value);
const twoCircleOps = [OPS.moveTo, ...circleOps.slice(1), OPS.moveTo, ...circleOps.slice(1)];
const twoCircleMarks = api.detectPdfVectorMarks({ fnArray: [OPS.constructPath, OPS.stroke], argsArray: [[twoCircleOps, circleArgs.concat(secondCircleArgs)], []] }, OPS);
assert.equal(twoCircleMarks.filter(x => x.kind === 'circle').length, 2, 'multiple subpaths in one PDF operator must remain separate geometric marks');

const rectMarks = api.detectPdfVectorMarks({
  fnArray: [OPS.setFillRGBColor, OPS.constructPath, OPS.fill],
  argsArray: [[[1, 1, 0]], [[OPS.moveTo, OPS.lineTo, OPS.lineTo, OPS.lineTo, OPS.closePath], [10, 10, 120, 10, 120, 24, 10, 24]], []]
}, OPS);
assert.ok(rectMarks.some(x => x.kind === 'highlight'));

const rebuilt = api.rebuildPdfText({ pages: [{ blocks: [{ type: 'paragraph', text: 'Text' }, { type: 'table', rows: [['A', 'B'], ['1', '2']] }] }] });
assert.equal(rebuilt, 'Text\nA\tB\n1\t2');

// Exercise the module's actual import wrappers: HTML/XML, ODT and QTI adapters.
let qtiSeen = '';
const wrapperWindow = {
  HVExamImportFormatAdapters: {
    qtiToText: value => { qtiSeen = value; return value; },
    qti12ToText: value => value,
    moodleToText: value => value
  },
  hvExtractAssignmentText: async file => ({ text: typeof file.text === 'function' ? await file.text() : 'ODT-base', warnings: [] }),
  hvReadZip: async () => ({ get: async name => name === 'content.xml' ? new TextEncoder().encode('<office:document><office:body><text:p>Math <math><mfrac><mi>x</mi><mn>2</mn></mfrac></math></text:p></office:body></office:document>') : name === 'word/document.xml' ? new TextEncoder().encode(drawingMlDocx) : null }),
  hvXmlTextContent: xml => String(xml).replace(/<\/(?:text:p|h|p)>/gi, '\n').replace(/<[^>]+>/g, '').trim()
};
vm.runInNewContext(source, { window: wrapperWindow, document: {}, console, Promise, Uint8Array, TextDecoder, TextEncoder, URL, Set, Map, Array, String, Number, Math, Date, RegExp }, { filename: '52-document-intelligence-wrappers.js' });
const htmlResult = await wrapperWindow.hvExtractAssignmentText({ name: 'math.html', type: 'text/html', size: 20, text: async () => '<p>Math <math><mfrac><mi>x</mi><mn>2</mn></mfrac></math></p>' });
assert.ok(htmlResult.text.includes('$\\frac{x}{2}$'), htmlResult.text);
const qtiResult = wrapperWindow.HVExamImportFormatAdapters.qtiToText('<assessment><math><msup><mi>x</mi><mn>2</mn></msup></math></assessment>');
assert.ok(qtiSeen.includes('${x}^{2}$') || qtiResult.includes('${x}^{2}$'), JSON.stringify(qtiSeen));
const odtResult = await wrapperWindow.hvExtractAssignmentText({ name: 'math.odt', arrayBuffer: async () => new ArrayBuffer(0) });
assert.ok(odtResult.text.includes('$\\frac{x}{2}$'), odtResult.text);
const docxImportResult = await wrapperWindow.hvExtractAssignmentText({
  name: 'drawingml-marks.docx',
  text: async () => 'C. Circled by DrawingML ellipse\\nD. Plain option',
  arrayBuffer: async () => new ArrayBuffer(0)
});
assert.ok(docxImportResult.text.includes('[x] C. Circled by DrawingML ellipse'), docxImportResult.text);
console.log('PASS: MathML/LaTeX bridge, import adapters, recursive XY-Cut retention/order, Word VML + direct-format + DrawingML/text-box answer marks (unique and ambiguous cases), PDF vector circle/highlight detection.');
