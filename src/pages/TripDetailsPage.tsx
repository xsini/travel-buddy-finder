/**
 * Карточка поездки, сведения об авторе и форма отклика.
 *
 * Форма видна только для чужой активной заявки.
 */
import { FormEvent, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { StatusBadge, statusLabels } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import { formatDate, formatList, formatMoney } from '../utils/format';

export function TripDetailsPage() {
  const { tripId } = useParams();
  const { currentUser, createResponse, getTrip, getUser, state } = useApp();
  const [message, setMessage] = useState('Здравствуйте! Мне интересна ваша поездка, буду рад(а) обсудить маршрут.');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const trip = tripId ? getTrip(tripId) : undefined;
  const author = trip ? getUser(trip.authorId) : undefined;

  const ownResponse = useMemo(
    () => state.responses.find((response) => response.tripId === trip?.id && response.authorId === currentUser?.id),
    [currentUser?.id, state.responses, trip?.id],
  );

  if (!trip || !author) {
    return <div className="empty-state">Заявка не найдена.</div>;
  }

  const canRespond = currentUser && trip.authorId !== currentUser.id && trip.status === 'active';

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');

    try {
      createResponse(trip.id, message);
      setNotice('Отклик отправлен. Автор увидит его в разделе «Мои заявки».');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Не удалось отправить отклик.');
    }
  };

  return (
    <section className="details-grid">
      <article className="card details-card">
        <div className="card-topline">
          <div>
            <p className="eyebrow">{trip.country}</p>
            <h1>{trip.city}</h1>
          </div>
          <StatusBadge status={trip.status} />
        </div>
        <p className="muted">
          {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
        </p>
        <p className="budget large">{formatMoney(trip.budget)}</p>
        <h3>Маршрут</h3>
        <p>{trip.description}</p>
        <h3>Интересы</h3>
        <div className="tag-row">
          {trip.interests.map((interest) => (
            <span className="tag" key={interest}>
              {interest}
            </span>
          ))}
        </div>
        <h3>Требования к попутчику</h3>
        <p>{trip.companionRequirements}</p>
        {currentUser?.id === trip.authorId ? (
          <Link className="button button-secondary" to={`/trips/${trip.id}/edit`}>
            Редактировать заявку
          </Link>
        ) : null}
      </article>

      <aside className="side-stack">
        <section className="card">
          <h2>Автор</h2>
          <p className="profile-name">{author.name}</p>
          <p className="muted">{author.city}</p>
          <p>{author.description}</p>
          <p>
            <strong>Языки:</strong> {formatList(author.languages)}
          </p>
          <p>
            <strong>Стиль:</strong> {author.travelStyle}
          </p>
        </section>

        <section className="card">
          <h2>Отклик</h2>
          {error ? <p className="alert error">{error}</p> : null}
          {notice ? <p className="alert success">{notice}</p> : null}
          {ownResponse ? (
            <p className="alert">Ваш отклик уже создан. Текущий статус: «{statusLabels[ownResponse.status]}».</p>
          ) : null}
          {canRespond ? (
            <form className="form" onSubmit={handleSubmit}>
              <label>
                Сообщение автору
                <textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={4} />
              </label>
              <button className="button" type="submit">
                Отправить отклик
              </button>
            </form>
          ) : (
            <p className="muted">
              {trip.authorId === currentUser?.id
                ? 'Это ваша заявка, отправить отклик нельзя.'
                : 'Отклик доступен только для активных чужих заявок.'}
            </p>
          )}
        </section>
      </aside>
    </section>
  );
}
