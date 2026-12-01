import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';

// Run the actual storage module without a browser or additional dependencies.
const source = await readFile(new URL('../src/auth.ts', import.meta.url), 'utf8');
const outputText = stripTypeScriptTypes(source);
const { AUTH_KEY, restoreSession, saveSession, clearSession } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);
const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
const collection = JSON.stringify({ version: 1, sets: [{ id: 'existing-set', title: 'Существующий', language: 'ar', words: [
  { id: 'existing-word', term: 'بيت', translation: 'дом', status: 'known' },
] }] });
const values = new Map([['hasy:v1', collection], ['unrelated', 'keep']]);
let fail = '';
const writes = [];
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem(key) { if (fail === 'read') throw new Error('blocked'); return values.get(key) ?? null; },
  setItem(key, value) { if (fail === 'write') throw new Error('quota'); writes.push(key); values.set(key, value); },
  removeItem(key) { if (fail === 'remove') throw new Error('blocked'); writes.push(key); values.delete(key); },
} });
try {
  assert.equal(restoreSession().session, null);
  for (const name of ['', ' ', '\n\t']) assert.throws(() => saveSession(name));
  assert.deepEqual(saveSession('  Анна  '), { version: 1, name: 'Анна' });
  assert.equal(restoreSession().session.name, 'Анна');
  clearSession();
  assert.equal(values.has(AUTH_KEY), false);
  saveSession('Другое имя');
  assert.equal(restoreSession().session.name, 'Другое имя');
  for (const raw of ['{', 'null', '[]', '{}', '{"version":2,"name":"Анна"}', '{"version":1,"name":123}', '{"version":1,"name":"   "}']) {
    values.set(AUTH_KEY, raw);
    const restored = restoreSession();
    assert.equal(restored.session, null);
    assert.ok(restored.error);
  }
  fail = 'read';
  assert.ok(restoreSession().error);
  fail = 'write';
  assert.throws(() => saveSession('Анна'));
  fail = 'remove';
  assert.throws(clearSession);
  assert.equal(values.get('hasy:v1'), collection, 'collection must remain byte-for-byte unchanged');
  assert.equal(values.get('unrelated'), 'keep');
  assert.ok(writes.every(key => key === AUTH_KEY));
  console.log('Auth checks passed: validation, restore, logout, repeat login, malformed data, storage failures, unchanged collection.');
} finally {
  if (original) Object.defineProperty(globalThis, 'localStorage', original);
  else delete globalThis.localStorage;
}
