/* PHYSICS HUB 6.2.5.39 — deterministic option-cycle repair.
 * Runs after the existing source extractor and never replaces the question parser.
 * Only normalizes strongly identified inline A-D option runs; ambiguous cycles are reported, not guessed.
 */
(function (window) {
  'use strict';
  if (!window || window.__HV_CYCLE_AWARE_REPAIR_637) return;
  window.__HV_CYCLE_AWARE_REPAIR_637 = true;

  function cleanOptionText(value) {
    return String(value || '')
      .replace(/⟦hvstyle:[^⟧]*⟧/gi, ' ')
      .replace(/\[x\]/gi, ' ')
      .replace(/\s+/g, ' ')
      .replace(/^[\s:;,.\-–—]+|[\s:;,.\-–—]+$/g, '')
      .trim();
  }

  function optionTokens(line) {
    var tokens = [], re = /(^|[\t ])([A-D])[.)](?=\s)/gi, match;
    while ((match = re.exec(line))) {
      var start = match.index + match[1].length;
      var end = start + 2;
      while (end < line.length && /\s/.test(line.charAt(end))) end++;
      tokens.push({ label: match[2].toUpperCase(), start: start, contentStart: end });
    }
    return tokens;
  }

  function segmentLength(line, tokens, index) {
    var start = tokens[index].contentStart;
    var end = index + 1 < tokens.length ? tokens[index + 1].start : line.length;
    return cleanOptionText(line.slice(start, end)).length;
  }

  function hasSequence(tokens, index) {
    return tokens[index] && tokens[index + 1] && tokens[index + 2] && tokens[index + 3] &&
      tokens[index].label === 'A' && tokens[index + 1].label === 'B' &&
      tokens[index + 2].label === 'C' && tokens[index + 3].label === 'D';
  }

  function repairInlineOptionCycles(value) {
    var source = String(value == null ? '' : value).replace(/\r\n?/g, '\n');
    var lines = source.split('\n'), output = [], diagnostics = {
      repairedLines: 0,
      splitCycles: 0,
      ambiguousCycles: 0,
      splitOptionGroups: 0,
      changes: []
    };

    lines.forEach(function (line, lineIndex) {
      var tokens = optionTokens(line);
      if (tokens.length < 4) { output.push(line); return; }

      // Find a complete second A-D run after the first. A repeated A alone is not enough evidence.
      var cycleStart = -1, incompleteRepeat = false;
      for (var i = 0; i + 3 < tokens.length; i++) {
        if (!hasSequence(tokens, i)) continue;
        if (i > 0 && tokens[i - 1].label === 'D') continue;
        if (hasSequence(tokens, i + 4)) {
          cycleStart = i;
          break;
        }
        if (tokens[i + 4] && tokens[i + 4].label === 'A') incompleteRepeat = true;
      }

      if (cycleStart >= 0) {
        var groupCount = 0, cursor = cycleStart;
        while (hasSequence(tokens, cursor)) {
          var allLongEnough = true;
          for (var j = cursor; j < cursor + 4; j++) {
            if (segmentLength(line, tokens, j) < 3) { allLongEnough = false; break; }
          }
          if (!allLongEnough) break;
          groupCount++;
          cursor += 4;
        }
        if (groupCount >= 2) {
          // Preserve all original words; add line boundaries only at verified option labels.
          var breakIndexes = [];
          for (var group = 0; group < groupCount; group++) {
            var base = cycleStart + group * 4;
            for (var k = 1; k < 4; k++) breakIndexes.push(base + k);
            if (group > 0) breakIndexes.push(base);
          }
          var uniqueBreaks = Array.from(new Set(breakIndexes)).sort(function (a, b) { return a - b; });
          var rebuilt = '', previous = 0;
          uniqueBreaks.forEach(function (tokenIndex) {
            var position = tokens[tokenIndex].start;
            rebuilt += line.slice(previous, position).replace(/[\t ]+$/g, '') + '\n';
            previous = position;
          });
          rebuilt += line.slice(previous);
          output.push(rebuilt);
          diagnostics.repairedLines++;
          diagnostics.splitCycles += groupCount - 1;
          diagnostics.splitOptionGroups += groupCount;
          diagnostics.changes.push({
            line: lineIndex + 1,
            kind: 'OPTION_CYCLE_SPLIT',
            groups: groupCount,
            labels: 'A-B-C-D',
            boundaryOffsets: uniqueBreaks.map(function (n) { return tokens[n].start; })
          });
          return;
        }
      }

      if (incompleteRepeat) {
        diagnostics.ambiguousCycles++;
        diagnostics.changes.push({ line: lineIndex + 1, kind: 'AMBIGUOUS_OPTION_CYCLE', labels: 'A-B-C-D-A' });
        output.push(line);
        return;
      }

      // A single complete A-D run on one line is safely spread into one option per line.
      var singleStart = -1;
      for (var s = 0; s + 3 < tokens.length; s++) {
        if (hasSequence(tokens, s) && (s === 0 || tokens[s - 1].label !== 'D')) {
          var valid = true;
          for (var q = s; q < s + 4; q++) if (segmentLength(line, tokens, q) < 3) valid = false;
          if (valid) { singleStart = s; break; }
        }
      }
      if (singleStart >= 0) {
        var optionBreaks = [singleStart + 1, singleStart + 2, singleStart + 3];
        var spread = '', last = 0;
        optionBreaks.forEach(function (tokenIndex) {
          var at = tokens[tokenIndex].start;
          spread += line.slice(last, at).replace(/[\t ]+$/g, '') + '\n';
          last = at;
        });
        spread += line.slice(last);
        output.push(spread);
        diagnostics.repairedLines++;
        diagnostics.splitOptionGroups++;
        diagnostics.changes.push({ line: lineIndex + 1, kind: 'INLINE_OPTIONS_SPLIT', groups: 1, labels: 'A-B-C-D' });
        return;
      }
      output.push(line);
    });

    return {
      text: output.join('\n'),
      diagnostics: diagnostics
    };
  }

  var originalExtract = window.hvExtractAssignmentText;
  if (typeof originalExtract === 'function' && !originalExtract.__hvCycleAwareRepairWrapped) {
    var wrapped = async function () {
      var result = await originalExtract.apply(this, arguments);
      if (!result || typeof result.text !== 'string' || !result.text) return result;
      var repaired = repairInlineOptionCycles(result.text);
      if (repaired.diagnostics.repairedLines || repaired.diagnostics.ambiguousCycles) {
        result.text = repaired.text;
        result.structureRepairs = (result.structureRepairs || []).concat(repaired.diagnostics.changes);
        result.warnings = Array.isArray(result.warnings) ? result.warnings : [];
        if (repaired.diagnostics.repairedLines) {
          result.warnings.push('Cycle-Aware Auto-Repair: đã tách ' + repaired.diagnostics.splitOptionGroups +
            ' cụm phương án A–D trên ' + repaired.diagnostics.repairedLines + ' dòng; phát hiện ' +
            repaired.diagnostics.splitCycles + ' ranh giới chu kỳ câu hỏi. Giáo viên cần kiểm tra số câu sau khi nhập.');
        }
        if (repaired.diagnostics.ambiguousCycles) {
          result.warnings.push('CONFLICT_DETECTED: phát hiện chuỗi A–B–C–D–A chưa đủ một chu kỳ A–D thứ hai; giữ nguyên văn bản và yêu cầu giáo viên rà soát.');
        }
      }
      return result;
    };
    wrapped.__hvCycleAwareRepairWrapped = true;
    window.hvExtractAssignmentText = wrapped;
  }

  window.HVCycleAwareRepair = {
    repairInlineOptionCycles: repairInlineOptionCycles,
    optionTokens: optionTokens
  };
})(window);
