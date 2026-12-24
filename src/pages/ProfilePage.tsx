/**
 * Редактирование профиля. Имя и город обязательны.
 */
import { FormEvent, useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatList, parseList } from '../utils/format';

export function ProfilePage() {
  const { currentUser, updateProfile } = useApp();
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: currentUser?.name ?? '',
    city: currentUser?.city ?? '',
    description: currentUser?.description ?? '',
    languages: formatList(currentUser?.languages ?? []),
    interests: formatList(currentUser?.interests ?? []),
    travelStyle: currentUser?.travelStyle ?? '',
  });

  const update = (field: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setNotice('');
    setError('');

    try {
      if (!form.name.trim() || !form.city.trim()) {
        throw new Error('Имя и город обязательны.');
      }

      updateProfile({
        name: form.name,
        city: form.city,
        description: form.description,
        languages: parseList(form.languages),
        interests: parseList(form.interests),
        travelStyle: form.travelStyle,
      });
      setNotice('Профиль сохранён.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Не удалось сохранить профиль.');
    }
  };

  return (
    <section className="narrow">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Личный кабинет</p>
          <h1>Профиль</h1>
        </div>
      </div>
      <form className="card form" onSubmit={handleSubmit}>
        {notice ? <p className="alert success">{notice}</p> : null}
        {error ? <p className="alert error">{error}</p> : null}
        <div className="two-columns">
          <label>
            Имя
            <input value={form.name} onChange={(event) => update('name', event.target.value)} />
          </label>
          <label>
            Город
            <input value={form.city} onChange={(event) => update('city', event.target.value)} />
          </label>
          <label>
            Языки через запятую
            <input value={form.languages} onChange={(event) => update('languages', event.target.value)} />
          </label>
          <label>
            Интересы через запятую
            <input value={form.interests} onChange={(event) => update('interests', event.target.value)} />
          </label>
        </div>
        <label>
          Описание
          <textarea value={form.description} onChange={(event) => update('description', event.target.value)} rows={4} />
        </label>
        <label>
          Стиль путешествия
          <input value={form.travelStyle} onChange={(event) => update('travelStyle', event.target.value)} />
        </label>
        <button className="button" type="submit">
          Сохранить профиль
        </button>
      </form>
    </section>
  );
}
