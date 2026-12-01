export type Status = 'new' | 'known' | 'repeat';
export type Word = { id: string; term: string; translation: string; status: Status };
export type MixedWord = { id: string; ru: string; en: string; ar: string; status: Status };
export type AnyWord = Word | MixedWord;
export type SingleWordSet = { id: string; title: string; language: 'en' | 'ar'; words: Word[] };
export type MixedWordSet = { id: string; title: string; language: 'mixed'; words: MixedWord[] };
export type WordSet = SingleWordSet | MixedWordSet;
export type AppDataV1 = { version: 1; sets: SingleWordSet[] };
export type AppData = { version: 2; sets: WordSet[] };
export const LEGACY_STORAGE_KEY = 'hasy:v1';
export const STORAGE_KEY = 'hasy:v2';
export const languageLabel = { en: 'Английский', ar: 'Арабский', mixed: 'Английский + арабский' };

export function examples(): AppData {
  const make = (title: string, language: SingleWordSet['language'], pairs: string[][]): SingleWordSet => ({
    id: crypto.randomUUID(), title, language,
    words: pairs.map(([term, translation]) => ({ id: crypto.randomUUID(), term, translation, status: 'new' })),
  });
  return { version: 2, sets: [
    make('Путешествия', 'en', [['airport', 'аэропорт'], ['ticket', 'билет'], ['hotel', 'отель'], ['street', 'улица'], ['water', 'вода']]),
    make('Первые слова', 'ar', [['مرحبا', 'привет'], ['شكرا', 'спасибо'], ['بيت', 'дом'], ['كتاب', 'книга'], ['ماء', 'вода']]),
  ] };
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
const nonempty = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
function validate(value: unknown, version: 1 | 2): boolean {
  if (!record(value) || value.version !== version || !Array.isArray(value.sets)) return false;
  const ids = new Set<string>();
  const unique = (id: unknown) => {
    if (!nonempty(id) || ids.has(id)) return false;
    ids.add(id); return true;
  };
  return value.sets.every(s => record(s) && unique(s.id) && nonempty(s.title) &&
    (s.language === 'en' || s.language === 'ar' || (version === 2 && s.language === 'mixed')) && Array.isArray(s.words) &&
    s.words.every(w => record(w) && unique(w.id) &&
      (s.language === 'mixed' ? nonempty(w.ru) && nonempty(w.en) && nonempty(w.ar) : nonempty(w.term) && nonempty(w.translation)) &&
      ['new', 'known', 'repeat'].includes(w.status as string)));
}
export function validDataV1(value: unknown): value is AppDataV1 { return validate(value, 1); }
export function validData(value: unknown): value is AppData { return validate(value, 2); }
export function migrateV1ToV2(value: AppDataV1): AppData {
  if (!validDataV1(value)) throw new Error('Неверный формат v1.');
  return { version: 2, sets: structuredClone(value.sets) };
}
export function editMixedWord(values: { ru: string; en: string; ar: string }, old?: MixedWord): MixedWord {
  const fields = { ru: values.ru.trim(), en: values.en.trim(), ar: values.ar.trim() };
  if (!fields.ru || !fields.en || !fields.ar) throw new Error('Заполните все три поля.');
  const unchanged = old && old.ru === fields.ru && old.en === fields.en && old.ar === fields.ar;
  return { id: old?.id ?? crypto.randomUUID(), ...fields, status: unchanged ? old.status : 'new' };
}
export function putWord(set: WordSet, word: AnyWord): WordSet {
  if (set.language === 'mixed') {
    if (!('ru' in word)) throw new Error('Неверный тип слова.');
    return { ...set, words: set.words.some(w => w.id === word.id) ? set.words.map(w => w.id === word.id ? word : w) : [...set.words, word] };
  }
  if (!('term' in word)) throw new Error('Неверный тип слова.');
  return { ...set, words: set.words.some(w => w.id === word.id) ? set.words.map(w => w.id === word.id ? word : w) : [...set.words, word] };
}
export function removeWord(set: WordSet, id: string): WordSet {
  return set.language === 'mixed' ? { ...set, words: set.words.filter(w => w.id !== id) } : { ...set, words: set.words.filter(w => w.id !== id) };
}
export function rateWord(set: WordSet, id: string, status: 'known' | 'repeat'): WordSet {
  const word = set.words.find(w => w.id === id);
  return word ? putWord(set, { ...word, status }) : set;
}
export function progress(set: WordSet) {
  const known = set.words.filter(w => w.status === 'known').length;
  return { known, percent: set.words.length ? Math.round(known / set.words.length * 100) : 0 };
}
