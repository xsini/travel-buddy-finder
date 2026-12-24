"""Собирает отчёт и пять документов комплекта в один DOCX.

Оформление следует ГОСТ 7.32-2017. Порядок: чтение результатов прогона, проверка
нумерации, пробные сборки для поиска переносов таблиц и номеров страниц, итоговая сборка. Исходные тексты лежат в docs/*.md.
"""
import json
import re
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

from docx import Document
from docx.enum.section import WD_ORIENT, WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH as AL
from docx.enum.text import WD_LINE_SPACING, WD_TAB_ALIGNMENT, WD_TAB_LEADER
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Mm, Pt, RGBColor
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
DOCS, DIST = ROOT / "docs", ROOT / "docs" / "build"
SOURCES = ["report", "tz", "pz", "tp", "pmi", "rp"]
AUTHORS = ["Яковенко Ксения Александровна, K3440", "Марков Фёдор Дмитриевич"]
TEACHER = "Валитова Ю. О."
SERIF, MONO = "Times New Roman", "Courier New"
FRONT = {"Реферат", "Аннотация"}  # не входят в содержание
STRUCTURAL = {"Перечень сокращений и обозначений", "Введение", "Заключение", "Список использованных источников",
              "Перечень приложений", "Термины и сокращения", "Термины"}


# ---------- Проверки и данные ----------

def test_values():
    """Читает результаты прогона tests/scenarios.mjs для таблиц отчёта."""
    data = json.loads((ROOT / "tests" / "results.json").read_text(encoding="utf-8"))
    results = data["results"]
    passed = sum(r["ok"] for r in results)
    rows = [f"| {r['id']} {r['title']} | {r['actual']} | {'Пройдена' if r['ok'] else 'Не пройдена'} |"
            for r in results]
    return {
        "BROWSER": data["browser"].split(".")[0],
        "PASSED": f"{passed} из {len(results)}",
        "NARROW": f"{data['narrowOk']} из {data['narrowTotal']}",
        "RESULTS": "\n".join(rows),
    }


def check_numbering(name, text):
    """Проверяет порядок номеров и наличие ссылок на рисунки и таблицы."""
    errors = []
    for word, stem in (("Рисунок", "рисун"), ("Таблица", "таблиц")):
        captions = [int(n) for n in re.findall(rf"^{word} (\d+) — ", text, re.M)]
        if captions != list(range(1, len(captions) + 1)):
            errors.append(f"{name}: нарушен порядок «{word}»: {captions}")
        body = re.sub(rf"^{word} \d+ — .*$", "", text, flags=re.M)
        for n in captions:
            if not re.search(rf"{stem}\w*\s+{n}\b", body, re.I):
                errors.append(f"{name}: нет ссылки на «{word} {n}»")
    if text.count("](images/") != len(re.findall(r"^Рисунок \d+ — ", text, re.M)):
        errors.append(f"{name}: у рисунка нет подписи")
    if "## Список использованных источников" in text:
        body, sources = text.split("## Список использованных источников")
        cited = []
        for a, b in re.findall(r"\[(\d+)(?:–(\d+))?\]", body):
            cited += [n for n in range(int(a), int(b or a) + 1) if n not in cited]
        listed = [int(n) for n in re.findall(r"^(\d+)\. ", sources, re.M)]
        if cited != listed or listed != list(range(1, len(listed) + 1)):
            errors.append(f"{name}: источники не в порядке ссылок: {cited} / {listed}")
    return errors


# ---------- Разбор Markdown ----------

