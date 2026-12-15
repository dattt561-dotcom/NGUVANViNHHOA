import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../js/features/54-cycle-aware-repair.js', import.meta.url), 'utf8');
const window = {
  hvExtractAssignmentText: async function (file) {
    return { text: file.text, warnings: ['base-warning'], tables: [], images: [] };
  }
};
vm.runInNewContext(source, { window, Promise, Set, Array, String, Number, RegExp, Math }, { filename: '54-cycle-aware-repair.js' });
const api = window.HVCycleAwareRepair;
assert.ok(api, 'cycle-aware repair API should install');

const horizontal = api.repairInlineOptionCycles('Câu 1. Chọn phát biểu đúng: A. Alpha option B. Beta option C. Gamma option D. Delta option');
assert.equal(horizontal.diagnostics.repairedLines, 1);
assert.match(horizontal.text, /A\. Alpha option\nB\. Beta option\nC\. Gamma option\nD\. Delta option/);
assert.equal(horizontal.diagnostics.splitCycles, 0);

const cycle = api.repairInlineOptionCycles('Câu 1: A. Alpha one B. Beta one C. Gamma one D. Delta one A. Alpha two B. Beta two C. Gamma two D. Delta two');
assert.equal(cycle.diagnostics.splitCycles, 1);
assert.equal(cycle.diagnostics.splitOptionGroups, 2);
assert.match(cycle.text, /D\. Delta one\nA\. Alpha two/);
assert.match(cycle.text, /A\. Alpha two\nB\. Beta two\nC\. Gamma two\nD\. Delta two/);

const incomplete = api.repairInlineOptionCycles('Câu 1: A. Alpha one B. Beta one C. Gamma one D. Delta one A. Possible next stem');
assert.equal(incomplete.diagnostics.ambiguousCycles, 1);
assert.equal(incomplete.text, 'Câu 1: A. Alpha one B. Beta one C. Gamma one D. Delta one A. Possible next stem', 'incomplete cycles must not mutate source text');

const noChange = api.repairInlineOptionCycles('Đặt A. và B. là hai điểm; gọi C. là trung điểm của AB.');
assert.equal(noChange.diagnostics.repairedLines, 0);
assert.equal(noChange.text, 'Đặt A. và B. là hai điểm; gọi C. là trung điểm của AB.');

const shortSegments = api.repairInlineOptionCycles('Câu 1: A. x B. y C. z D. t');
assert.equal(shortSegments.diagnostics.repairedLines, 0, 'short fragments must not trigger automatic repair');

const vmFile = { name: 'test.docx', text: 'Câu 2: A. Alpha two B. Beta two C. Gamma two D. Delta two' };
const wrappedResult = await window.hvExtractAssignmentText(vmFile);
assert.match(wrappedResult.text, /A\. Alpha two\nB\. Beta two\nC\. Gamma two\nD\. Delta two/);
assert.ok(wrappedResult.structureRepairs.some(x => x.kind === 'INLINE_OPTIONS_SPLIT'));
assert.ok(wrappedResult.warnings.includes('base-warning'), 'existing warnings must be retained');

const cycleFile = { name: 'test.docx', text: 'Câu 1: A. Alpha one B. Beta one C. Gamma one D. Delta one A. Alpha two B. Beta two C. Gamma two D. Delta two' };
const cycleResult = await window.hvExtractAssignmentText(cycleFile);
assert.ok(cycleResult.structureRepairs.some(x => x.kind === 'OPTION_CYCLE_SPLIT'));
assert.ok(cycleResult.warnings.some(x => x.includes('Cycle-Aware Auto-Repair')));

const ambiguousFile = { name: 'test.docx', text: 'Câu 1: A. Alpha one B. Beta one C. Gamma one D. Delta one A. Possible next stem' };
const ambiguousResult = await window.hvExtractAssignmentText(ambiguousFile);
assert.ok(ambiguousResult.warnings.some(x => x.startsWith('CONFLICT_DETECTED')));
assert.equal(ambiguousResult.text, ambiguousFile.text);

console.log('PASS test-cycle-aware-repair.mjs');
