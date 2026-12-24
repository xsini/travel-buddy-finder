/**
 * Прогон проверок 01–15 из TBF-ПМИ на собранном приложении.
 *
 * Скрипт раздаёт папку dist, открывает её в Chromium и повторяет действия
 * пользователя через интерфейс. Данные создаются в новом профиле браузера.
 *
 * Подготовка: npm run build, npm install --no-save playwright,
 * npx playwright install chromium.
 * Запуск: node tests/scenarios.mjs [папка dist] [файл отчёта JSON]
 */
import assert from 'node:assert/strict';
import { createReadStream, existsSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, resolve, sep } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const dist = resolve(process.argv[2] ?? 'dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

const server = createServer((request, response) => {
  const path = resolve(join(dist, new URL(request.url, 'http://localhost').pathname));
  const isAsset = path.startsWith(dist + sep) && extname(path) && existsSync(path);
  const file = isAsset ? path : join(dist, 'index.html');
  response.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream');
  createReadStream(file).pipe(response);
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const base = `http://localhost:${server.address().port}`;

const browser = await chromium.launch();
const page = await (await browser.newContext({ locale: 'ru-RU' })).newPage();
page.setDefaultTimeout(4000);

const AUTHOR = ['author@example.com', 'demo1234'];
const TRAVELER = ['traveler@example.com', 'demo1234'];
const TRIP_A = { start: '2027-08-12', end: '2027-08-15', budget: '45000' };
const button = (name) => page.getByRole('button', { name, exact: true });
// Подпись сравнивается с начала: текст внутри textarea тоже входит в label.
const field = (name) =>
  page.locator('label', { hasText: new RegExp(`^\\s*${name}`) }).locator('input, textarea');
const menu = (name) => page.getByRole('navigation').getByRole('link', { name }).click();
const main = () => page.locator('main');
const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('travel-buddy-finder-state')));
const heading = (name) => page.getByRole('heading', { name, exact: true }).waitFor();

async function fillLogin([email, password]) {
  await field('Email').fill(email);
  await field('Пароль').fill(password);
  await button('Войти').click();
}

async function loginAs(account) {
  if (await button('Выйти').count()) await button('Выйти').click();
  await fillLogin(account);
  await heading('Поездки и попутчики');
}

async function fillTrip({ start, end, budget }) {
  await field('Страна').fill('Грузия');
  await field('Город').fill('Тбилиси');
  await field('Дата начала').fill(start);
  await field('Дата окончания').fill(end);
  await field('Бюджет, ₽').fill(budget);
  await field('Интересы через запятую').fill('архитектура');
  await field('Описание маршрута').fill('Прогулка по старому городу');
}

async function createTrip(trip) {
  await menu('Создать заявку');
  await fillTrip(trip);
  await button('Сохранить').click();
  await heading('Тбилиси');
}

const dates = ({ start, end }) =>
  [start, end].map((d) => d.split('-').reverse().join('.')).join(' - ');
const cardOf = (trip) => page.locator('.trip-card', { hasText: dates(trip) });
const managed = (trip) => page.locator('.managed-card', { hasText: dates(trip) });
const openTrip = async (trip) => {
  await menu('Поездки');
  await field('Только активные').setChecked(false);
  await cardOf(trip).getByRole('link', { name: 'Открыть' }).click();
  await heading('Тбилиси');
};
const respond = async (trip, text) => {
  await openTrip(trip);
  await field('Сообщение автору').fill(text);
  await button('Отправить отклик').click();
};
const openResponses = async (trip) => {
  await menu('Мои заявки');
  await managed(trip).getByRole('link', { name: 'Отклики' }).click();
  await heading('Грузия, Тбилиси');
};
const notification = (text) => page.locator('.notification', { hasText: text });
const messages = () => page.locator('.message > p').allTextContents();

const TRIP_B = { start: '2027-08-20', end: '2027-08-23', budget: '45000' };
const TRIP_V = { start: '2027-09-01', end: '2027-09-03', budget: '45000' };
const TRIP_G = { start: '2027-09-05', end: '2027-09-07', budget: '45000' };

const checks = [
  ['01', 'Регистрация', async () => {
    await page.goto(base);
    await button('Регистрация').click();
    await field('Email').fill('');
    await field('Пароль').fill('DemoTest2027');
    await field('Имя').fill('Анна');
    await field('Город').fill('Псков');
    await button('Создать аккаунт').click();
    await page.getByText('Заполните имя, город, email и пароль.').waitFor();
    await field('Email').fill('anna08@example.com');
    await field('Пароль').fill('DemoTest2027');
    await field('Имя').fill('Анна');
    await field('Город').fill('Псков');
    await button('Создать аккаунт').click();
    await button('Выйти').click();
    await fillLogin(['anna08@example.com', 'DemoTest2027']);
    await heading('Поездки и попутчики');
    await menu('Профиль');
    assert.equal(await field('Имя').inputValue(), 'Анна');
    return 'Пустой email отклонён; вход с новыми данными выполнен, в профиле имя «Анна»';
  }],
  ['02', 'Вход и ошибка пароля', async () => {
    await button('Выйти').click();
    await fillLogin(['author@example.com', 'demo1235']);
    const text = await page.locator('.alert.error').textContent();
    await page.goto(`${base}/trips`);
    await page.waitForURL('**/auth');
    await fillLogin(AUTHOR);
    await heading('Поездки и попутчики');
    return `Показано «${text}», каталог закрыт; с верным паролем открыт`;
  }],
  ['03', 'Сохранение профиля', async () => {
    await menu('Профиль');
    await field('Город').fill('Псков');
    await field('Интересы через запятую').fill('архитектура');
    await button('Сохранить профиль').click();
    await page.getByText('Профиль сохранён.').waitFor();
    await loginAs(AUTHOR);
    await menu('Профиль');
    assert.equal(await field('Город').inputValue(), 'Псков');
    assert.equal(await field('Интересы через запятую').inputValue(), 'архитектура');
    return 'После повторного входа оба значения на месте';
  }],
  ['04', 'Порядок дат', async () => {
    const before = (await state()).trips.length;
    await menu('Создать заявку');
    await fillTrip({ ...TRIP_A, end: '2027-08-11' });
    await button('Сохранить').click();
    const text = await page.locator('.alert.error').textContent();
    assert.equal((await state()).trips.length, before);
    return `Показано «${text}», заявка не создана`;
  }],
  ['05', 'Граница бюджета', async () => {
    const before = (await state()).trips.length;
    await fillTrip({ ...TRIP_A, budget: '-1' });
    await button('Сохранить').click();
    const valid = await field('Бюджет, ₽').evaluate((input) => input.checkValidity());
    assert.equal(valid, false);
    assert.equal((await state()).trips.length, before);
    await field('Бюджет, ₽').fill('0');
    await button('Сохранить').click();
    await heading('Тбилиси');
    const { trips } = await state();
    assert.equal(trips.length, before + 1);
    assert.equal(trips[0].status, 'active');
    return 'Значение −1 отклонил браузер, при 0 создана одна активная заявка';
  }],
  ['06', 'Изменение заявки', async () => {
    const before = (await state()).trips.length;
    await menu('Мои заявки');
    await managed(TRIP_A).getByRole('link', { name: 'Изменить' }).click();
    await field('Бюджет, ₽').fill('45000');
    await button('Сохранить').click();
    await heading('Тбилиси');
    await menu('Мои заявки');
    await page.reload();
    assert.match(await managed(TRIP_A).locator('.budget').textContent(), /45\s000/);
    assert.equal(await managed(TRIP_A).count(), 1);
    assert.equal((await state()).trips.length, before);
    return 'После обновления страницы бюджет 45 000 ₽, даты прежние, карточка одна';
  }],
  ['07', 'Фильтры поиска', async () => {
    await loginAs(TRAVELER);
    await field('Страна или город').fill('Тбилиси');
    await field('Интерес').fill('архитектура');
    assert.equal(await cardOf(TRIP_A).count(), 1);
    for (const card of await page.locator('.trip-card').allTextContents()) {
      assert.match(card, /Тбилиси/);
      assert.match(card, /архитектура/);
      assert.match(card, /Активна/);
    }
    await field('Страна или город').fill('НетГорода808');
    assert.equal(await page.locator('.trip-card').count(), 0);
    await page.getByText('Подходящих поездок пока нет').waitFor();
    await field('Страна или город').fill('Тбилиси');
    assert.equal(await cardOf(TRIP_A).count(), 1);
    return 'Показаны только подходящие карточки; по вымышленному городу список пуст';
  }],
  ['08', 'Отклик на свою заявку', async () => {
    await loginAs(AUTHOR);
    await openTrip(TRIP_A);
    await page.getByText('Это ваша заявка, отправить отклик нельзя.').waitFor();
    assert.equal(await button('Отправить отклик').count(), 0);
    return 'Формы отклика нет, показано пояснение';
  }],
  ['09', 'Отправка отклика', async () => {
    await loginAs(TRAVELER);
    await respond(TRIP_A, 'Можно присоединиться?');
    await page.getByText('Отклик отправлен.').waitFor();
    await page.getByText('Текущий статус: «Отправлен».').waitFor();
    await menu('Мои отклики');
    assert.equal(await page.locator('.response-card').count(), 1);
    assert.match(await page.locator('.response-card').textContent(), /Отправлен/);
    assert.equal(await main().getByRole('link', { name: 'Открыть чат' }).count(), 0);
    return 'Один отклик со статусом «Отправлен», ссылки на чат нет';
  }],
  ['10', 'Повторный отклик', async () => {
    await respond(TRIP_A, 'Ещё раз');
    const text = await page.locator('.alert.error').textContent();
    assert.equal((await state()).responses.length, 1);
    return `Показано «${text}», второй отклик не создан`;
  }],
  ['11', 'Принятие отклика', async () => {
    await loginAs(AUTHOR);
    await menu('Уведомления');
    const received = notification('отправил(а) отклик на поездку в Тбилиси');
    await received.waitFor();
    assert.equal(await received.getByRole('link', { name: 'Открыть чат' }).count(), 0);
    await openResponses(TRIP_A);
    await button('Принять').click();
    await page.locator('.response-card .status-accepted').waitFor();
    assert.equal(await button('Отклонить').count(), 0);
    await main().getByRole('link', { name: 'Открыть чат' }).waitFor();
    assert.equal((await state()).chats.length, 1);
    return 'Статус «Принят», чат открыт, кнопки решения исчезли';
  }],
  ['12', 'Уведомление о решении', async () => {
    await loginAs(TRAVELER);
    await menu('Уведомления');
    const accepted = notification('Ваш отклик на поездку в Тбилиси принят. Открыт чат.');
    await accepted.getByRole('link', { name: 'Открыть чат' }).click();
    await heading('Грузия, Тбилиси');
    const text = await page.getByText('Участники:').textContent();
    assert.match(text, /Максим/);
    assert.match(text, /Анна/);
    await menu('Уведомления');
    await accepted.getByText('Прочитано', { exact: true }).waitFor();
    await accepted.getByRole('link', { name: 'Открыть чат' }).click();
    await heading('Грузия, Тбилиси');
    return `Из уведомления открыт чат, в нём указано «${text}»`;
  }],
  ['13', 'Сохранение переписки', async () => {
    await page.getByPlaceholder('Напишите сообщение').fill('Встречаемся в 10?');
    await button('Отправить').click();
    await loginAs(AUTHOR);
    await menu('Уведомления');
    await notification('новое сообщение в чате').getByRole('link', { name: 'Открыть чат' }).click();
    await page.locator('.message').first().waitFor();
    assert.deepEqual(await messages(), ['Встречаемся в 10?']);
    await page.getByPlaceholder('Напишите сообщение').fill('Да');
    await button('Отправить').click();
    await loginAs(TRAVELER);
    await menu('Мои отклики');
    await main().getByRole('link', { name: 'Открыть чат' }).click();
    await page.reload();
    await page.locator('.message').first().waitFor();
    assert.deepEqual(await messages(), ['Встречаемся в 10?', 'Да']);
    return 'Из уведомления открыт чат; после обновления страницы видны оба сообщения в порядке отправки';
  }],
  ['14', 'Отклонение отклика', async () => {
    await loginAs(AUTHOR);
    await createTrip(TRIP_B);
    await loginAs(TRAVELER);
    await respond(TRIP_B, 'Можно присоединиться?');
    await loginAs(AUTHOR);
    await openResponses(TRIP_B);
    await button('Отклонить').click();
    await page.locator('.response-card .status-rejected').waitFor();
    await loginAs(TRAVELER);
    await menu('Мои отклики');
    const rejected = page.locator('.response-card', { hasText: 'Отклонён' });
    assert.equal(await rejected.count(), 1);
    assert.equal(await rejected.getByRole('link', { name: 'Открыть чат' }).count(), 0);
    const { chats } = await state();
    assert.equal(chats.length, 1);
    assert.equal(chats[0].messages.length, 2);
    return 'Отклик отклонён, чата нет; переписка по поездке А сохранилась';
  }],
  ['15', 'Неактивные заявки', async () => {
    await loginAs(AUTHOR);
    await createTrip(TRIP_V);
    await createTrip(TRIP_G);
    await menu('Мои заявки');
    await managed(TRIP_V).getByRole('button', { name: 'Закрыть' }).click();
    await managed(TRIP_G).getByRole('button', { name: 'Отменить' }).click();
    await loginAs(TRAVELER);
    for (const [trip, label] of [[TRIP_V, 'Закрыта'], [TRIP_G, 'Отменена']]) {
      await openTrip(trip);
      await main().getByText(label, { exact: true }).waitFor();
      assert.equal(await button('Отправить отклик').count(), 0);
    }
    await menu('Поездки');
    await field('Только активные').setChecked(true);
    assert.equal(await cardOf(TRIP_V).count(), 0);
    assert.equal(await cardOf(TRIP_G).count(), 0);
    return 'Статусы «Закрыта» и «Отменена», отклик недоступен, фильтр скрывает обе заявки';
  }],
];

const results = [];
for (const [id, title, run] of checks) {
  try {
    results.push({ id, title, ok: true, actual: await run() });
  } catch (error) {
    results.push({ id, title, ok: false, actual: String(error.message).split('\n')[0] });
  }
  const last = results.at(-1);
  console.log(`${id} ${last.ok ? 'пройдена' : 'НЕ ПРОЙДЕНА'}  ${title}: ${last.actual}`);
}

// Н-08: при ширине 375 px страница не должна прокручиваться по горизонтали.
const WIDTH_PAGES = ['/trips', '/trips/new', '/my-trips', '/my-responses', '/notifications', '/profile',
  '/trips/trip-tbilisi-author'];
await page.setViewportSize({ width: 375, height: 800 });
let narrowOk = 0;
for (const path of WIDTH_PAGES) {
  await page.goto(base + path);
  await page.locator('h1').first().waitFor();
  const { scrollWidth, clientWidth } = await page.evaluate(() => {
    const root = document.documentElement;
    return { scrollWidth: root.scrollWidth, clientWidth: root.clientWidth };
  });
  if (scrollWidth <= clientWidth) narrowOk += 1;
}
console.log(`Ширина 375 px: без горизонтальной прокрутки ${narrowOk} из ${WIDTH_PAGES.length} страниц`);

const passed = results.filter((item) => item.ok).length;
console.log(`Пройдено ${passed} из ${results.length}. Chromium ${browser.version()}`);
if (process.argv[3]) {
  writeFileSync(process.argv[3], JSON.stringify({ browser: browser.version(), narrowOk, narrowTotal: WIDTH_PAGES.length, results }, null, 2));
}
await browser.close();
server.close();
process.exitCode = passed === results.length && narrowOk === WIDTH_PAGES.length ? 0 : 1;
