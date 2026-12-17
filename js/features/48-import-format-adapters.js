/* PHYSICS HUB 6.2.5.56 — pure-code import adapters for LaTeX, QTI and Moodle XML.
 * This module only converts source formats to the existing plain-text/AST input.
 * It deliberately does not replace or alter the exam splitter, answer resolver or grader.
 */
(function () {
  'use strict';
  if (window.__HV_IMPORT_FORMAT_ADAPTERS_630) return;
  window.__HV_IMPORT_FORMAT_ADAPTERS_630 = true;

  const cleanText = (value) => {
    const raw=String(value==null?'':value);
    const cleaned=window.HVDocumentIntelligence&&window.HVDocumentIntelligence.cleanExtractedText
      ?window.HVDocumentIntelligence.cleanExtractedText(raw,{preserveLayout:true})
      :raw.replace(/\uFEFF/g,'').replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
    return cleaned.normalize?cleaned.normalize('NFC'):cleaned;
  };

  function decodeEntities(value) {
    return String(value == null ? '' : value)
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&apos;|&#39;/gi, "'")
      .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(0x10ffff, Number(n))))
      .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(Math.min(0x10ffff, parseInt(n, 16))));
  }

  function htmlToText(value) {
    return cleanText(decodeEntities(String(value == null ? '' : value)
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
      .replace(/<\/(?:p|div|li|tr|h[1-6]|section|article)>/gi, '\n')
      .replace(/<br\s*\/?\s*>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\\(?:begin|end)\{(?:equation\*?|align\*?|gather\*?)\}/g, '$')));
  }

  function xmlBlocks(xml, tagName) {
    const escaped = String(tagName).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp('<(?:[A-Za-z_][\\w.-]*:)?' + escaped + '\\b([^>]*)>([\\s\\S]*?)<\\/(?:[A-Za-z_][\\w.-]*:)?' + escaped + '\\s*>', 'gi');
    const out = [];
    let match;
    while ((match = re.exec(String(xml || '')))) out.push({ open: match[0].slice(0, match[0].indexOf('>') + 1), attrs: match[1] || '', inner: match[2] || '', full: match[0] });
    return out;
  }

  function xmlFirst(xml, tagName) { return xmlBlocks(xml, tagName)[0] || null; }

  function xmlAttr(attrsOrOpen, name) {
    const source = String(attrsOrOpen || '');
    const re = new RegExp('(?:^|\\s)' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*=\\s*(["\\\'])([\\s\\S]*?)\\1', 'i');
    const match = re.exec(source);
    return match ? decodeEntities(match[2]) : '';
  }

  function xmlValue(xml, tagName) {
    const item = xmlFirst(xml, tagName);
    return item ? htmlToText(item.inner) : '';
  }

  function qti12ToText(xml) {
    const items = xmlBlocks(xml, 'item');
    if (!items.length || !/<(?:[\w.-]+:)?questestinterop\b/i.test(xml)) return null;
    const lines = [], warnings = [];
    let questionNo = 0;
    items.forEach((item) => {
      const presentation = xmlFirst(item.inner, 'presentation');
      const pXml = presentation ? presentation.inner : item.inner;
      const renderChoice = xmlFirst(pXml, 'render_choice');
      const choices = renderChoice ? xmlBlocks(renderChoice.inner, 'response_label') : [];
      const stemXml = renderChoice ? pXml.replace(renderChoice.full, ' ') : pXml;
      const stem = htmlToText(stemXml);
      if (!stem && !choices.length) return;
      questionNo++;
      lines.push('Câu ' + questionNo + ': ' + stem);
      const processing = xmlFirst(item.inner, 'resprocessing');
      const correctIds = [];
      if (processing) {
        xmlBlocks(processing.inner, 'respcondition').forEach((condition) => {
          const setVar = Number(xmlValue(condition.inner, 'setvar') || 0);
          const hasPositive = setVar > 0 || /<setvar\b[^>]*>\s*(?:1|100)\s*</i.test(condition.inner);
          if (!hasPositive) return;
          xmlBlocks(condition.inner, 'varequal').forEach((entry) => {
            const id = htmlToText(entry.inner);
            if (id) correctIds.push(id);
          });
        });
      }
      choices.slice(0, 8).forEach((choice, index) => {
        const id = xmlAttr(choice.full.slice(0, choice.full.indexOf('>')), 'ident');
        const material = xmlFirst(choice.inner, 'mattext');
        const text = material ? htmlToText(material.inner) : htmlToText(choice.inner);
        lines.push(String.fromCharCode(65 + index) + '. ' + (correctIds.includes(id) ? '[x] ' : '') + text);
      });
      if (choices.length > 8) warnings.push('Câu ' + questionNo + ': QTI 1.2 có hơn 8 phương án; cần rà soát.');
      if (!choices.length) warnings.push('Câu ' + questionNo + ': QTI 1.2 không có render_choice; giữ câu hỏi dưới dạng nội dung mở.');
      lines.push('');
    });
    if (!questionNo) return null;
    return { text: cleanText(lines.join('\n')), tables: [], images: [], warnings: warnings.concat(['Đã chuyển QTI 1.2 sang văn bản trung gian; vui lòng đối chiếu nội dung, công thức và đáp án trong Editor trước khi giao bài.']) };
  }

  function qtiToText(xml) {
    const v2Items = xmlBlocks(xml, 'assessmentItem');
    if (!v2Items.length) return qti12ToText(xml);
    const items = v2Items;
    const lines = [], warnings = [];
    let questionNo = 0;
    items.forEach((item) => {
      const body = xmlFirst(item.inner, 'itemBody');
      const bodyXml = body ? body.inner : item.inner;
      const interaction = xmlFirst(bodyXml, 'choiceInteraction');
      const choices = interaction ? xmlBlocks(interaction.inner, 'simpleChoice') : [];
      const stemXml = interaction
        ? bodyXml.replace(interaction.full, ' ')
        : bodyXml;
      const stem = htmlToText(stemXml.replace(/<\/(?:itemBody|prompt)>/gi, '\n'));
      if (!stem && !choices.length) return;
      questionNo++;
      lines.push('Câu ' + questionNo + ': ' + (stem || '')); 
      if (choices.length) {
        const responseId = xmlAttr(item.full.slice(0, item.full.indexOf('>')), 'identifier');
        const responseDecl = xmlBlocks(item.inner, 'responseDeclaration').find((d) => {
          const id = xmlAttr(d.full.slice(0, d.full.indexOf('>')), 'identifier');
          return !responseId || !id || id === responseId || d.inner.includes('correctResponse');
        }) || xmlFirst(item.inner, 'responseDeclaration');
        const correctValues = responseDecl ? xmlBlocks(responseDecl.inner, 'value').map((v) => htmlToText(v.inner)).filter(Boolean) : [];
        if (choices.length > 8) warnings.push('Câu ' + questionNo + ': QTI có hơn 8 lựa chọn; cần kiểm tra lại trước khi xuất bản.');
        choices.slice(0, 8).forEach((choice, index) => {
          const id = xmlAttr(choice.full.slice(0, choice.full.indexOf('>')), 'identifier');
          const label = String.fromCharCode(65 + index);
          const correct = correctValues.includes(id);
          lines.push(label + '. ' + (correct ? '[x] ' : '') + htmlToText(choice.inner));
        });
      }
      const feedback = xmlFirst(item.inner, 'modalFeedback');
      if (feedback) {
        const explanation = htmlToText(feedback.inner);
        if (explanation) lines.push('Lời giải: ' + explanation);
      }
      lines.push('');
    });
    if (!questionNo) return null;
    if (warnings.length) lines.push('GHI CHÚ NHẬP QTI: ' + warnings.join(' '));
    return { text: cleanText(lines.join('\n')), tables: [], images: [], warnings: warnings.concat(['Đã chuyển QTI sang văn bản trung gian; vui lòng đối chiếu lại nội dung, công thức và đáp án trong Editor trước khi giao bài.']) };
  }

  function moodleToText(xml) {
    const questions = xmlBlocks(xml, 'question').filter((item) => {
      const open = item.full.slice(0, item.full.indexOf('>'));
      const type = xmlAttr(open, 'type').toLowerCase();
      return type && type !== 'category' && type !== 'description';
    });
    if (!questions.length || !/<(?:[\w.-]+:)?quiz\b/i.test(xml)) return null;
    const lines = [], warnings = [];
    let questionNo = 0;
    questions.forEach((question) => {
      const open = question.full.slice(0, question.full.indexOf('>'));
      const type = xmlAttr(open, 'type').toLowerCase();
      const name = xmlValue(question.inner, 'name');
      const qTextBlock = xmlFirst(question.inner, 'questiontext');
      const qText = qTextBlock ? xmlValue(qTextBlock.inner, 'text') : '';
      if (!qText && type !== 'description') return;
      questionNo++;
      const label = name ? ' · ' + name : '';
      lines.push('Câu ' + questionNo + label + ': ' + qText);
      if (type === 'multichoice') {
        const answers = xmlBlocks(question.inner, 'answer').filter((a) => htmlToText(a.inner));
        answers.forEach((answer, index) => {
          const fraction = Number(xmlAttr(answer.full.slice(0, answer.full.indexOf('>')), 'fraction') || 0);
          const answerText = xmlValue(answer.inner, 'text') || htmlToText(answer.inner);
          lines.push(String.fromCharCode(65 + index) + '. ' + (fraction > 0 ? '[x] ' : '') + answerText);
        });
        if (answers.length > 8) warnings.push('Câu ' + questionNo + ': Moodle có hơn 8 phương án; kiểm tra thủ công.');
      } else if (type === 'truefalse') {
        const answers = xmlBlocks(question.inner, 'answer');
        const correct = answers.find((answer) => Number(xmlAttr(answer.full.slice(0, answer.full.indexOf('>')), 'fraction') || 0) > 0);
        const correctValue = correct ? xmlValue(correct.inner, 'text').toLowerCase() : '';
        if (correctValue) lines.push('Đáp án: ' + (/true|đúng/i.test(correctValue) ? 'Đúng' : 'Sai'));
      } else if (type === 'shortanswer' || type === 'numerical') {
        const answers = xmlBlocks(question.inner, 'answer').filter((a) => Number(xmlAttr(a.full.slice(0, a.full.indexOf('>')), 'fraction') || 0) > 0);
        const accepted = answers.map((a) => xmlValue(a.inner, 'text') || htmlToText(a.inner)).filter(Boolean);
        if (accepted.length) lines.push('Đáp án ngắn: ' + accepted.join(' | '));
      } else if (type === 'essay') {
        lines.push('[TỰ LUẬN]');
      } else {
        warnings.push('Câu ' + questionNo + ': Moodle question type "' + type + '" được nhập dưới dạng nội dung; cần xác nhận loại câu.');
      }
      const feedback = xmlFirst(question.inner, 'generalfeedback');
      const explanation = feedback ? xmlValue(feedback.inner, 'text') : '';
      if (explanation) lines.push('Lời giải: ' + explanation);
      lines.push('');
    });
    if (!questionNo) return null;
    if (warnings.length) lines.push('GHI CHÚ MOODLE: ' + warnings.join(' '));
    return { text: cleanText(lines.join('\n')), tables: [], images: [], warnings: warnings.concat(['Đã chuyển Moodle XML sang văn bản trung gian; vui lòng đối chiếu lại nội dung, loại câu và đáp án trong Editor trước khi giao bài.']) };
  }

  function readBalancedGroup(source, start) {
    let i = start;
    while (i < source.length && /\s/.test(source[i])) i++;
    if (source[i] !== '{') return null;
    const begin = ++i;
    let depth = 1, escaped = false;
    for (; i < source.length; i++) {
      const ch = source[i];
      if (escaped) { escaped = false; continue; }
      if (ch === '\\') { escaped = true; continue; }
      if (ch === '{') depth++;
      else if (ch === '}' && --depth === 0) return { value: source.slice(begin, i), end: i + 1 };
    }
    return null;
  }

  function readCommandGroups(source, command, limit) {
    const re = new RegExp('\\\\' + command + '\\b', 'g');
    const match = re.exec(source);
    if (!match) return null;
    let pos = re.lastIndex;
    while (pos < source.length && /\s/.test(source[pos])) pos++;
    if (source[pos] === '[') {
      let depth = 1; pos++;
      while (pos < source.length && depth) { if (source[pos] === '[') depth++; else if (source[pos] === ']') depth--; pos++; }
    }
    const groups = [];
    let current = pos;
    while (groups.length < (limit || 8)) {
      const item = readBalancedGroup(source, current);
      if (!item) break;
      groups.push(item.value);
      current = item.end;
      while (current < source.length && /\s/.test(source[current])) current++;
    }
    return groups.length ? { index: match.index, end: current, groups } : { index: match.index, end: re.lastIndex, groups: [] };
  }

  function texFragment(value) {
    return cleanText(String(value || '')
      .replace(/%[^\n]*/g, '')
      .replace(/\\\(([^]*?)\\\)/g, '$$$1$$')
      .replace(/\\\[([^]*?)\\\]/g, '$$$$1$$$$')
      .replace(/\\(?:True|False)\b/g, '')
      .replace(/\\(?:begin|end)\{(?:center|flushleft|flushright|minipage|ex|question)\}/g, '')
      .replace(/\\(?:vspace|hspace)\*?\{[^{}]*\}/g, ' ')
      .replace(/\\(?:medskip|smallskip|bigskip|noindent|par)\b/g, ' ')
      .replace(/\\(?:textbf|textit|emph|underline)\{([^{}]*)\}/g, '$1')
      .replace(/[{}]/g, (m) => m));
  }

  function texEnvBlocks(source) {
    const text = String(source || '').replace(/(^|[^\\])%[^\n]*/g, '$1');
    const out = [];
    const begin = /\\begin\{(ex|question)\}/g;
    let match;
    while ((match = begin.exec(text))) {
      const env = match[1];
      const token = new RegExp('\\\\(begin|end)\\\\{' + env + '\\\\}', 'g');
      token.lastIndex = begin.lastIndex;
      let depth = 1, t;
      while ((t = token.exec(text))) {
        if (t[1] === 'begin') depth++;
        else if (--depth === 0) {
          out.push(text.slice(begin.lastIndex, t.index));
          begin.lastIndex = token.lastIndex;
          break;
        }
      }
    }
    return out.length ? out : [text];
  }

  function texToText(source) {
    const blocks = texEnvBlocks(source), output = [], warnings = [];
    let qNo = 0;
    blocks.forEach((block) => {
      const tf = readCommandGroups(block, 'choiceTF', 8);
      const mc = tf ? null : readCommandGroups(block, 'choice', 8);
      const short = readCommandGroups(block, 'shortans', 2) || readCommandGroups(block, 'fillin', 2);
      const choice = tf || mc;
      const marker = choice ? choice.index : (short ? short.index : block.length);
      const stem = texFragment(block.slice(0, marker)
        .replace(/\\(?:True|False)\b/g, '')
        .replace(/\\(?:loigiai)\b[\s\S]*$/g, ''));
      const explanationGroup = readCommandGroups(block, 'loigiai', 1);
      const explanation = explanationGroup && explanationGroup.groups[0] ? texFragment(explanationGroup.groups[0]) : '';
      if (!stem && !(choice && choice.groups.length) && !(short && short.groups.length)) return;
      qNo++;
      output.push('Câu ' + qNo + ': ' + stem);
      if (tf && tf.groups.length) {
        tf.groups.slice(0, 4).forEach((raw, index) => {
          const isTrue = /\\True\b/.test(raw), isFalse = /\\False\b/.test(raw);
          const statement = texFragment(raw.replace(/\\(?:True|False)\b/g, ''));
          output.push(String.fromCharCode(97 + index) + ') ' + statement);
          if (isTrue || isFalse) output.push('Đáp án ý ' + String.fromCharCode(97 + index) + ': ' + (isTrue ? 'Đúng' : 'Sai'));
        });
        if (tf.groups.length > 4) warnings.push('Câu ' + qNo + ': chỉ lấy 4 ý đầu tiên từ choiceTF; cần rà soát.');
      } else if (mc && mc.groups.length) {
        mc.groups.slice(0, 8).forEach((raw, index) => {
          const correct = /\\True\b/.test(raw) || /\\CorrectChoice\b/i.test(raw);
          const option = texFragment(raw.replace(/\\(?:True|False|CorrectChoice)\b/gi, ''));
          output.push(String.fromCharCode(65 + index) + '. ' + (correct ? '[x] ' : '') + option);
        });
        if (mc.groups.length > 8) warnings.push('Câu ' + qNo + ': có hơn 8 lựa chọn; cần rà soát.');
      } else if (short && short.groups.length) {
        output.push('Đáp án ngắn: ' + texFragment(short.groups[0]));
      } else if (/\\begin\{(?:enumerate|itemize)\}/.test(block)) {
        warnings.push('Câu ' + qNo + ': danh sách enumerate/itemize chưa được chuyển thành loại câu tự động.');
      }
      if (explanation) output.push('Lời giải: ' + explanation);
      output.push('');
    });
    if (!qNo) return null;
    if (warnings.length) output.push('GHI CHÚ LATEX: ' + warnings.join(' '));
    return { text: cleanText(output.join('\n')), tables: [], images: [], warnings: warnings.concat(['Đã chuyển LaTeX sang văn bản trung gian; công thức vẫn giữ mã LaTeX để KaTeX render. Vui lòng xem lại các câu trong Editor trước khi giao bài.']) };
  }

  async function preprocessOcrCanvas(source) {
    if (typeof createImageBitmap !== 'function' || typeof document === 'undefined' || !document.createElement) return null;
    let bitmap = null;
    try {
      bitmap = await createImageBitmap(source);
      const scale = Math.min(1, 1900 / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const sourceCanvas = document.createElement('canvas');
      sourceCanvas.width = width; sourceCanvas.height = height;
      const sourceCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
      if (!sourceCtx) return null;
      sourceCtx.drawImage(bitmap, 0, 0, width, height);
      const first = sourceCtx.getImageData(0, 0, width, height);
      const pixels = first.data;

      // Coarse projection-profile skew estimate; ignore sparse diagrams/photos.
      const margin = Math.ceil(Math.max(width, height) * .06);
      const projectionLength = height + margin * 2;
      let bestAngle = 0, bestScore = -1, blackSamples = 0;
      const angles = [];
      for (let a = -3; a <= 3.001; a += .5) angles.push(a);
      for (const angle of angles) {
        const counts = new Uint32Array(projectionLength);
        const rad = angle * Math.PI / 180, cos = Math.cos(rad), sin = Math.sin(rad);
        let samples = 0;
        for (let y = 2; y < height; y += 4) {
          for (let x = 2; x < width; x += 4) {
            const at = (y * width + x) * 4;
            const gray = .299 * pixels[at] + .587 * pixels[at + 1] + .114 * pixels[at + 2];
            if (gray < 150) {
              const ry = Math.round((y - height / 2) * cos + (x - width / 2) * sin + height / 2) + margin;
              if (ry >= 0 && ry < projectionLength) counts[ry]++;
              samples++;
            }
          }
        }
        if (angle === 0) blackSamples = samples;
        let score = 0;
        for (let i = 0; i < counts.length; i++) score += counts[i] * counts[i];
        if (score > bestScore) { bestScore = score; bestAngle = angle; }
      }
      if (blackSamples < 250 || blackSamples > width * height * .40) bestAngle = 0;

      const pad = Math.abs(bestAngle) >= .5 ? Math.ceil(Math.max(width, height) * .045) : 0;
      const canvas = document.createElement('canvas');
      canvas.width = width + pad * 2; canvas.height = height + pad * 2;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return null;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(-bestAngle * Math.PI / 180);
      ctx.drawImage(sourceCanvas, -width / 2, -height / 2);
      ctx.setTransform(1, 0, 0, 1, 0, 0);

      const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = image.data, w = canvas.width, h = canvas.height, stride = w + 1;
      const integral = new Uint32Array(stride * (h + 1));
      for (let y = 1; y <= h; y++) {
        let rowSum = 0;
        for (let x = 1; x <= w; x++) {
          const i = ((y - 1) * w + (x - 1)) * 4;
          const gray = Math.round(.299 * data[i] + .587 * data[i + 1] + .114 * data[i + 2]);
          data[i] = data[i + 1] = data[i + 2] = gray;
          rowSum += gray;
          integral[y * stride + x] = integral[(y - 1) * stride + x] + rowSum;
        }
      }
      const radius = Math.max(10, Math.round(Math.min(w, h) * .012));
      for (let y = 0; y < h; y++) {
        const y1 = Math.max(0, y - radius), y2 = Math.min(h - 1, y + radius);
        for (let x = 0; x < w; x++) {
          const x1 = Math.max(0, x - radius), x2 = Math.min(w - 1, x + radius);
          const area = (x2 - x1 + 1) * (y2 - y1 + 1);
          const sum = integral[(y2 + 1) * stride + (x2 + 1)] - integral[y1 * stride + (x2 + 1)] - integral[(y2 + 1) * stride + x1] + integral[y1 * stride + x1];
          const at = (y * w + x) * 4;
          const threshold = sum / area - 7;
          const value = data[at] < threshold ? 0 : 255;
          data[at] = data[at + 1] = data[at + 2] = value;
          data[at + 3] = 255;
        }
      }
      ctx.putImageData(image, 0, 0);
      return canvas;
    } catch (_) {
      return null;
    } finally {
      if (bitmap && typeof bitmap.close === 'function') bitmap.close();
    }
  }

  async function preprocessOcrImage(file) {
    const canvas = await preprocessOcrCanvas(file);
    if (!canvas || typeof canvas.toBlob !== 'function' || typeof File === 'undefined') return null;
    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) return null;
      const baseName = String(file.name || 'scan').replace(/\.[^.]+$/, '');
      return new File([blob], baseName + '_ocr.png', { type: 'image/png', lastModified: Date.now() });
    } catch (_) { return null; }
  }

  async function detectPdfScanPages(file) {
    if (typeof window.hvEnsure === 'function') await window.hvEnsure('pdfjs');
    const pdfjs = window.pdfjsLib;
    if (!pdfjs || typeof pdfjs.getDocument !== 'function') return false;
    try {
      pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      const bytes = new Uint8Array(await file.arrayBuffer());
      const task = pdfjs.getDocument({ data: bytes });
      const pdf = await task.promise;
      const maxPages = Math.min(Number(pdf.numPages) || 0, 200);
      let scanFound = false;
      for (let pageNo = 1; pageNo <= maxPages; pageNo++) {
        const page = await pdf.getPage(pageNo);
        const content = await page.getTextContent();
        const chars = (content.items || []).reduce((sum, item) => sum + String(item.str || '').replace(/\s/g, '').length, 0);
        if (chars < 25) { scanFound = true; break; }
        try { page.cleanup && page.cleanup(); } catch (_) {}
      }
      try { await pdf.destroy(); } catch (_) {}
      return scanFound;
    } catch (_) { return false; }
  }

  async function withPdfScanPreprocessing(run, preprocess) {
    const tesseract = window.Tesseract;
    if (!tesseract || typeof tesseract.recognize !== 'function') return run();
    const original = tesseract.recognize;
    const prepare = typeof preprocess === 'function' ? preprocess : preprocessOcrCanvas;
    const wrappedRecognize = async function (source) {
      const args = Array.prototype.slice.call(arguments, 1);
      let target = source;
      if (source && typeof source.getContext === 'function') {
        try { target = (await prepare(source)) || source; } catch (_) { target = source; }
      }
      return original.apply(this, [target].concat(args));
    };
    tesseract.recognize = wrappedRecognize;
    try { return await run(); }
    finally { if (tesseract.recognize === wrappedRecognize) tesseract.recognize = original; }
  }

  const adapters = {
    texToText,
    qtiToText,
    qti12ToText,
    moodleToText,
    htmlToText,
    xmlBlocks,
    preprocessOcrImage,
    preprocessOcrCanvas,
    detectPdfScanPages,
    withPdfScanPreprocessing
  };
  window.HVExamImportFormatAdapters = adapters;

  const baseExtract = window.hvExtractAssignmentText;
  if (typeof baseExtract === 'function' && !baseExtract.__hvFormatWrapped) {
    const wrapped = async function (file) {
      const name = String(file && file.name || '').toLowerCase();
      const ext = (name.match(/\.([a-z0-9]+)$/) || [])[1] || '';
      if (ext === 'tex') {
        const parsed = texToText(await file.text());
        if (!parsed) throw new Error('Không tìm thấy môi trường ex/question hoặc cấu trúc câu hỏi LaTeX được hỗ trợ.');
        return parsed;
      }
      if (['qti', 'xml'].includes(ext)) {
        const raw = await file.text();
        const qti = qtiToText(raw);
        if (qti) return qti;
        const moodle = moodleToText(raw);
        if (moodle) return moodle;
        if (ext === 'qti') throw new Error('Tệp .qti không có assessmentItem/QTI 1.2 được nhận diện.');
        return baseExtract.apply(this, arguments);
      }
      if (ext === 'pdf') {
        const hasScanPages = await detectPdfScanPages(file);
        if (hasScanPages && typeof window.hvEnsure === 'function') {
          await window.hvEnsure('tesseract');
          if (window.Tesseract && typeof window.Tesseract.recognize === 'function') {
            const result = await withPdfScanPreprocessing(() => baseExtract.apply(this, arguments));
            result.warnings = (result.warnings || []).concat(['Trang PDF scan đã được tiền xử lý grayscale, projection-profile deskew và adaptive threshold trước OCR.']);
            return result;
          }
        }
        return baseExtract.apply(this, arguments);
      }
      if (/^image\//i.test(String(file && file.type || '')) || /\.(?:png|jpe?g|webp|bmp|tiff?)$/i.test(name)) {
        const prepared = await preprocessOcrImage(file);
        if (prepared) {
          const result = await baseExtract.call(this, prepared);
          result.warnings = (result.warnings || []).concat(['Ảnh đã được tiền xử lý grayscale, adaptive threshold và deskew trước OCR.']);
          return result;
        }
      }
      return baseExtract.apply(this, arguments);
    };
    wrapped.__hvFormatWrapped = true;
    window.hvExtractAssignmentText = wrapped;
  }
})();
