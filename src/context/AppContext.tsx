/**
 * Состояние приложения и действия пользователя.
 *
 * Каждое действие сначала проверяет правила, затем изменяет состояние
 * через commit. При нарушении правила действие выбрасывает Error с текстом
 * для пользователя, а данные не изменяются.
 *
 * Проверки выполняются в браузере. Они поддерживают сценарий, но не
 * заменяют контроль доступа на сервере.
 */
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { loadState, resetDemoState, saveState } from '../services/storage';
import type {
  AppState,
  Chat,
  Message,
  Notification,
  ResponseStatus,
  TripRequest,
  TripResponse,
  TripStatus,
  User,
} from '../types';
import { createId, hashPassword } from '../utils/security';

/** Поля заявки, которые заполняет автор. */
type TripInput = Omit<TripRequest, 'id' | 'authorId' | 'status' | 'createdAt'>;
/** Поля профиля, которые заполняет пользователь. */
type ProfileInput = Pick<User, 'name' | 'city' | 'description' | 'languages' | 'interests' | 'travelStyle'>;
type RegisterInput = ProfileInput & {
  email: string;
  password: string;
};

/** Данные и действия, доступные экранам через useApp. */
interface AppContextValue {
  state: AppState;
  currentUser: User | null;
  unreadCount: number;
  login: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => void;
  resetDemo: () => void;
  updateProfile: (input: ProfileInput) => void;
  createTrip: (input: TripInput) => string;
  updateTrip: (tripId: string, input: TripInput) => void;
  changeTripStatus: (tripId: string, status: TripStatus) => void;
  createResponse: (tripId: string, message: string) => void;
  changeResponseStatus: (responseId: string, status: Extract<ResponseStatus, 'accepted' | 'rejected'>) => void;
  sendMessage: (chatId: string, text: string) => void;
  markNotificationRead: (notificationId: string) => void;
  getUser: (userId: string) => User | undefined;
  getTrip: (tripId: string) => TripRequest | undefined;
  getChatByResponse: (responseId: string) => Chat | undefined;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

/** Возвращает текущий момент в формате ISO 8601. */
function now(): string {
  return new Date().toISOString();
}

/** Создаёт непрочитанное уведомление. В состояние его добавляет вызывающий код. */
function createNotification(userId: string, text: string, chatId?: string): Notification {
  return {
    id: createId(),
    userId,
    text,
    chatId,
    isRead: false,
    createdAt: now(),
  };
}

/** Хранит состояние и передаёт его экранам. */
export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState());

  /**
   * Строит новое состояние, сохраняет его в localStorage и обновляет экраны.
   * Связанные изменения передаются одним вызовом и сохраняются вместе.
   */
  const commit = (updater: (current: AppState) => AppState) => {
    setState((current) => {
      const next = updater(current);
      saveState(next);
      return next;
    });
  };

  const currentUser = useMemo(
    () => state.users.find((user) => user.id === state.currentUserId) ?? null,
    [state.currentUserId, state.users],
  );

  const unreadCount = useMemo(
    () => state.notifications.filter((item) => item.userId === state.currentUserId && !item.isRead).length,
    [state.currentUserId, state.notifications],
  );

  /**
   * Выполняет вход: сравнивает хеш пароля и сохраняет сессию.
   *
   * @throws Error если email не найден или пароль неверен
   */
  const login = async (email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    const user = state.users.find((item) => item.email.toLowerCase() === normalizedEmail);

    if (!user) {
      throw new Error('Пользователь с таким email не найден.');
    }

    const passwordHash = await hashPassword(password);
    if (user.passwordHash !== passwordHash) {
      throw new Error('Неверный пароль. Проверьте данные и попробуйте ещё раз.');
    }

    commit((current) => ({ ...current, currentUserId: user.id }));
  };

  /**
   * Создаёт пользователя с ролью traveler и сразу выполняет вход.
   *
   * @throws Error если email занят либо не указаны имя, город, email или пароль
   */
  const register = async (input: RegisterInput) => {
    const normalizedEmail = input.email.trim().toLowerCase();
    if (state.users.some((user) => user.email.toLowerCase() === normalizedEmail)) {
      throw new Error('Пользователь с таким email уже существует.');
    }

    if (!normalizedEmail || !input.name.trim() || !input.city.trim() || !input.password.trim()) {
      throw new Error('Заполните имя, город, email и пароль.');
    }

    const user: User = {
      id: createId(),
      email: normalizedEmail,
      passwordHash: await hashPassword(input.password),
      name: input.name.trim(),
      city: input.city.trim(),
      description: input.description.trim(),
      languages: input.languages,
      interests: input.interests,
      travelStyle: input.travelStyle.trim(),
      role: 'traveler',
      createdAt: now(),
    };

    commit((current) => ({
      ...current,
      users: [...current.users, user],
      currentUserId: user.id,
    }));
  };

  /** Завершает сессию. Данные пользователя сохраняются. */
  const logout = () => {
    commit((current) => ({ ...current, currentUserId: null }));
  };

  /** Возвращает демонстрационные данные. Созданные записи удаляются. */
  const resetDemo = () => {
    setState(resetDemoState());
  };

  /**
   * Сохраняет профиль текущего пользователя.
   * Обязательность имени и города проверяет экран профиля.
   */
  const updateProfile = (input: ProfileInput) => {
    if (!currentUser) {
      throw new Error('Для изменения профиля нужно войти.');
    }

    commit((current) => ({
      ...current,
      users: current.users.map((user) =>
        user.id === currentUser.id
          ? {
              ...user,
              name: input.name.trim(),
              city: input.city.trim(),
              description: input.description.trim(),
              languages: input.languages,
              interests: input.interests,
              travelStyle: input.travelStyle.trim(),
            }
          : user,
      ),
    }));
  };

  /**
   * Проверяет обязательные поля, порядок дат и бюджет.
   *
   * @throws Error с описанием первого нарушения
   */
  const validateTripInput = (input: TripInput) => {
    if (!input.country.trim() || !input.city.trim() || !input.startDate || !input.endDate || !input.description.trim()) {
      throw new Error('Заполните страну, город, даты и описание маршрута.');
    }

    if (new Date(input.endDate) < new Date(input.startDate)) {
      throw new Error('Дата окончания не может быть раньше даты начала.');
    }

    if (Number.isNaN(input.budget) || input.budget < 0) {
      throw new Error('Бюджет не может быть отрицательным.');
    }
  };

  /**
   * Создаёт активную заявку текущего пользователя.
   *
   * @returns идентификатор заявки
   */
  const createTrip = (input: TripInput) => {
    if (!currentUser) {
      throw new Error('Для создания заявки нужно войти.');
    }

    validateTripInput(input);
    const tripId = createId();
    const trip: TripRequest = {
      ...input,
      id: tripId,
      authorId: currentUser.id,
      country: input.country.trim(),
      city: input.city.trim(),
      description: input.description.trim(),
      companionRequirements: input.companionRequirements.trim(),
      status: 'active',
      createdAt: now(),
    };

    commit((current) => ({
      ...current,
      trips: [trip, ...current.trips],
    }));

    return tripId;
  };

  /** Изменяет поля своей заявки. Статус заявки сохраняется. */
  const updateTrip = (tripId: string, input: TripInput) => {
    if (!currentUser) {
      throw new Error('Для редактирования заявки нужно войти.');
    }

    validateTripInput(input);
    const trip = state.trips.find((item) => item.id === tripId);
    if (!trip || trip.authorId !== currentUser.id) {
      throw new Error('Можно редактировать только свои заявки.');
    }

    commit((current) => ({
      ...current,
      trips: current.trips.map((item) =>
        item.id === tripId
          ? {
              ...item,
              ...input,
              country: input.country.trim(),
              city: input.city.trim(),
              description: input.description.trim(),
              companionRequirements: input.companionRequirements.trim(),
            }
          : item,
      ),
    }));
  };

  /** Меняет статус своей заявки. Экран предлагает закрыть или отменить её. */
  const changeTripStatus = (tripId: string, status: TripStatus) => {
    if (!currentUser) {
      throw new Error('Для управления заявкой нужно войти.');
    }

    const trip = state.trips.find((item) => item.id === tripId);
    if (!trip || trip.authorId !== currentUser.id) {
      throw new Error('Можно управлять только своими заявками.');
    }

    commit((current) => ({
      ...current,
      trips: current.trips.map((item) => (item.id === tripId ? { ...item, status } : item)),
    }));
  };

  /**
   * Отправляет отклик и уведомляет автора заявки.
   *
   * Проверки идут по порядку: вход, наличие заявки, чужая заявка, статус
   * active, отсутствие действующего отклика, непустой текст. Действующим
   * считается отклик sent или accepted, поэтому после отказа можно
   * откликнуться снова.
   *
   * @throws Error с описанием первого нарушения
   */
  const createResponse = (tripId: string, message: string) => {
    if (!currentUser) {
      throw new Error('Для отправки отклика нужно войти.');
    }

    const trip = state.trips.find((item) => item.id === tripId);
    if (!trip) {
      throw new Error('Заявка не найдена.');
    }

    if (trip.authorId === currentUser.id) {
      throw new Error('Нельзя откликнуться на собственную заявку.');
    }

    if (trip.status !== 'active') {
      throw new Error('Нельзя откликнуться на закрытую или отменённую заявку.');
    }

    const hasActiveResponse = state.responses.some(
      (response) =>
        response.tripId === tripId &&
        response.authorId === currentUser.id &&
        (response.status === 'sent' || response.status === 'accepted'),
    );
    if (hasActiveResponse) {
      throw new Error('У вас уже есть активный отклик на эту заявку.');
    }

    if (!message.trim()) {
      throw new Error('Добавьте короткое сообщение для автора поездки.');
    }

    const response: TripResponse = {
      id: createId(),
      tripId,
      authorId: currentUser.id,
      message: message.trim(),
      status: 'sent',
      createdAt: now(),
    };

    commit((current) => ({
      ...current,
      responses: [response, ...current.responses],
      notifications: [
        createNotification(trip.authorId, `${currentUser.name} отправил(а) отклик на поездку в ${trip.city}.`),
        ...current.notifications,
      ],
    }));
  };

  /**
   * Принимает или отклоняет отклик. Решение принимается один раз.
   *
   * При принятии статус, чат и уведомления обоим участникам сохраняются
   * одной записью. При отказе чат не создаётся.
   *
   * @throws Error если пользователь не автор заявки или отклик уже обработан
   */
  const changeResponseStatus = (responseId: string, status: Extract<ResponseStatus, 'accepted' | 'rejected'>) => {
    if (!currentUser) {
      throw new Error('Для обработки отклика нужно войти.');
    }

    const response = state.responses.find((item) => item.id === responseId);
    if (!response) {
      throw new Error('Отклик не найден.');
    }

    const trip = state.trips.find((item) => item.id === response.tripId);
    if (!trip || trip.authorId !== currentUser.id) {
      throw new Error('Только автор заявки может обрабатывать отклики.');
    }

    if (response.status !== 'sent') {
      throw new Error('Этот отклик уже обработан.');
    }

    commit((current) => {
      const updatedResponses = current.responses.map((item) =>
        item.id === responseId ? { ...item, status } : item,
      );
      const notifications = [...current.notifications];
      let chats = current.chats;

      if (status === 'accepted') {
        let chat = current.chats.find((item) => item.responseId === responseId);
        if (!chat) {
          chat = {
            id: createId(),
            responseId,
            participantIds: [trip.authorId, response.authorId],
            messages: [],
          };
          chats = [chat, ...current.chats];
        }

        notifications.unshift(
          createNotification(response.authorId, `Ваш отклик на поездку в ${trip.city} принят. Открыт чат.`, chat.id),
          createNotification(trip.authorId, `Вы приняли отклик на поездку в ${trip.city}. Чат создан.`, chat.id),
        );
      } else {
        notifications.unshift(createNotification(response.authorId, `Ваш отклик на поездку в ${trip.city} отклонён.`));
      }

      return {
        ...current,
        responses: updatedResponses,
        chats,
        notifications,
      };
    });
  };

  /**
   * Добавляет сообщение в чат и уведомляет второго участника.
   *
   * @throws Error если пользователь не участник, отклик не принят или текст пуст
   */
  const sendMessage = (chatId: string, text: string) => {
    if (!currentUser) {
      throw new Error('Для отправки сообщения нужно войти.');
    }

    const chat = state.chats.find((item) => item.id === chatId);
    if (!chat || !chat.participantIds.includes(currentUser.id)) {
      throw new Error('Чат доступен только участникам принятого отклика.');
    }

    const response = state.responses.find((item) => item.id === chat.responseId);
    if (!response || response.status !== 'accepted') {
      throw new Error('Чат доступен только после принятия отклика.');
    }

    if (!text.trim()) {
      throw new Error('Введите текст сообщения.');
    }

    const message: Message = {
      id: createId(),
      senderId: currentUser.id,
      text: text.trim(),
      createdAt: now(),
    };

    commit((current) => {
      const nextChats = current.chats.map((item) =>
        item.id === chatId ? { ...item, messages: [...item.messages, message] } : item,
      );
      const notifications = chat.participantIds
        .filter((participantId) => participantId !== currentUser.id)
        .map((participantId) =>
          createNotification(participantId, `${currentUser.name}: новое сообщение в чате.`, chatId),
        );

      return {
        ...current,
        chats: nextChats,
        notifications: [...notifications, ...current.notifications],
      };
    });
  };

  /** Отмечает уведомление прочитанным. */
  const markNotificationRead = (notificationId: string) => {
    commit((current) => ({
      ...current,
      notifications: current.notifications.map((item) =>
        item.id === notificationId ? { ...item, isRead: true } : item,
      ),
    }));
  };

  const value: AppContextValue = {
    state,
    currentUser,
    unreadCount,
    login,
    register,
    logout,
    resetDemo,
    updateProfile,
    createTrip,
    updateTrip,
    changeTripStatus,
    createResponse,
    changeResponseStatus,
    sendMessage,
    markNotificationRead,
    getUser: (userId: string) => state.users.find((user) => user.id === userId),
    getTrip: (tripId: string) => state.trips.find((trip) => trip.id === tripId),
    getChatByResponse: (responseId: string) => state.chats.find((chat) => chat.responseId === responseId),
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

/**
 * Возвращает состояние и действия приложения.
 *
 * @throws Error при вызове вне AppProvider
 */
export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp должен использоваться внутри AppProvider.');
  }
  return context;
}
