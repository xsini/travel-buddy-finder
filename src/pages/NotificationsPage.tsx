/**
 * Уведомления текущего пользователя.
 */
import { useApp } from '../context/AppContext';
import { formatDateTime } from '../utils/format';

export function NotificationsPage() {
  const { currentUser, markNotificationRead, state } = useApp();
  const notifications = state.notifications.filter((item) => item.userId === currentUser?.id);

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">События</p>
          <h1>Уведомления</h1>
        </div>
      </div>

      {notifications.length ? (
        <div className="list-stack">
          {notifications.map((notification) => (
            <article className={notification.isRead ? 'card notification read' : 'card notification'} key={notification.id}>
              <div>
                <p>{notification.text}</p>
                <p className="muted">{formatDateTime(notification.createdAt)}</p>
              </div>
              {notification.isRead ? (
                <span className="status status-closed">Прочитано</span>
              ) : (
                <button className="button button-small" type="button" onClick={() => markNotificationRead(notification.id)}>
                  Отметить прочитанным
                </button>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">Новых уведомлений пока нет.</div>
      )}
    </section>
  );
}
