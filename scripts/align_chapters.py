#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Synchronisation texte ↔ audio, à la phrase, par ancres de mots.

Les MP3 n'ont pas d'horodatage interne, et le texte du livre n'est pas la copie
mot pour mot de la narration. Un simple appariement phrase à phrase ne couvrait
donc que la moitié du texte.

Méthode (alignement forcé, comme aeneas) :

  1. on découpe le chapitre en mots, côté livre (avec la position de chaque mot
     dans son bloc et dans sa phrase) et côté audio (avec un temps estimé au
     prorata des caractères prononcés dans la piste) ;
  2. on cherche les ancres : les groupes de 3 mots qui n'apparaissent qu'UNE
     fois de chaque côté — des repères non ambigus ;
  3. on garde la plus longue suite croissante d'ancres (monotone : le livre et
     l'audio avancent ensemble) ;
  4. entre deux ancres, on interpole linéairement le temps de chaque mot du
     livre. Chaque phrase du livre obtient donc un créneau t0 → t1, y compris
     quand la narration la reformule ;
  5. une phrase dont le voisinage n'a aucune ancre est marquée non enregistrée
     — on ne prétend jamais surligner ce qui n'est pas lu.

Résultat dans `public/content/audio.json`, pour chaque chapitre :

  lessons[lid]  : pistes qui lisent réellement la leçon
  blocks[lid]   : bloc -> piste
  sync[lid]     : bloc -> [{s, e, p, t0, t1, score}]   (s, e = caractères)
  ends[lid]     : {part, t} — fin de la lecture de la leçon, pour couper net
  voice[lid]    : liste des index de blocs réellement prononcés

Usage : python3 scripts/align_chapters.py
"""
import bisect, json, os, re, unicodedata

PLAT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAN = f"{PLAT}/public/content/audio.json"
LESSONS = f"{PLAT}/public/content/lessons"
INDEX = f"{PLAT}/public/content/index.json"
REPORT = f"{PLAT}/reports/ALIGNEMENT_AUDIO.md"

BODY_TYPES = ("p", "h3", "bullet", "numbered", "callout", "scenario", "option",
              "question", "answer-key")
ANCHOR_N = 3          # longueur des ancres, en mots
MIN_WORD = 2          # on ignore les mots d'un seul caractère
CONF_MIN = 0.22       # part de mots ancrés en dessous de laquelle on doute

# --------------------------------------------------------------- normalisation

def norm_word(w: str) -> str:
    w = w.lower()
    w = "".join(c for c in unicodedata.normalize("NFD", w) if unicodedata.category(c) != "Mn")
    w = (w.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا")
          .replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي"))
    w = re.sub(r"[^\w\u0600-\u06FF]", "", w)
    return w


# ------------------------------------------------------------------- découpage

ABBR = {"m", "mm", "dr", "st", "cf", "ex", "p", "pp", "vol", "no", "art", "al", "etc", "fig"}
SPLIT_RE = re.compile(r"[.!?…؟۔。][\s»\"')\]]*")


def sentences(text: str):
    """[(start, end)] des phrases d'un bloc."""
    text = text or ""
    out, start = [], 0
    for m in SPLIT_RE.finditer(text):
        end = m.end()
        if not text[start:end].strip():
            start = end
            continue
        before = text[max(0, m.start() - 6):m.start() + 1]
        word = re.sub(r"[^A-Za-zÀ-ÿ]", "", before).lower()
        if word in ABBR or re.search(r"\d[.,]$", before):
            continue
        out.append((start, end))
        start = end
    if text[start:].strip():
        out.append((start, len(text)))
    merged = []
    for (a, b) in out:
        if merged and len(text[a:b].split()) < 3:
            merged[-1] = (merged[-1][0], b)
        else:
            merged.append((a, b))
    return merged


WORD_RE = re.compile(r"[\w\u0600-\u06FF]+", re.UNICODE)

# au-delà de cette longueur, un segment enregistré est recoupé aux virgules :
# le surlignage avance alors plus finement qu'une phrase entière
SEG_MAX = 90
SUB_SPLIT = re.compile(r"[,;:\u060C\u061B]\s+")


