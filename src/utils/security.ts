/**
 * Хеширование паролей и создание идентификаторов через Web Crypto API.
 *
 * Браузер предоставляет crypto.subtle только в защищённом контексте:
 * по HTTPS или на localhost.
 */
/**
 * Возвращает SHA-256 пароля в шестнадцатеричном виде.
 *
 * Соль и замедление перебора не используются, поэтому функция не
 * пригодна для хранения паролей в рабочей системе.
 */
export async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(password);
  const buffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

/** Возвращает случайный UUID для новой записи. */
export function createId(): string {
  return crypto.randomUUID();
}
