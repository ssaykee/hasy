import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
const code = stripTypeScriptTypes(await readFile(new URL('../src/lib/arabic-input.ts', import.meta.url), 'utf8'));
const { editArabicText: edit, arabicMarks, arabicDesktopRows, arabicMobileRows } = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
assert.deepEqual(edit('بت', 1, 1, 'ي'), { value: 'بيت', cursor: 2 });
assert.deepEqual(edit('بيت', 0, 2, 'بن'), { value: 'بنت', cursor: 2 });
assert.deepEqual(edit('بيت', 3, 3, ' '), { value: 'بيت ', cursor: 4 });
assert.deepEqual(edit('بت', 1, 1, 'لا'), { value: 'بلات', cursor: 3 });
assert.deepEqual(edit('ب', 1, 1, '\u064e'), { value: 'بَ', cursor: 2 });
assert.deepEqual(edit('بَ', 2, 2, null), { value: 'ب', cursor: 1 });
assert.deepEqual(edit('بَّ', 3, 3, null), { value: 'بّ', cursor: 2 });
assert.deepEqual(edit('بّ', 2, 2, null), { value: 'ب', cursor: 1 });
assert.deepEqual(edit('ب', 1, 1, null), { value: '', cursor: 0 });
assert.deepEqual(edit('', 0, 0, null), { value: '', cursor: 0 });
assert.deepEqual(edit('بَيت', 0, 2, null), { value: 'يت', cursor: 0 });
assert.deepEqual(edit('ب😀ت', 3, 3, null), { value: 'بت', cursor: 1 });
assert.deepEqual(edit('بيت', 0, 0, null), { value: 'بيت', cursor: 0 });
assert.deepEqual(edit('بيت', 0, 3, 'ماء'), { value: 'ماء', cursor: 3 });
assert.equal(arabicMarks.length, 8);
assert.equal(new Set(arabicMarks.map(m => m.text)).size, 8);
for (const rows of [arabicDesktopRows, arabicMobileRows]) {
  const chars = rows.flat().join('');
  for (const letter of 'ابتثجحخدذرزسشصضطظعغفقكلمنهويءأإآؤئىةٱ') assert.ok(chars.includes(letter), letter);
  for (const mark of arabicMarks) assert.equal(edit('ب', 1, 1, mark.text).value, 'ب' + mark.text);
}
console.log('Arabic input checks passed: insertion, selection replacement, caret, space, ligature text, eight marks, code-point deletion, desktop/mobile character coverage.');
