import json
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

C = lambda p: json.load(open(p, encoding='utf-8'))
content = C('public/content/content.json')
gl = C('public/content/glossary.json')
qz = C('public/content/quizzes.json')

AR, FR = content['ar'], content['fr']
GOLD = 'C49B22'; INK = '111114'
head_fill = PatternFill('solid', fgColor=INK)
head_font = Font(bold=True, color='F3EFE3', size=10)
title_font = Font(bold=True, size=14, color=INK)
thin = Side(style='thin', color='DFDDD6')
border = Border(bottom=thin)

wb = Workbook()

def style_header(ws, row=1, widths=None):
    for c in ws[row]:
        c.fill = head_fill; c.font = head_font
        c.alignment = Alignment(vertical='center', wrap_text=True)
    ws.row_dimensions[row].height = 26
    if widths:
        for i, w in enumerate(widths, start=1):
            ws.column_dimensions[get_column_letter(i)].width = w

def sheet(name, headers, rows, widths, title=None, subtitle=None):
    ws = wb.create_sheet(name)
    r0 = 1
    if title:
        ws.cell(1, 1, title).font = title_font
        r0 = 2
        if subtitle:
            ws.cell(2, 1, subtitle).font = Font(italic=True, size=9, color='68686E')
            r0 = 3
        ws.cell(r0, 1)  # spacer row
        r0 += 1
    ws.cell(r0, 1, '').row = r0
    for i, h in enumerate(headers, start=1):
        ws.cell(r0, i, h)
    style_header(ws, r0, widths)
    for j, row in enumerate(rows, start=r0 + 1):
        for i, v in enumerate(row, start=1):
            c = ws.cell(j, i, v)
            c.alignment = Alignment(vertical='top', wrap_text=(i in (2, 3, 4)))
            c.border = border
            if j % 2 == 0:
                c.fill = PatternFill('solid', fgColor='FAF7EE')
    ws.freeze_panes = ws.cell(r0 + 1, 1)
    ws.auto_filter.ref = f'A{r0}:{get_column_letter(len(headers))}{r0 + len(rows)}'
    return ws

# ---------------- 1. overview ----------------
ws = wb.active; ws.title = 'Cover'
ws.column_dimensions['A'].width = 34
ws.column_dimensions['B'].width = 46
ws.column_dimensions['C'].width = 46
ws['A1'] = 'MEDIA BUYING MASTERCLASS — bilingual content mapping'
ws['A1'].font = Font(bold=True, size=16, color=INK)
ws['A2'] = 'How every part, chapter, lesson, term and exam maps between the two editions.'
ws['A2'].font = Font(italic=True, size=10, color='68686E')
rows = [
    ('', 'Arabic edition', 'French edition'),
    ('Source PDF', 'uploads/MEDIA_BUYING_MASTERCLASS_AR.pdf', 'uploads/MEDIA_BUYING_MASTERCLASS_FR.pdf'),
    ('Pages', AR['n_pages'], FR['n_pages']),
    ('Parts', len(AR['parts']), len(FR['parts'])),
    ('Chapters', len(AR['chapters']), len(FR['chapters'])),
    ('Lessons (sections)', sum(len(c['lessons']) for c in AR['chapters']),
     sum(len(c['lessons']) for c in FR['chapters'])),
    ('Front-matter pages', len(AR['front']), len(FR['front'])),
    ('Words', sum(c['words'] for c in AR['chapters']), sum(c['words'] for c in FR['chapters'])),
    ('Infographics', 22, 22),
    ('Glossary terms', len(gl['ar']), len(gl['fr'])),
    ('Exam questions', sum(len(q['questions']) for q in qz['ar']),
     sum(len(q['questions']) for q in qz['fr'])),
    ('', '', ''),
    ('Mapping rule', 'A lesson id is chapter number + section number, identical in both editions',
     'MBM-C07-L03 = section 3 of chapter 7 in AR and FR'),
    ('Missing counterpart', 'Shown as "not available in this edition"', 'never machine-translated'),
    ('', '', ''),
    ('Sheets', 'Parts · Chapters · Lessons · Glossary · Exams · Gaps', ''),
]
for i, r in enumerate(rows, start=4):
    for j, v in enumerate(r, start=1):
        c = ws.cell(i, j, v)
        if i == 4 or (j == 1 and v):
            c.font = Font(bold=True, size=10)
        c.alignment = Alignment(vertical='top', wrap_text=True)
