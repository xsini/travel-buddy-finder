/**
 * Уведомления текущего пользователя.
 *
 * Уведомление о принятии отклика или новом сообщении ведёт в чат.
 * Переход в чат отмечает уведомление прочитанным.
 */
import { Link } from 'react-router-dom';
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
              <div className="notification-actions">
                {notification.chatId ? (
                  <Link
                    className="button button-small"
                    to={`/chats/${notification.chatId}`}
                    onClick={() => markNotificationRead(notification.id)}
                  >
                    Открыть чат
                  </Link>
                ) : null}
                {notification.isRead ? (
                  <span className="status status-closed">Прочитано</span>
                ) : (
                  <button
                    className="button button-small button-secondary"
                    type="button"
                    onClick={() => markNotificationRead(notification.id)}
                  >
                    Отметить прочитанным
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">Новых уведомлений пока нет.</div>
      )}
    </section>
  );
}