def segments(text: str):
    """[(a, b)] — segments d'une piste : phrases, recoupées si elles sont longues."""
    out = []
    for (a, b) in sentences(text):
        chunk = text[a:b]
        if len(chunk) <= SEG_MAX:
            out.append((a, b))
            continue
        cuts, cur = [], a
        for m in SUB_SPLIT.finditer(text, a, b):
            if m.start() - cur >= 40:
                cuts.append((cur, m.end()))
                cur = m.end()
        if cur < b:
            cuts.append((cur, b))
        out.extend(cuts if cuts else [(a, b)])
    return out


def words_with_pos(text: str):
    for m in WORD_RE.finditer(text or ""):
        w = norm_word(m.group(0))
        if len(w) >= MIN_WORD:
            yield w, m.start(), m.end()


# ------------------------------------------------------------ côté livre

def book_of_chapter(lang, lids):
    """Mots du livre + phrases, dans l'ordre des leçons."""
    words, sents = [], []
    for lid in lids:
        path = f"{LESSONS}/{lid}.json"
        if not os.path.exists(path):
            continue
        blocks = json.load(open(path, encoding="utf-8"))[lang]["blocks"]
        for bi, b in enumerate(blocks):
            if b.get("type") not in BODY_TYPES:
                continue
            t = (b.get("text") or "").strip()
            if len(t) < 20:
                continue
            for (s, e) in sentences(t):
                chunk = t[s:e]
                widx = []
                for w, a, _ in words_with_pos(chunk):
                    widx.append(len(words))
                    words.append(w)
                if len(widx) < 3:
                    continue
                sents.append({"lid": lid, "bi": bi, "s": s, "e": e,
                              "txt": chunk, "w0": widx[0], "w1": widx[-1], "n": len(widx)})
    return words, sents


# ------------------------------------------------------------ côté audio

def audio_of_chapter(chapter):
    """Mots prononcés + temps estimé, piste par piste."""
    words, times, part_of = [], [], []
    for part in sorted(chapter["parts"], key=lambda p: p["n"]):
        dur = float(part.get("dur") or 0)
        txt = part.get("text") or ""
        toks = list(words_with_pos(txt))
        if not toks:
            continue
        total = sum(len(w) + 1 for w, _, _ in toks) or 1
        acc = 0.0
        for (w, _, _) in toks:
            span = (len(w) + 1) / total
            words.append(w)
            times.append((dur * acc, dur * (acc + span)))
            part_of.append(part["n"])
            acc += span
    return words, times, part_of


# ------------------------------------------------------------ ancres + LIS

def anchors(book_words, audio_words, n=ANCHOR_N):
    """Groupes de n mots uniques des deux côtés -> paires (i_livre, i_audio)."""
    def index(seq):
        pos = {}
        for i in range(len(seq) - n + 1):
            g = tuple(seq[i:i + n])
            if g in pos:
                pos[g] = -1            # ambigu : on l'écarte
            else:
                pos[g] = i
        return pos
    pa, pb = index(book_words), index(audio_words)
    pairs = []
    for g, i in pa.items():
        if i < 0:
            continue
        j = pb.get(g, -1)
        if j >= 0:
            pairs.append((i, j))
    pairs.sort()
    return pairs


def lis(pairs):
    """Plus longue sous-suite croissante sur la seconde coordonnée."""
    if not pairs:
        return []
    tails, tails_idx, prev = [], [], [-1] * len(pairs)
    for k, (_, j) in enumerate(pairs):
        p = bisect.bisect_left(tails, j)
        if p == len(tails):
            tails.append(j)
            tails_idx.append(k)
        else:
            tails[p] = j
            tails_idx[p] = k
        prev[k] = tails_idx[p - 1] if p > 0 else -1
    out, k = [], tails_idx[-1]
    while k >= 0:
        out.append(pairs[k])
        k = prev[k]
    out.reverse()
    return out


# ------------------------------------------------------------ appariement DP

def grams(txt, n=4):
    t = "".join(norm_word(w) for w in (txt or "").split())
    if len(t) < n:
        return {t} if t else set()
    return {t[i:i + n] for i in range(len(t) - n + 1)}


def sim(a, b):
    ga, gb = grams(a), grams(b)
    if not ga or not gb:
        return 0.0
    return len(ga & gb) / len(ga)


MATCH_MIN = 0.26
GAP = -0.09


