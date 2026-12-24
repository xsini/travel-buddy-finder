/**
 * Отклики текущего пользователя и переход в чат по принятому отклику.
 */
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import { formatDateTime } from '../utils/format';

export function MyResponsesPage() {
  const { currentUser, getChatByResponse, getTrip, getUser, state } = useApp();
  const responses = state.responses.filter((response) => response.authorId === currentUser?.id);

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Личный кабинет</p>
          <h1>Мои отклики</h1>
        </div>
      </div>

      {responses.length ? (
        <div className="list-stack">
          {responses.map((response) => {
            const trip = getTrip(response.tripId);
            const author = trip ? getUser(trip.authorId) : undefined;
            const chat = getChatByResponse(response.id);
            return (
              <article className="card response-card" key={response.id}>
                <div className="card-topline">
                  <div>
                    <h2>{trip ? `${trip.country}, ${trip.city}` : 'Поездка удалена'}</h2>
                    <p className="muted">Автор заявки: {author?.name ?? 'Неизвестно'}</p>
                  </div>
                  <StatusBadge status={response.status} />
                </div>
                <p>{response.message}</p>
                <p className="muted">{formatDateTime(response.createdAt)}</p>
                <div className="actions">
                  {trip ? (
                    <Link className="button button-small button-secondary" to={`/trips/${trip.id}`}>
                      Открыть поездку
                    </Link>
                  ) : null}
                  {chat && response.status === 'accepted' ? (
                    <Link className="button button-small" to={`/chats/${chat.id}`}>
                      Открыть чат
                    </Link>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">Вы ещё не отправляли отклики.</div>
      )}
    </section>
  );
}
