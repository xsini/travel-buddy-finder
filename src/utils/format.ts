/**
 * Преобразование списков, дат и сумм для форм и карточек.
 */
/** Разбирает строку «музеи, природа» в список без пустых значений. */
export function parseList(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

/** Собирает список в строку через запятую. */
export function formatList(items: string[]): string {
  return items.join(', ');
}

/** Форматирует дату в виде ДД.ММ.ГГГГ. */
export function formatDate(value: string): string {
  return new Intl.DateTimeFormat('ru-RU').format(new Date(value));
}

/** Форматирует дату и время до минут. */
export function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

/** Форматирует сумму в рублях без копеек. */
export function formatMoney(value: number): string {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 0,
  }).format(value);
}