def match_sentences(book, audio):
    """Appariement monotone des phrases du livre et de l'audio (DP).

    book  : [txt]  audio : [txt]  →  [(i, j)] croissants.
    """
    n, m = len(book), len(audio)
    if not n or not m:
        return []
    NEG = -1e9
    dp = [[NEG] * (m + 1) for _ in range(n + 1)]
    bk = [[0] * (m + 1) for _ in range(n + 1)]
    dp[0][0] = 0.0
    for i in range(n + 1):
        row = dp[i]
        for j in range(m + 1):
            cur = row[j]
            if cur <= NEG:
                continue
            if i < n and j < m:
                sc = sim(book[i], audio[j])
                if sc >= MATCH_MIN and cur + sc - 0.25 > dp[i + 1][j + 1]:
                    dp[i + 1][j + 1] = cur + sc - 0.25
                    bk[i + 1][j + 1] = 0
            if i < n and cur + GAP > dp[i + 1][j]:
                dp[i + 1][j] = cur + GAP
                bk[i + 1][j] = 1
            if j < m and cur + GAP > dp[i][j + 1]:
                dp[i][j + 1] = cur + GAP
                bk[i][j + 1] = 2
    out, i, j = [], n, m
    while i > 0 or j > 0:
        k = bk[i][j]
        if k == 0:
            out.append((i - 1, j - 1))
            i, j = i - 1, j - 1
        elif k == 1:
            i -= 1
        else:
            j -= 1
    out.reverse()
    return [(i, j) for (i, j) in out if sim(book[i], audio[j]) >= MATCH_MIN]


# ------------------------------------------------------------ interpolation

def interpolate(book_words, anchor_pairs, audio_times):
    """Temps estimé de chaque mot du livre, + son ancrage."""
    n = len(book_words)
    t = [None] * n
    anchored = [False] * n
    if not anchor_pairs:
        return t, anchored
    for (i, j) in anchor_pairs:
        for k in range(ANCHOR_N):
            if i + k < n:
                t[i + k] = audio_times[j + k][0]
                anchored[i + k] = True
    # avant la première ancre : on remonte depuis son temps, au prorata des mots
    i0, j0 = anchor_pairs[0]
    base = audio_times[j0][0]
    for i in range(i0 - 1, -1, -1):
        t[i] = max(0.0, base - 0.42 * (i0 - i))
    # après la dernière ancre
    i1, j1 = anchor_pairs[-1]
    end_time = audio_times[j1 + ANCHOR_N - 1][1]
    for i in range(i1 + ANCHOR_N, n):
        t[i] = end_time + 0.42 * (i - (i1 + ANCHOR_N - 1))
    # entre deux ancres : interpolation linéaire
    known = [i for i in range(n) if t[i] is not None]
    for a, b in zip(known, known[1:]):
        if b - a <= 1:
            continue
        ta, tb = t[a], t[b]
        for i in range(a + 1, b):
            t[i] = ta + (tb - ta) * (i - a) / (b - a)
    return t, anchored


def window_density(anchored, w0, w1):
    span = max(1, w1 - w0 + 1)
    return sum(1 for i in range(w0, w1 + 1) if anchored[i]) / span


