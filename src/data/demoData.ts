/**
 * Демонстрационные пользователи и заявки. Все сведения вымышленные.
 */
import type { AppState, TripRequest, User } from '../types';

/** SHA-256 пароля demo1234, общего для всех демонстрационных аккаунтов. */
const demoPasswordHash = '0ead2060b65992dca4769af601a1b3a35ef38cfad2c2c465bb160ea764157c5d';

const users: User[] = [
  {
    id: 'user-traveler',
    email: 'traveler@example.com',
    passwordHash: demoPasswordHash,
    name: 'Анна',
    city: 'Санкт-Петербург',
    description: 'Люблю спокойные маршруты, локальные кафе, музеи и красивые виды для фотографий.',
    languages: ['русский', 'английский'],
    interests: ['пешие прогулки', 'музеи', 'фотография'],
    travelStyle: 'спокойный и культурный',
    role: 'traveler',
    createdAt: '2026-06-01T10:00:00.000Z',
  },
  {
    id: 'user-author',
    email: 'author@example.com',
    passwordHash: demoPasswordHash,
    name: 'Максим',
    city: 'Москва',
    description: 'Планирую активные поездки, люблю природу, архитектуру и насыщенные дни.',
    languages: ['русский', 'английский'],
    interests: ['походы', 'природа', 'архитектура'],
    travelStyle: 'активный',
    role: 'traveler',
    createdAt: '2026-06-01T10:05:00.000Z',
  },
  {
    id: 'user-sofia',
    email: 'sofia@example.com',
    passwordHash: demoPasswordHash,
    name: 'София',
    city: 'Казань',
    description: 'Ищу баланс между прогулками, местной кухней и историей города.',
    languages: ['русский', 'английский', 'турецкий'],
    interests: ['гастрономия', 'история', 'рынки'],
    travelStyle: 'размеренный',
    role: 'traveler',
    createdAt: '2026-06-02T09:20:00.000Z',
  },
  {
    id: 'user-dmitry',
    email: 'dmitry@example.com',
    passwordHash: demoPasswordHash,
    name: 'Дмитрий',
    city: 'Екатеринбург',
    description: 'Нравятся короткие поездки, море, прогулки и архитектура.',
    languages: ['русский'],
    interests: ['море', 'велопрогулки', 'история'],
    travelStyle: 'гибкий',
    role: 'traveler',
    createdAt: '2026-06-02T11:00:00.000Z',
  },
];

const trips: TripRequest[] = [
  {
    id: 'trip-tbilisi-author',
    authorId: 'user-author',
    country: 'Грузия',
    city: 'Тбилиси',
    startDate: '2026-08-12',
    endDate: '2026-08-19',
    budget: 85000,
    description: 'Хочу пройтись по старому городу, съездить в Мцхету и найти красивые видовые маршруты.',
    interests: ['архитектура', 'природа', 'пешие прогулки'],
    companionRequirements: 'Ищу спокойного попутчика, готового много ходить и обсуждать маршрут заранее.',
    status: 'active',
    createdAt: '2026-06-10T12:00:00.000Z',
  },
  {
    id: 'trip-istanbul-sofia',
    authorId: 'user-sofia',
    country: 'Турция',
    city: 'Стамбул',
    startDate: '2026-09-03',
    endDate: '2026-09-10',
    budget: 95000,
    description: 'Планирую музеи, паромы, базары и гастрономические прогулки по районам города.',
    interests: ['музеи', 'гастрономия', 'история'],
    companionRequirements: 'Важно уважать личное время и быть готовым к ранним прогулкам.',
    status: 'active',
    createdAt: '2026-06-11T12:00:00.000Z',
  },
  {
    id: 'trip-yerevan-traveler',
    authorId: 'user-traveler',
    country: 'Армения',
    city: 'Ереван',
    startDate: '2026-07-20',
    endDate: '2026-07-26',
    budget: 70000,
    description: 'Лёгкая культурная поездка с музеями, прогулками и однодневными выездами за город.',
    interests: ['музеи', 'фотография', 'кафе'],
    companionRequirements: 'Подойдёт попутчик, который любит неспешный темп и красивые маршруты.',
    status: 'active',
    createdAt: '2026-06-12T12:00:00.000Z',
  },
  {
    id: 'trip-kaliningrad-dmitry',
    authorId: 'user-dmitry',
    country: 'Россия',
    city: 'Калининград',
    startDate: '2026-10-05',
    endDate: '2026-10-09',
    budget: 52000,
    description: 'Короткая поездка: Куршская коса, центр города, музеи и прогулки у воды.',
    interests: ['море', 'история', 'пешие прогулки'],
    companionRequirements: 'Ищу попутчика для совместных экскурсий и прогулок без спешки.',
    status: 'active',
    createdAt: '2026-06-13T12:00:00.000Z',
  },
];

/**
 * Возвращает исходное состояние: четыре пользователя, четыре активные
 * заявки, одно приветственное уведомление, вход не выполнен.
 */
export function createDemoState(): AppState {
  return {
    users,
    trips,
    responses: [],
    chats: [],
    notifications: [
      {
        id: 'notification-welcome-traveler',
        userId: 'user-traveler',
        text: 'Добро пожаловать в Travel Buddy Finder. Откройте поездку Максима в Тбилиси и отправьте отклик.',
        isRead: false,
        createdAt: '2026-06-14T08:00:00.000Z',
      },
    ],
    currentUserId: null,
  };
}