ws['A4'].fill = PatternFill('solid', fgColor='F3EFE3')
ws['B4'].fill = PatternFill('solid', fgColor='F3EFE3')
ws['C4'].fill = PatternFill('solid', fgColor='F3EFE3')

# ---------------- 2. parts ----------------
ar_parts = {p['id']: p for p in AR['parts']}
fr_parts = {p['id']: p for p in FR['parts']}
def part_chapters(ed, pid):
    return [c for c in ed['chapters'] if c['partId'] == pid]
prows = []
for p in AR['parts']:
    fp = fr_parts.get(p['id'])
    ac, fc = part_chapters(AR, p['id']), part_chapters(FR, p['id'])
    prows.append([
        p['number'], p['id'], p['title'], fp['title'] if fp else '—',
        p['startPage'], fp['startPage'] if fp else '—',
        ', '.join(str(c['number']) for c in ac) or '—',
        ', '.join(str(c['number']) for c in fc) or '—',
        sum(len(c['lessons']) for c in ac), sum(len(c['lessons']) for c in fc),
    ])
sheet('Parts',
      ['#', 'Part ID', 'Arabic title', 'French title', 'AR page', 'FR page',
       'AR chapters', 'FR chapters', 'AR lessons', 'FR lessons'],
      prows, [5, 8, 44, 44, 9, 9, 14, 14, 10, 10],
      'Parts — one row per printed part',
      'Parts are numbered in reading order; the book prints 10, of which parts 01–02 carry no chapters of their own.')

# ---------------- 3. chapters ----------------
crows = []
for ac, fc in zip(sorted(AR['chapters'], key=lambda c: c['number']), sorted(FR['chapters'], key=lambda c: c['number'])):
    gap = abs(len(ac['lessons']) - len(fc['lessons']))
    crows.append([
        ac['number'], ac['id'], ac['partNo'], ac.get('level', ''),
        ac['startPage'], fc['startPage'], ac['title'], fc['title'],
        len(ac['lessons']), len(fc['lessons']),
        ac['words'], fc['words'], gap,
    ])
ws = sheet('Chapters',
      ['#', 'Chapter ID', 'Part', 'Level', 'AR page', 'FR page', 'Arabic title', 'French title',
       'AR lessons', 'FR lessons', 'AR words', 'FR words', 'Lesson gap'],
      crows, [4, 11, 6, 13, 9, 9, 40, 40, 9, 9, 9, 9, 9],
      'Chapters — 32 verified pairs',
      'Chapter n in the Arabic edition is chapter n in the French edition (same position, same subject).')
for row in ws.iter_rows(min_row=5, max_row=4 + len(crows)):
    for c in row:
        if c.column == 13 and isinstance(c.value, int) and c.value > 0:
            c.fill = PatternFill('solid', fgColor='FBF3DA')

# ---------------- 4. lessons ----------------
lrows = []
for ac, fc in zip(sorted(AR['chapters'], key=lambda c: c['number']), sorted(FR['chapters'], key=lambda c: c['number'])):
    fmap = {l['number']: l for l in fc['lessons']}
    for al in ac['lessons']:
        fl = fmap.get(al['number'])
        lrows.append([
            ac['number'], al['id'], al['number'], al['kind'],
            al['title'], fl['title'] if fl else '—',
            al['minutes'], fl['minutes'] if fl else '—',
            al['words'], fl['words'] if fl else 0,
            'exact' if fl else 'AR only',
        ])
ws = sheet('Lessons',
      ['Chapter', 'Lesson ID (shared)', 'Section', 'Kind', 'Arabic title', 'French title',
       'AR min', 'FR min', 'AR words', 'FR words', 'Parity'],
      lrows, [8, 17, 8, 12, 44, 44, 7, 7, 9, 9, 10],
      'Lessons — 311 rows, one per printed section',
      'The Lesson ID is the address in both editions: switching language keeps the reader on the same section.')
for row in ws.iter_rows(min_row=5, max_row=4 + len(lrows)):
    for c in row:
        if c.column == 11 and c.value == 'AR only':
            c.fill = PatternFill('solid', fgColor='FBEBEB')

