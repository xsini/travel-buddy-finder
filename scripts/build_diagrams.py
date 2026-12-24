"""Строит UML-модели и схемы проекта: SVG-исходники и PNG для документов."""
import math
import subprocess
from html import escape
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "docs" / "images"
INK, SOFT, LINE = "#1d2b28", "#e8f3ee", "#2f5d50"
PLAN = "#f4efe2"


class Svg:
    """Накопитель SVG-элементов с примитивами UML."""

    def __init__(self, w, h):
        self.w, self.h, self.a = w, h, []

    def add(self, s):
        self.a.append(s)

    def text(self, x, y, s, size=17, anchor="middle", bold=False, italic=False, mono=False):
        lines = s.split("\n")
        lh = size * 1.2
        y0 = y - (len(lines) - 1) * lh / 2 + size * 0.35
        for i, t in enumerate(lines):
            self.add(
                f'<text x="{x}" y="{y0 + i * lh:.1f}" font-size="{size}" text-anchor="{anchor}"'
                f' font-family="{"Liberation Mono" if mono else "Liberation Sans"}" fill="{INK}"'
                f'{" font-weight=\'bold\'" if bold else ""}{" font-style=\'italic\'" if italic else ""}>'
                f"{escape(t)}</text>")

    def rect(self, x, y, w, h, fill="#fff", r=0, dash=False, sw=1.6):
        self.add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{LINE}"'
                 f' stroke-width="{sw}"{" stroke-dasharray=\'7 5\'" if dash else ""}/>')

    def box(self, x, y, w, h, s, fill=SOFT, r=12, size=17, dash=False, bold=False):
        self.rect(x, y, w, h, fill, r, dash)
        self.text(x + w / 2, y + h / 2, s, size, bold=bold)

    def oval(self, cx, cy, rx, ry, s, fill=SOFT, dash=False):
        self.add(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}" stroke="{LINE}"'
                 f' stroke-width="1.6"{" stroke-dasharray=\'7 5\'" if dash else ""}/>')
        self.text(cx, cy, s, 16)

    def rhomb(self, cx, cy, rx, ry, s="", size=16):
        self.add(f'<polygon points="{cx},{cy - ry} {cx + rx},{cy} {cx},{cy + ry} {cx - rx},{cy}"'
                 f' fill="#fff" stroke="{LINE}" stroke-width="1.6"/>')
        if s:
            self.text(cx, cy, s, size)

    def path(self, pts, head="open", dash=False):
        """Ломаная линия. head: open, tri (обобщение), solid, none."""
        d = " ".join(f"{x},{y}" for x, y in pts)
        self.add(f'<polyline points="{d}" fill="none" stroke="{LINE}" stroke-width="1.6"'
                 f'{" stroke-dasharray=\'7 5\'" if dash else ""}/>')
        if head == "none":
            return
        (x1, y1), (x2, y2) = pts[-2], pts[-1]
        t = math.atan2(y2 - y1, x2 - x1)
        n, spread = (16, 0.5) if head == "tri" else (12, 0.42)
        p = [(x2 - n * math.cos(t + s), y2 - n * math.sin(t + s)) for s in (spread, -spread)]
        a, b = (f"{x:.1f},{y:.1f}" for x, y in p)
        if head == "open":
            self.add(f'<polyline points="{a} {x2},{y2} {b}" fill="none" stroke="{LINE}" stroke-width="1.8"/>')
        else:
            fill = "#fff" if head == "tri" else LINE
            self.add(f'<polygon points="{a} {x2},{y2} {b}" fill="{fill}" stroke="{LINE}" stroke-width="1.6"/>')

    def start(self, x, y):
        self.add(f'<circle cx="{x}" cy="{y}" r="10" fill="{LINE}"/>')

    def end(self, x, y):
        self.add(f'<circle cx="{x}" cy="{y}" r="12" fill="#fff" stroke="{LINE}" stroke-width="1.8"/>'
                 f'<circle cx="{x}" cy="{y}" r="6.5" fill="{LINE}"/>')

    def actor(self, x, y, s):
        self.add(f'<g fill="none" stroke="{LINE}" stroke-width="2"><circle cx="{x}" cy="{y}" r="12"/>'
                 f'<path d="M{x} {y + 12}V{y + 44}M{x - 20} {y + 24}H{x + 20}M{x} {y + 44}L{x - 17} {y + 68}'
                 f'M{x} {y + 44}L{x + 17} {y + 68}"/></g>')
        self.text(x, y + 88 + 9 * s.count("\n"), s, 16, bold=True)

    def save(self, name):
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" width="{self.w}"'
               f' height="{self.h}"><rect width="100%" height="100%" fill="#fff"/>{"".join(self.a)}</svg>')
        OUT.mkdir(parents=True, exist_ok=True)
        src = OUT / f"{name}.svg"
        src.write_text(svg, encoding="utf-8")
        subprocess.run(["rsvg-convert", "-z", "2.4", "-o", OUT / f"{name}.png", src], check=True)


