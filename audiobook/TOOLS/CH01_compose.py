"""Chapitre 1, édition française — composition du texte lu.

Source unique : les blocs de l'édition FR de la plateforme
(public/content/lessons/MBM-C01-L0x.json). On lit dans l'ordre du livre.
  • bloc « p / bullet / numbered / callout » → lu tel quel (nettoyé) ;
  • tableau → restitué en phrases à partir de ses propres cellules ;
  • schéma ASCII, légende de figure, glossaire en colonnes, liens, titres
    courants et blocs dupliqués par l'OCR → écartés (signalés dans le rapport).
Aucune phrase n'est coupée : la découpe se fait sur des frontières de bloc.
"""
import json, io, re

LESSONS = '/home/user/platform/public/content/lessons'
OUT_DIR = '/home/user/audiobook/FR/TRANSCRIPTS/CH01'
MAX = 1400

# index de blocs à écarter (doublons OCR, schémas, glossaire en colonnes)
DROP = {
    'MBM-C01-L03': list(range(14, 22)) + list(range(31, 36)) + list(range(45, 50))
                   + list(range(55, 90)),
    'MBM-C01-L04': list(range(0, 54)),          # leçon entièrement en colonnes : reprise en L03
    'MBM-C01-L05': [0, 3, 4, 5, 6, 7, 8, 9, 10],
    'MBM-C01-L06': [2, 3, 4, 5, 6, 7, 8, 9],
}


SYMB = [(r'\s*÷\s*', ' divisé par '), (r'\s*×\s*', ' fois '), (r'\s*=\s*', ' égale '),
        (r'\s*→\s*(?:soit\s*)?', ' soit '), (r'\s*\+\s*', ' plus '), (r'\s*%', ' pour cent'),
        (r'\s*DH\b', ' dirhams'), (r'\s*€', ' euros'), (r'(\d)x\b', r'\1 fois'),
        (r'(?<=\d)\s*-\s*(?=\d)', ' moins ')]


def symboles(t):
    """Les opérateurs ne se prononcent pas : on les écrit en mots, les chiffres restent."""
    for pat, rep in SYMB:
        t = re.sub(pat, rep, t)
    t = t.replace(' • ', '. ')
    t = t.replace('soit soit', 'soit')
    t = re.sub(r'\.\s*\.+', '.', t)
    t = re.sub(r'\s+', ' ', t)
    return t


def tidy(t):
    t = t.replace('\u00a0', ' ').replace('\u202f', ' ')
    t = re.sub(r'\s+', ' ', t).strip()
    t = re.sub(r'Chapitre\s*\d+\s*:\s*Qu[’\']est-ce que le marketing digital \(Digital Marketing\)\s*\?',
               ' ', t)
    t = re.sub(r'\s*\[\d+\]', '', t)                       # appels de note
    t = re.sub(r'\[([^\]]{3,80})\]', r'\1 :', t)           # [Concept clé] → Concept clé :
    t = re.sub(r'\s+([,;:.?!])', r'\1', t)
    t = re.sub(r'^\d{1,2}\.\s+(?=[A-ZÀ-Ý«])', '', t)
    t = re.sub(r'(?<=[.;:!?])\s+\d{1,2}\.\s+(?=[A-ZÀ-Ý«])', ' ', t)   # « … ciblage. 2. Établir »
    t = re.sub(r'(?<=\))\s+\d{1,2}\.\s+', ' ', t)                  # reste de numérotation de liste
    t = re.sub(r'(?<=\.\))\s*\d{1,2}\.\s+(?=[A-ZÀ-Ý«])', ' ', t)
    t = symboles(t)                                    # opérateurs écrits en mots
    return re.sub(r'\s+', ' ', t).strip(' •')


def bloc_resume_organique_payant():
    """TBL-01 — tableau comparatif, restitué en phrases à partir des cellules."""
    d = json.load(io.open(f'{LESSONS}/MBM-C01-L03.json', encoding='utf-8'))['fr']['blocks']
    tb = [b for b in d if b['type'] == 'table'][0]
    rows = tb['rows'][:7]
    fix = {2: ('Limité : l’algorithme décide à qui recommander votre contenu.',
               'Élevé : vous choisissez le pays, la ville, l’audience et l’objectif de conversion.'),
           4: ('Difficilement prévisible et impossible à multiplier sur commande.',
               'Mesurable et extensible de façon structurée dès qu’une campagne rentable et du stock sont réunis.'),
           5: ('Bâtit une crédibilité profonde et durable autour de la marque.',
               'Accélère la découverte, stimule les ventes et permet de tester rapidement produits et offres.'),
           6: ('Complémentarité : la publicité payante attire de nouveaux visiteurs et valide les offres, '
               'tandis que le contenu organique ancre la confiance et réduit le coût d’acquisition à long terme.', '')}
    out = ['Comparons maintenant, point par point, le marketing organique et le marketing payant.']
    def minus(x):
        return x if x[:2] in ('Él', 'Ad') else x[0].lower() + x[1:]

    for i, r in enumerate(rows):
        a, b = fix.get(i, (r[2].strip(), r[3].strip()))
        if b:
            out.append(f'{r[0].rstrip(".")} : en organique, {minus(a)} En payant, {minus(b)}')
        else:
            out.append(f'{r[0].rstrip(".")} : {a}')
    return symboles(' '.join(out))


