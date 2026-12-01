export const AUTH_KEY = 'hasy:auth:v1';
export type AuthSession = { version: 1; name: string };

export function saveSession(name: string): AuthSession {
  const session: AuthSession = { version: 1, name: name.trim() };
  if (!validSession(session)) throw new Error('Введите имя пользователя.');
  localStorage.setItem(AUTH_KEY, JSON.stringify(session));
  return session;
}

export function clearSession(): void {
  localStorage.removeItem(AUTH_KEY);
}

export function validSession(value: unknown): value is AuthSession {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const session = value as Record<string, unknown>;
  return session.version === 1 && typeof session.name === 'string' &&
    session.name.trim().length > 0 && session.name === session.name.trim();
}

export function restoreSession(): { session: AuthSession | null; error: string } {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (raw === null) return { session: null, error: '' };
    const value: unknown = JSON.parse(raw);
    if (validSession(value)) return { session: value, error: '' };
  } catch {
    return { session: null, error: 'Не удалось восстановить демонстрационный вход. Войдите снова; если ошибка повторится, проверьте доступ к хранилищу браузера.' };
  }
  return { session: null, error: 'Сохранённая сессия имеет неверный формат. Войдите снова. Ваши наборы сохранены.' };
}