def use_case():
    s = Svg(900, 800)
    s.rect(200, 20, 340, 760, "#fff", 6)
    s.text(370, 44, "Travel Buddy Finder, очередь 1", 17, bold=True)
    s.rect(565, 215, 205, 390, "#fff", 6, dash=True)
    s.text(667, 248, "Очередь 2\n(планируется)", 16, bold=True)
    s.actor(80, 70, "Попутчик")
    s.actor(80, 340, "Пользователь")
    s.actor(80, 640, "Автор заявки")
    s.path([(80, 178), (80, 322)], "tri")
    s.path([(80, 622), (80, 448)], "tri")
    items = [(110, "Отправить отклик", 105), (185, "Проверить статус отклика", 105),
             (262, "Зарегистрироваться\nи войти", 370), (337, "Заполнить профиль", 370),
             (412, "Найти заявку", 370), (487, "Просмотреть\nуведомления", 370),
             (562, "Переписываться\nв локальном чате", 370),
             (637, "Создать, изменить,\nзакрыть, отменить заявку", 675), (722, "Принять или\nотклонить отклик", 675)]
    for y, t, ay in items:
        s.path([(108, ay), (245 if y not in (637,) else 236, y)], "none")
        s.oval(370, y, 134 if y == 637 else 125, 31, t)
    s.actor(840, 370, "Админист-\nратор")
    for y, t in [(315, "Рассмотреть\nжалобу"), (390, "Заблокировать\nпользователя"),
                 (465, "Удалить\nконтент"), (540, "Просмотреть\nжурнал")]:
        s.path([(812, 405), (752, y)], "none", dash=True)
        s.oval(667, y, 86, 31, t, PLAN, dash=True)
    s.save("use-case")