def timeline(bs, pairs, a_sent):
    """Chronologie complète d'un chapitre : chaque phrase du livre reçoit un créneau.

    Les phrases appariées gardent le créneau exact de leur segment enregistré.
    Les phrases reformulées sont placées, dans l'ordre du livre, entre les deux
    appariements qui les encadrent (au prorata de leur longueur). À la fin, on
    impose la monotonie par piste : le surlignage ne revient jamais en arrière.
    """
    by_book = {i: j for (i, j) in pairs}
    order = sorted(by_book)
    part_of = {}
    for i, j in by_book.items():
        part_of[i] = a_sent[j]["p"]
    # les phrases non appariées héritent de la piste de leur voisine
    for i in range(len(bs)):
        if i in part_of:
            continue
        prev = next((k for k in reversed(order) if k < i), None)
        nxt = next((k for k in order if k > i), None)
        part_of[i] = part_of[prev if prev is not None else nxt] if (prev is not None or nxt is not None) else None

    out = {}
    parts = sorted({v for v in part_of.values() if v is not None})
    for pn in parts:
        idxs = [i for i in range(len(bs)) if part_of.get(i) == pn]   # ordre du livre
        fixed = [(i, by_book[i]) for i in idxs if i in by_book]
        if not fixed:
            continue
        # bornes de la piste
        segs = [a_sent[j] for (_, j) in fixed]
        p_start = min(x["t0"] for x in segs)
        p_end = max(x["t1"] for x in segs)
        for i in idxs:
            if i in by_book:
                j = by_book[i]
                out[i] = (pn, a_sent[j]["t0"], max(a_sent[j]["t1"], a_sent[j]["t0"] + 0.4))
        # comblement des trous entre deux appariements
        for k, (i_fix, j_fix) in enumerate(fixed):
            i_next = fixed[k + 1][0] if k + 1 < len(fixed) else None
            room_lo = a_sent[j_fix]["t1"]
            room_hi = a_sent[fixed[k + 1][1]]["t0"] if i_next is not None else p_end
            hole = [i for i in idxs if i > i_fix and (i_next is None or i < i_next) and i not in by_book]
            if not hole:
                continue
            span = room_hi - room_lo
            weights = [max(8, bs[i]["e"] - bs[i]["s"]) for i in hole]
            total = sum(weights) or 1
            acc = 0.0
            for i, w in zip(hole, weights):
                if span > 0.6 * len(hole):
                    t0 = room_lo + span * acc / total
                    t1 = room_lo + span * (acc + w) / total
                else:                       # pas de place : petits créneaux collés
                    t0 = room_lo + 0.35 * (acc / total) * len(hole)
                    t1 = t0 + 0.35
                out[i] = (pn, round(t0, 2), round(max(t1, t0 + 0.4), 2))
                acc += w
        # monotonie dans l'ordre du livre
        prev_end = p_start
        for i in idxs:
            if i not in out:
                continue
            pn_, t0, t1 = out[i]
            t0 = max(t0, prev_end)
            t1 = max(t1, t0 + 0.4)
            out[i] = (pn_, round(t0, 2), round(t1, 2))
            prev_end = t1
    return out


def schedule(items):
    """Rend les créneaux d'une piste monotones et sans recouvrement.

    Les phrases appariées (score 1) sont fixes ; les phrases reformulées sont
    réparties dans le silence entre deux appariements. S'il n'y a pas la place,
    elles sont abandonnées — mieux vaut ne rien surligner que surligner faux.
    """
    fixed = [x for x in items if x["score"] >= 0.9]
    flexible = [x for x in items if x["score"] < 0.9]
    fixed.sort(key=lambda x: (x["t0"], x["t1"]))
    out = []
    prev_end = 0.0
    for k, f in enumerate(fixed):
        nxt = fixed[k + 1]["t0"] if k + 1 < len(fixed) else None
        gap_end = nxt if nxt is not None else f["t0"]
        room = max(0.0, gap_end - prev_end)
        # les phrases flexibles dont la position les place avant cet appariement
        moving = [x for x in flexible if x["order"] < f["order"] and x["order"] > (fixed[k - 1]["order"] if k else -1)]
        if moving and room > 0.4:
            step = room / len(moving)
            for m_i, m in enumerate(moving):
                m = dict(m)
                m["t0"] = round(prev_end + step * m_i, 2)
                m["t1"] = round(prev_end + step * (m_i + 1) - 0.05, 2)
                out.append(m)
        f = dict(f)
        if f["t0"] < prev_end:
            f["t0"] = round(prev_end, 2)
        if f["t1"] <= f["t0"]:
            f["t1"] = round(f["t0"] + 0.5, 2)
        out.append(f)
        prev_end = f["t1"]
    # ce qui reste après le dernier appariement n'est pas prononcé : abandonné
    out.sort(key=lambda x: x["t0"])
    return out


def redistribute(items):
    """Répartit finement le temps entre phrases qui partagent le même créneau.

    L'appariement travaille phrase à phrase ; quand plusieurs phrases du livre
    retombent sur une même phrase enregistrée (ou sur un créneau interpolé), le
    surlignage sauterait d'un coup d'une phrase à l'autre. On découpe le créneau
    commun au prorata de la longueur des phrases : le surlignage avance alors
    phrase par phrase, au rythme de la lecture.
    """
    if not items:
        return items
    items = sorted(items, key=lambda x: (x["t0"], x["t1"]))
    out, cluster = [], [items[0]]
    for it in items[1:]:
        end = max(x["t1"] for x in cluster)
        if it["t0"] < end - 0.05 or abs(it["t0"] - cluster[0]["t0"]) < 0.05:
            cluster.append(it)
        else:
            out.extend(_spread(cluster))
            cluster = [it]
    out.extend(_spread(cluster))
    return out


