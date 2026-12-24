/**
 * Чтение и запись состояния приложения в localStorage.
 *
 * Другие модули не обращаются к localStorage напрямую. При переходе к
 * серверной версии этот модуль заменяется обращениями к API.
 */
import { createDemoState } from '../data/demoData';
import type { AppState } from '../types';

/** Ключ, под которым хранится состояние. */
const STORAGE_KEY = 'travel-buddy-finder-state';

/**
 * Загружает состояние. При первом запуске и при повреждённых данных
 * создаёт и сохраняет демонстрационный набор.
 */
export function loadState(): AppState {
  const raw = localStorage.getItem(STORAGE_KEY);

  if (!raw) {
    const demoState = createDemoState();
    saveState(demoState);
    return demoState;
  }

  try {
    return JSON.parse(raw) as AppState;
  } catch {
    const demoState = createDemoState();
    saveState(demoState);
    return demoState;
  }
}

/** Сохраняет состояние целиком одной записью. */
export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/** Заменяет все данные демонстрационными. Созданные записи удаляются. */
export function resetDemoState(): AppState {
  const demoState = createDemoState();
  saveState(demoState);
  return demoState;
}