def activity():
    s = Svg(900, 1010)
    for x, t in ((10, "Попутчик"), (300, "Программа"), (620, "Автор заявки")):
        w = {10: 290, 300: 320, 620: 270}[x]
        s.rect(x, 10, w, 990, "#fff")
        s.rect(x, 10, w, 40, SOFT)
        s.text(x + w / 2, 30, t, 18, bold=True)
    s.start(755, 75)
    s.path([(755, 85), (755, 110)])
    s.box(660, 110, 190, 52, "Заполнить заявку")
    s.path([(660, 136), (575, 136)])
    s.box(345, 110, 230, 52, "Проверить поля,\nопубликовать заявку")
    s.path([(345, 136), (260, 136)])
    s.box(50, 110, 210, 52, "Найти заявку")
    s.path([(155, 162), (155, 205)])
    s.box(50, 205, 210, 52, "Отправить отклик")
    s.path([(260, 231), (320, 231), (320, 290), (460, 290), (460, 312)])
    s.rhomb(460, 365, 125, 53, "Условия отклика\nвыполнены?")
    s.path([(335, 365), (260, 365)])
    s.text(319, 348, "[нет]", 15)
    s.box(50, 335, 210, 60, "Прочитать причину\nотказа")
    s.path([(155, 395), (155, 440)])
    s.end(155, 453)
    s.path([(460, 418), (460, 465)])
    s.text(490, 440, "[да]")
    s.box(345, 465, 230, 60, "Сохранить отклик,\nуведомить автора")
    s.path([(575, 495), (660, 495)])
    s.box(660, 465, 190, 60, "Рассмотреть\nотклик")
    s.path([(755, 525), (755, 560)])
    s.rhomb(755, 600, 75, 40, "Решение")
    s.path([(680, 600), (575, 600)])
    s.text(662, 582, "[отклонить]", 14)
    s.box(345, 570, 230, 60, "Записать rejected,\nуведомить попутчика")
    s.path([(345, 600), (260, 600)])
    s.box(50, 570, 210, 60, "Увидеть отказ,\nчата нет")
    s.path([(155, 630), (155, 670)])
    s.end(155, 683)
    s.path([(755, 640), (755, 765), (575, 765)])
    s.text(765, 700, "[принять]", 15, "start")
    s.box(345, 730, 230, 70, "Записать accepted,\nсоздать чат,\nуведомить попутчика")
    s.path([(460, 800), (460, 835)], "open")
    s.add(f'<rect x="130" y="835" width="650" height="7" fill="{LINE}"/>')
    s.path([(155, 842), (155, 875)])
    s.path([(755, 842), (755, 875)])
    s.box(50, 875, 210, 52, "Писать в чате")
    s.box(660, 875, 190, 52, "Писать в чате")
    s.path([(260, 901), (430, 901), (430, 950)], "open")
    s.path([(660, 901), (490, 901), (490, 950)], "open")
    s.add(f'<rect x="400" y="950" width="120" height="7" fill="{LINE}"/>')
    s.path([(460, 957), (460, 972)], "none")
    s.end(460, 982)
    s.save("activity")


def cls(s, x, y, w, name, attrs):
    h = 36 + 21 * len(attrs) + 10
    s.rect(x, y, w, h, "#fff")
    s.rect(x, y, w, 34, SOFT)
    s.text(x + w / 2, y + 17, name, 17, bold=True)
    for i, a in enumerate(attrs):
        s.text(x + 9, y + 50 + 21 * i, a, 14.5, "start", mono=True)
    return h


def classes():
    s = Svg(900, 790)
    cls(s, 10, 20, 250, "TripRequest", ["id: string", "country: string", "city: string", "startDate: string",
                                         "endDate: string", "budget: number", "description: string",
                                         "interests: string[]", "companionRequirements:", "  string",
                                         "status: TripStatus", "createdAt: string"])
    cls(s, 345, 20, 220, "User", ["id: string", "email: string", "passwordHash: string", "name: string",
                                  "city: string", "description: string", "languages: string[]",
                                  "interests: string[]", "travelStyle: string", "role: UserRole",
                                  "createdAt: string"])
    cls(s, 660, 20, 230, "Notification", ["id: string", "text: string", "isRead: boolean", "createdAt: string"])
    cls(s, 10, 420, 250, "TripResponse", ["id: string", "message: string", "status: Response-", "  Status",
                                           "createdAt: string"])
    cls(s, 345, 620, 220, "Chat", ["id: string", "participantIds:", "  string[]"])
    cls(s, 660, 620, 230, "Message", ["id: string", "senderId: string", "text: string", "createdAt: string"])
    s.path([(260, 100), (345, 100)], "none")
    s.text(278, 85, "0..*", 15); s.text(333, 85, "1", 15); s.text(302, 118, "автор", 15, italic=True)
    s.path([(565, 80), (660, 80)], "none")
    s.text(577, 65, "1", 15); s.text(640, 65, "0..*", 15); s.text(612, 98, "получает", 15, italic=True)
    s.path([(135, 318), (135, 420)], "none")
    s.text(148, 334, "1", 15); s.text(158, 405, "0..*", 15); s.text(145, 370, "относится к", 15, "start", italic=True)
    s.path([(410, 297), (410, 480), (260, 480)], "none")
    s.text(398, 314, "1", 15); s.text(282, 465, "0..*", 15); s.text(345, 497, "отправитель", 15, italic=True)
    s.path([(500, 297), (500, 620)], "none")
    s.text(512, 314, "2", 15); s.text(522, 604, "0..*", 15); s.text(510, 460, "участник", 15, "start", italic=True)
    s.path([(135, 571), (135, 670), (345, 670)], "none")
    s.text(148, 588, "1", 15); s.text(322, 655, "0..1", 15); s.text(225, 687, "открывает", 15, italic=True)
    s.path([(589, 670), (660, 670)], "none")
    s.add(f'<polygon points="565,670 577,663 589,670 577,677" fill="{LINE}"/>')
    s.text(600, 655, "1", 15); s.text(640, 655, "0..*", 15)
    s.path([(565, 200), (780, 200), (780, 620)], "none")
    s.text(577, 185, "1", 15); s.text(802, 604, "0..*", 15); s.text(790, 420, "отправитель", 15, "start", italic=True)
    s.path([(565, 635), (610, 635), (610, 340), (700, 340), (700, 150)], "none")
    s.text(588, 620, "0..1", 15); s.text(722, 166, "0..*", 15); s.text(620, 440, "ведёт в", 15, "start", italic=True)
    s.save("classes")


