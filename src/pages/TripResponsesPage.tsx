/**
 * Отклики на свою заявку. Кнопки решения видны только для статуса sent.
 */
import { Link, useParams } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import { formatDateTime, formatList } from '../utils/format';

export function TripResponsesPage() {
  const { tripId } = useParams();
  const { changeResponseStatus, currentUser, getChatByResponse, getTrip, getUser, state } = useApp();
  const trip = tripId ? getTrip(tripId) : undefined;

  if (!trip || trip.authorId !== currentUser?.id) {
    return <div className="empty-state">Заявка не найдена или недоступна.</div>;
  }

  const responses = state.responses.filter((response) => response.tripId === trip.id);

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Отклики</p>
          <h1>
            {trip.country}, {trip.city}
          </h1>
        </div>
        <Link className="button button-secondary" to="/my-trips">
          К моим заявкам
        </Link>
      </div>

      {responses.length ? (
        <div className="list-stack">
          {responses.map((response) => {
            const author = getUser(response.authorId);
            const chat = getChatByResponse(response.id);
            return (
              <article className="card response-card" key={response.id}>
                <div className="card-topline">
                  <div>
                    <h2>{author?.name ?? 'Пользователь'}</h2>
                    <p className="muted">{formatDateTime(response.createdAt)}</p>
                  </div>
                  <StatusBadge status={response.status} />
                </div>
                <p>{response.message}</p>
                {author ? (
                  <div className="public-profile">
                    <p>
                      <strong>Город:</strong> {author.city}
                    </p>
                    <p>
                      <strong>Интересы:</strong> {formatList(author.interests)}
                    </p>
                    <p>
                      <strong>Стиль:</strong> {author.travelStyle}
                    </p>
                    <p>{author.description}</p>
                  </div>
                ) : null}
                <div className="actions">
                  {response.status === 'sent' ? (
                    <>
                      <button className="button button-small" type="button" onClick={() => changeResponseStatus(response.id, 'accepted')}>
                        Принять
                      </button>
                      <button
                        className="button button-small button-danger"
                        type="button"
                        onClick={() => changeResponseStatus(response.id, 'rejected')}
                      >
                        Отклонить
                      </button>
                    </>
                  ) : null}
                  {chat ? (
                    <Link className="button button-small button-secondary" to={`/chats/${chat.id}`}>
                      Открыть чат
                    </Link>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">На эту поездку пока нет откликов.</div>
      )}
    </section>
  );
}
