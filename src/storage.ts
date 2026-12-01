import { examples, LEGACY_STORAGE_KEY, migrateV1ToV2, STORAGE_KEY, validData, validDataV1 } from './data';
import type { AppData } from './data';

type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;
export type Load = { data: AppData; problem: 'migration' | 'corrupt' | 'unavailable' | null; error: string };
const empty = (): AppData => ({ version: 2, sets: [] });

export function saveData(data: AppData, storage: StoragePort = localStorage): void {
  if (!validData(data)) throw new Error('Неверный формат данных v2.');
  storage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function loadData(storage: StoragePort = localStorage): Load {
  try {
    const current = storage.getItem(STORAGE_KEY);
    if (current !== null) {
      try {
        const data: unknown = JSON.parse(current);
        if (validData(data)) return { data, problem: null, error: '' };
      } catch { /* Never overwrite an existing v2, even when v1 is valid. */ }
      return { data: empty(), problem: 'corrupt', error: 'Данные hasy:v2 повреждены или имеют неподдерживаемый формат. Автоматическая замена отключена. Исходный hasy:v1 не изменён. Сохраните копию v2 перед ручным восстановлением.' };
    }
    const legacy = storage.getItem(LEGACY_STORAGE_KEY);
    if (legacy !== null) {
      try {
        const value: unknown = JSON.parse(legacy);
        if (validDataV1(value)) return { data: migrateV1ToV2(value), problem: 'migration', error: '' };
      } catch { /* Keep malformed legacy data intact too. */ }
      return { data: empty(), problem: 'corrupt', error: 'Исходные данные hasy:v1 имеют неверный формат. Они не изменены; перенос и редактирование недоступны.' };
    }
    const data = examples();
    saveData(data, storage);
    return { data, problem: null, error: '' };
  } catch {
    return { data: empty(), problem: 'unavailable', error: 'Не удалось открыть или сохранить данные. Проверьте доступ к хранилищу и свободное место, затем повторите.' };
  }
}

// User-triggered, never called by the loader: HMR cannot migrate a real collection.
export function migrateStorage(storage: StoragePort = localStorage): Load {
  const state = loadData(storage);
  if (state.problem !== 'migration') return state;
  try {
    const expected = JSON.stringify(state.data);
    storage.setItem(STORAGE_KEY, expected);
    const stored = storage.getItem(STORAGE_KEY);
    if (stored !== expected || !validData(JSON.parse(stored))) throw new Error('Проверка записи не пройдена.');
    return { data: state.data, problem: null, error: '' };
  } catch {
    return { ...state, error: 'Не удалось подтвердить перенос в v2. Исходный hasy:v1 сохранён без изменений. Редактирование заблокировано; устраните проблему и повторите. Если v2 уже записан, повторная загрузка проверит его.' };
  }
}