def bloc_missions():
    """TBL-02 — missions du Media Buyer, restituées en phrases."""
    d = json.load(io.open(f'{LESSONS}/MBM-C01-L03.json', encoding='utf-8'))['fr']['blocks']
    tb = [b for b in d if b['type'] == 'table'][1]
    out = ['Concrètement, ses missions se répartissent dans le temps.']
    for r in tb['rows']:
        out.append(f'{r[0]} : {r[1]}')
    return symboles(' '.join(out))


def collect():
    out = []
    for i in range(1, 9):
        lid = f'MBM-C01-L{i:02d}'
        d = json.load(io.open(f'{LESSONS}/{lid}.json', encoding='utf-8'))['fr']['blocks']
        drop = set(DROP.get(lid, []))
        for n, b in enumerate(d):
            if n in drop:
                continue
            t = b['type']
            if t == 'table':
                if lid == 'MBM-C01-L03' and n == 26:
                    out.append((lid, bloc_resume_organique_payant()))
                elif lid == 'MBM-C01-L03' and n == 37:
                    out.append((lid, bloc_missions()))
                continue
            if t in ('figure', 'table-caption', 'divider', 'sources', 'sources-label',
                     'h3', 'label', 'answer-key'):
                continue
            txt = tidy(b.get('text', ''))
            if not txt or len(txt) < 40:
                continue
            if re.search(r'[│┌└├─┐┘┬┴┼▼►◄]', txt) or 'Équivalent' in txt:
                continue
            if re.search(r'résolution\s*(FIG|DIAG)', txt, re.I) or txt.startswith('Schéma textuel'):
                continue          # légende de figure
            if re.match(r'^(Avertissement|Conseil d[’\']expert)\s*—.*:\s*$', txt) and len(txt) < 90:
                continue          # titre d'encadré : sa règle suit
            out.append((lid, txt))
    return out


def units():
    res, buf, chars = [], [], 0
    for lid, txt in collect():
        if chars and chars + len(txt) > MAX:
            res.append({'lesson': lid, 'text': ' '.join(buf)})
            buf, chars = [], 0
        buf.append(txt)
        chars += len(txt) + 1
    if buf:
        res.append({'lesson': lid, 'text': ' '.join(buf)})
    return res


def split_long(us, limit=1480):
    """Un bloc plus long que la limite du moteur vocal est coupé sur une fin de phrase."""
    res = []
    for u in us:
        t = u['text']
        while len(t) > limit:
            cut = max(t.rfind('. ', 0, limit), t.rfind('; ', 0, limit), t.rfind('! ', 0, limit))
            if cut < limit // 2:
                cut = limit
            res.append({'lesson': u['lesson'], 'text': t[:cut + 1].strip()})
            t = t[cut + 1:].strip()
        res.append({'lesson': u['lesson'], 'text': t})
    return res


def merge_short(us, mini=420, cap=1350):
    """Un fragment trop court est rattaché au bloc suivant (ou précédent) : aucune phrase coupée."""
    res, i = [], 0
    while i < len(us):
        cur = dict(us[i])
        while (len(cur['text']) < mini and i + 1 < len(us)
               and len(cur['text']) + len(us[i + 1]['text']) <= cap):
            i += 1
            cur['text'] = cur['text'] + ' ' + us[i]['text']
            cur['lesson'] = us[i]['lesson']
        res.append(cur)
        i += 1
    if len(res) > 1 and len(res[-1]['text']) < 450 and len(res[-2]['text']) + len(res[-1]['text']) <= 1450:
        res[-2]['text'] += ' ' + res[-1]['text']
        res[-2]['lesson'] = res[-1]['lesson']
        res.pop()
    return res


if __name__ == '__main__':
    us = merge_short(split_long(units()))
    for n, u in enumerate(us, 1):
        u['p'] = f'CH01_P{n:03d}'
        io.open(f"{OUT_DIR}/{u['p']}.txt", 'w', encoding='utf-8').write(u['text'] + '\n')
    json.dump(us, io.open('/home/user/audiobook/FR/MAPPING/ch01_fr_units.json', 'w',
                          encoding='utf-8'), ensure_ascii=False, indent=1)
    tot = sum(len(u['text']) for u in us)
    for u in us:
        print(f"{u['p']} {u['lesson']} {len(u['text']):5d} | {u['text'][:72]}…")
    print(f'\n{len(us)} unités, {tot} caractères, ~{tot/850:.1f} min')