def parse(text):
    """Возвращает метаданные и список блоков документа."""
    _, front, body = text.split("---\n", 2)
    meta = dict(line.split(": ", 1) for line in front.strip().splitlines())
    meta = {k: v.strip('"') for k, v in meta.items()}
    lines, blocks, i = body.splitlines(), [], 0
    while i < len(lines):
        line = lines[i]
        if not line.strip():
            i += 1
        elif m := re.match(r"\s*<!-- (\w+)(?:: (.*?))? -->", line):
            blocks.append(("cmd", m[1], m[2]))
            i += 1
        elif m := re.match(r"(#+) (.*)", line):
            blocks.append(("h", len(m[1]), m[2]))
            i += 1
        elif re.match(r"\s*```", line):
            pad = len(line) - len(line.lstrip())
            j = i + 1
            while not re.match(r"\s*```", lines[j]):
                j += 1
            blocks.append(("code", [x[pad:] for x in lines[i + 1:j]]))
            i = j + 1
        elif line.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].startswith("|"):
                rows.append([c.strip() for c in lines[i].strip().strip("|").split("|")])
                i += 1
            blocks.append(("table", [rows[0], *rows[2:]]))
        elif m := re.match(r"!\[(.*)\]\((.*?)\)(?:\{width=(\d+)\})?", line):
            blocks.append(("img", m[1], m[2], int(m[3] or 100)))
            i += 1
        elif m := re.match(r"(\s*)(-|\d+\.) (.*)", line):
            blocks.append(("li", 1 if len(m[1]) >= 2 else 0, m[2] != "-", int(m[2][:-1]) if m[2] != "-" else 0, m[3]))
            i += 1
        else:
            blocks.append(("p", line.strip()))
            i += 1
    return meta, blocks


def nb(text):
    """Расставляет неразрывные пробелы."""
    text = re.sub(r"№ (?=\d)", "№\u00a0", text)
    text = re.sub(r"\b([А-ЯЁ]\.) ([А-ЯЁ]\.) (?=[А-ЯЁ][а-яё])", "\\1\u00a0\\2\u00a0", text)
    text = re.sub(r"([а-яё]) ([А-ЯЁ]\.) ([А-ЯЁ]\.)(?=[,;)]|$)", "\\1\u00a0\\2\u00a0\\3", text)
    text = re.sub(r"(приложени\w+) (?=[А-Д\d]\b)", "\\1\u00a0", text)
    text = re.sub(r"(00001-01) (\S\S) (?=\d\d)", "\\1\u00a0\\2\u00a0", text)
    text = re.sub(r"(?<=\d) (?=(?:000|₽|%|мин|ч|с|мм|пт|ГБ|px|vCPU)\b|₽|%)", "\u00a0", text)
    text = re.sub(r"\b(ГОСТ(?: Р)?|пункт\w*|раздел\w*|таблиц\w+|рисунк\w+|листинг\w+) (?=\d)", "\\1\u00a0", text)
    return text.replace("ГОСТ Р", "ГОСТ\u00a0Р").replace(" — ", "\u00a0— ")


# ---------- Построение DOCX ----------

def el(tag, **attrs):
    e = OxmlElement(tag)
    for k, v in attrs.items():
        e.set(qn(k.replace("_", ":")), str(v))
    return e


