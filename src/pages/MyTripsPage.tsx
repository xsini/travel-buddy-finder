/**
 * Заявки текущего пользователя: отклики, изменение, закрытие, отмена.
 */
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import { TripCard } from '../components/TripCard';
import { useApp } from '../context/AppContext';

export function MyTripsPage() {
  const { changeTripStatus, currentUser, getUser, state } = useApp();
  const trips = state.trips.filter((trip) => trip.authorId === currentUser?.id);

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Личный кабинет</p>
          <h1>Мои заявки</h1>
        </div>
        <Link className="button" to="/trips/new">
          Создать заявку
        </Link>
      </div>

      {trips.length ? (
        <div className="card-grid">
          {trips.map((trip) => {
            const responseCount = state.responses.filter((response) => response.tripId === trip.id).length;
            return (
              <div className="managed-card" key={trip.id}>
                <TripCard trip={trip} author={getUser(trip.authorId)} />
                <div className="management-row">
                  <StatusBadge status={trip.status} />
                  <span className="muted">Откликов: {responseCount}</span>
                  <Link className="button button-small" to={`/my-trips/${trip.id}/responses`}>
                    Отклики
                  </Link>
                  <Link className="button button-small button-secondary" to={`/trips/${trip.id}/edit`}>
                    Изменить
                  </Link>
                  {trip.status !== 'closed' ? (
                    <button className="button button-small button-secondary" type="button" onClick={() => changeTripStatus(trip.id, 'closed')}>
                      Закрыть
                    </button>
                  ) : null}
                  {trip.status !== 'cancelled' ? (
                    <button className="button button-small button-danger" type="button" onClick={() => changeTripStatus(trip.id, 'cancelled')}>
                      Отменить
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">У вас пока нет заявок. Создайте первую поездку.</div>
      )}
    </section>
  );
}
