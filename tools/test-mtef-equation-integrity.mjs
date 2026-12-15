import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../js/features/56-mtef-equation-integrity.js', import.meta.url), 'utf8');
const rawMtef = Uint8Array.from([5, 1, 1, 5, 0, 77, 97, 116, 104, 84, 121, 112, 101, 0, 0, 0]);
const calls = [];
const window = {
  hvExtractMtefLatex: function () { calls.push('legacy'); return null; },
  hvMtefToLatex: function (bytes) { return bytes[0] === 5 && bytes.length >= 8 ? 'x^2' : null; },
  hvMtefLegacyToLatex: function (bytes) { return (bytes[0] === 3 || bytes[0] === 4) && bytes.length >= 8 ? 'y' : null; },
  sanitizeLatexForKatex: value => String(value).replace(/[\uE000-\uF8FF]/g, ' ').trim(),
  hvCfbReadStream: function (bytes, name) { return name === 'MTEF' ? rawMtef : null; }
};
const sandbox = { window, ArrayBuffer, Uint8Array, DataView, Set, Object, String, Number, Math, RegExp, Array };
vm.runInNewContext(source, sandbox, { filename: '56-mtef-equation-integrity.js' });
const api = window.HVMtefEquationIntegrity;
assert.ok(api, 'MTEF integrity API installs');
vm.runInNewContext(source, sandbox, { filename: '56-mtef-equation-integrity.js' });
assert.equal(window.HVMtefEquationIntegrity, api, 'Module load is idempotent');

let result = api.inspect(rawMtef);
assert.equal(result.status, 'decoded');
assert.equal(result.format, 'MTEF-v5');
assert.equal(result.latex, 'x^2');
assert.equal(window.hvExtractMtefLatex(rawMtef), 'x^2', 'Fallback wrapper should decode valid raw MTEF');
assert.equal(window.hvMtefLastDiagnostic().status, 'decoded');

const native = new Uint8Array(32 + rawMtef.length);
const nativeView = new DataView(native.buffer);
nativeView.setUint16(0, 32, true);
nativeView.setUint32(2, 0x00020000, true);
nativeView.setUint32(8, rawMtef.length, true);
native.set(rawMtef, 32);
result = api.inspect(native);
assert.equal(result.status, 'decoded');
assert.equal(result.offset, 32, 'Non-default but valid Equation Native header length must be discovered');

const legacy = Uint8Array.from([3, 1, 1, 3, 0, 1, 2, 0, 120, 0, 0, 0]);
assert.equal(api.inspect(legacy).format, 'MTEF-v3', 'Legacy MTEF v3 remains supported');
const wrappedLegacy = new Uint8Array(32 + legacy.length);
wrappedLegacy.set(legacy, 32);
assert.equal(api.inspect(wrappedLegacy).offset, 32, 'Legacy MTEF can be recovered from a bounded native wrapper');

const ole = Uint8Array.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0]);
result = api.inspect(ole);
assert.equal(result.status, 'decoded');
assert.equal(result.streamName, 'MTEF', 'Alternative MTEF compound stream can be probed safely');

assert.equal(api.safeLatex('x\uE123+1'), 'x +1', 'Private-use glyphs must be removed from recovered LaTeX');
assert.equal(api.safeLatex('\\frac{x}{y}'), '\\frac{x}{y}');
assert.equal(api.safeLatex('\\frac{x}{y'), null, 'Unbalanced output must be rejected');
assert.equal(api.inspect(new Uint8Array(0)).status, 'rejected-size');
assert.equal(api.inspect('not bytes').status, 'unsupported-input');
assert.equal(api.inspect(new Uint8Array(32 * 1024 * 1024 + 1)).status, 'rejected-size');

// The bridge must preserve successful results from the original production extractor.
const window2 = { hvExtractMtefLatex: () => '\\frac{a}{b}', sanitizeLatexForKatex: x => x };
const sandbox2 = { window: window2, ArrayBuffer, Uint8Array, DataView, Set, Object, String, Number, Math, RegExp, Array };
vm.runInNewContext(source, sandbox2);
assert.equal(window2.hvExtractMtefLatex(new Uint8Array([1])), '\\frac{a}{b}');
assert.equal(window2.hvMtefLastDiagnostic().source, 'legacy-extractor');

console.log('PASS test-mtef-equation-integrity.mjs');