class Builder:
    """Строит DOCX. pages — номера страниц заголовков из первого прохода."""

    def __init__(self, values, pages, sheets, splits, mark_rows):
        self.values, self.pages, self.sheets = values, pages, sheets
        self.splits, self.mark_rows = splits, mark_rows
        self.bold_text = False
        self.doc = Document()
        self.heads, self.toc_slots, self.titles, self.bm = [], [], [], 100
        self.setup()

    def setup(self):
        d = self.doc
        d.core_properties.title = "Документационное сопровождение Travel Buddy Finder"
        d.core_properties.author = "Яковенко К. А., Марков Ф. Д."
        d.core_properties.language = "ru-RU"
        d.core_properties.comments = ""
        d.settings.element.find(qn("w:zoom")).set(qn("w:percent"), "100")
        base = d.styles["Normal"]
        self.font(base, 14)
        base.element.rPr.append(el("w:lang", w_val="ru-RU", w_eastAsia="ru-RU"))
        f = base.paragraph_format
        f.space_before = f.space_after = Pt(0)
        f.line_spacing_rule = WD_LINE_SPACING.ONE_POINT_FIVE
        f.widow_control = True
        for n, before, after in ((1, 12, 12), (2, 14, 8), (3, 10, 4), (4, 10, 2)):
            s = d.styles[f"Heading {n}"]
            self.font(s, 14, True)
            s.font.italic = False
            pf = s.paragraph_format
            pf.space_before, pf.space_after = Pt(before), Pt(after)
            pf.keep_with_next = True
            pf.first_line_indent = Cm(1.25)
            pf.line_spacing = 1.5
        for n in (1, 2):
            s = d.styles.add_style(f"toc {n}", 1) if f"toc {n}" not in [x.name for x in d.styles] else d.styles[f"toc {n}"]
            s.base_style = base
            self.font(s, 14)
            s.paragraph_format.left_indent = Cm(0.5 * (n - 1))
            s.paragraph_format.right_indent = Cm(1)
            s.paragraph_format.line_spacing = 1.5
            s.paragraph_format.tab_stops.add_tab_stop(Mm(165), WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.DOTS)
        code = d.styles.add_style("Code Listing", 1)
        code.base_style = base
        self.font(code, 8, face=MONO)
        code.paragraph_format.line_spacing = 1
        code.element.rPr.append(el("w:noProof"))
        num = d.part.numbering_part.element
        self.num = num
        for kind, fmt, texts in ((90, "bullet", ["–", "–"]), (91, "decimal", ["%1)", "%2)"]), (92, "decimal", ["%1.", "%2."])):
            a = el("w:abstractNum", w_abstractNumId=kind)
            a.append(el("w:multiLevelType", w_val="hybridMultilevel"))
            for lvl, t in enumerate(texts):
                x = el("w:lvl", w_ilvl=lvl)
                x.append(el("w:start", w_val=1))
                x.append(el("w:numFmt", w_val=fmt))
                x.append(el("w:suff", w_val="tab"))
                x.append(el("w:lvlText", w_val=t))
                x.append(el("w:lvlJc", w_val="left"))
                pp = el("w:pPr")
                left = 1276 + 567 * lvl
                pp.append(el("w:ind", w_left=left, w_hanging=567))
                x.append(pp)
                if fmt == "bullet":
                    rp = el("w:rPr")
                    rp.append(el("w:rFonts", w_ascii=SERIF, w_hAnsi=SERIF, w_cs=SERIF))
                    x.append(rp)
                a.append(x)
            num.insert(0, a)
        self.next_num = 500
        self.bullet = self.new_num(90)
        self.page_setup(d.sections[0])

    @staticmethod
    def font(style, size, bold=False, face=SERIF):
        style.font.name, style.font.size, style.font.bold = face, Pt(size), bold
        style.font.color.rgb = RGBColor(0, 0, 0)
        rf = style.element.get_or_add_rPr().get_or_add_rFonts()
        for a in list(rf.attrib):
            if "Theme" in a or "theme" in a:
                del rf.attrib[a]
        for a in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
            rf.set(qn(a), face)

    def new_num(self, abstract):
        self.next_num += 1
        n = el("w:num", w_numId=self.next_num)
        n.append(el("w:abstractNumId", w_val=abstract))
        if abstract != 90:
            for lvl in (0, 1):
                o = el("w:lvlOverride", w_ilvl=lvl)
                o.append(el("w:startOverride", w_val=1))
                n.append(o)
        self.num.append(n)
        return self.next_num

    @staticmethod
    def page_setup(s, landscape=False):
        w, h = (Mm(297), Mm(210)) if landscape else (Mm(210), Mm(297))
        s.orientation = WD_ORIENT.LANDSCAPE if landscape else WD_ORIENT.PORTRAIT
        s.page_width, s.page_height = w, h
        if landscape:
            s.left_margin, s.right_margin, s.top_margin, s.bottom_margin = Mm(20), Mm(20), Mm(30), Mm(15)
        else:
            s.left_margin, s.right_margin, s.top_margin, s.bottom_margin = Mm(30), Mm(15), Mm(20), Mm(20)
        s.footer_distance = s.header_distance = Mm(10)

    def field(self, p, instr, cached="1", size=None):
        for part in ("begin", "instr", "separate", "text", "end"):
            r = p.add_run()
            if size:
                r.font.size = Pt(size)
            if part == "instr":
                t = el("w:instrText")
                t.set(qn("xml:space"), "preserve")
                t.text = f" {instr} "
                r._r.append(t)
            elif part == "text":
                r.text = str(cached)
            else:
                r._r.append(el("w:fldChar", w_fldCharType=part))

    def section(self, kind, landscape=False):
        """kind: start — новый документ, cont — продолжение с другой ориентацией."""
        s = self.doc.add_section(WD_SECTION.NEW_PAGE)
        self.page_setup(s, landscape)
        for x in s._sectPr.findall(qn("w:pgNumType")):
            s._sectPr.remove(x)
        s.different_first_page_header_footer = kind == "start"
        if kind == "start":
            self.numbered(s)
        return s

    def numbered(self, s):
        s._sectPr.append(el("w:pgNumType", w_start=1))
        cols = s._sectPr.find(qn("w:cols"))
        if cols is not None:
            cols.addprevious(s._sectPr.find(qn("w:pgNumType")))
        s.different_first_page_header_footer = True
        s.footer.is_linked_to_previous = False
        p = s.footer.paragraphs[0]
        p.alignment = AL.CENTER
        p.paragraph_format.line_spacing = 1
        self.field(p, "PAGE", size=12)
        s.first_page_footer.is_linked_to_previous = False
        p = s.first_page_footer.paragraphs[0]
        p.alignment = AL.CENTER
        p.paragraph_format.line_spacing = 1
        p.add_run("Санкт-Петербург 2026")

    def para(self, text="", align=AL.JUSTIFY, indent=True, size=None, bold=False, style=None, before=0, after=0,
             spacing=None, keep=False):
        p = self.doc.add_paragraph(style=style)
        p.alignment = align
        f = p.paragraph_format
        if indent:
            f.first_line_indent = Cm(1.25)
        f.space_before, f.space_after = Pt(before), Pt(after)
        if spacing:
            f.line_spacing = spacing
        f.keep_with_next = keep or None
        self.inline(p, text, size, bold)
        return p

    def inline(self, p, text, size=None, bold=False):
        for part in re.split(r"(\*\*.+?\*\*|`[^`]+`|<https?://[^>]+>)", nb(text)):
            if not part:
                continue
            if part.startswith("<http"):
                self.link(p, part[1:-1])
                continue
            is_code, is_bold = part[0] == "`", part.startswith("**")
            r = p.add_run(part.strip("`") if is_code else part[2:-2] if is_bold else part)
            r.bold = True if bold or (is_bold and self.bold_text) else None
            if size:
                r.font.size = Pt(size)
            if is_code:
                rf = r._r.get_or_add_rPr().get_or_add_rFonts()
                for a in ("w:ascii", "w:hAnsi", "w:cs"):
                    rf.set(qn(a), MONO)
                r.font.size = Pt((size or 14) - 2)
                r._r.rPr.append(el("w:noProof"))

    def link(self, p, url):
        h = el("w:hyperlink")
        h.set(qn("r:id"), self.doc.part.relate_to(url, RT.HYPERLINK, is_external=True))
        r = p.add_run(url)
        h.append(r._r)
        p._p.append(h)

    def front_heading(self, text, page_break=True):
        """Заголовок, который не попадает в содержание."""
        p = self.para(text, AL.CENTER, False, bold=True, after=12, keep=True)
        p.runs[0].font.all_caps = True
        p.paragraph_format.page_break_before = page_break
        return p

    def heading(self, level, text, doc_index, report, first):
        structural = text in STRUCTURAL
        p = self.doc.add_paragraph(style=f"Heading {level}")
        p.alignment = AL.CENTER if structural else AL.LEFT
        if structural:
            p.paragraph_format.first_line_indent = Cm(0)
        if level == 1 and (report or first):
            p.paragraph_format.page_break_before = True
            p.paragraph_format.space_before = Pt(0)
        r = p.add_run(nb(text))
        if structural:
            r.font.all_caps = True
        self.bm += 1
        name = f"_Toc{self.bm:06d}"
        p._p.insert(1 if p._p.pPr is not None else 0, el("w:bookmarkStart", w_id=self.bm, w_name=name))
        p._p.append(el("w:bookmarkEnd", w_id=self.bm))
        self.heads.append((doc_index, level, nb(text), name, structural))

    def toc(self, doc_index, report):
        p = self.front_heading("Содержание")
        self.toc_slots.append((doc_index, p))

    def fill_tocs(self):
        """Вставляет поля TOC с готовыми строками."""
        for doc_index, anchor in self.toc_slots:
            items = [(h, self.pages.get(i, 1)) for i, h in enumerate(self.heads)
                     if h[0] == doc_index and h[1] <= 2]
            prev = anchor._p
            for k, ((_, level, text, name, structural), page) in enumerate(items):
                p = self.doc.add_paragraph(style=f"toc {level}")
                if k == 0:
                    for t in ("begin", None, "separate"):
                        r = p.add_run()
                        if t:
                            r._r.append(el("w:fldChar", w_fldCharType=t))
                        else:
                            it = el("w:instrText")
                            it.set(qn("xml:space"), "preserve")
                            it.text = f' TOC \\o "1-2" \\h \\z \\b doc{doc_index} '
                            r._r.append(it)
                h = el("w:hyperlink", w_anchor=name, w_history=1)
                r = p.add_run(text)
                r.font.all_caps = structural or None
                r2 = p.add_run(f"\t{page}")
                h.extend([r._r, r2._r])
                p._p.append(h)
                if k == len(items) - 1:
                    p.add_run()._r.append(el("w:fldChar", w_fldCharType="end"))
                prev.addnext(p._p)
                prev = p._p
            for i, title in enumerate(self.titles[1:] if doc_index == 0 else [], 1):
                p = self.doc.add_paragraph(style="toc 1")
                h = el("w:hyperlink", w_anchor=f"doc{i}", w_history=1)
                sheet = 1 + sum(self.sheets.get(k, 1) for k in range(i))
                h.append(p.add_run(f"Приложение {'АБВГД'[i - 1]} {title}")._r)
                h.append(p.add_run(f"\t{sheet}")._r)
                p._p.append(h)
                prev.addnext(p._p)
                prev = p._p

    def table(self, rows, widths, landscape, key=(0, 0)):
        """Строит таблицу. Части после переноса получают «Продолжение таблицы»."""
        cuts = [1, *self.splits.get(key, []), len(rows)]
        for part, (a, b) in enumerate(zip(cuts, cuts[1:])):
            if part:
                p = self.para(f"Продолжение таблицы {key[1]}", AL.LEFT, False, after=4, spacing=1, keep=True)
                p.paragraph_format.page_break_before = True
            self.table_part([rows[0], *rows[a:b]], widths, landscape, key, a)
        self.spacer(6)

    def table_part(self, rows, widths, landscape, key, first_row):
        total = 257 if landscape else 165
        size = 11 if landscape else 12
        widths = widths or [100 / len(rows[0])] * len(rows[0])
        assert len(widths) == len(rows[0]) and abs(sum(widths) - 100) < 1, (rows[0], widths)
        t = self.doc.add_table(rows=len(rows), cols=len(rows[0]))
        t.style = "Table Grid"
        t.alignment, t.autofit = WD_TABLE_ALIGNMENT.CENTER, False
        for i, col in enumerate(t.columns):
            col.width = Mm(total * widths[i] / 100)
        for ri, row in enumerate(rows):
            assert len(row) == len(rows[0]), row
            tr = t.rows[ri]._tr.get_or_add_trPr()
            tr.append(el("w:cantSplit"))
            if ri == 0:
                tr.append(el("w:tblHeader"))
            for ci, text in enumerate(row):
                c = t.cell(ri, ci)
                c.width = Mm(total * widths[ci] / 100)
                p = c.paragraphs[0]
                f = p.paragraph_format
                f.line_spacing, f.space_before, f.space_after = 1, Pt(2), Pt(2)
                p.alignment = AL.CENTER if ri == 0 else AL.LEFT
                f.keep_with_next = True if ri == 0 else None
                self.inline(p, text, size)
            if self.mark_rows and ri:
                self.bm += 1
                p = t.cell(ri, 0).paragraphs[0]._p
                name = f"rowD{key[0]}T{key[1]}R{first_row + ri - 1}"
                p.append(el("w:bookmarkStart", w_id=self.bm, w_name=name))
                p.append(el("w:bookmarkEnd", w_id=self.bm))

    def spacer(self, pt):
        p = self.doc.add_paragraph()
        p.paragraph_format.line_spacing_rule = WD_LINE_SPACING.EXACTLY
        p.paragraph_format.line_spacing = Pt(pt)

    def code(self, lines, indent=0):
        for i, line in enumerate(lines):
            p = self.doc.add_paragraph(style="Code Listing")
            p.paragraph_format.left_indent = Cm(indent)
            p.add_run(line)
            p.paragraph_format.keep_with_next = True if i == 0 or i == len(lines) - 2 else None
        self.spacer(8)

    def approvals(self):
        t = self.doc.add_table(rows=1, cols=2)
        t.autofit = False
        for c, head, who in zip(t.rows[0].cells, ("СОГЛАСОВАНО", "УТВЕРЖДАЮ"), ("Заказчик", "Разработчик")):
            c.width = Mm(82)
            texts = [head, who, "________________ / ________________", "«___» ______________ 2026 г."]
            for i, x in enumerate(texts):
                p = c.paragraphs[0] if i == 0 else c.add_paragraph()
                p.paragraph_format.line_spacing = 1.15
                p.paragraph_format.space_after = Pt(4)
                r = p.add_run(x)
                r.font.size = Pt(12)

    def title_page(self, meta, title, report, sheets):
        def center(text, **kw):
            return self.para(text, AL.CENTER, False, spacing=1, **kw)
        if not report:
            p = center(f"ПРИЛОЖЕНИЕ {meta['letter']}", bold=True, after=8)
        center("УНИВЕРСИТЕТ ИТМО", after=6)
        center("Факультет прикладной информатики")
        center("Направление подготовки 09.03.03 Прикладная информатика")
        center("Дисциплина «Проектная документация»", after=0 if report else 18)
        if report:
            center("ОТЧЁТ", bold=True, before=130)
            center("по итоговому проекту", after=8)
            center(f"«{title}»", bold=True)
            center("Travel Buddy Finder", bold=True, after=70)
        else:
            self.approvals()
            center(title.upper(), bold=True, before=70, after=6)
            center(meta["subtitle"], after=6)
            center(meta["code"], after=6)
            p = center("Листов ", after=36)
            self.field(p, "SECTIONPAGES", sheets)
        for x in ["Выполнили:", *AUTHORS, "Преподаватель:", TEACHER]:
            p = self.para(x, AL.LEFT, False, spacing=1.15,
                          before=8 if x == "Преподаватель:" else 0)
            p.paragraph_format.left_indent = Cm(7.6)
        if "note" in meta:
            self.para(meta["note"], AL.LEFT, False, size=12, before=24, spacing=1.15)

    def document(self, index, name):
        text = (DOCS / f"{name}.md").read_text(encoding="utf-8")
        text = text.replace("| @@RESULTS@@ | | |", self.values["RESULTS"])
        for k, v in self.values.items():
            text = text.replace(f"@@{k}@@", v)
        meta, blocks = parse(text)
        report = meta["kind"] == "report"
        self.bold_text = meta.get("bold") == "text"
        table_no = 0
        if index:
            self.section("start")
        else:
            self.numbered(self.doc.sections[0])
        assert blocks[0][:2] == ("h", 1)
        self.titles.append(blocks[0][2])
        self.title_page(meta, blocks[0][2], report, self.sheets.get(index, 1))
        mark = el("w:bookmarkStart", w_id=index + 1, w_name=f"doc{index}")
        self.doc.paragraphs[-1]._p.append(mark)
        widths = listing = numbered = None
        landscape, first, indent, listing = False, True, True, 0
        for bi, b in enumerate(blocks[1:], 1):
            kind = b[0]
            if kind != "li" and not (kind == "code" and numbered):
                numbered = None
            if kind == "cmd":
                if b[1] == "toc":
                    self.toc(index, report)
                    first = True
                elif b[1] == "widths":
                    widths = [float(x) for x in b[2].split()]
                elif b[1] in ("noindent", "indent"):
                    indent = b[1] == "indent"
                elif b[1] == "pagebreak":
                    first = True
                elif b[1] in ("landscape", "portrait"):
                    landscape = b[1] == "landscape"
                    self.section("cont", landscape)
                elif b[1] == "code":
                    listing += 1
                    self.para(f"Листинг {listing} — `{b[2]}`", AL.LEFT, False, before=4, after=4, spacing=1, keep=True)
                    self.code((ROOT / b[2]).read_text(encoding="utf-8").rstrip().splitlines())
            elif kind == "h":
                indent = True
                if b[2] in FRONT:
                    self.front_heading(b[2])
                    first = False
                    continue
                self.heading(b[1] - 1, b[2], index, report, first and b[1] == 2)
                if b[1] == 2:
                    first = False
            elif kind == "p":
                nxt = next((x for x in blocks[bi + 1:] if x[0] != "cmd"), ("",))
                if re.match(r"Таблица \d+ — ", b[1]):
                    table_no = int(b[1].split()[1])
                    self.para(b[1], AL.LEFT, False, before=6, after=4, spacing=1, keep=True)
                elif re.match(r"Рисунок \d+ — ", b[1]):
                    self.para(b[1], AL.CENTER, False, before=4, after=12, spacing=1)
                else:
                    self.para(b[1], AL.JUSTIFY if indent else AL.LEFT, indent, keep=nxt[0] in ("li", "code"))
            elif kind == "li":
                _, lvl, is_num, n, text = b
                if is_num and (numbered is None or (n == 1 and lvl == 0)):
                    numbered = self.new_num(91 if indent else 92)
                p = self.para(text, AL.LEFT, False, keep=is_num and n == 1 and indent)
                if not indent:
                    p.paragraph_format.left_indent = Cm(0)
                    p.paragraph_format.first_line_indent = Cm(1.25)
                    p.paragraph_format.tab_stops.add_tab_stop(Cm(2.25))
                np = p._p.get_or_add_pPr().get_or_add_numPr()
                np.get_or_add_ilvl().val = lvl
                np.get_or_add_numId().val = numbered if is_num else self.bullet
            elif kind == "table":
                self.table(b[1], widths, landscape, (index, table_no))
                widths = None
            elif kind == "img":
                p = self.para("", AL.CENTER, False, before=8, spacing=1, keep=True)
                pic = p.add_run().add_picture(str(DOCS / b[2]), width=Mm(165 * b[3] / 100))
                pic._inline.docPr.set("descr", b[1])
            elif kind == "code":
                self.code(b[1], 2.25 if numbered else 1.25)
        self.doc.paragraphs[-1]._p.append(el("w:bookmarkEnd", w_id=index + 1))

    def save(self, path):
        self.fill_tocs()
        self.doc.save(path)


