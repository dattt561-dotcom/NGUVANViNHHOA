/* PHYSICS HUB 6.2.5.56 — pure-code document intelligence: XY-Cut, MathML and geometric answer marks.
 * This module decorates the existing parser output. It does not replace the question splitter or grader.
 */
(function (window, document) {
  'use strict';
  if (!window || window.__HV_DOCUMENT_INTELLIGENCE_637) return;
  window.__HV_DOCUMENT_INTELLIGENCE_637 = true;

  // TCVN3/VNI character maps adapted from anhskohbo/u-convert (MIT, 2014).
  // Only convert when the source document explicitly declares a known legacy font.
  var LEGACY_UNICODE = ["À", "Á", "Â", "Ã", "È", "É", "Ê", "Ì", "Í", "Ò", "Ó", "Ô", "Õ", "Ù", "Ú", "Ý", "à", "á", "â", "ã", "è", "é", "ê", "ì", "í", "ò", "ó", "ô", "õ", "ù", "ú", "ý", "Ă", "ă", "Đ", "đ", "Ĩ", "ĩ", "Ũ", "ũ", "Ơ", "ơ", "Ư", "ư", "Ạ", "ạ", "Ả", "ả", "Ấ", "ấ", "Ầ", "ầ", "Ẩ", "ẩ", "Ẫ", "ẫ", "Ậ", "ậ", "Ắ", "ắ", "Ằ", "ằ", "Ẳ", "ẳ", "Ẵ", "ẵ", "Ặ", "ặ", "Ẹ", "ẹ", "Ẻ", "ẻ", "Ẽ", "ẽ", "Ế", "ế", "Ề", "ề", "Ể", "ể", "Ễ", "ễ", "Ệ", "ệ", "Ỉ", "ỉ", "Ị", "ị", "Ọ", "ọ", "Ỏ", "ỏ", "Ố", "ố", "Ồ", "ồ", "Ổ", "ổ", "Ỗ", "ỗ", "Ộ", "ộ", "Ớ", "ớ", "Ờ", "ờ", "Ở", "ở", "Ỡ", "ỡ", "Ợ", "ợ", "Ụ", "ụ", "Ủ", "ủ", "Ứ", "ứ", "Ừ", "ừ", "Ử", "ử", "Ữ", "ữ", "Ự", "ự", "Ỳ", "ỳ", "Ỵ", "ỵ", "Ỷ", "ỷ", "Ỹ", "ỹ"];
  var LEGACY_VNI = ["AØ", "AÙ", "AÂ", "AÕ", "EØ", "EÙ", "EÂ", "Ì", "Í", "OØ", "OÙ", "OÂ", "OÕ", "UØ", "UÙ", "YÙ", "aø", "aù", "aâ", "aõ", "eø", "eù", "eâ", "ì", "í", "oø", "où", "oâ", "oõ", "uø", "uù", "yù", "AÊ", "aê", "Ñ", "ñ", "Ó", "ó", "UÕ", "uõ", "Ô", "ô", "Ö", "ö", "AÏ", "aï", "AÛ", "aû", "AÁ", "aá", "AÀ", "aà", "AÅ", "aå", "AÃ", "aã", "AÄ", "aä", "AÉ", "aé", "AÈ", "aè", "AÚ", "aú", "AÜ", "aü", "AË", "aë", "EÏ", "eï", "EÛ", "eû", "EÕ", "eõ", "EÁ", "eá", "EÀ", "eà", "EÅ", "eå", "EÃ", "eã", "EÄ", "eä", "Æ", "æ", "Ò", "ò", "OÏ", "oï", "OÛ", "oû", "OÁ", "oá", "OÀ", "oà", "OÅ", "oå", "OÃ", "oã", "OÄ", "oä", "ÔÙ", "ôù", "ÔØ", "ôø", "ÔÛ", "ôû", "ÔÕ", "ôõ", "ÔÏ", "ôï", "UÏ", "uï", "UÛ", "uû", "ÖÙ", "öù", "ÖØ", "öø", "ÖÛ", "öû", "ÖÕ", "öõ", "ÖÏ", "öï", "YØ", "yø", "Î", "î", "YÛ", "yû", "YÕ", "yõ"];
  var LEGACY_TCVN3 = ["Aµ", "A¸", "¢", "A·", "EÌ", "EÐ", "£", "I×", "IÝ", "Oß", "Oã", "¤", "Oâ", "Uï", "Uó", "Yý", "µ", "¸", "©", "·", "Ì", "Ð", "ª", "×", "Ý", "ß", "ã", "«", "â", "ï", "ó", "ý", "¡", "¨", "§", "®", "IÜ", "Ü", "Uò", "ò", "¥", "¬", "¦", "­", "A¹", "¹", "A¶", "¶", "¢Ê", "Ê", "¢Ç", "Ç", "¢È", "È", "¢É", "É", "¢Ë", "Ë", "¡¾", "¾", "¡»", "»", "¡¼", "¼", "¡½", "½", "¡Æ", "Æ", "EÑ", "Ñ", "EÎ", "Î", "EÏ", "Ï", "£Õ", "Õ", "£Ò", "Ò", "£Ó", "Ó", "£Ô", "Ô", "£Ö", "Ö", "IØ", "Ø", "IÞ", "Þ", "Oä", "ä", "Oá", "á", "¤è", "è", "¤å", "å", "¤æ", "æ", "¤ç", "ç", "¤é", "é", "¥í", "í", "¥ê", "ê", "¥ë", "ë", "¥ì", "ì", "¥î", "î", "Uô", "ô", "Uñ", "ñ", "¦ø", "ø", "¦õ", "õ", "¦ö", "ö", "¦÷", "÷", "¦ù", "ù", "Yú", "ú", "Yþ", "þ", "Yû", "û", "Yü", "ü"];
  function convertLegacyVietnamese(value, fontName) {
    var text=String(value==null?'':value),font=String(fontName||'').trim();
    var source=/vni[-_. ]?(?:times|helve|book|arial|courier|univer|palatin|bodon|garam)/i.test(font)?LEGACY_VNI
      :/(?:\.vn(?:time|arial|courier|helvet|avant|century|book|universe|black)|^vn(?:time|arial|courier))/i.test(font)?LEGACY_TCVN3:null;
    if(!source)return text.normalize?text.normalize('NFC'):text;
    var map=Object.create(null),keys=[];
    source.forEach(function(token,i){if(token&&token!==LEGACY_UNICODE[i]){map[token]=LEGACY_UNICODE[i];keys.push(token);}});
    keys=Array.from(new Set(keys)).sort(function(a,b){return b.length-a.length;});
    var pattern=new RegExp(keys.map(function(x){return x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}).join('|'),'g');
    var converted=text.replace(pattern,function(token){return map[token]||token;});
    return converted.normalize?converted.normalize('NFC'):converted;
  }
  function cleanExtractedText(value, options) {
    var preserveLayout=!!(options&&options.preserveLayout===true);
    var text=String(value==null?'':value).replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,' ')
      .replace(/[\u200B-\u200D\u2060\uFEFF]/g,'').replace(/[\u00A0\u2007\u202F]/g,' ')
      .replace(/\uFFFD/g,' ').replace(/[ \t]+\n/g,'\n').replace(/\n[ \t]+/g,'\n')
      .replace(/-[ \t]*\n[ \t]*(?=[a-zà-ỹ])/giu,'').replace(/[ \t]{2,}/g,preserveLayout?'$&':' ')
      .replace(/\n{3,}/g,'\n\n').trim();
    return text.normalize?text.normalize('NFC'):text;
  }

  function cleanLatex(value) {
    var text = String(value == null ? '' : value)
      .replace(/[\u0000-\u001F\u007F\uE000-\uF8FF\uFFFD]/g, ' ')
      .replace(/\u00a0/g, ' ')
      .replace(/\\text\s*\{\s*(-|;|=)\s*\}/g, '$1')
      .replace(/\\left\s+/g, '\\left')
      .replace(/\\right\s+/g, '\\right')
      .replace(/(?<!\\)\b(arcsin|arccos|arctan|sin|cos|tan|cot|ln|log|lg)\b/gi, '\\$1 ')
      .replace(/\\(arcsin|arccos|arctan|sin|cos|tan|cot|ln|log|lg)(?=[A-Za-z0-9])/gi, '\\$1 ')
      .replace(/\s{2,}/g, ' ').trim();
    // Keep source math delimiters balanced without reinterpreting display $$...$$ blocks.
    var dollars = (text.match(/(?<!\\)\$/g) || []).length;
    if (dollars % 2 === 1) text += '$';
    return text.normalize ? text.normalize('NFC') : text;
  }
  function xmlText(value) {
    return String(value || '').replace(/&nbsp;/gi, ' ').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&apos;|&#39;/gi, "'")
      .replace(/&#(\d+);/g, function (_, n) { try { return String.fromCodePoint(Number(n)); } catch (_) { return ''; } })
      .replace(/&#x([0-9a-f]+);/gi, function (_, n) { try { return String.fromCodePoint(parseInt(n, 16)); } catch (_) { return ''; } }).replace(/&amp;/gi, '&');
  }
  function tagContent(xml, name) {
    var out = [], re = new RegExp('<(?:[A-Za-z_][\\w.-]*:)?' + name + '\\b[^>]*>([\\s\\S]*?)<\\/(?:[A-Za-z_][\\w.-]*:)?' + name + '\\s*>', 'gi'), match;
    while ((match = re.exec(String(xml || '')))) out.push(match[1]);
    return out;
  }
  function localTagName(tag) { return String(tag || '').replace(/^.*:/, '').toLowerCase(); }
  function parseMathNode(xml) {
    var source = String(xml || '').trim();
    var tokens = source.match(/<[^>]+>|[^<]+/g) || [], root = { name: 'root', children: [] }, stack = [root];
    tokens.forEach(function (token) {
      if (token.charAt(0) !== '<') { if (token) stack[stack.length - 1].children.push({ name: '#text', text: xmlText(token), children: [] }); return; }
      if (/^<\?|^<!/.test(token)) return;
      if (/^<\//.test(token)) { if (stack.length > 1) stack.pop(); return; }
      var m = token.match(/^<\s*([^\s/>]+)/); if (!m) return;
      var node = { name: localTagName(m[1]), children: [], attrs: {} }, attrRe = /([\w:.-]+)\s*=\s*(["'])(.*?)\2/g, a;
      while ((a = attrRe.exec(token))) node.attrs[localTagName(a[1])] = xmlText(a[3]);
      stack[stack.length - 1].children.push(node); if (!/\/\s*>$/.test(token)) stack.push(node);
    });
    return root.children[0] || root;
  }
  function mathNodeLatex(node) {
    if (!node) return '';
    if (node.name === '#text') return String(node.text || '').replace(/[{}]/g, '\\$&');
    var children = node.children || [], render = function (child) { return mathNodeLatex(child); }, all = function () { return children.map(render).join(''); };
    var elements = children.filter(function (child) { return child.name !== '#text'; });
    var directText = children.filter(function (child) { return child.name === '#text'; }).map(function (child) { return child.text; }).join('');
    switch (node.name) {
      case 'math': case 'semantics': case 'mrow': case 'mstyle': case 'mpadded': case 'mphantom': case 'merror': return all();
      case 'mi': case 'mn': return directText || all();
      case 'mo': {
        var op = directText || all();
        return ({ '≤':'\\leq ', '≥':'\\geq ', '≠':'\\ne ', '≈':'\\approx ', '×':'\\times ', '÷':'\\div ', '·':'\\cdot ', '→':'\\to ', '⇒':'\\Rightarrow ', '↔':'\\leftrightarrow ', '∈':'\\in ', '∉':'\\notin ', '∞':'\\infty ', '∑':'\\sum ', '∏':'\\prod ', '∫':'\\int ', '√':'\\sqrt{} ', '−':'-', '−':'-', '⋅':'\\cdot ', '∠':'\\angle ', '⊥':'\\perp ', '∥':'\\parallel ' })[op] || op;
      }
      case 'mtext': return '\\text{' + (directText || all()).replace(/[{}]/g, '') + '}';
      case 'msup': return '{' + render(elements[0]) + '}^{' + render(elements[1]) + '}';
      case 'msub': return '{' + render(elements[0]) + '}_{' + render(elements[1]) + '}';
      case 'msubsup': return '{' + render(elements[0]) + '}_{' + render(elements[1]) + '}^{' + render(elements[2]) + '}';
      case 'mfrac': return '\\frac{' + render(elements[0]) + '}{' + render(elements[1]) + '}';
      case 'msqrt': return '\\sqrt{' + all() + '}';
      case 'mroot': return '\\sqrt[' + render(elements[1]) + ']{' + render(elements[0]) + '}';
      case 'mfenced': {
        var open = node.attrs.open == null ? '(' : node.attrs.open, close = node.attrs.close == null ? ')' : node.attrs.close;
        var sep = node.attrs.separators == null ? ',' : node.attrs.separators;
        var delimiter = function (v, fallback) { v = String(v == null ? fallback : v); return ({ '{':'\\{', '}':'\\}', '|':'\\vert', '‖':'\\Vert', '⌊':'\\lfloor', '⌋':'\\rfloor', '⌈':'\\lceil', '⌉':'\\rceil' })[v] || v; };
        var vals = elements.map(render); return '\\left' + delimiter(open, '(') + vals.join(sep + ' ') + '\\right' + delimiter(close, ')');
      }
      case 'mover': return '\\overset{' + render(elements[1]) + '}{' + render(elements[0]) + '}';
      case 'munder': return '\\underset{' + render(elements[1]) + '}{' + render(elements[0]) + '}';
      case 'munderover': return '\\overset{' + render(elements[2]) + '}{\\underset{' + render(elements[1]) + '}{' + render(elements[0]) + '}}';
      case 'mtable': {
        var rows = children.filter(function (child) { return child.name === 'mtr' || child.name === 'mlabeledtr'; }).map(function (row) {
          return row.children.filter(function (cell) { return cell.name === 'mtd'; }).map(render).join(' & ');
        });
        return '\\begin{matrix}' + rows.join(' \\\\ ') + '\\end{matrix}';
      }
      case 'mtr': case 'mlabeledtr': return elements.map(render).join(' & ');
      case 'mtd': return all();
      case 'mspace': return ' ';
      case 'ms': return '\\text{' + (directText || all()).replace(/[{}]/g, '') + '}';
      case 'maction': {
        var selection = Math.max(1, Number(node.attrs.selection) || 1), actionable = elements[selection - 1] || elements[0];
        return render(actionable);
      }
      case 'menclose': {
        var notation = String(node.attrs.notation || 'longdiv').toLowerCase().split(/\s+/), body = all();
        if (notation.indexOf('box') >= 0 || notation.indexOf('roundedbox') >= 0) body = '\\boxed{' + body + '}';
        if (notation.indexOf('updiagonalstrike') >= 0) body = '\\cancel{' + body + '}';
        if (notation.indexOf('downdiagonalstrike') >= 0) body = '\\bcancel{' + body + '}';
        if (notation.indexOf('horizontalstrike') >= 0) body = '\\sout{' + body + '}';
        if (notation.indexOf('top') >= 0) body = '\\overline{' + body + '}';
        if (notation.indexOf('bottom') >= 0) body = '\\underline{' + body + '}';
        return body;
      }
      case 'none': return '';
      default: return all() || directText;
    }
  }
  function mathMLToLatex(value) {
    var nodes = tagContent(value, 'math');
    if (!nodes.length && /<math\b/i.test(String(value || ''))) nodes = [String(value)];
    return nodes.map(function (node) { return cleanLatex(mathNodeLatex(parseMathNode('<math>' + node + '</math>'))); }).filter(Boolean);
  }
  function replaceMathML(xml) {
    return String(xml || '').replace(/<(?:[A-Za-z_][\w.-]*:)?math\b[^>]*>[\s\S]*?<\/(?:[A-Za-z_][\w.-]*:)?math\s*>/gi, function (block) {
      var latex = mathMLToLatex(block)[0]; return latex ? '$' + latex.replace(/&/g, '&amp;') + '$' : block;
    });
  }

  function boxOf(block) { return block && block.box && ['x0','y0','x1','y1'].every(function (k) { return Number.isFinite(Number(block.box[k])); }) ? block.box : null; }
  function intervalCandidate(blocks, axis, dimension) {
    var start = axis === 'x' ? 'x0' : 'y0', end = axis === 'x' ? 'x1' : 'y1';
    var ordered = blocks.filter(function (b) { return boxOf(b); }).map(function (b) { return { block: b, lo: Number(b.box[start]), hi: Number(b.box[end]) }; }).sort(function (a,b) { return a.lo - b.lo; });
    if (ordered.length < 4) return null;
    var best = null, minGap = Math.max(axis === 'x' ? 18 : 12, dimension * (axis === 'x' ? 0.035 : 0.022));
    for (var i = 0; i < ordered.length - 1; i++) {
      var gap = ordered[i + 1].lo - ordered[i].hi;
      if (gap < minGap) continue;
      var split = (ordered[i].hi + ordered[i + 1].lo) / 2;
      var low = blocks.filter(function (b) { var box = boxOf(b); return box && Number(box[end]) < split; });
      var high = blocks.filter(function (b) { var box = boxOf(b); return box && Number(box[start]) > split; });
      var spanning = blocks.some(function (b) { var box = boxOf(b); return box && Number(box[start]) < split && Number(box[end]) > split; });
      if (spanning || low.length < 2 || high.length < 2) continue;
      var score = gap / Math.max(1, dimension);
      if (!best || score > best.score) best = { score: score, split: split, low: low, high: high };
    }
    return best;
  }
  function fallbackReadingOrder(blocks) {
    return blocks.map(function (block, index) { return { block: block, index: index, box: boxOf(block) }; })
      .sort(function (a, b) {
        if (!a.box || !b.box) return a.index - b.index;
        var dy = b.box.y1 - a.box.y1;
        return Math.abs(dy) > 2 ? dy : a.box.x0 - b.box.x0;
      }).map(function (item) { return item.block; });
  }
  function xyCutOrder(blocks, bounds, depth) {
    blocks = Array.isArray(blocks) ? blocks.slice() : []; depth = depth || 0;
    if (blocks.length < 4 || depth >= 5) return fallbackReadingOrder(blocks);
    // A mixed page (e.g. text + OCR image placeholder) cannot be safely partitioned by XY-Cut.
    // Retain every block and preserve the parser's reading order rather than dropping unlocated nodes.
    if (blocks.some(function (block) { return !boxOf(block); })) return blocks;
    var width = Number(bounds && bounds.width) || Math.max.apply(null, blocks.map(function (b) { var x=boxOf(b); return x ? x.x1 : 0; }).concat([600]));
    var height = Number(bounds && bounds.height) || Math.max.apply(null, blocks.map(function (b) { var x=boxOf(b); return x ? x.y1 : 0; }).concat([800]));
    var cx = intervalCandidate(blocks, 'x', width), cy = intervalCandidate(blocks, 'y', height), chosen = null;
    if (cx && cy) chosen = cx.score >= cy.score ? { axis:'x', gap:cx } : { axis:'y', gap:cy };
    else if (cx) chosen = { axis:'x', gap:cx }; else if (cy) chosen = { axis:'y', gap:cy };
    if (!chosen) return fallbackReadingOrder(blocks);
    // PDF.js uses a bottom-left page coordinate system: larger y values are visually higher.
    // Therefore a horizontal cut must emit the high-y (top) region before the low-y (bottom) region.
    var first = chosen.axis === 'y' ? chosen.gap.high : chosen.gap.low;
    var second = chosen.axis === 'y' ? chosen.gap.low : chosen.gap.high;
    first.sort(function(a,b){var A=boxOf(a),B=boxOf(b);return Math.abs(B.y1-A.y1)>2?B.y1-A.y1:A.x0-B.x0;});
    second.sort(function(a,b){var A=boxOf(a),B=boxOf(b);return Math.abs(B.y1-A.y1)>2?B.y1-A.y1:A.x0-B.x0;});
    return xyCutOrder(first, bounds, depth + 1).concat(xyCutOrder(second, bounds, depth + 1));
  }

  function detectDocxVmlMarks(xml) {
    var source = String(xml || ''), tree = parseMathNode(source), marks = [], ambiguous = 0, paragraphNo = 0;
    function descendants(node, predicate, out, root) {
      (node && node.children || []).forEach(function (child) {
        if (root && root.name === 'p' && child.name === 'p' && child !== root) return;
        if (predicate(child)) out.push(child);
        descendants(child, predicate, out, root || node);
      });
      return out;
    }
    function textContent(node, root) {
      if (!node) return '';
      if (node !== root && node.name === 'p') return '';
      if (node.name === '#text') return node.text || '';
      return (node.children || []).map(function (child) { return textContent(child, root || node); }).join(' ');
    }
    function visit(node) {
      if (!node || node.name === '#text') return;
      if (node.name === 'p') {
        var ovalCount = descendants(node, function (child) { return child.name === 'oval'; }, [], node).length;
        if (ovalCount) {
          var plain = textContent(node, node).replace(/\s+/g, ' ').trim();
          var matches = plain.match(/(?:^|\s)([A-H])[.)](?=\s|$)/gi) || [];
          var labels = Array.from(new Set(matches.map(function (x) { return x.trim().charAt(0).toUpperCase(); })));
          if (labels.length === 1) {
            var label = labels[0], context = plain.replace(new RegExp('^.*?\\b' + label + '[.)]\\s*', 'i'), '').trim();
            marks.push({ kind: 'circle', label: label, paragraph: paragraphNo, context: context, confidence: 0.86, source: 'docx-vml-oval' });
          } else ambiguous += ovalCount;
          paragraphNo++;
        }
      }
      (node.children || []).forEach(visit);
    }
    visit(tree);
    return { marks: marks, ambiguous: ambiguous, ovalCount: marks.length + ambiguous };
  }


  function detectDocxDrawingMarks(xml) {
    var tree = parseMathNode(String(xml || '')), marks = [], ambiguous = 0, shapeCount = 0;
    function descendants(node, predicate, out, root) {
      (node && node.children || []).forEach(function (child) {
        // Do not let a nested text-box paragraph lend its shape to the outer paragraph.
        if (root && root.name === 'p' && child.name === 'p' && child !== root) return;
        if (predicate(child)) out.push(child);
        descendants(child, predicate, out, root || node);
      });
      return out;
    }
    function textContent(node, root) {
      if (!node) return '';
      if (node !== root && node.name === 'p') return '';
      if (node.name === '#text') return node.text || '';
      return (node.children || []).map(function (child) { return textContent(child, root || node); }).join(' ');
    }
    var paragraphs = descendants(tree, function (node) { return node.name === 'p'; }, []);
    paragraphs.forEach(function (paragraph, paragraphNo) {
      var geometries = descendants(paragraph, function (node) {
        if (node.name !== 'prstgeom') return false;
        var preset = String(node.attrs && node.attrs.prst || '').toLowerCase();
        return preset === 'ellipse';
      }, [], paragraph);
      if (!geometries.length) return;
      shapeCount += geometries.length;
      var plain = textContent(paragraph, paragraph).replace(/\s+/g, ' ').trim();
      // DrawingML shapes are mapped only when their containing Word paragraph
      // carries one unambiguous A–H option label and enough option context.
      var match = plain.match(/^([A-H])[.)]\s*(.*)$/i);
      if (!match || !String(match[2] || '').trim() || /(?:^|\s)[A-H][.)](?:\s|$)/i.test(match[2])) {
        ambiguous += geometries.length;
        return;
      }
      marks.push({
        kind: 'circle',
        label: match[1].toUpperCase(),
        paragraph: paragraphNo,
        context: String(match[2] || '').trim(),
        confidence: 0.88,
        source: 'docx-drawingml-ellipse',
        shapeCount: geometries.length
      });
      if (geometries.length > 1) ambiguous += geometries.length - 1;
    });
    return { marks: marks, ambiguous: ambiguous, shapeCount: shapeCount };
  }

  function detectDocxFormattingMarks(xml) {
    var tree = parseMathNode(String(xml || '')), marks = [], ambiguous = 0, formattedCount = 0;
    function descendants(node, predicate, out, root) {
      (node && node.children || []).forEach(function (child) {
        // Text-box content owns its own paragraph sequence and must not leak into the host paragraph.
        if (root && root.name === 'p' && child.name === 'p' && child !== root) return;
        if (predicate(child)) out.push(child);
        descendants(child, predicate, out, root || node);
      });
      return out;
    }
    function textContent(node, root) {
      if (!node) return '';
      if (node !== root && node.name === 'p') return '';
      if (node.name === '#text') return node.text || '';
      return (node.children || []).map(function (child) { return textContent(child, root || node); }).join(' ');
    }
    function truthyWordValue(value) {
      return !/^(?:0|false|off|no|none)$/i.test(String(value == null ? '' : value));
    }
    function colorIsVisible(value) {
      var color = String(value || '').replace(/^#/, '').toUpperCase();
      return !!color && !/^(?:AUTO|NONE|FFFFFF|FFF|000000|000|CLEAR)$/i.test(color);
    }
    function paragraphEvidence(paragraph) {
      var evidence = {}, properties = descendants(paragraph, function (node) {
        return ['u', 'highlight', 'shd', 'b', 'bcs', 'color'].indexOf(node.name) >= 0;
      }, [], paragraph);
      properties.forEach(function (node) {
        var value = node.attrs && node.attrs.val;
        if (node.name === 'u' && truthyWordValue(value == null ? 'single' : value)) evidence.underline = true;
        else if (node.name === 'highlight' && truthyWordValue(value) && !/^(?:white|none)$/i.test(String(value || ''))) evidence.highlight = true;
        else if (node.name === 'shd' && colorIsVisible(node.attrs && node.attrs.fill)) evidence.shading = true;
        else if ((node.name === 'b' || node.name === 'bcs') && truthyWordValue(value == null ? '1' : value)) evidence.bold = true;
        else if (node.name === 'color' && colorIsVisible(value)) evidence.color = true;
      });
      return evidence;
    }
    var paragraphs = descendants(tree, function (node) { return node.name === 'p'; }, []), options = [];
    paragraphs.forEach(function (paragraph, index) {
      var plain = textContent(paragraph, paragraph).replace(/\s+/g, ' ').trim();
      var match = plain.match(/^([A-H])[.)]\s*(.*)$/i);
      if (!match) { options.push(null); return; }
      var evidence = paragraphEvidence(paragraph), keys = Object.keys(evidence);
      if (keys.length) formattedCount++;
      options.push({ label: match[1].toUpperCase(), context: String(match[2] || '').trim(), evidence: evidence, paragraph: index });
    });

    // Compare only contiguous answer-option paragraphs. A style is evidence only
    // when it occurs on exactly one option in that group; conflicting signals
    // are surfaced for review rather than converted into a guessed answer.
    var cursor = 0;
    while (cursor < options.length) {
      if (!options[cursor]) { cursor++; continue; }
      var group = [], end = cursor;
      while (end < options.length && options[end]) { group.push(options[end]); end++; }
      var labelsInGroup = Array.from(new Set(group.map(function (item) { return item.label; })));
      if (labelsInGroup.length >= 2) {
        var propertyLabels = {};
        ['underline', 'highlight', 'shading', 'color', 'bold'].forEach(function (key) {
          var seen = group.filter(function (item) { return item.evidence[key]; }).map(function (item) { return item.label; });
          var unique = Array.from(new Set(seen));
          if (unique.length === 1) propertyLabels[key] = unique[0];
          else if (unique.length > 1) propertyLabels[key] = null;
        });
        var uniqueTargets = Array.from(new Set(Object.keys(propertyLabels).filter(function (key) { return propertyLabels[key]; }).map(function (key) { return propertyLabels[key]; })));
        var conflicting = Object.keys(propertyLabels).some(function (key) { return propertyLabels[key] === null; });
        if (uniqueTargets.length === 1 && !conflicting) {
          var target = uniqueTargets[0], item = group.find(function (entry) { return entry.label === target; });
          var evidenceKeys = Object.keys(item.evidence).filter(function (key) { return propertyLabels[key] === target; });
          if (item && item.context && evidenceKeys.length) {
            var confidence = evidenceKeys.reduce(function (best, key) {
              return Math.max(best, ({ underline: 0.90, highlight: 0.94, shading: 0.90, color: 0.78, bold: 0.72 })[key] || 0.65);
            }, 0);
            marks.push({
              kind: evidenceKeys.indexOf('underline') >= 0 ? 'underline' : evidenceKeys.indexOf('highlight') >= 0 ? 'highlight' : 'format',
              label: target,
              paragraph: item.paragraph,
              context: item.context,
              evidence: evidenceKeys,
              confidence: confidence,
              source: 'docx-run-formatting'
            });
          } else ambiguous++;
        } else if (uniqueTargets.length > 1 || conflicting) ambiguous += group.filter(function (item) { return Object.keys(item.evidence).length; }).length;
      }
      cursor = end;
    }
    return { marks: marks, ambiguous: ambiguous, formattedCount: formattedCount, optionCount: options.filter(Boolean).length };
  }

  function addCircleMarker(text, label) {
    var source = String(text || ''), re = new RegExp('(^|[\\s])((?:(?:⟦HVSTYLE:[^⟧]*⟧)\\s*)*)((?:\\[x\\]\\s*)?)(' + label + ')([.)])(?=\\s|$)', 'gi');
    return source.replace(re, function (_, prefix, styles, existing, letter, punctuation) { return prefix + styles + (existing || '[x] ') + letter + punctuation; });
  }
  function addHighlightMarker(text, label) {
    var source = String(text || ''), re = new RegExp('(^|[\\s])((?:(?:⟦HVSTYLE:[^⟧]*⟧)\\s*)*)(' + label + ')([.)])(?=\\s|$)', 'gi');
    return source.replace(re, function (_, prefix, styles, letter, punctuation) {
      if (/highlight=vector-mark/i.test(styles)) return prefix + styles + letter + punctuation;
      return prefix + styles + '⟦HVSTYLE:highlight=vector-mark⟧' + letter + punctuation;
    });
  }

  function rectFromPoints(points) {
    if (!points.length) return null;
    var xs = points.map(function (p) { return p[0]; }), ys = points.map(function (p) { return p[1]; });
    return { x0: Math.min.apply(null,xs), y0: Math.min.apply(null,ys), x1: Math.max.apply(null,xs), y1: Math.max.apply(null,ys) };
  }
  function multiplyMatrix(a,b) {
    return [a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
  }
  function detectPdfVectorMarks(operatorList, OPS) {
    OPS = OPS || {}; var names = operatorList && operatorList.fnArray || [], argsList = operatorList && operatorList.argsArray || [], marks = [], ctm=[1,0,0,1,0,0], stack=[], pending=[], fill='000000';
    var map = function(x,y){return [ctm[0]*x+ctm[2]*y+ctm[4],ctm[1]*x+ctm[3]*y+ctm[5]];};
    function makePath(pathOps, pathArgs) {
      var p=0, points=[], curves=0, lines=0, closed=false, rectangle=false, x=0,y=0,sx=0,sy=0;
      for (var i=0;i<(pathOps||[]).length;i++) {
        var op=pathOps[i];
        if (op===OPS.moveTo) { x=Number(pathArgs[p++]); y=Number(pathArgs[p++]); sx=x; sy=y; points.push(map(x,y)); }
        else if (op===OPS.lineTo) { x=Number(pathArgs[p++]); y=Number(pathArgs[p++]); points.push(map(x,y)); lines++; }
        else if (op===OPS.curveTo) { var x1=Number(pathArgs[p++]),y1=Number(pathArgs[p++]),x2=Number(pathArgs[p++]),y2=Number(pathArgs[p++]),x3=Number(pathArgs[p++]),y3=Number(pathArgs[p++]); points.push(map(x1,y1),map(x2,y2),map(x3,y3));x=x3;y=y3;curves++; }
        else if (op===OPS.curveTo2) { var cx1=Number(pathArgs[p++]),cy1=Number(pathArgs[p++]),cx2=Number(pathArgs[p++]),cy2=Number(pathArgs[p++]);points.push(map(cx1,cy1),map(cx2,cy2));x=cx2;y=cy2;curves++; }
        else if (op===OPS.curveTo3) { var cx=Number(pathArgs[p++]),cy=Number(pathArgs[p++]),ex=Number(pathArgs[p++]),ey=Number(pathArgs[p++]);points.push(map(cx,cy),map(ex,ey));x=ex;y=ey;curves++; }
        else if (op===OPS.rectangle) { var rx=Number(pathArgs[p++]),ry=Number(pathArgs[p++]),rw=Number(pathArgs[p++]),rh=Number(pathArgs[p++]);points.push(map(rx,ry),map(rx+rw,ry),map(rx,ry+rh),map(rx+rw,ry+rh));x=rx;y=ry;rectangle=true;closed=true; }
        else if (op===OPS.closePath) { x=sx;y=sy;closed=true; }
        else if (op===OPS.endPath) break;
      }
      var box=rectFromPoints(points); if(!box)return null;
      var w=box.x1-box.x0,h=box.y1-box.y0;
      if (!closed && points.length > 2) {
        var first = points[0], last = points[points.length - 1], closeTolerance = Math.max(1.5, Math.min(5, Math.max(w, h) * 0.055));
        if (Math.hypot(first[0]-last[0], first[1]-last[1]) <= closeTolerance) closed = true;
      }
      if (!rectangle && closed && curves === 0 && lines >= 3 && points.length >= 4 && w > 0 && h > 0) {
        var corners = [[box.x0,box.y0],[box.x0,box.y1],[box.x1,box.y0],[box.x1,box.y1]], covered = corners.every(function (corner) {
          return points.some(function (point) { return Math.abs(point[0]-corner[0]) <= 1.5 && Math.abs(point[1]-corner[1]) <= 1.5; });
        });
        rectangle = covered;
      }
      return {box:box,width:w,height:h,curves:curves,lines:lines,closed:closed,rectangle:rectangle,fill:fill};
    }
    function splitSubpaths(pathOps, pathArgs) {
      var groups=[], ops=[], args=[], cursor=0;
      var countArgs=function(op){if(op===OPS.moveTo||op===OPS.lineTo)return 2;if(op===OPS.curveTo)return 6;if(op===OPS.curveTo2||op===OPS.curveTo3)return 4;if(op===OPS.rectangle)return 4;return 0;};
      for(var i=0;i<(pathOps||[]).length;i++){
        var op=pathOps[i],count=countArgs(op);
        if(op===OPS.moveTo&&ops.length){groups.push({ops:ops,args:args});ops=[];args=[];}
        ops.push(op);
        for(var j=0;j<count;j++)args.push(pathArgs[cursor++]);
        if(op===OPS.endPath){if(ops.length)groups.push({ops:ops,args:args});ops=[];args=[];break;}
      }
      if(ops.length)groups.push({ops:ops,args:args});
      return groups.map(function(group){return makePath(group.ops,group.args);}).filter(Boolean);
    }
    var fillOps=new Set([OPS.fill,OPS.eoFill,OPS.fillStroke,OPS.eoFillStroke,OPS.closeFillStroke].filter(function(x){return x!==undefined;}));
    var strokeOps=new Set([OPS.stroke,OPS.closeStroke,OPS.fillStroke,OPS.eoFillStroke,OPS.closeFillStroke].filter(function(x){return x!==undefined;}));
    for(var i=0;i<names.length;i++){
      var op=names[i],a=argsList[i]||[];
      if(op===OPS.save){stack.push(ctm.slice());continue;}
      if(op===OPS.restore){ctm=stack.pop()||[1,0,0,1,0,0];continue;}
      if(op===OPS.transform&&a.length>=6){ctm=multiplyMatrix(ctm,Array.from(a).slice(0,6).map(Number));continue;}
      if(op===OPS.setFillRGBColor||op===OPS.setFillColor){var rgb=Array.from(a[0]&&typeof a[0].length==='number'?a[0]:a).slice(0,3).map(Number);if(rgb.length>=3)fill=rgb.map(function(v){return Math.round(Math.max(0,Math.min(1,v))*255).toString(16).padStart(2,'0');}).join('');continue;}
      if(op===OPS.setFillGray){var gray=Math.round(Math.max(0,Math.min(1,Number(a[0])))*255).toString(16).padStart(2,'0');fill=gray+gray+gray;continue;}
      if(op===OPS.constructPath){pending.push.apply(pending,splitSubpaths(a[0]||[],a[1]||[]));continue;}
      if(fillOps.has(op)||strokeOps.has(op)){
        pending.forEach(function(path){
          var w=path.width,h=path.height,ratio=w/Math.max(.1,h),area=w*h,paintFill=fillOps.has(op),paintStroke=strokeOps.has(op),nonWhite=!/^f{6}$/i.test(path.fill)&&!/^0{6}$/i.test(path.fill);
          if(paintStroke&&w>14&&h<1.8)marks.push({kind:'underline',box:path.box,color:path.fill,confidence:.72});
          if(path.closed&&path.curves>=2&&w>=6&&h>=6&&w<=100&&h<=100&&ratio>.48&&ratio<2.1)marks.push({kind:'circle',box:path.box,color:path.fill,confidence:.84});
          if(paintFill&&nonWhite&&path.rectangle&&w>=16&&h>=3&&h<=44&&ratio>=1.15&&area<=12000)marks.push({kind:'highlight',box:path.box,color:path.fill,confidence:.68});
        });
        pending=[];continue;
      }
      if(op===OPS.endPath)pending=[];
    }
    return marks;
  }
  function boxesIntersect(a,b) { return !!a&&!!b&&a.x0<=b.x1&&a.x1>=b.x0&&a.y0<=b.y1&&a.y1>=b.y0; }
  function matchedLabels(items, mark) {
    var labels = [];
    (items || []).forEach(function (item) {
      var s=String(item && item.text || '').trim(), m=s.match(/^\[?([A-H])[.)]?\]?$/i) || s.match(/^([A-H])[.)](?:\s|$)/i);
      if(!m)return;
      var h=Math.max(3,Number(item.height)||10),box={x0:Number(item.x0),x1:Number(item.x1),y0:Number(item.y)-2,y1:Number(item.y)+h};
      if(boxesIntersect(box,mark.box))labels.push(m[1].toUpperCase());
    });
    return Array.from(new Set(labels));
  }
  function rebuildPdfText(ast) {
    if(!ast||!Array.isArray(ast.pages))return;
    ast.blocks=[];
    ast.pages.forEach(function(page){
      ast.blocks.push.apply(ast.blocks,page.blocks||[]);
    });
    return ast.pages.map(function(page){
      return (page.blocks||[]).map(function(block){
        if(block.type==='table'){
          var rows=block.rows || block.table && block.table.rows || [];
          return rows.map(function(row){return (Array.isArray(row)?row:[row]).join('\t');}).join('\n');
        }
        return block.text || '';
      }).filter(Boolean).join('\n');
    }).filter(Boolean).join('\n\n');
  }
  async function decoratePdfResult(file, result) {
    if(!result||!result.ast||!Array.isArray(result.ast.pages)||!window.pdfjsLib||typeof window.pdfjsLib.getDocument!=='function')return result;
    var bytes=new Uint8Array(await file.arrayBuffer()),pdf=null;
    try {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      pdf=await window.pdfjsLib.getDocument({data:bytes}).promise;
      for(var p=0;p<Math.min(pdf.numPages,200);p++){
        var page=await pdf.getPage(p+1),list=await page.getOperatorList(),ops=window.pdfjsLib.OPS||{},marks=detectPdfVectorMarks(list,ops),node=result.ast.pages.find(function(x){return Number(x.page)===p+1;});
        if(!node||!marks.length)continue;
        var pageMarks=[];
        marks.forEach(function(mark){
          var labels=matchedLabels(node.items||[],mark);
          if(labels.length!==1){node.ambiguousGeometryMarks=(node.ambiguousGeometryMarks||0)+1;return;}
          var label=labels[0],mapped=false;
          (node.blocks||[]).forEach(function(block){if(block.type!=='paragraph'||!block.text)return;var box=boxOf(block);if(!box||!boxesIntersect(box,mark.box))return;var next=mark.kind==='circle'?addCircleMarker(block.text,label):mark.kind==='highlight'?addHighlightMarker(block.text,label):block.text;if(next!==block.text){block.text=next;mapped=true;}});
          if(mapped)pageMarks.push(Object.assign({},mark,{label:label,source:'pdf-vector-'+mark.kind}));
          else node.ambiguousGeometryMarks=(node.ambiguousGeometryMarks||0)+1;
        });
        if(pageMarks.length){node.geometryMarks=pageMarks;result.geometryMarks=(result.geometryMarks||[]).concat(pageMarks);}
      }
      if(result.geometryMarks&&result.geometryMarks.length){result.text=rebuildPdfText(result.ast);result.warnings=(result.warnings||[]).concat(['Đã quét toán tử vector PDF: nhận diện '+result.geometryMarks.length+' dấu khoanh/tô màu gắn được với nhãn phương án. Giáo viên vẫn cần rà soát xung đột với bảng đáp án.']);}
      // Recursive XY-Cut is applied to AST blocks after the existing one-cut layout detector.
      result.ast.pages.forEach(function(page){
        var maxX=0,maxY=0;(page.items||[]).forEach(function(item){maxX=Math.max(maxX,Number(item.x1)||0);maxY=Math.max(maxY,(Number(item.y)||0)+(Number(item.height)||0));});
        page.blocks=xyCutOrder(page.blocks||[],{width:maxX||600,height:maxY||800},0);
      });
      if(result.ast.pages.length)result.text=rebuildPdfText(result.ast);
      result.warnings=(result.warnings||[]).concat(['Đã áp dụng XY-Cut đệ quy trên các khối văn bản/bảng có tọa độ; các vùng không đủ khoảng trắng phân tách được giữ theo thứ tự tọa độ để tránh tự đảo nội dung.']);
      return result;
    } finally { try { if(pdf) await pdf.destroy(); } catch (_) {} }
  }

  function normalizeMatchText(value) {
    return String(value || '').toLowerCase().replace(/⟦hvstyle:[^⟧]*⟧/gi, ' ').replace(/\[x\]/gi, ' ')
      .replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\s+/g, ' ').trim();
  }
  function applyDocxMarks(result, xml) {
    var vml = detectDocxVmlMarks(xml), drawing = detectDocxDrawingMarks(xml), formatted = detectDocxFormattingMarks(xml);
    var detectedMarks = (vml.marks || []).concat(drawing.marks || [], formatted.marks || []);
    var ambiguous = (vml.ambiguous || 0) + (drawing.ambiguous || 0) + (formatted.ambiguous || 0);
    if (!vml.ovalCount && !drawing.shapeCount && !formatted.formattedCount && !ambiguous) return result;
    var lines = String(result.text || '').split('\n'), mapped = [], seen = new Set();
    detectedMarks.forEach(function (mark) {
      var context = normalizeMatchText(mark.context), label = mark.label;
      if (context.length < 3) { ambiguous++; return; }
      var candidates = [];
      lines.forEach(function (line, index) {
        var clean = normalizeMatchText(line), startsLabel = new RegExp('^' + label.toLowerCase() + '(?:\\s|$)').test(clean);
        if (startsLabel && clean.indexOf(context) >= 0) candidates.push(index);
      });
      if (candidates.length !== 1) { ambiguous++; return; }
      var index = candidates[0], key = label + '|' + context + '|' + index;
      if (seen.has(key)) return;
      seen.add(key);
      var next = addCircleMarker(lines[index], label);
      if (next !== lines[index]) { lines[index] = next; mapped.push(mark); }
      else if (!/\[x\]/i.test(lines[index])) ambiguous++;
    });
    result.text = lines.join('\n');
    if (mapped.length) result.geometryMarks = (result.geometryMarks || []).concat(mapped);
    var messages = [];
    if (vml.ovalCount) messages.push('VML Oval: ' + vml.ovalCount + ' hình, ánh xạ ' + mapped.filter(function (x) { return x.source === 'docx-vml-oval'; }).length);
    if (drawing.shapeCount) messages.push('DrawingML ellipse: ' + drawing.shapeCount + ' hình, ánh xạ ' + mapped.filter(function (x) { return x.source === 'docx-drawingml-ellipse'; }).length);
    if (formatted.formattedCount) messages.push('định dạng Word: ' + formatted.formattedCount + ' phương án có gạch chân/tô sáng/nền/màu/in đậm');
    if (mapped.length || ambiguous || messages.length) {
      result.warnings = (result.warnings || []).concat([
        'DOCX Mark Detector — ' + messages.join('; ') + '. Đã ánh xạ ' + mapped.length + ' dấu chọn duy nhất theo nhãn và nội dung.' +
        (ambiguous ? ' Có ' + ambiguous + ' dấu/nhóm còn mơ hồ; giữ nguyên để giáo viên rà soát, không tự đoán đáp án.' : '')
      ]);
    }
    return result;
  }

  var oldExtractMtef = window.hvExtractMtefLatex;
  if (typeof oldExtractMtef === 'function') {
    window.hvExtractMtefLatex = function (bytes) {
      var value = oldExtractMtef.apply(this, arguments);
      return value ? cleanLatex(value) : value;
    };
  }

  var adapters=window.HVExamImportFormatAdapters;
  if(adapters){
    ['qtiToText','qti12ToText','moodleToText'].forEach(function(name){
      var old=adapters[name]; if(typeof old!=='function')return;
      adapters[name]=function(source){return old.call(this,replaceMathML(source));};
    });
  }

  var oldExtract = window.hvExtractAssignmentText;
  if(typeof oldExtract==='function'&&!oldExtract.__hvDocumentIntelligenceWrapped){
    var wrapped=async function(file){
      var name=String(file&&file.name||'').toLowerCase(), result;
      if(/\.(?:html?|xhtml|xml)$/i.test(name)&&file&&typeof file.text==='function'){
        try {
          var raw=await file.text(), math=replaceMathML(raw);
          if(math!==raw){
            var virtualFile={name:file.name,type:file.type||'text/xml',size:file.size||math.length,text:function(){return Promise.resolve(math);},arrayBuffer:function(){return Promise.resolve(new TextEncoder().encode(math).buffer);}};
            result=await oldExtract.call(this,virtualFile);
          } else result=await oldExtract.apply(this,arguments);
        } catch(preprocessError) { result=await oldExtract.apply(this,arguments); }
      } else if(/\.odt$/i.test(name)&&file&&typeof file.arrayBuffer==='function'){
        result=await oldExtract.apply(this,arguments);
        try {
          var odt=await window.hvReadZip(await file.arrayBuffer()),content=await odt.get('content.xml');
          if(content&&typeof window.hvXmlTextContent==='function'){
            var odtXml=new TextDecoder().decode(content),odtMath=replaceMathML(odtXml);
            if(odtMath!==odtXml)result.text=window.hvXmlTextContent(odtMath,['h','p']);
          }
        } catch(odtMathError) { result.warnings=(result.warnings||[]).concat(['Không chuyển đổi được MathML trong ODT: '+String(odtMathError&&odtMathError.message||odtMathError)]); }
      } else result=await oldExtract.apply(this,arguments);
      if(/\.(?:docx|docm)$/i.test(name)){
        try{var zip=await window.hvReadZip(await file.arrayBuffer()),xml=await zip.get('word/document.xml');if(xml)applyDocxMarks(result,new TextDecoder().decode(xml));}
        catch(error){result.warnings=(result.warnings||[]).concat(['Không quét được VML/DrawingML trong DOCX: '+String(error&&error.message||error)]);}
      }else if(/\.pdf$/i.test(name)){
        try{result=await decoratePdfResult(file,result);}
        catch(error){result.warnings=(result.warnings||[]).concat(['Bộ phân tích XY-Cut/vector nâng cao không hoàn tất; giữ kết quả PDF gốc: '+String(error&&error.message||error)]);}
      }
      return result;
    };
    wrapped.__hvDocumentIntelligenceWrapped=true;window.hvExtractAssignmentText=wrapped;
  }

  window.HVDocumentIntelligence = {
    sanitizeLatex: cleanLatex,
    convertLegacyVietnamese: convertLegacyVietnamese,
    cleanExtractedText: cleanExtractedText,
    mathMLToLatex: mathMLToLatex,
    replaceMathML: replaceMathML,
    xyCutOrder: xyCutOrder,
    detectDocxVmlMarks: detectDocxVmlMarks,
    detectDocxDrawingMarks: detectDocxDrawingMarks,
    detectDocxFormattingMarks: detectDocxFormattingMarks,
    detectPdfVectorMarks: detectPdfVectorMarks,
    matchedLabels: matchedLabels,
    addCircleMarker: addCircleMarker,
    addHighlightMarker: addHighlightMarker,
    applyDocxMarks: applyDocxMarks,
    rebuildPdfText: rebuildPdfText
  };
})(window, document);
