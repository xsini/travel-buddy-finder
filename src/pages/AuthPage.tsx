/**
 * Вход, регистрация и сброс демонстрационных данных.
 */
import { FormEvent, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { parseList } from '../utils/format';

export function AuthPage() {
  const { currentUser, login, register, resetDemo } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    email: 'traveler@example.com',
    password: 'demo1234',
    name: '',
    city: '',
    description: '',
    languages: '',
    interests: '',
    travelStyle: '',
  });

  const from = typeof location.state === 'object' && location.state && 'from' in location.state ? String(location.state.from) : '/trips';

  if (currentUser) {
    return <Navigate to="/trips" replace />;
  }

  const update = (field: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');

    try {
      if (mode === 'login') {
        if (!form.email.trim() || !form.password.trim()) {
          throw new Error('Введите email и пароль.');
        }
        await login(form.email, form.password);
        navigate(from);
      } else {
        await register({
          email: form.email,
          password: form.password,
          name: form.name,
          city: form.city,
          description: form.description,
          languages: parseList(form.languages),
          interests: parseList(form.interests),
          travelStyle: form.travelStyle,
        });
        navigate('/profile');
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Не удалось выполнить действие.');
    }
  };

  return (
    <section className="auth-grid">
      <div className="hero-panel">
        <p className="eyebrow">Учебный MVP</p>
        <h1>Travel Buddy Finder</h1>
        <p>
          Локальный прототип сервиса поиска попутчиков: заявки, отклики, принятие, чат и уведомления
          сохраняются в браузере.
        </p>
      </div>

      <div className="card auth-card">
        <div className="tabs">
          <button className={mode === 'login' ? 'tab active' : 'tab'} type="button" onClick={() => setMode('login')}>
            Вход
          </button>
          <button className={mode === 'register' ? 'tab active' : 'tab'} type="button" onClick={() => setMode('register')}>
            Регистрация
          </button>
        </div>

        <form className="form" onSubmit={handleSubmit}>
          {error ? <p className="alert error">{error}</p> : null}
          <label>
            Email
            <input value={form.email} onChange={(event) => update('email', event.target.value)} type="email" />
          </label>
          <label>
            Пароль
            <input value={form.password} onChange={(event) => update('password', event.target.value)} type="password" />
          </label>
          {mode === 'register' ? (
            <>
              <label>
                Имя
                <input value={form.name} onChange={(event) => update('name', event.target.value)} />
              </label>
              <label>
                Город
                <input value={form.city} onChange={(event) => update('city', event.target.value)} />
              </label>
              <label>
                Описание
                <textarea value={form.description} onChange={(event) => update('description', event.target.value)} rows={3} />
              </label>
              <label>
                Языки через запятую
                <input value={form.languages} onChange={(event) => update('languages', event.target.value)} />
              </label>
              <label>
                Интересы через запятую
                <input value={form.interests} onChange={(event) => update('interests', event.target.value)} />
              </label>
              <label>
                Стиль путешествия
                <input value={form.travelStyle} onChange={(event) => update('travelStyle', event.target.value)} />
              </label>
            </>
          ) : null}
          <button className="button" type="submit">
            {mode === 'login' ? 'Войти' : 'Создать аккаунт'}
          </button>
        </form>

        <div className="demo-box">
          <h3>Демонстрационные аккаунты</h3>
          <p>
            traveler@example.com / demo1234
            <br />
            author@example.com / demo1234
          </p>
          <button className="button button-secondary" type="button" onClick={resetDemo}>
            Сбросить демо-данные
          </button>
        </div>
      </div>
    </section>
  );
}