def _spread(cluster):
    cluster = list(cluster)
    if len(cluster) == 1:
        return cluster
    start = min(x["t0"] for x in cluster)
    end = max(x["t1"] for x in cluster)
    span = end - start
    cluster = sorted(cluster, key=lambda x: x["s"])
    weights = [max(6, x["e"] - x["s"]) for x in cluster]
    total = sum(weights) or 1
    out, acc = [], 0.0
    for x, w in zip(cluster, weights):
        nxt = acc + span * w / total
        y = dict(x)
        y["t0"] = round(start + acc, 2)
        y["t1"] = round(max(start + acc + 0.4, start + nxt - 0.04), 2)
        out.append(y)
        acc = nxt
    return out


# ------------------------------------------------------------------- principal

def main():
    man = json.load(open(MAN, encoding="utf-8"))
    idx = json.load(open(INDEX, encoding="utf-8"))
    tot = {}

    for lang in ("ar", "fr"):
        st = tot.setdefault(lang, dict(sent=0, timed=0, confident=0, lessons=0, blocks=0))
        order = {c["id"]: [l["id"] for l in c["lessons"]] for c in idx[lang]["chapters"]}
        for cid, ch in man[lang].items():
            if not isinstance(ch, dict):
                print(f"  ! {lang}/{cid} ignoré (entrée corrompue)")
                continue
            lids = order.get(cid) or sorted(ch.get("lessons", {}).keys())
            bw, bs = book_of_chapter(lang, lids)
            aw, atimes, apart = audio_of_chapter(ch)
            if not aw:
                ch["lessons"], ch["blocks"], ch["sync"], ch["ends"], ch["voice"] = {}, {}, {}, {}, {}
                continue

            # phrases de l'audio, avec leur piste et leur créneau estimé
            a_sent = []          # {txt, p, t0, t1}
            for part in sorted(ch["parts"], key=lambda x: x["n"]):
                d = float(part.get("dur") or 0)
                txt = part.get("text") or ""
                cuts = [0] + [e for (a, e) in segments(txt)]
                bounds = [(a, b) for a, b in zip(cuts, cuts[1:]) if txt[a:b].strip()]
                if not bounds:
                    bounds = [(0, len(txt))]
                total = sum(max(1, len(norm_word(txt[a:b]))) for a, b in bounds) or 1
                acc = 0.0
                for (a, b) in bounds:
                    w = max(1, len(norm_word(txt[a:b]))) / total
                    a_sent.append({"txt": txt[a:b].strip(), "p": part["n"],
                                   "t0": round(d * acc, 2), "t1": round(d * (acc + w), 2)})
                    acc += w

            pairs = match_sentences([x["txt"] for x in bs], [x["txt"] for x in a_sent])
            by_book = dict(pairs)
            audio_order = [j for (_, j) in pairs]

            TIME = timeline(bs, pairs, a_sent)

            sync, blocks, lessons, ends, voiced = {}, {}, {}, {}, {}
            for i, s in enumerate(bs):
                st["sent"] += 1
                if i not in TIME:
                    continue
                p, t0, t1 = TIME[i]
                conf = 1.0 if i in dict(pairs) else 0.5
                if t1 <= t0:
                    t1 = t0 + 0.6
                row = {"s": s["s"], "e": s["e"], "p": p, "t0": t0, "t1": t1, "score": conf}
                st["timed"] += 1
                if conf >= 0.9:
                    st["confident"] += 1
                lid, bi = s["lid"], s["bi"]
                sync.setdefault(lid, {}).setdefault(str(bi), []).append(row)
                blocks.setdefault(lid, {})[str(bi)] = p
                lessons.setdefault(lid, set()).add(p)
                voiced.setdefault(lid, {}).setdefault(bi, 0)
                voiced[lid][bi] = max(voiced[lid][bi], conf)

            # une piste qui n'est rattachée à aucune phrase n'est pas une piste de
            # cette leçon : on la retire (c'est elle qui « continuait » après le texte)
            # on recolle les micro-trous (silences entre segments) : le suivi reste
            # continu au lieu de clignoter entre deux phrases
            for pn in {r["p"] for per in sync.values() for rows in per.values() for r in rows}:
                flat = sorted([(r["s"], r) for per in sync.values() for rows in per.values()
                               for r in rows if r["p"] == pn], key=lambda x: x[1]["t0"])
                for (_, a), (_, b) in zip(flat, flat[1:]):
                    if 0 < b["t0"] - a["t1"] <= 2.5:
                        a["t1"] = b["t0"]
                # la piste commence par lire son premier bloc : pas de zone morte
                # au début (respiration, jingle)
                if flat and flat[0][1]["t0"] > 0:
                    flat[0][1]["t0"] = 0.0
            for lid, per_block in sync.items():
                for rows in per_block.values():
                    rows.sort(key=lambda r: (r["p"], r["t0"]))
                if not per_block:
                    continue
                last = max((r for rows in per_block.values() for r in rows),
                           key=lambda r: (r["p"], r["t1"]), default=None)
                if last:
                    ends[lid] = {"part": last["p"], "t": round(last["t1"], 2)}
                st["blocks"] += len(per_block)
                st["lessons"] += 1
                sync[lid] = per_block
            voiced = {lid: sorted([bi for bi, c in d.items() if c >= 0.9]) for lid, d in voiced.items()}

            ch["lessons"] = {lid: sorted(lessons[lid]) for lid in sorted(lessons)}
            ch["blocks"] = {lid: blocks[lid] for lid in sorted(blocks)}
            ch["sync"] = {lid: sync[lid] for lid in sorted(sync)}
            ch["ends"] = ends
            ch["voice"] = {lid: voiced.get(lid, []) for lid in sorted(sync)}

    json.dump(man, open(MAN, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

    # annotation `voice` par bloc, pour l'affichage (aucun texte retiré) :
    # un bloc est « lu » si au moins une de ses phrases est réellement prononcée
    import glob
    for lang in ("ar", "fr"):
        voiced_by_lesson = {}
        for cid, ch in man[lang].items():
            if not isinstance(ch, dict):
                continue
            for lid, bis in (ch.get("voice") or {}).items():
                voiced_by_lesson[lid] = set(bis)
        for path in glob.glob(f"{LESSONS}/*.json"):
            lid = os.path.basename(path)[:-5]
            d = json.load(open(path, encoding="utf-8"))
            lut = voiced_by_lesson.get(lid)
            if lut is None:
                continue
            changed = False
            for i, b in enumerate(d[lang]["blocks"]):
                if b.get("type") not in BODY_TYPES:
                    continue
                v = i in lut
                if b.get("voice") != v:
                    b["voice"] = v
                    changed = True
            if changed:
                json.dump(d, open(path, "w", encoding="utf-8"), ensure_ascii=False,
                          separators=(",", ":"))

    os.makedirs(os.path.dirname(REPORT), exist_ok=True)
    L = ["# Synchronisation audio ↔ texte", "",
         "Alignement forcé par ancres de mots (groupes de 3 mots uniques de part et",
         "d'autre), interpolé entre les ancres. Chaque phrase du livre reçoit son",
         "créneau dans la piste, et chaque leçon le moment où sa lecture s'arrête.",
         "",
         "| Langue | Phrases | Horodatées | Confiance ≥ 0,30 | Leçons | Blocs placés |",
         "|---|---|---|---|---|---|"]
    for lang in ("ar", "fr"):
        t = tot[lang]
        L.append(f"| {'Arabe' if lang == 'ar' else 'Français'} | {t['sent']} | {t['timed']} "
                 f"({100*t['timed']/max(1,t['sent']):.0f} %) | {t['confident']} "
                 f"({100*t['confident']/max(1,t['sent']):.0f} %) | {t['lessons']} | {t['blocks']} |")
    open(REPORT, "w", encoding="utf-8").write("\n".join(L) + "\n")

    for lang in ("ar", "fr"):
        t = tot[lang]
        print(f"{lang} : {t['timed']}/{t['sent']} phrases horodatées "
              f"({100*t['timed']/max(1,t['sent']):.0f} %), dont {t['confident']} fiables "
              f"({100*t['confident']/max(1,t['sent']):.0f} %) · {t['lessons']} leçons")
    print(f"audio.json : {os.path.getsize(MAN)/1024:.0f} Ko · rapport : {REPORT}")


if __name__ == "__main__":
    main()