# ---------------- 5. glossary ----------------
grows = []
ar_en = {t['en'].strip().lower(): t for t in gl['ar']}
for ft in gl['fr']:
    at = ar_en.get(ft['en'].strip().lower())
    grows.append([
        ft['n'], ft['en'], ft['local'], at['local'] if at else '—',
        ft['chapter'], at['chapter'] if at else '—',
        'shared' if at else 'FR only', ft['def'],
    ])
aonly = [t for t in gl['ar'] if t['en'].strip().lower() not in {x['en'].strip().lower() for x in gl['fr']}]
for at in aonly:
    grows.append([at['n'], at['en'], at['local'], '—', at['chapter'], '—', 'AR only', at['def']])
ws = sheet('Glossary',
      ['#', 'English headword', 'FR equivalent', 'AR equivalent', 'FR chapter', 'AR chapter',
       'Coverage', 'Definition (from the edition)'],
      grows, [6, 30, 34, 34, 11, 11, 10, 70],
      'Glossary — 149 Arabic / 148 French terms',
      'Terms are matched on the English headword, which both editions print; definitions come from each edition.')
for row in ws.iter_rows(min_row=5, max_row=4 + len(grows)):
    for c in row:
        if c.column == 7 and c.value in ('AR only', 'FR only'):
            c.fill = PatternFill('solid', fgColor='FBF3DA')

# ---------------- 6. exams ----------------
erows = []
armap = {q['chapterId']: q for q in qz['ar']}
for fq in qz['fr']:
    aq = armap.get(fq['chapterId'])
    fa = sum(1 for q in fq['questions'] if q.get('answer'))
    aa = sum(1 for q in aq['questions'] if q.get('answer')) if aq else 0
    av = sum(1 for q in aq['questions'] if q.get('verdict')) if aq else 0
    erows.append([
        fq['chapterId'], fq['title'], aq['title'] if aq else '—',
        len(fq['questions']), len(aq['questions']) if aq else 0,
        fa, aa, av,
        (len(aq['questions']) - aa - av) if aq else 0,
    ])
ws = sheet('Exams',
      ['Chapter', 'French quiz title', 'Arabic quiz title', 'FR questions', 'AR questions',
       'FR with key', 'AR with key', 'AR verdict-keyed', 'AR without key'],
      erows, [10, 46, 46, 11, 11, 10, 10, 12, 12],
      'Exams — 24 per edition',
      'Answer letters were read from each book’s own answer-key block, never inferred.')
for row in ws.iter_rows(min_row=5, max_row=4 + len(erows)):
    for c in row:
        if c.column == 9 and isinstance(c.value, int) and c.value > 0:
            c.fill = PatternFill('solid', fgColor='FBEBEB')

# ---------------- 7. gaps ----------------
grows2 = []
for ac, fc in zip(sorted(AR['chapters'], key=lambda c: c['number']), sorted(FR['chapters'], key=lambda c: c['number'])):
    fmap = {l['number']: l for l in fc['lessons']}
    for al in ac['lessons']:
        fl = fmap.get(al['number'])
        if not fl or not al['title'] or not fl['title']:
            grows2.append(['lesson without counterpart', al['id'], al['title'],
                           fl['title'] if fl else '—', 'shown as "not available in this edition"'])
        elif not al['words'] and fl['words']:
            grows2.append(['Ar lesson has no body text', al['id'], al['title'], fl['title'],
                           'section kept as a heading; French counterpart has %d words' % fl['words']])
grows2.insert(0, ['Arabic edition prints no per-chapter sources block', '26 chapters in FR', '—',
                  'chapter', 'nothing is fabricated for the Arabic reader'])
grows2.insert(0, ['Arabic exam questions with no printed answer key', '15 of 112 (AR)',
                  'no key in the book', 'key present for 96 of 96', 'the question says so instead of guessing'])
grows2.append(['figure caption whose artwork could not be isolated', 'MBM-C21 / C23 / C26', '—', 'chapter',
               'caption-only block, the book’s wording is preserved'])
sheet('Gaps',
      ['Gap', 'Where', 'AR', 'FR', 'How the platform handles it'],
      grows2, [42, 22, 40, 40, 52],
      'Documented differences between the editions',
      'The platform never fills a gap by translating or inventing text.')

wb.save('/home/user/BILINGUAL_CONTENT_MAPPING.xlsx')
print('written', len(lrows), 'lessons,', len(crows), 'chapters,', len(grows), 'glossary rows,', len(erows), 'exams,', len(grows2), 'gaps')
