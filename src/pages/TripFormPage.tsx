/**
 * Создание и изменение заявки. Режим определяет параметр tripId.
 */
import { FormEvent, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { formatList, parseList } from '../utils/format';

const emptyForm = {
  country: '',
  city: '',
  startDate: '',
  endDate: '',
  budget: '0',
  interests: '',
  description: '',
  companionRequirements: '',
};

export function TripFormPage() {
  const { tripId } = useParams();
  const { createTrip, currentUser, getTrip, updateTrip } = useApp();
  const navigate = useNavigate();
  const trip = tripId ? getTrip(tripId) : undefined;
  const isEdit = Boolean(trip);
  const initialForm = useMemo(
    () =>
      trip
        ? {
            country: trip.country,
            city: trip.city,
            startDate: trip.startDate,
            endDate: trip.endDate,
            budget: String(trip.budget),
            interests: formatList(trip.interests),
            description: trip.description,
            companionRequirements: trip.companionRequirements,
          }
        : emptyForm,
    [trip],
  );
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');

  if (trip && trip.authorId !== currentUser?.id) {
    return <div className="empty-state">Редактировать можно только свои заявки.</div>;
  }

  const update = (field: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError('');

    try {
      const input = {
        country: form.country,
        city: form.city,
        startDate: form.startDate,
        endDate: form.endDate,
        budget: Number(form.budget),
        interests: parseList(form.interests),
        description: form.description,
        companionRequirements: form.companionRequirements,
      };

      if (trip) {
        updateTrip(trip.id, input);
        navigate(`/trips/${trip.id}`);
      } else {
        const createdId = createTrip(input);
        navigate(`/trips/${createdId}`);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Не удалось сохранить заявку.');
    }
  };

  return (
    <section className="narrow">
      <div className="page-heading">
        <div>
          <p className="eyebrow">{isEdit ? 'Управление' : 'Новая заявка'}</p>
          <h1>{isEdit ? 'Редактировать поездку' : 'Создать заявку на поездку'}</h1>
        </div>
      </div>
      <form className="card form" onSubmit={handleSubmit}>
        {error ? <p className="alert error">{error}</p> : null}
        <div className="two-columns">
          <label>
            Страна
            <input value={form.country} onChange={(event) => update('country', event.target.value)} />
          </label>
          <label>
            Город
            <input value={form.city} onChange={(event) => update('city', event.target.value)} />
          </label>
          <label>
            Дата начала
            <input value={form.startDate} onChange={(event) => update('startDate', event.target.value)} type="date" />
          </label>
          <label>
            Дата окончания
            <input value={form.endDate} onChange={(event) => update('endDate', event.target.value)} type="date" />
          </label>
          <label>
            Бюджет, ₽
            <input value={form.budget} onChange={(event) => update('budget', event.target.value)} type="number" min="0" />
          </label>
          <label>
            Интересы через запятую
            <input value={form.interests} onChange={(event) => update('interests', event.target.value)} />
          </label>
        </div>
        <label>
          Описание маршрута
          <textarea value={form.description} onChange={(event) => update('description', event.target.value)} rows={4} />
        </label>
        <label>
          Требования к попутчику
          <textarea
            value={form.companionRequirements}
            onChange={(event) => update('companionRequirements', event.target.value)}
            rows={3}
          />
        </label>
        <button className="button" type="submit">
          Сохранить
        </button>
      </form>
    </section>
  );
}