def sequence():
    s = Svg(900, 850)
    xs = {"A": 60, "U": 230, "R": 450, "D": 660, "L": 825}
    for k, t, w in (("A", "Автор", 100), ("U", "TripResponsesPage", 175), ("R", "AppContext", 150),
                    ("D", "storage.ts", 130), ("L", "localStorage", 130)):
        s.box(xs[k] - w / 2, 15, w, 42, t, r=2, size=16, bold=True)
        s.path([(xs[k], 57), (xs[k], 840)], "none", dash=True)
    for k, y, h in (("U", 85, 735), ("R", 135, 645), ("D", 625, 75), ("L", 655, 35)):
        s.rect(xs[k] - 6, y, 12, h, SOFT)

    def msg(a, b, y, t, ret=False):
        d = 6 if xs[b] > xs[a] else -6
        x1, x2 = xs[a] + (d if a != "A" else 0), xs[b] - (d if b != "A" else 0)
        s.path([(x1, y), (x2, y)], "open" if ret else "solid", dash=ret)
        s.text((x1 + x2) / 2, y - (12 if "\n" not in t else 21), t, 14.5)

    def own(a, y, t):
        x = xs[a] + 6
        s.path([(x, y), (x + 32, y), (x + 32, y + 22), (x, y + 22)], "solid")
        s.text(x + 40, y + 11, t, 14.5, "start")

    msg("A", "U", 100, "«Принять»")
    msg("U", "R", 165, "changeResponseStatus\n(id, 'accepted')")
    own("R", 185, "найти отклик и заявку")
    own("R", 225, "проверить автора")
    own("R", 265, "проверить статус sent")
    s.rect(8, 315, 884, 490, "none")
    s.add(f'<path d="M8 315H60V332L50 343H8Z" fill="{SOFT}" stroke="{LINE}" stroke-width="1.6"/>')
    s.text(32, 329, "alt", 15, bold=True)
    s.text(72, 331, "[правило нарушено]", 14, "start")
    msg("R", "U", 375, "Error с текстом", True)
    s.text(555, 370, "состояние не меняется", 14.5, italic=True)
    s.path([(8, 405), (892, 405)], "none", dash=True)
    s.text(72, 422, "[правила соблюдены]", 14, "start")
    own("R", 445, "commit()")
    own("R", 485, "статус accepted")
    own("R", 525, "создать Chat")
    own("R", 565, "2 уведомления")
    msg("R", "D", 640, "saveState(next)")
    msg("D", "L", 668, "setItem()")
    msg("D", "R", 700, "сохранено", True)
    msg("R", "U", 745, "новое состояние", True)
    msg("U", "A", 785, "«Принят»,\n«Открыть чат»", True)
    s.save("sequence")


