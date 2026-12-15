/* PHYSICS HUB 6.2.5.43 — bounded MTEF/OLE Equation Native recovery bridge.
 * Additive compatibility layer: never replaces the legacy MTEF decoder or DOCX parser.
 */
(function (window) {
  'use strict';
  if (!window || window.__HV_MTEF_EQUATION_INTEGRITY_640) return;
  window.__HV_MTEF_EQUATION_INTEGRITY_640 = true;

  var originalExtract = window.hvExtractMtefLatex;
  var maxBytes = 32 * 1024 * 1024;
  var commonOffsets = [24, 26, 28, 30, 32, 34, 36, 40, 44, 48, 56, 64];
  var lastDiagnostic = { status: 'idle', reason: 'Chưa xử lý công thức.' };

  function asBytes(input) {
    if (input instanceof Uint8Array) return input;
    if (input instanceof ArrayBuffer) return new Uint8Array(input);
    if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    if (Array.isArray(input)) return Uint8Array.from(input);
    return null;
  }
  function startsOle(bytes) {
    var sig = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
    return !!bytes && bytes.length >= 8 && sig.every(function (v, i) { return bytes[i] === v; });
  }
  function safeLatex(value) {
    var latex = String(value == null ? '' : value);
    if (typeof window.sanitizeLatexForKatex === 'function') latex = window.sanitizeLatexForKatex(latex);
    else latex = latex.replace(/[\u0000-\u001F\u007F\uE000-\uF8FF\uFFFD]/g, ' ');
    latex = latex.replace(/\s{2,}/g, ' ').trim();
    if (!latex || latex.length > 20000) return null;
    var depth = 0, escaped = false;
    for (var i = 0; i < latex.length; i++) {
      var ch = latex.charAt(i);
      if (escaped) { escaped = false; continue; }
      if (ch === '\\') { escaped = true; continue; }
      if (ch === '{') depth++;
      else if (ch === '}' && --depth < 0) return null;
    }
    return depth === 0 ? latex : null;
  }
  function readNativeHeader(bytes) {
    if (!bytes || bytes.length < 12) return null;
    var view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    var header = view.getUint16(0, true), version = view.getUint32(2, true), size = view.getUint32(8, true);
    if (version !== 0x00020000 || header < 20 || header > Math.min(bytes.length, 4096)) return null;
    if (!size || size > maxBytes || header + size > bytes.length) return null;
    return { offset: header, length: size, headerBytes: header, kind: 'equation-native-header-v2' };
  }
  function recognizable(bytes, offset) {
    if (!bytes || offset < 0 || offset >= bytes.length) return false;
    var version = bytes[offset];
    if (version === 3 || version === 4) return bytes.length - offset >= 8;
    if (version !== 5 || bytes.length - offset < 8) return false;
    // MTEF v5 header: version, platform, product, product version, subversion,
    // NUL-terminated application key and equation options. The real decoder
    // performs the strict structural validation after this cheap preflight.
    if (bytes[offset + 1] > 1 || bytes[offset + 2] > 1) return false;
    if (bytes[offset + 3] < 4 || bytes[offset + 3] > 20) return false;
    var end = Math.min(bytes.length, offset + 4 + 128), nul = -1;
    for (var i = offset + 4; i < end; i++) { if (bytes[i] === 0) { nul = i; break; } }
    return nul >= 0 && nul + 1 < bytes.length;
  }
  function decodeCandidate(bytes, offset, length) {
    if (!recognizable(bytes, offset)) return null;
    var view = bytes.subarray(offset, Math.min(bytes.length, offset + (length || bytes.length - offset)));
    var decoded = null, version = view[0];
    try {
      if ((version === 3 || version === 4) && typeof window.hvMtefLegacyToLatex === 'function') decoded = window.hvMtefLegacyToLatex(view);
      if (!decoded && version === 5 && typeof window.hvMtefToLatex === 'function') decoded = window.hvMtefToLatex(view);
    } catch (_) { decoded = null; }
    var latex = safeLatex(decoded);
    return latex ? { latex: latex, version: version, offset: offset, length: view.length } : null;
  }
  function collectCandidates(bytes) {
    var candidates = [], seen = new Set(), native = readNativeHeader(bytes);
    if (native) candidates.push(native);
    candidates.push({ offset: 0, length: bytes.length, headerBytes: 0, kind: 'raw-mtef' });
    commonOffsets.forEach(function (offset) {
      candidates.push({ offset: offset, length: bytes.length - offset, headerBytes: offset, kind: 'equation-native-offset' });
    });
    // A small bounded scan covers vendor-specific Equation Native headers whose
    // cbHeader differs from 28. A candidate still has to pass the full MTEF parser.
    for (var offset = 20; offset <= 128 && offset < bytes.length; offset++) {
      if (recognizable(bytes, offset)) candidates.push({ offset: offset, length: bytes.length - offset, headerBytes: offset, kind: 'scanned-equation-native-offset' });
    }
    return candidates.filter(function (candidate) {
      var key = candidate.offset + ':' + candidate.length;
      if (seen.has(key)) return false;
      seen.add(key); return true;
    }).sort(function (a, b) {
      var rank = function (x) { return x.kind === 'equation-native-header-v2' ? 0 : x.offset === 0 ? 1 : x.kind === 'equation-native-offset' ? 2 : 3; };
      return rank(a) - rank(b) || a.offset - b.offset;
    });
  }
  function inspect(input) {
    var bytes = asBytes(input);
    if (!bytes) return { status: 'unsupported-input', reason: 'Đầu vào không phải ArrayBuffer hoặc byte array.' };
    if (!bytes.length || bytes.length > maxBytes) return { status: 'rejected-size', byteLength: bytes.length, reason: 'Kích thước Equation Native không hợp lệ hoặc vượt giới hạn.' };
    var source = bytes, streamName = null;
    if (startsOle(bytes) && typeof window.hvCfbReadStream === 'function') {
      var names = ['Equation Native', 'MTEF'];
      for (var n = 0; n < names.length; n++) {
        try {
          var stream = window.hvCfbReadStream(bytes, names[n]);
          if (stream && stream.length) { source = asBytes(stream); streamName = names[n]; break; }
        } catch (_) {}
      }
    }
    if (!source || source.length > maxBytes) return { status: 'rejected-size', byteLength: bytes.length, reason: 'OLE stream vượt giới hạn.' };
    var candidates = collectCandidates(source), attempts = 0;
    for (var i = 0; i < candidates.length; i++) {
      var candidate = candidates[i];
      if (!recognizable(source, candidate.offset)) continue;
      attempts++;
      var decoded = decodeCandidate(source, candidate.offset, candidate.length);
      if (decoded) return {
        status: 'decoded', format: 'MTEF-v' + decoded.version,
        source: streamName || (startsOle(bytes) ? 'OLE2' : 'binary'), streamName: streamName,
        offset: decoded.offset, headerBytes: decoded.offset, payloadBytes: decoded.length,
        byteLength: bytes.length, attempts: attempts, latex: decoded.latex
      };
    }
    return {
      status: 'unsupported-or-malformed', source: startsOle(bytes) ? 'OLE2' : 'binary',
      streamName: streamName, byteLength: bytes.length, attempts: attempts,
      reason: streamName ? 'Đã đọc được stream nhưng cấu trúc MTEF không được decoder hiện tại xác nhận.' : 'Không tìm thấy payload MTEF hợp lệ trong các offset giới hạn.'
    };
  }

  function wrappedExtract(input) {
    var originalValue = null;
    if (typeof originalExtract === 'function') {
      try { originalValue = originalExtract.apply(this, arguments); } catch (_) { originalValue = null; }
    }
    var normalized = safeLatex(originalValue);
    if (normalized) {
      lastDiagnostic = { status: 'decoded', source: 'legacy-extractor', latexLength: normalized.length };
      return normalized;
    }
    var result = inspect(input);
    lastDiagnostic = Object.assign({}, result);
    delete lastDiagnostic.latex;
    return result.status === 'decoded' ? result.latex : null;
  }

  if (typeof originalExtract === 'function' && !originalExtract.__hvMtefIntegrityWrapped) {
    wrappedExtract.__hvMtefIntegrityWrapped = true;
    wrappedExtract.__hvOriginal = originalExtract;
    window.hvExtractMtefLatex = wrappedExtract;
  }
  window.hvMtefInspectEquation = inspect;
  window.hvMtefLastDiagnostic = function () { return Object.assign({}, lastDiagnostic); };
  window.HVMtefEquationIntegrity = { inspect: inspect, safeLatex: safeLatex, collectCandidates: collectCandidates };
})(window);
