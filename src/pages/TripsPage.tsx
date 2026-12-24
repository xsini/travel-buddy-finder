/**
 * Каталог поездок с фильтрами.
 *
 * Заявка показана, если отвечает всем заполненным условиям. Дата должна
 * попасть в период поездки. По умолчанию видны только активные заявки.
 */
import { useMemo, useState } from 'react';
import { TripCard } from '../components/TripCard';
import { useApp } from '../context/AppContext';

export function TripsPage() {
  const { state, getUser } = useApp();
  const [query, setQuery] = useState('');
  const [date, setDate] = useState('');
  const [interest, setInterest] = useState('');
  const [activeOnly, setActiveOnly] = useState(true);

  const filteredTrips = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const normalizedInterest = interest.trim().toLowerCase();

    return state.trips.filter((trip) => {
      const matchesQuery =
        !normalizedQuery ||
        trip.country.toLowerCase().includes(normalizedQuery) ||
        trip.city.toLowerCase().includes(normalizedQuery);
      const matchesDate = !date || (trip.startDate <= date && trip.endDate >= date);
      const matchesInterest = !normalizedInterest || trip.interests.some((item) => item.toLowerCase().includes(normalizedInterest));
      const matchesStatus = !activeOnly || trip.status === 'active';
      return matchesQuery && matchesDate && matchesInterest && matchesStatus;
    });
  }, [activeOnly, date, interest, query, state.trips]);

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Каталог</p>
          <h1>Поездки и попутчики</h1>
        </div>
      </div>

      <div className="filters card">
        <label>
          Страна или город
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Например, Тбилиси" />
        </label>
        <label>
          Дата
          <input value={date} onChange={(event) => setDate(event.target.value)} type="date" />
        </label>
        <label>
          Интерес
          <input value={interest} onChange={(event) => setInterest(event.target.value)} placeholder="музеи, природа" />
        </label>
        <label className="checkbox-line">
          <input checked={activeOnly} onChange={(event) => setActiveOnly(event.target.checked)} type="checkbox" />
          Только активные
        </label>
      </div>

      {filteredTrips.length ? (
        <div className="card-grid">
          {filteredTrips.map((trip) => (
            <TripCard trip={trip} author={getUser(trip.authorId)} key={trip.id} />
          ))}
        </div>
      ) : (
        <div className="empty-state">Подходящих поездок пока нет. Попробуйте изменить фильтры.</div>
      )}
    </section>
  );
}
