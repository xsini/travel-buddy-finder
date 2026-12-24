/**
 * Карточка поездки в каталоге и разделе «Мои заявки».
 */
import { Link } from 'react-router-dom';
import type { TripRequest, User } from '../types';
import { formatDate, formatList, formatMoney } from '../utils/format';
import { StatusBadge } from './StatusBadge';

interface TripCardProps {
  trip: TripRequest;
  author?: User;
}

export function TripCard({ trip, author }: TripCardProps) {
  return (
    <article className="card trip-card">
      <div className="card-topline">
        <div>
          <p className="eyebrow">{trip.country}</p>
          <h3>{trip.city}</h3>
        </div>
        <StatusBadge status={trip.status} />
      </div>
      <p className="muted">
        {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
      </p>
      <p className="budget">{formatMoney(trip.budget)}</p>
      <p>{trip.description}</p>
      <div className="tag-row">
        {trip.interests.map((interest) => (
          <span className="tag" key={interest}>
            {interest}
          </span>
        ))}
      </div>
      <div className="card-footer">
        <span className="muted">Автор: {author?.name ?? 'Неизвестно'}</span>
        <Link className="button button-small" to={`/trips/${trip.id}`}>
          Открыть
        </Link>
      </div>
      <span className="sr-only">Интересы: {formatList(trip.interests)}</span>
    </article>
  );
}
