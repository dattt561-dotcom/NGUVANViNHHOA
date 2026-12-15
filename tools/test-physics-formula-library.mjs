import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'js/features/57-physics-formula-library.js'), 'utf8');
const listeners = {};
const document = {
  readyState: 'loading',
  body: { classList: { add() {}, remove() {} } },
  documentElement: {},
  head: { appendChild() {} },
  addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
  querySelector() { return null; },
  getElementById() { return null; },
  createElement() { return { dataset: {}, addEventListener() {}, remove() {} }; },
  contains() { return true; }
};
const window = { Event: class FakeEvent { constructor(type, options) { this.type = type; this.bubbles = !!options?.bubbles; } } };
vm.runInNewContext(source, { window, document, MutationObserver: undefined, Promise, Set, Array, String, Number, Math, Object, RegExp, console });
const api = window.HVPhysicsFormulaLibrary;
assert.ok(api, 'Physics formula library API is exported');
assert.equal(api.version, '6.2.5.44');
assert.ok(api.formulas.length >= 40, 'The Physics catalogue contains at least 40 formulas');
assert.ok(api.categories.includes('Điện học') && api.categories.includes('Dao động & Sóng') && api.categories.includes('Quang học'));
assert.equal(new Set(api.formulas.map(x => x.id)).size, api.formulas.length, 'Formula IDs are unique');
for (const formula of api.formulas) {
  assert.ok(formula.title && formula.category && formula.variables && formula.condition, 'Each formula has explanatory metadata: ' + formula.id);
  assert.ok(api.cleanLatex(formula.latex), 'Each formula has balanced/clean LaTeX: ' + formula.id);
  assert.ok(!/[\uE000-\uF8FF\uFFFD]/.test(formula.latex), 'No PUA replacement glyphs: ' + formula.id);
}
assert.ok(api.search('dinh luat ohm').some(x => x.id === 'electric-ohm'), 'Search is accent-insensitive');
assert.ok(api.search('điện trở', 'Điện học').some(x => x.id === 'electric-resistance'), 'Category + Vietnamese search works');
assert.ok(api.search('dao dong').every(x => x.category === 'Dao động & Sóng'), 'Category filter excludes other branches');
assert.equal(api.search('not-a-physics-topic').length, 0);
assert.equal(api.formatForInsertion('\\frac{U}{I}', false), '$\\frac{U}{I}$');
assert.equal(api.formatForInsertion('\\frac{U}{I}', true), '\n$$\n\\frac{U}{I}\n$$\n');
assert.equal(api.formatForInsertion('\\frac{broken', false), '', 'Unbalanced LaTeX is rejected');
const field = {
  value: 'Tính công suất điện: ', selectionStart: 22, selectionEnd: 22,
  ownerDocument: { defaultView: { Event: window.Event } },
  setSelectionRange(start, end) { this.selectionStart = start; this.selectionEnd = end; },
  dispatchEvent(event) { this.lastEvent = event; return true; }
};
const inserted = api.insertAtCursor(field, 'P=UI', false);
assert.equal(inserted.ok, true);
assert.equal(field.value, 'Tính công suất điện: $P=UI$');
assert.equal(field.selectionStart, field.value.length);
assert.equal(field.lastEvent.type, 'input');
const displayField = {
  value: 'Dữ kiện', selectionStart: 7, selectionEnd: 7,
  ownerDocument: { defaultView: { Event: window.Event } },
  setSelectionRange(start, end) { this.selectionStart = start; this.selectionEnd = end; },
  dispatchEvent() {}
};
assert.equal(api.insertAtCursor(displayField, 'Q=mc\\Delta T', true).ok, true);
assert.match(displayField.value, /\$\$\nQ=mc\\Delta T\n\$\$/);
assert.equal(api.insertAtCursor(null, 'x=vt', false).ok, false, 'No field means no insertion');
console.log('PASS: Physics formula library catalogue, Physics categories, accent-insensitive search, safe LaTeX, inline/display formatting, cursor insertion and input event propagation.');