def build(values, pages, sheets, splits, path, mark_rows=True):
    b = Builder(values, pages, sheets, splits, mark_rows)
    for i, name in enumerate(SOURCES):
        b.document(i, name)
    b.save(path)
    target = "pdf"
    if mark_rows:
        target = 'pdf:writer_pdf_Export:{"ExportBookmarksToPDFDestination":{"type":"boolean","value":"true"}}'
    subprocess.run(["soffice", "--headless", "--convert-to", target, "--outdir", str(path.parent), str(path)],
                   check=True, capture_output=True)
    return b


def measure(b, pdf):
    """Находит страницу каждого заголовка по закладкам PDF."""
    reader = PdfReader(pdf)
    found = []

    def walk(items):
        for x in items:
            walk(x) if isinstance(x, list) else found.append((x.title, reader.get_destination_page_number(x)))
    walk(reader.outline)
    assert len(found) == len(b.heads), (len(found), len(b.heads))
    starts = [0] + [i for i, p in enumerate(reader.pages)
                    if re.match(r"ПРИЛОЖЕНИЕ [А-Д]\s*\n", (p.extract_text() or "").strip())]
    assert len(starts) == len(SOURCES), starts
    ends = starts[1:] + [len(reader.pages)]
    pages = {i: page - starts[b.heads[i][0]] + 1 for i, (_, page) in enumerate(found)}
    return pages, {i: e - s for i, (s, e) in enumerate(zip(starts, ends))}