def states():
    s = Svg(900, 560)
    s.text(20, 25, "Заявка на поездку (TripRequest)", 18, "start", bold=True)
    s.start(40, 130)
    s.path([(50, 130), (210, 130)])
    s.text(130, 115, "опубликовать", 15)
    s.box(210, 100, 170, 60, "active\nактивна", r=20)
    s.path([(260, 100), (260, 65), (330, 65), (330, 100)])
    s.text(345, 72, "изменить поля", 15, "start")
    s.path([(380, 115), (590, 85)])
    s.text(512, 78, "закрыть", 15)
    s.path([(380, 145), (590, 185)])
    s.text(480, 190, "отменить", 15)
    s.box(590, 55, 170, 60, "closed\nзакрыта", r=20)
    s.box(590, 155, 170, 60, "cancelled\nотменена", r=20)
    s.path([(655, 115), (655, 155)])
    s.path([(700, 155), (700, 115)])
    s.text(645, 135, "отменить", 15, "end")
    s.text(712, 135, "закрыть", 15, "start")
    s.path([(20, 250), (880, 250)], "none", dash=True)
    s.text(20, 280, "Отклик (TripResponse)", 18, "start", bold=True)
    s.start(40, 410)
    s.path([(50, 410), (210, 410)])
    s.text(130, 395, "отправить", 15)
    s.box(210, 380, 170, 60, "sent\nотправлен", r=20)
    s.path([(380, 392), (590, 335)])
    s.text(462, 340, "автор: принять", 15)
    s.path([(380, 410), (590, 410)])
    s.text(487, 396, "автор: отклонить", 15)
    s.path([(380, 428), (590, 495)], dash=True)
    s.text(440, 490, "попутчик: отменить\n(очередь 2)", 15)
    s.box(590, 300, 170, 60, "accepted\nпринят, чат создан", r=20, size=16)
    s.box(590, 380, 170, 60, "rejected\nотклонён", r=20)
    s.box(590, 465, 170, 60, "cancelled\nотменён", PLAN, 20, dash=True)
    for y in (330, 410, 495):
        s.path([(760, y), (838, y)]); s.end(850, y)
    s.save("states")


def comp(s, x, y, w, h, t, fill=SOFT, dash=False):
    s.rect(x, y, w, h, fill, 2, dash)
    ix, iy = x + w - 26, y + 7
    s.add(f'<g fill="#fff" stroke="{LINE}" stroke-width="1.3"><rect x="{ix}" y="{iy}" width="17" height="19"/>'
          f'<rect x="{ix - 5}" y="{iy + 3}" width="9" height="5"/><rect x="{ix - 5}" y="{iy + 11}" width="9" height="5"/></g>')
    s.text(x + w / 2 - 6, y + h / 2, t, 16)


def components():
    s = Svg(900, 610)
    s.rect(15, 15, 870, 580, "#fff", 6)
    s.text(30, 38, "Браузер пользователя", 17, "start", bold=True)
    s.rect(35, 60, 830, 420, "#fff", 4)
    s.text(50, 82, "Приложение Travel Buddy Finder (React, TypeScript)", 16, "start", bold=True)
    comp(s, 55, 105, 235, 66, "App,\nProtectedRoute")
    comp(s, 345, 105, 250, 66, "pages:\n10 экранов")
    comp(s, 650, 105, 195, 66, "components:\nобщие элементы")
    s.path([(290, 138), (345, 138)], dash=True)
    s.path([(595, 138), (650, 138)], dash=True)
    comp(s, 345, 245, 250, 66, "AppContext:\nданные и действия")
    s.path([(470, 171), (470, 245)], dash=True)
    s.text(482, 208, "useApp()", 15, "start")
    s.path([(172, 171), (172, 278), (345, 278)], dash=True)
    s.text(184, 208, "useApp()", 15, "start")
    comp(s, 650, 245, 195, 66, "utils:\nхеш, форматы")
    s.path([(595, 278), (650, 278)], dash=True)
    comp(s, 345, 385, 250, 66, "services/storage")
    s.path([(470, 311), (470, 385)], dash=True)
    s.text(482, 348, "loadState(), saveState()", 15, "start")
    comp(s, 55, 385, 235, 66, "data/demoData")
    s.path([(345, 418), (290, 418)], dash=True)
    s.path([(470, 451), (470, 515)], dash=True)
    s.text(482, 498, "getItem(), setItem()", 15, "start")
    s.add(f'<path d="M365 527V572A105 13 0 0 0 575 572V527" fill="{SOFT}" stroke="{LINE}" stroke-width="1.6"/>'
          f'<ellipse cx="470" cy="527" rx="105" ry="13" fill="#fff" stroke="{LINE}" stroke-width="1.6"/>')
    s.text(470, 560, "localStorage", 16)
    s.save("components")


