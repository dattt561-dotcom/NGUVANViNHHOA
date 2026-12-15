/* PHYSICS HUB 6.2.5.39 — code-aware answer tables + table/textbox context + visual-key audit.
 * Additive post-parser bridge. It never rewrites the teacher parser/splitter or grading engine.
 */
(function (window) {
  'use strict';
  if (!window || window.__HV_ANSWER_KEY_CONTEXT_BRIDGE_639) return;
  window.__HV_ANSWER_KEY_CONTEXT_BRIDGE_639 = true;

  function plain(value) {
    return String(value == null ? '' : value)
      .replace(/⟦hvstyle:[^⟧]*⟧/gi, ' ')
      .replace(/\[\[?HVSTYLE:[^\]]+\]\]?/gi, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/\u00a0/g, ' ')
      .replace(/[\t\f\v]+/g, ' ')
      .trim();
  }

  function normalizeToken(value) {
    var token = plain(value).replace(/^\s*(?:đáp\s*án|answer)\s*[:：-]?\s*/i, '').replace(/[\s|]/g, '');
    if (/^[A-H](?:[,;/][A-H])*$/i.test(token)) return { type: 'mcq', token: token.toUpperCase() };
    var tf = token.toUpperCase().replace(/D/g, 'Đ').replace(/F/g, 'S');
    if (/^[ĐS]{4}$/.test(tf)) return { type: 'tf', token: tf };
    if (/^-?\d+(?:[,.]\d+)?$/.test(token)) return { type: 'short', token: token.replace(',', '.') };
    return null;
  }

  function questionNumber(value) {
    var match = plain(value).match(/^(?:câu\s*)?(\d{1,3})\s*$/i);
    if (!match) return null;
    var number = Number(match[1]);
    return number >= 1 && number <= 300 ? number : null;
  }

  function appendPair(out, number, value, source) {
    var n = questionNumber(number), parsed = normalizeToken(value);
    if (!n || !parsed) return;
    out.push({ number: n, type: parsed.type, token: parsed.token, source: source || 'hidden-answer-grid' });
  }

  function parseCellPairs(cell, out, source) {
    var raw = plain(cell);
    if (!raw) return;
    var lines = raw.split(/\r?\n+/).map(function (x) { return plain(x); }).filter(Boolean);
    // Vertical values packed into one cell: 1 / A / 2 / C.
    for (var i = 0; i + 1 < lines.length; i++) {
      if (questionNumber(lines[i])) {
        appendPair(out, lines[i], lines[i + 1], source);
        i++;
      }
    }
    // Explicit pairs: "Câu 1: A", "1. A", "1 - ĐSĐS", or "1: 2,5".
    var pairRe = /(?:^|[\s,;|])(?:câu\s*)?(\d{1,3})\s*[:.)-]\s*(Đ\s*[-,;/]?\s*S(?:\s*[-,;/]?\s*[ĐS]){2}|[A-H](?:\s*[,;/]\s*[A-H])*|-?\d+(?:[,.]\d+)?)(?=$|[\s,;|])/gi;
    var match;
    while ((match = pairRe.exec(raw))) appendPair(out, match[1], match[2], source);
    // Compact forms found in narrow/hidden cells: "1 A", "2C".
    var spaced = /(?:^|[\s,;|])(?:câu\s*)?(\d{1,3})\s+([A-H])(?=$|[\s,;|])/gi;
    while ((match = spaced.exec(raw))) appendPair(out, match[1], match[2], source);
    var compact = /(?:^|[\s,;|])(?:câu\s*)?(\d{1,3})([A-H])(?=$|[\s,;|])/gi;
    while ((match = compact.exec(raw))) appendPair(out, match[1], match[2], source);
  }

  function extractHiddenAnswerPairs(table) {
    var rows = Array.isArray(table && table.rows) ? table.rows : [];
    var out = [];
    rows.forEach(function (row, ri) {
      var cells = (Array.isArray(row) ? row : [row]).map(plain).filter(Boolean);
      cells.forEach(function (cell, ci) { parseCellPairs(cell, out, 'cell-' + ri + '-' + ci); });
      // A number-only row followed by an answer row is a horizontal 2xN key, not 1|2 pairs.
      var next = ri + 1 < rows.length ? (Array.isArray(rows[ri + 1]) ? rows[ri + 1] : [rows[ri + 1]]).map(plain).filter(Boolean) : [];
      var pairedRows = cells.length >= 2 && cells.length === next.length && cells.every(function (x) { return questionNumber(x) != null; }) && next.every(function (x) { return !!normalizeToken(x); });
      if (pairedRows) {
        cells.forEach(function (n, ci) { appendPair(out, n, next[ci], 'paired-rows-' + ri); });
      } else {
        // Number/value pairs laid out across a single row (1 | A | 2 | C).
        for (var c = 0; c + 1 < cells.length; c += 2) appendPair(out, cells[c], cells[c + 1], 'row-pairs-' + ri);
      }
    });
    var dedup = new Map();
    out.forEach(function (item) {
      var key = [item.number, item.type, item.token].join('|');
      if (!dedup.has(key)) dedup.set(key, item);
    });
    var conflicts = [];
    var byQuestion = new Map();
    [...dedup.values()].forEach(function (item) {
      var key = [item.number, item.type].join('|');
      if (!byQuestion.has(key)) byQuestion.set(key, []);
      byQuestion.get(key).push(item);
    });
    byQuestion.forEach(function (items, key) {
      if (items.length > 1) conflicts.push({ key: key, number: items[0].number, type: items[0].type, tokens: items.map(function (x) { return x.token; }) });
    });
    return { records: [...dedup.values()], conflicts: conflicts };
  }

  function codeHeaders(row) {
    var found = [];
    (Array.isArray(row) ? row : [row]).forEach(function (cell, index) {
      var match = plain(cell).match(/(?:mã\s*đề|ma\s*de|exam\s*code)\s*[:#-]?\s*([A-Z0-9_-]+)/i);
      if (match) found.push({ col: index, code: match[1].toUpperCase() });
    });
    return found;
  }

  function extractMultiCodeAnswerPairs(table) {
    var rows = Array.isArray(table && table.rows) ? table.rows : [];
    var records = [], codes = [], conflicts = [];
    for (var ri = 0; ri < rows.length; ri++) {
      var headers = codeHeaders(rows[ri]);
      if (headers.length < 2) continue;
      headers.forEach(function (header) { if (!codes.includes(header.code)) codes.push(header.code); });
      for (var r = ri + 1; r < rows.length; r++) {
        var cells = (Array.isArray(rows[r]) ? rows[r] : [rows[r]]).map(plain);
        var repeatedPairs = headers.every(function (header) { return header.col > 0 && questionNumber(cells[header.col - 1]) != null; });
        if (repeatedPairs) {
          headers.forEach(function (header) { appendPairWithCode(records, cells[header.col - 1], cells[header.col], header.code, 'multi-code-pair-' + r); });
          continue;
        }
        var number = questionNumber(cells[0]);
        headers.forEach(function (header) {
          var cell = cells[header.col] || '';
          if (!cell) return;
          if (number) {
            var parsed = normalizeToken(cell);
            if (!parsed) {
              var lines = cell.split(/\r?\n+/).map(plain).filter(Boolean);
              var candidates = lines.map(normalizeToken).filter(Boolean);
              if (candidates.length === 1) parsed = candidates[0];
            }
            if (parsed) records.push({ number: number, type: parsed.type, token: parsed.token, code: header.code, source: 'multi-code-row-' + r });
            else {
              var cellPairs = [];
              parseCellPairs(cell, cellPairs, 'multi-code-cell-' + r);
              cellPairs.forEach(function (pair) { records.push({ number: pair.number, type: pair.type, token: pair.token, code: header.code, source: pair.source }); });
            }
          } else {
            var cellPairs = [];
            parseCellPairs(cell, cellPairs, 'multi-code-cell-' + r);
            cellPairs.forEach(function (pair) { records.push({ number: pair.number, type: pair.type, token: pair.token, code: header.code, source: pair.source }); });
          }
        });
      }
      break;
    }
    var dedup = new Map();
    records.forEach(function (record) {
      var key = [record.code, record.number, record.type, record.token].join('|');
      if (!dedup.has(key)) dedup.set(key, record);
    });
    var byQuestionCode = new Map();
    Array.from(dedup.values()).forEach(function (record) {
      var key = [record.code, record.number, record.type].join('|');
      if (!byQuestionCode.has(key)) byQuestionCode.set(key, []);
      byQuestionCode.get(key).push(record);
    });
    byQuestionCode.forEach(function (items) {
      if (items.length > 1) conflicts.push({ number: items[0].number, type: items[0].type, code: items[0].code, tokens: items.map(function (x) { return x.token; }) });
    });
    return { records: Array.from(dedup.values()), codes: codes, conflicts: conflicts };
  }

  function appendPairWithCode(out, number, value, code, source) {
    var n = questionNumber(number), parsed = normalizeToken(value);
    if (!n || !parsed) return;
    out.push({ number: n, type: parsed.type, token: parsed.token, code: code, source: source || 'multi-code-answer-table' });
  }

  function buildSyntheticCodeTable(records, codes) {
    var validCodes = (codes || []).filter(Boolean);
    if (validCodes.length < 2) return null;
    var byQuestion = new Map();
    (records || []).forEach(function (record) {
      var key = [record.number, record.type].join('|');
      if (!byQuestion.has(key)) byQuestion.set(key, { number: record.number, type: record.type, answers: {} });
      var entry = byQuestion.get(key);
      if (entry.answers[record.code] == null) entry.answers[record.code] = record.token;
      else if (entry.answers[record.code] !== record.token) entry.answers[record.code] = '';
    });
    var rows = [['Câu'].concat(validCodes.map(function (code) { return 'Mã đề ' + code; }))];
    byQuestion.forEach(function (entry) {
      var row = [String(entry.number)];
      validCodes.forEach(function (code) { row.push(entry.answers[code] || ''); });
      rows.push(row);
    });
    return { id: 'hv-normalized-multi-code-answer-grid-639', source: 'normalized-multi-code-answer-grid', answerArea: true, looksLikeAnswer: true, rows: rows, grid: { rowCount: rows.length, columnCount: rows[0].length } };
  }

  function getTables(options) {
    var tables = [], seen = new Set();
    function add(table) {
      if (!table) return;
      var key = [table.source || '', table.id == null ? '' : table.id, table.position == null ? '' : table.position, table.page == null ? '' : table.page, table.sourceFile || ''].join('|');
      if (seen.has(key)) return;
      seen.add(key); tables.push(table);
    }
    (Array.isArray(options && options.tables) ? options.tables : []).forEach(add);
    var blocks = options && options.ast && Array.isArray(options.ast.blocks) ? options.ast.blocks : [];
    blocks.forEach(function (block) {
      if (block && block.type === 'table') add(block.table || block);
    });
    return tables;
  }

  function tokenKey(record) {
    var parsed = normalizeToken(record && record.token);
    return parsed ? [Number(record.number), parsed.type, parsed.token].join('|') : '';
  }

  function normalizeVietnamese(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  }

  function parseContextTargets(line) {
    var normalized = normalizeVietnamese(plain(line));
    if (!/(?:su dung|dung|dua vao|can cu vao|cho thong tin|thong tin|du kien|quan sat|doc doan|xet)/.test(normalized)) return null;
    var match = normalized.match(/(?:cac\s+)?cau(?:\s+hoi)?\s*(?:tu\s*)?(\d{1,3})(.*)$/i);
    if (!match) return null;
    var first = Number(match[1]), rest = String(match[2] || '');
    if (!first || first > 300) return null;
    var range = rest.match(/^\s*(?:den|toi|[-–—])\s*(?:cau\s*)?(\d{1,3})\b/i);
    var targets = [first];
    if (range) {
      var last = Number(range[1]);
      if (last < first || last - first > 19) return null;
      for (var n = first + 1; n <= last; n++) targets.push(n);
    } else {
      var listRe = /(?:[,;]|\bva\b|&|\band\b)\s*(?:cau\s*)?(\d{1,3})\b/gi, item;
      while ((item = listRe.exec(rest))) {
        var number = Number(item[1]);
        if (number < 1 || number > 300) return null;
        if (!targets.includes(number)) targets.push(number);
        if (targets.length > 20) return null;
      }
    }
    return targets.length >= 2 ? targets : null;
  }

  function isQuestionLine(value) {
    return /^(?:câu|bài|question)\s*\d{1,3}\s*[:.)]/i.test(plain(value));
  }

  function contextBlockText(block) {
    if (!block) return '';
    var value = block.text || block.value || block.content || block.paragraphText || '';
    return plain(value);
  }

  function flattenContextBlocks(inputBlocks) {
    var out = [];
    (Array.isArray(inputBlocks) ? inputBlocks : []).forEach(function (block, blockIndex) {
      if (!block) return;
      if (block.type === 'table') {
        var table = block.table || block;
        if (table.answerArea === true || table.afterDapAn === true || table.looksLikeAnswer === true) return;
        (Array.isArray(table.rows) ? table.rows : Array.isArray(block.rows) ? block.rows : []).forEach(function (row, rowIndex) {
          var cells = Array.isArray(row) ? row : [row];
          var cellText = cells.map(function (cell) {
            if (cell && typeof cell === 'object') return plain(cell.text || cell.value || cell.content || '');
            return plain(cell);
          }).filter(Boolean);
          if (!cellText.length) return;
          // Preserve row/cell order. Do not sort labels or values in source tables.
          cellText.join(' | ').split(/\r?\n+/).map(plain).filter(Boolean).forEach(function (line, lineIndex) {
            out.push({ type: 'paragraph', text: line, order: Number(block.order) + rowIndex / 100 + lineIndex / 10000, sourceBlock: blockIndex, sourceKind: 'table-context' });
          });
        });
        return;
      }
      var texts = contextBlockText(block);
      // DOCX TextBox paragraphs are flattened by the core importer into newline-separated
      // text within their host paragraph. Split them back into independent reading units.
      texts.split(/\r?\n+/).map(plain).filter(Boolean).forEach(function (line, lineIndex) {
        out.push({ type: 'paragraph', text: line, order: Number(block.order == null ? blockIndex : block.order) + lineIndex / 10000, sourceBlock: blockIndex, sourceKind: /text.?box/i.test(String(block.type || '')) || Number(block.source && block.source.lineIndex) > 0 || lineIndex > 0 && /docx/i.test(String(block.source && block.source.kind || '')) ? 'textbox' : (block.source && block.source.kind || 'paragraph') });
      });
      ['textboxes', 'textBoxes', 'textboxBlocks', 'shapeText'].forEach(function (key) {
        var nested = block[key];
        (Array.isArray(nested) ? nested : nested ? [nested] : []).forEach(function (item) {
          contextBlockText(item).split(/\r?\n+/).map(plain).filter(Boolean).forEach(function (line) {
            out.push({ type: 'paragraph', text: line, order: Number(block.order == null ? blockIndex : block.order) + out.length / 100000, sourceBlock: blockIndex, sourceKind: 'textbox' });
          });
        });
      });
    });
    return out;
  }

  function attachSharedContexts(parsed, options, source) {
    if (!parsed || !Array.isArray(parsed.questions) || !parsed.questions.length) return { attached: 0, ambiguous: 0, groups: [], tableContexts: 0, textboxContexts: 0 };
    var originalBlocks = options && options.ast && Array.isArray(options.ast.blocks) ? options.ast.blocks :
      parsed.ast && Array.isArray(parsed.ast.blocks) ? parsed.ast.blocks : null;
    if (!originalBlocks) originalBlocks = String(source || '').split(/\r?\n/).map(function (text, index) { return { type: 'paragraph', text: text, order: index }; });
    var blocks = flattenContextBlocks(originalBlocks);
    var diagnostics = { attached: 0, ambiguous: 0, groups: [], tableContexts: 0, textboxContexts: 0 };
    var questions = parsed.questions;
    blocks.forEach(function (block, index) {
      var header = plain(block.text || block.value || '');
      var targets = parseContextTargets(header);
      if (!targets) return;
      var contextLines = [header], firstQuestionBlock = -1;
      for (var j = index + 1; j < blocks.length; j++) {
        var next = blocks[j];
        var line = plain(next.text || next.value || '');
        if (!line) continue;
        if (/^(?:phần|part)\s+(?:[ivxlcdm]+|\d+)/i.test(normalizeVietnamese(line)) || isQuestionLine(line)) {
          firstQuestionBlock = j;
          break;
        }
        contextLines.push(line);
        if (contextLines.length > 12 || contextLines.join('\n').length > 5000) break;
      }
      if (contextLines.length > 12 || contextLines.join('\n').length > 5000) { diagnostics.ambiguous++; return; }
      if (firstQuestionBlock >= 0) {
        var boundaryLine = plain(blocks[firstQuestionBlock].text || blocks[firstQuestionBlock].value || '');
        if (/^(?:phần|part)\s+(?:[ivxlcdm]+|\d+)/i.test(normalizeVietnamese(boundaryLine))) { diagnostics.ambiguous++; return; }
        var boundaryNumber = boundaryLine.match(/^(?:câu|bài|question)\s*(\d{1,3})\s*[:.)]/i);
        if (boundaryNumber && Number(boundaryNumber[1]) !== targets[0]) { diagnostics.ambiguous++; return; }
      }
      var context = contextLines.join('\n').trim();
      var questionsBefore = blocks.slice(0, index).filter(function (b) { return b && isQuestionLine(b.text || b.value || ''); }).length;
      var sorted = questions.slice().sort(function (a, b) { return (Number(a.sourceOrder) || 0) - (Number(b.sourceOrder) || 0); });
      var first = sorted.find(function (q) { return Number(q.questionIndex) === targets[0] && (q.sourceOrder == null || Number(q.sourceOrder) >= questionsBefore); });
      if (!first) { diagnostics.ambiguous++; return; }
      var selected = [first], cursor = Number(first.sourceOrder) || 0;
      for (var ti = 1; ti < targets.length; ti++) {
        var candidate = sorted.find(function (q) {
          return q !== first && Number(q.section_index) === Number(first.section_index) && Number(q.questionIndex) === targets[ti] && (q.sourceOrder == null || Number(q.sourceOrder) > cursor);
        });
        if (!candidate) { diagnostics.ambiguous++; return; }
        selected.push(candidate); cursor = Number(candidate.sourceOrder) || cursor;
      }
      var ids = [];
      selected.forEach(function (q) {
        var existing = String(q.shared_context || q.group_context || '').trim();
        if (!existing) {
          q.shared_context = context;
          q.group_context = context;
          ids.push(q.id || ('question-' + q.questionIndex));
          diagnostics.attached++;
        } else if (normalizeVietnamese(existing).indexOf(normalizeVietnamese(context)) < 0 && normalizeVietnamese(context).indexOf(normalizeVietnamese(existing)) < 0) {
          q.warnings = Array.isArray(q.warnings) ? q.warnings : [];
          if (!q.warnings.includes('SHARED_CONTEXT_SOURCE_CONFLICT')) q.warnings.push('SHARED_CONTEXT_SOURCE_CONFLICT');
          diagnostics.ambiguous++;
        } else ids.push(q.id || ('question-' + q.questionIndex));
      });
      if (ids.length) {
        diagnostics.groups.push({ kind: 'shared_context', question_numbers: targets.slice(), question_ids: ids, context: context, source: 'explicit-range-bridge' });
        if (block.sourceKind === 'table-context') diagnostics.tableContexts++;
        if (block.sourceKind === 'textbox') diagnostics.textboxContexts++;
      }
    });
    if (diagnostics.groups.length) {
      parsed.shared_context_groups = (parsed.shared_context_groups || []).concat(diagnostics.groups);
      parsed.warnings = Array.isArray(parsed.warnings) ? parsed.warnings : [];
      parsed.warnings.push('Shared context bridge: gắn đoạn dẫn chung cho ' + diagnostics.attached + ' câu theo phạm vi câu được ghi rõ trong tài liệu.');
    }
    if (diagnostics.ambiguous) {
      parsed.warnings = Array.isArray(parsed.warnings) ? parsed.warnings : [];
      parsed.warnings.push('SHARED_CONTEXT_REVIEW: có ' + diagnostics.ambiguous + ' đoạn dẫn không đủ dữ kiện hoặc xung đột ngữ cảnh; không tự gán ngoài phạm vi câu đã xác định.');
    }
    return diagnostics;
  }

  function markAnswerConflicts(parsed, conflicts, selectedCode, codes) {
    if (!parsed || !Array.isArray(parsed.questions) || !conflicts.length) return;
    var multiCodeWithoutSelection = (codes || []).length > 1 && !selectedCode;
    parsed.questions.forEach(function (question) {
      conflicts.forEach(function (conflict) {
        if (conflict.code && selectedCode && conflict.code !== selectedCode) return;
        if (conflict.code && multiCodeWithoutSelection) return;
        if (Number(question.questionIndex) !== Number(conflict.number)) return;
        var sameType = conflict.type === 'mcq' ? ['SINGLE_CHOICE', 'MULTIPLE_CHOICE'].includes(question.type) :
          conflict.type === 'tf' ? question.type === 'TRUE_FALSE' : ['SHORT_ANSWER', 'ESSAY'].includes(question.type);
        if (!sameType) return;
        question.conflicts = Array.isArray(question.conflicts) ? question.conflicts : [];
        question.conflicts.push({ code: 'CONFLICT_DETECTED', kind: 'duplicate-answer-table', examCode: conflict.code || null, candidates: conflict.tokens.map(function (token) { return { source: 'answer-table', token: token, examCode: conflict.code || null }; }) });
        question.answer_status = 'CONFLICT_DETECTED';
        question.warnings = Array.isArray(question.warnings) ? question.warnings : [];
        if (!question.warnings.includes('CONFLICT_DETECTED')) question.warnings.push('CONFLICT_DETECTED');
        if (question.confidence_score != null) question.confidence_score = Math.min(Number(question.confidence_score) || 0, 0.4);
      });
    });
    parsed.conflicts = Array.isArray(parsed.conflicts) ? parsed.conflicts : [];
    parsed.conflicts.push.apply(parsed.conflicts, conflicts.filter(function (conflict) { return !(conflict.code && multiCodeWithoutSelection) && !(conflict.code && selectedCode && conflict.code !== selectedCode); }).map(function (conflict) { return { code: 'CONFLICT_DETECTED', kind: 'duplicate-answer-table', questionIndex: conflict.number, examCode: conflict.code || null, candidates: conflict.tokens }; }));
    parsed.warnings = Array.isArray(parsed.warnings) ? parsed.warnings : [];
    parsed.warnings.push('CONFLICT_DETECTED: bảng đáp án có nhiều giá trị khác nhau cho cùng câu; giữ nguyên để giáo viên xác minh.');
  }

  function auditVisualAnswerKeyConflicts(parsed, selectedCode, availableCodes) {
    var diagnostics = { checked: 0, conflicts: 0, matches: 0, skipped: 0 };
    if (!parsed || !Array.isArray(parsed.questions)) return diagnostics;
    if ((availableCodes || []).length > 1 && !selectedCode) { diagnostics.skipped = parsed.questions.length; return diagnostics; }
    var records = parsed.answerMap && Array.isArray(parsed.answerMap.records) ? parsed.answerMap.records : [];
    parsed.questions.forEach(function (question) {
      if (!['SINGLE_CHOICE', 'MULTIPLE_CHOICE'].includes(question.type)) return;
      var keys = records.filter(function (record) {
        if (record.type !== 'mcq' || Number(record.number) !== Number(question.questionIndex)) return false;
        if (record.code && selectedCode && record.code !== selectedCode) return false;
        if (record.code && !selectedCode) return false;
        return record.sectionIndex == null || Number(record.sectionIndex) === Number(question.section_index);
      });
      var tableLabels = new Set();
      keys.forEach(function (record) {
        var token = String(record.token || '').toUpperCase().replace(/\s/g, '');
        if (/^[A-H]{1,8}$/.test(token)) Array.from(token).forEach(function (label) { tableLabels.add(label); });
        else token.split(/[,;/]/).filter(function (label) { return /^[A-H]$/.test(label); }).forEach(function (label) { tableLabels.add(label); });
      });
      if (!tableLabels.size) return;
      var votes = Array.isArray(question.answer_votes) ? question.answer_votes : [];
      var directSources = new Set(['explicit-marker', 'underline']);
      var directLabels = new Set(votes.filter(function (vote) { return directSources.has(vote.source); }).map(function (vote) { return vote.label; }).filter(function (label) { return /^[A-H]$/.test(label); }));
      if (!directLabels.size) {
        // Formatting-only cues are weaker; require two independent cues for the same label.
        var cueSources = new Map();
        votes.filter(function (vote) { return ['color-outlier', 'highlight-outlier', 'bold-outlier', 'italic-outlier', 'style-outlier'].includes(vote.source); }).forEach(function (vote) {
          if (!cueSources.has(vote.label)) cueSources.set(vote.label, new Set());
          cueSources.get(vote.label).add(vote.source);
        });
        cueSources.forEach(function (sources, label) { if (sources.size >= 2 && /^[A-H]$/.test(label)) directLabels.add(label); });
      }
      if (!directLabels.size) return;
      diagnostics.checked++;
      var direct = Array.from(directLabels).sort(), table = Array.from(tableLabels).sort();
      var same = direct.length === table.length && direct.every(function (label, index) { return label === table[index]; });
      if (same) { diagnostics.matches++; return; }
      diagnostics.conflicts++;
      question.conflicts = Array.isArray(question.conflicts) ? question.conflicts : [];
      if (!question.conflicts.some(function (conflict) { return conflict.kind === 'visual-vs-answer-table'; })) {
        question.conflicts.push({ code: 'CONFLICT_DETECTED', kind: 'visual-vs-answer-table', examCode: selectedCode || null,
          candidates: direct.map(function (label) { return { source: 'visual-mark', label: label }; }).concat(table.map(function (label) { return { source: 'answer-table', label: label }; })) });
      }
      question.answer_status = 'CONFLICT_DETECTED';
      question.warnings = Array.isArray(question.warnings) ? question.warnings : [];
      if (!question.warnings.includes('CONFLICT_DETECTED')) question.warnings.push('CONFLICT_DETECTED');
      if (question.confidence_score != null) question.confidence_score = Math.min(Number(question.confidence_score) || 0, 0.4);
      parsed.conflicts = Array.isArray(parsed.conflicts) ? parsed.conflicts : [];
      if (!parsed.conflicts.some(function (conflict) { return conflict.kind === 'visual-vs-answer-table' && conflict.questionId === question.id; })) {
        parsed.conflicts.push({ code: 'CONFLICT_DETECTED', kind: 'visual-vs-answer-table', questionId: question.id, questionIndex: question.questionIndex, examCode: selectedCode || null, visual: direct, answerTable: table });
      }
    });
    if (diagnostics.conflicts) {
      parsed.warnings = Array.isArray(parsed.warnings) ? parsed.warnings : [];
      parsed.warnings.push('CONFLICT_DETECTED: dấu đáp án trực quan không khớp bảng đáp án của mã đề đang chọn; cần giáo viên xác minh.');
    }
    return diagnostics;
  }

  var originalParser = window.hvExamDeterministicParse;
  if (typeof originalParser === 'function' && !originalParser.__hvAnswerKeyContextWrapped) {
    var wrappedParser = function (source, options) {
      options = options || {};
      var parsed = originalParser.call(this, source, options);
      var tables = getTables(options);
      var candidatePairs = [], codePairs = [], tableConflicts = [], availableCodes = [];
      tables.forEach(function (table) {
        if (!(table.answerArea === true || table.afterDapAn === true || table.looksLikeAnswer === true)) return;
        var multi = extractMultiCodeAnswerPairs(table);
        if (multi.codes.length > 1) {
          codePairs.push.apply(codePairs, multi.records);
          tableConflicts.push.apply(tableConflicts, multi.conflicts);
          multi.codes.forEach(function (code) { if (!availableCodes.includes(code)) availableCodes.push(code); });
          return;
        }
        var extracted = extractHiddenAnswerPairs(table);
        candidatePairs.push.apply(candidatePairs, extracted.records);
        tableConflicts.push.apply(tableConflicts, extracted.conflicts);
      });

      var nativeCodes = parsed && parsed.answerMap && Array.isArray(parsed.answerMap.available_exam_codes) ? parsed.answerMap.available_exam_codes : [];
      nativeCodes.forEach(function (code) { if (!availableCodes.includes(code)) availableCodes.push(code); });
      availableCodes.sort();
      var selectedCode = options.examCode || parsed && parsed.selected_exam_code || null;
      // A single explicitly labeled code is unambiguous; auto-select it so native resolution
      // does not discard coded records merely because no manual selector is necessary.
      if (!selectedCode && availableCodes.length === 1) selectedCode = availableCodes[0];

      var nativeRecords = parsed && parsed.answerMap && Array.isArray(parsed.answerMap.records) ? parsed.answerMap.records : [];
      var missing = [];
      candidatePairs.forEach(function (pair) {
        var sameQuestion = nativeRecords.filter(function (record) { return Number(record.number) === pair.number && record.type === pair.type && !record.code; });
        if (sameQuestion.some(function (record) { return tokenKey(record) === [pair.number, pair.type, pair.token].join('|'); })) return;
        if (sameQuestion.length) {
          tableConflicts.push({ number: pair.number, type: pair.type, tokens: sameQuestion.map(function (r) { return String(r.token); }).concat([pair.token]) });
          return;
        }
        if (!missing.some(function (x) { return x.number === pair.number && x.type === pair.type; })) missing.push(pair);
      });

      var missingCodePairs = codePairs.filter(function (pair) {
        return !nativeRecords.some(function (record) {
          return record.code === pair.code && Number(record.number) === pair.number && record.type === pair.type && tokenKey(record) === [pair.number, pair.type, pair.token].join('|');
        });
      });
      var multiCodeSynthetic = missingCodePairs.length ? buildSyntheticCodeTable(missingCodePairs, availableCodes) : null;
      var normalizedTables = [];
      if (missing.length) {
        var flat = [];
        missing.forEach(function (pair) { flat.push(String(pair.number), pair.token); });
        normalizedTables.push({ id: 'hv-hidden-answer-grid-639', source: 'normalized-hidden-answer-grid', answerArea: true, looksLikeAnswer: true, rows: [flat], grid: { rowCount: 1, columnCount: flat.length } });
      }
      if (multiCodeSynthetic) normalizedTables.push(multiCodeSynthetic);
      if (normalizedTables.length) {
        var retryOptions = Object.assign({}, options, { tables: (Array.isArray(options.tables) ? options.tables : []).concat(normalizedTables) });
        if (selectedCode) retryOptions.examCode = selectedCode;
        parsed = originalParser.call(this, source, retryOptions);
        if (parsed) {
          parsed.hiddenAnswerTableBridge = { normalizedRecords: missing.length, normalizedMultiCodeRecords: missingCodePairs.length, source: 'normalized-answer-table-view' };
          parsed.warnings = Array.isArray(parsed.warnings) ? parsed.warnings : [];
          parsed.warnings.push('Đã chuẩn hóa ' + (missing.length + missingCodePairs.length) + ' bản ghi từ bảng đáp án ẩn/ô gộp để chuyển cho Answer Key Resolver hiện có.');
        }
      } else if (selectedCode && !(options.examCode || parsed && parsed.selected_exam_code)) {
        // Re-run only for one detected code; never auto-select among multiple exam variants.
        parsed = originalParser.call(this, source, Object.assign({}, options, { examCode: selectedCode }));
      }

      if (parsed) {
        parsed.answerMap = parsed.answerMap || { records: [], available_exam_codes: [] };
        parsed.answerMap.available_exam_codes = Array.from(new Set([].concat(parsed.answerMap.available_exam_codes || [], availableCodes))).sort();
        parsed.available_exam_codes = parsed.answerMap.available_exam_codes.slice();
        parsed.selected_exam_code = selectedCode || parsed.selected_exam_code || null;
      }

      // Avoid guessing when a question number is repeated in multiple sections.
      var counts = new Map();
      (parsed && parsed.questions || []).forEach(function (q) {
        var type = ['SINGLE_CHOICE', 'MULTIPLE_CHOICE'].includes(q.type) ? 'mcq' : q.type === 'TRUE_FALSE' ? 'tf' : q.type === 'SHORT_ANSWER' || q.type === 'ESSAY' ? 'short' : '';
        if (!type) return;
        var key = type + '|' + Number(q.questionIndex);
        counts.set(key, (counts.get(key) || 0) + 1);
      });
      missing.concat(missingCodePairs).forEach(function (pair) {
        if ((counts.get(pair.type + '|' + pair.number) || 0) > 1) tableConflicts.push({ number: pair.number, type: pair.type, code: pair.code || null, tokens: [pair.token], reason: 'repeated-question-number-across-sections' });
      });
      var uniqueConflicts = new Map();
      tableConflicts.forEach(function (conflict) {
        var key = [conflict.code || '', conflict.number, conflict.type, (conflict.tokens || []).slice().sort().join(',')].join('|');
        if (!uniqueConflicts.has(key)) uniqueConflicts.set(key, conflict);
      });
      markAnswerConflicts(parsed, Array.from(uniqueConflicts.values()), selectedCode, availableCodes);
      var visualDiagnostics = auditVisualAnswerKeyConflicts(parsed, selectedCode, availableCodes);
      var contextDiagnostics = attachSharedContexts(parsed, options, source);
      if (parsed) parsed.importStructureDiagnostics = {
        normalizedAnswerKeys: missing.length,
        normalizedMultiCodeAnswerKeys: missingCodePairs.length,
        availableExamCodes: availableCodes.slice(),
        selectedExamCode: selectedCode,
        examCodeSelectionRequired: availableCodes.length > 1 && !selectedCode,
        answerTableConflicts: uniqueConflicts.size,
        visualAnswerKeyChecked: visualDiagnostics.checked,
        visualAnswerKeyConflicts: visualDiagnostics.conflicts,
        sharedContextsAttached: contextDiagnostics.attached,
        sharedContextTableGroups: contextDiagnostics.tableContexts,
        sharedContextTextboxGroups: contextDiagnostics.textboxContexts,
        sharedContextAmbiguities: contextDiagnostics.ambiguous
      };
      return parsed;
    };
    wrappedParser.__hvAnswerKeyContextWrapped = true;
    window.hvExamDeterministicParse = wrappedParser;
  }

  window.HVAnswerKeyContextBridge = {
    normalizeToken: normalizeToken,
    extractHiddenAnswerPairs: extractHiddenAnswerPairs,
    extractMultiCodeAnswerPairs: extractMultiCodeAnswerPairs,
    buildSyntheticCodeTable: buildSyntheticCodeTable,
    parseContextTargets: parseContextTargets,
    attachSharedContexts: attachSharedContexts,
    flattenContextBlocks: flattenContextBlocks,
    auditVisualAnswerKeyConflicts: auditVisualAnswerKeyConflicts,
    normalizeVietnamese: normalizeVietnamese
  };
})(window);
