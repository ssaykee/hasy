import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';

const moduleUrl = source => `data:text/javascript;base64,${Buffer.from(stripTypeScriptTypes(source)).toString('base64')}`;
const dataUrl = moduleUrl(await readFile(new URL('../src/data.ts', import.meta.url), 'utf8'));
const model = await import(dataUrl);
const source = (await readFile(new URL('../src/storage.ts', import.meta.url), 'utf8')).replace("from './data'", `from '${dataUrl}'`);
const { loadData, migrateStorage, saveData } = await import(moduleUrl(source));
const { validData, validDataV1, migrateV1ToV2, editMixedWord, putWord, removeWord, rateWord, progress } = model;
const legacy = { version: 1, sets: [
  { id: 'en-set', title: '  Старое название  ', language: 'en', words: [
    { id: 'en-word-2', term: ' water ', translation: ' вода ', status: 'known' },
    { id: 'en-word-1', term: 'home', translation: 'дом', status: 'repeat' },
  ] },
  { id: 'ar-set', title: 'Арабский', language: 'ar', words: [{ id: 'ar-word', term: 'بيت', translation: 'дом', status: 'new' }] },
] };
const raw = JSON.stringify(legacy, null, 2);
let count = 0;
function test(name, run) { run(); count++; console.log(`OK ${name}`); }
function storage(entries = { 'hasy:v1': raw }) {
  const values = new Map(Object.entries({ 'hasy:auth:v1': 'auth-sentinel', unrelated: 'keep', ...entries }));
  const writes = [];
  return {
    values, writes,
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { assert.equal(key, 'hasy:v2'); writes.push(key); values.set(key, value); },
  };
}
test('v1 validation and exact migration, no mutation or shared references', () => {
  assert.ok(validDataV1(legacy)); assert.ok(!validData(legacy));
  const result = migrateV1ToV2(legacy);
  assert.ok(validData(result)); assert.deepEqual(result.sets, legacy.sets);
  result.sets[0].words[0].status = 'new';
  assert.equal(legacy.sets[0].words[0].status, 'known');
});
test('load waits for explicit migration and never writes v1/auth', () => {
  const s = storage(); const state = loadData(s);
  assert.equal(state.problem, 'migration'); assert.equal(s.writes.length, 0);
  assert.deepEqual(state.data.sets, legacy.sets);
  assert.equal(migrateStorage(s).problem, null);
  assert.equal(s.getItem('hasy:v1'), raw); assert.equal(s.getItem('hasy:auth:v1'), 'auth-sentinel');
  assert.equal(s.getItem('unrelated'), 'keep');
  assert.deepEqual(JSON.parse(s.getItem('hasy:v2')).sets, legacy.sets);
  const writes = s.writes.length;
  assert.equal(loadData(s).problem, null); assert.equal(migrateStorage(s).problem, null);
  assert.equal(s.writes.length, writes);
});
test('empty v1 migrates to empty v2, examples never reappear', () => {
  const s = storage({ 'hasy:v1': '{"version":1,"sets":[]}' });
  assert.deepEqual(migrateStorage(s).data.sets, []); assert.deepEqual(loadData(s).data.sets, []);
});
test('existing v2 is authoritative, including empty v2', () => {
  const s = storage({ 'hasy:v1': raw, 'hasy:v2': '{"version":2,"sets":[]}' });
  assert.deepEqual(loadData(s).data.sets, []); assert.equal(s.writes.length, 0);
});
test('fresh storage creates two example sets only in v2', () => {
  const s = storage({}); assert.equal(loadData(s).data.sets.length, 2);
  assert.equal(s.getItem('hasy:v1'), null); assert.equal(s.getItem('hasy:auth:v1'), 'auth-sentinel');
});
test('malformed v2 is never replaced from v1', () => {
  for (const bad of ['{', 'null', '{}', '{"version":3,"sets":[]}']) {
    const s = storage({ 'hasy:v1': raw, 'hasy:v2': bad });
    assert.equal(loadData(s).problem, 'corrupt'); assert.equal(migrateStorage(s).problem, 'corrupt');
    assert.equal(s.getItem('hasy:v2'), bad); assert.equal(s.getItem('hasy:v1'), raw); assert.equal(s.writes.length, 0);
  }
});
test('malformed v1 is preserved, no examples or writes', () => {
  const s = storage({ 'hasy:v1': '{' }); assert.equal(loadData(s).problem, 'corrupt');
  assert.equal(s.getItem('hasy:v1'), '{'); assert.equal(s.writes.length, 0);
});
test('quota failure blocks migration and keeps source available', () => {
  const s = storage(); s.setItem = () => { throw new Error('quota'); };
  const result = migrateStorage(s); assert.equal(result.problem, 'migration'); assert.ok(result.error);
  assert.deepEqual(result.data.sets, legacy.sets); assert.equal(s.getItem('hasy:v1'), raw);
  assert.throws(() => saveData(result.data, s));
});
test('read denial never starts writing', () => {
  const s = storage(); s.getItem = () => { throw new Error('blocked'); };
  assert.equal(loadData(s).problem, 'unavailable'); assert.equal(s.writes.length, 0);
});
test('failed read-back blocks editing; a later verified load recovers', () => {
  const s = storage(); const get = s.getItem.bind(s); let wrote = false;
  const set = s.setItem.bind(s); s.setItem = (k, v) => { set(k, v); wrote = true; };
  s.getItem = key => { if (key === 'hasy:v2' && wrote) throw new Error('readback'); return get(key); };
  assert.equal(migrateStorage(s).problem, 'migration'); assert.equal(get('hasy:v1'), raw);
  s.getItem = get; assert.equal(loadData(s).problem, null);
});
test('mismatched write-back is blocked without touching v1', () => {
  const s = storage(); s.setItem = () => s.values.set('hasy:v2', '{');
  assert.equal(migrateStorage(s).problem, 'migration'); assert.equal(s.getItem('hasy:v1'), raw);
  assert.equal(loadData(s).problem, 'corrupt');
});
test('validation rejects missing fields, invalid status, duplicate IDs and wrong word kind', () => {
  const w = { id: 'word', ru: 'дом', en: 'home', ar: 'بيت', status: 'new' };
  const wrap = words => ({ version: 2, sets: [{ id: 'set', title: 'Mixed', language: 'mixed', words }] });
  assert.ok(validData(wrap([w])));
  for (const field of ['ru', 'en', 'ar']) assert.ok(!validData(wrap([{ ...w, [field]: '  ' }])));
  assert.ok(!validData(wrap([{ ...w, status: 'bad' }])));
  assert.ok(!validData(wrap([w, w]))); assert.ok(!validData(wrap([{ ...w, id: 'set' }])));
  assert.ok(!validData(wrap([legacy.sets[0].words[0]])));
  assert.ok(!validDataV1({ ...wrap([w]), version: 1 }));
});
test('mixed creation trims all fields and rejects empty input', () => {
  const w = editMixedWord({ ru: ' дом ', en: ' home ', ar: ' بيت ' });
  assert.ok(w.id); assert.equal(w.ru, 'дом'); assert.equal(w.en, 'home'); assert.equal(w.ar, 'بيت'); assert.equal(w.status, 'new');
  for (const key of ['ru', 'en', 'ar']) assert.throws(() => editMixedWord({ ...w, [key]: ' ' }));
});
test('editing any mixed field resets one status; unchanged fields retain it and ID', () => {
  const old = { id: 'word', ru: 'дом', en: 'home', ar: 'بيت', status: 'known' };
  assert.equal(editMixedWord({ ...old, ru: ' дом ' }, old).status, 'known');
  for (const key of ['ru', 'en', 'ar']) {
    const w = editMixedWord({ ...old, [key]: old[key] + '2' }, old);
    assert.equal(w.id, old.id); assert.equal(w.status, 'new');
  }
});
test('one mixed card has one rating; progress and round-trip persistence', () => {
  let set = { id: 'set', title: 'Mixed', language: 'mixed', words: [] };
  const a = editMixedWord({ ru: 'дом', en: 'home', ar: 'بيت' });
  const b = editMixedWord({ ru: 'вода', en: 'water', ar: 'ماء' });
  set = putWord(putWord(set, a), b); set = rateWord(set, a.id, 'known');
  assert.equal(set.words.length, 2); assert.deepEqual(progress(set), { known: 1, percent: 50 });
  set = rateWord(set, b.id, 'known'); assert.equal(progress(set).percent, 100);
  set = rateWord(set, a.id, 'repeat'); assert.equal(progress(set).percent, 50);
  const s = storage(); saveData({ version: 2, sets: [set] }, s);
  assert.deepEqual(loadData(s).data.sets[0], set); assert.equal(s.getItem('hasy:v1'), raw);
  assert.equal(removeWord(set, b.id).words.length, 1);
});
test('legacy en/ar retain ratings, progress and word layout through v2', () => {
  for (const old of legacy.sets) {
    let set = structuredClone(old); set = rateWord(set, set.words[0].id, 'known');
    assert.equal(set.words[0].term, old.words[0].term); assert.equal(progress(set).known, 1);
    assert.equal(removeWord(set, set.words[0].id).words.length, old.words.length - 1);
  }
});
console.log(`${count} data/storage checks passed.`);