def deployment():
    s = Svg(900, 470)

    def node(x, y, w, h, st, t):
        s.add(f'<path d="M{x} {y}l12 -12h{w}v{h}l-12 12M{x + w} {y}l12 -12" fill="{PLAN}" stroke="{LINE}" stroke-width="1.6"/>')
        s.rect(x, y, w, h, "#fff")
        s.text(x + w / 2, y + 17, f"«{st}»", 14)
        s.text(x + w / 2, y + 38, t, 16, bold=True)

    node(15, 130, 190, 130, "устройство", "Компьютер, телефон")
    comp(s, 30, 190, 160, 54, "Веб-клиент")
    node(320, 40, 330, 410, "устройство", "Сервер Ubuntu, Docker")
    comp(s, 375, 105, 220, 54, "Nginx, HTTPS")
    comp(s, 375, 230, 220, 62, "FastAPI:\nAPI и бизнес-логика")
    comp(s, 375, 365, 220, 62, "PostgreSQL 15+")
    node(715, 200, 165, 120, "внешняя система", "Провайдер")
    s.text(797, 278, "отправка писем\nи уведомлений", 15)
    s.path([(190, 217), (250, 217), (250, 132), (375, 132)])
    s.text(260, 180, "HTTPS,\nJSON", 14, "start")
    s.path([(485, 159), (485, 230)])
    s.text(495, 195, "HTTP", 15, "start")
    s.path([(485, 292), (485, 365)])
    s.text(495, 328, "SQLAlchemy", 15, "start")
    s.path([(595, 261), (715, 261)])
    s.text(689, 246, "HTTPS", 14)
    s.save("deployment")


def flowchart():
    s = Svg(900, 965)
    c = 300

    def term(y, t):
        s.box(c - 90, y, 180, 42, t, "#fff", 21, 16)

    def io(x, y, w, h, t):
        s.add(f'<polygon points="{x + 24},{y} {x + w},{y} {x + w - 24},{y + h} {x},{y + h}" fill="#fff"'
              f' stroke="{LINE}" stroke-width="1.6"/>')
        s.text(x + w / 2, y + h / 2, t, 16)

    term(15, "Начало")
    s.path([(c, 57), (c, 82)], "solid")
    io(c - 150, 82, 300, 50, "Заявка, текст отклика")
    y = 132
    for q, e in (("Вход\nвыполнен?", "Нужно войти"), ("Заявка\nсуществует?", "Заявка не найдена"),
                 ("Заявка\nчужая?", "Нельзя на\nсобственную заявку"), ("Заявка\nактивна?", "Заявка закрыта\nили отменена"),
                 ("Действующего\nотклика нет?", "Активный отклик\nуже есть"),
                 ("Текст\nзаполнен?", "Добавьте\nсообщение")):
        s.path([(c, y), (c, y + 22)], "solid")
        s.rhomb(c, y + 65, 115, 43, q, 15)
        s.path([(c + 115, y + 65), (560, y + 65)], "solid")
        s.text(c + 150, y + 51, "Нет", 15)
        s.text(c + 24, y + 116, "Да", 15)
        io(555, y + 40, 255, 50, e)
        s.path([(798, y + 65), (850, y + 65)], "none")
        y += 108
    s.path([(850, 197), (850, 931), (390, 931)], "solid")
    s.path([(c, y), (c, y + 24)], "solid")
    s.rect(c - 160, y + 24, 320, 62, "#fff")
    s.text(c, y + 55, "Сохранить отклик со статусом sent,\nсоздать уведомление автору", 16)
    s.path([(c, y + 86), (c, 910)], "solid")
    term(910, "Конец")
    s.save("flowchart")


if __name__ == "__main__":
    for build in (use_case, activity, classes, sequence, states, components, deployment, flowchart):
        build()
    print("Диаграммы построены:", len(list(OUT.glob("*.svg"))))
