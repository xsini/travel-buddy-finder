/**
 * Общий каркас: верхнее меню, счётчик непрочитанных уведомлений, выход.
 */
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export function Layout() {
  const { currentUser, logout, unreadCount } = useApp();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <NavLink className="brand" to={currentUser ? '/trips' : '/auth'}>
          Travel Buddy Finder
        </NavLink>
        {currentUser ? (
          <nav className="nav">
            <NavLink to="/trips">Поездки</NavLink>
            <NavLink to="/trips/new">Создать заявку</NavLink>
            <NavLink to="/my-trips">Мои заявки</NavLink>
            <NavLink to="/my-responses">Мои отклики</NavLink>
            <NavLink to="/notifications">Уведомления{unreadCount > 0 ? ` (${unreadCount})` : ''}</NavLink>
            <NavLink to="/profile">Профиль</NavLink>
            <button className="link-button" type="button" onClick={handleLogout}>
              Выйти
            </button>
          </nav>
        ) : (
          <nav className="nav">
            <NavLink to="/auth">Вход и регистрация</NavLink>
          </nav>
        )}
      </header>
      <main className="page-container">
        <Outlet />
      </main>
    </div>
  );
}
