/**
 * Чат по принятому отклику.
 *
 * Доступ открыт автору заявки и отправителю отклика. Остальные видят
 * пояснение вместо переписки.
 */
import { FormEvent, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { formatDateTime } from '../utils/format';

export function ChatPage() {
  const { chatId } = useParams();
  const { currentUser, getTrip, getUser, sendMessage, state } = useApp();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const chat = state.chats.find((item) => item.id === chatId);
  const response = chat ? state.responses.find((item) => item.id === chat.responseId) : undefined;
  const trip = response ? getTrip(response.tripId) : undefined;

  const allowed = Boolean(chat && currentUser && chat.participantIds.includes(currentUser.id) && response?.status === 'accepted');
  const participants = useMemo(() => chat?.participantIds.map((id) => getUser(id)).filter(Boolean) ?? [], [chat?.participantIds, getUser]);

  if (!allowed || !chat || !response || !trip) {
    return <div className="empty-state">Чат доступен только участникам принятого отклика.</div>;
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError('');
    try {
      sendMessage(chat.id, text);
      setText('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Не удалось отправить сообщение.');
    }
  };

  return (
    <section className="chat-layout">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Чат</p>
          <h1>
            {trip.country}, {trip.city}
          </h1>
          <p className="muted">Участники: {participants.map((user) => user?.name).join(', ')}</p>
        </div>
        <Link className="button button-secondary" to="/my-responses">
          Мои отклики
        </Link>
      </div>

      <div className="card chat-box">
        {chat.messages.length ? (
          <div className="messages">
            {chat.messages.map((message) => {
              const sender = getUser(message.senderId);
              const mine = message.senderId === currentUser?.id;
              return (
                <div className={mine ? 'message mine' : 'message'} key={message.id}>
                  <div className="message-meta">
                    <strong>{sender?.name ?? 'Пользователь'}</strong>
                    <span>{formatDateTime(message.createdAt)}</span>
                  </div>
                  <p>{message.text}</p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="empty-state compact">Сообщений пока нет. Начните обсуждение маршрута.</div>
        )}

        <form className="chat-form" onSubmit={handleSubmit}>
          {error ? <p className="alert error">{error}</p> : null}
          <textarea value={text} onChange={(event) => setText(event.target.value)} rows={3} placeholder="Напишите сообщение" />
          <button className="button" type="submit">
            Отправить
          </button>
        </form>
      </div>
    </section>
  );
}
