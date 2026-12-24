/**
 * Типы данных клиентского MVP-прототипа Travel Buddy Finder.
 *
 * Даты поездки хранятся строками ГГГГ-ММ-ДД, моменты времени — строками
 * ISO 8601. Связи между сущностями заданы идентификаторами.
 */
/** Роль пользователя. Экраны для роли admin в прототипе отсутствуют. */
export type UserRole = 'traveler' | 'admin';
/** Статус заявки: активна, закрыта, отменена. */
export type TripStatus = 'active' | 'closed' | 'cancelled';
/**
 * Статус отклика: отправлен, принят, отклонён, отменён.
 * Значение cancelled зарезервировано: в интерфейсе отмены отклика нет.
 */
export type ResponseStatus = 'sent' | 'accepted' | 'rejected' | 'cancelled';

/** Учётная запись вместе с профилем путешественника. */
export interface User {
  id: string;
  email: string;
  /** SHA-256 пароля без соли. Подходит только для демонстрации. */
  passwordHash: string;
  name: string;
  city: string;
  description: string;
  languages: string[];
  interests: string[];
  travelStyle: string;
  role: UserRole;
  createdAt: string;
}

/** Заявка на поездку. Принадлежит автору authorId. */
export interface TripRequest {
  id: string;
  authorId: string;
  country: string;
  city: string;
  startDate: string;
  endDate: string;
  /** Бюджет в рублях, не меньше 0. */
  budget: number;
  description: string;
  interests: string[];
  companionRequirements: string;
  status: TripStatus;
  createdAt: string;
}

/** Отклик пользователя authorId на заявку tripId. */
export interface TripResponse {
  id: string;
  tripId: string;
  authorId: string;
  message: string;
  status: ResponseStatus;
  createdAt: string;
}

/** Сообщение чата. Хранится внутри Chat.messages. */
export interface Message {
  id: string;
  senderId: string;
  text: string;
  createdAt: string;
}

/** Локальный чат. Создаётся при принятии отклика responseId. */
export interface Chat {
  id: string;
  responseId: string;
  /** Автор заявки и отправитель отклика. */
  participantIds: string[];
  messages: Message[];
}

/** Уведомление в интерфейсе. Внешняя отправка не выполняется. */
export interface Notification {
  id: string;
  userId: string;
  text: string;
  /** Чат, который открывается из уведомления. Есть при принятии и сообщении. */
  chatId?: string;
  isRead: boolean;
  createdAt: string;
}

/** Полное состояние приложения, которое сохраняется в localStorage. */
export interface AppState {
  users: User[];
  trips: TripRequest[];
  responses: TripResponse[];
  chats: Chat[];
  notifications: Notification[];
  /** Вошедший пользователь или null. */
  currentUserId: string | null;
}
