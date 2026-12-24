/**
 * Метка статуса заявки или отклика на русском языке.
 */
import type { ResponseStatus, TripStatus } from '../types';

/** Русские названия статусов заявки и отклика. */
export const statusLabels: Record<TripStatus | ResponseStatus, string> = {
  active: 'Активна',
  closed: 'Закрыта',
  cancelled: 'Отменена',
  sent: 'Отправлен',
  accepted: 'Принят',
  rejected: 'Отклонён',
};

interface StatusBadgeProps {
  status: TripStatus | ResponseStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return <span className={`status status-${status}`}>{statusLabels[status]}</span>;
}