def find_breaks(pdf, splits):
    """Добавляет перенос для первой разорванной таблицы каждого документа.

    Граница ставится на строку раньше фактической. Запас нужен, чтобы
    небольшая разница в вёрстке Word не сдвинула таблицу.
    """
    reader = PdfReader(pdf)
    rows = defaultdict(dict)
    for name, dest in reader.named_destinations.items():
        if m := re.match(r"/?rowD(\d+)T(\d+)R(\d+)$", name):
            rows[int(m[1]), int(m[2])][int(m[3])] = reader.get_destination_page_number(dest)
    changed, done = False, set()
    for key in sorted(rows):
        if key[0] in done:
            continue
        starts = [1, *splits.get(key, [])]
        for n in sorted(rows[key]):
            begin = max(s for s in starts if s <= n)
            if rows[key][n] != rows[key][begin]:
                cut = n - 1 if n - begin > 2 else n
                splits[key] = sorted({*splits.get(key, []), cut})
                changed = True
                done.add(key[0])
                break
    return changed


def main():
    errors = []
    for name in SOURCES:
        errors += check_numbering(name, (DOCS / f"{name}.md").read_text(encoding="utf-8"))
    if errors:
        sys.exit("\n".join(errors))
    values = test_values()
    report = (DOCS / "report.md").read_text(encoding="utf-8")
    values.update(
        PAGES="1",
        FIGS=str(len(re.findall(r"^Рисунок \d+ — ", report, re.M))),
        TABS=str(len(re.findall(r"^Таблица \d+ — ", report, re.M))),
        SRCS=str(len(re.findall(r"^\d+\. ", report.split("## Список использованных источников")[1], re.M))),
    )
    DIST.mkdir(exist_ok=True)
    out, pages, sheets, splits = DIST / "report.docx", defaultdict(int), {}, {}
    while True:
        build(values, pages, sheets, splits, out)
        if not find_breaks(out.with_suffix(".pdf"), splits):
            break
    for _ in range(4):
        b = build(values, pages, sheets, splits, out, mark_rows=False)
        new_pages, new_sheets = measure(b, out.with_suffix(".pdf"))
        if new_pages == pages and new_sheets == sheets:
            break
        pages, sheets = new_pages, new_sheets
        values["PAGES"] = str(sheets[0])
    print(f"Готово: {out}, листов по документам: {list(sheets.values())}, перенесённых таблиц: {len(splits)}")


if __name__ == "__main__":
    main()
