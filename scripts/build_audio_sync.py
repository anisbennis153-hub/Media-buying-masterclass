#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Alignement fin texte <-> audio, au niveau de la PHRASE.

Le manifeste `content/audio.json` disait seulement quel bloc du livre était lu
par quelle piste : trop grossier pour suivre une lecture (un bloc fait plusieurs
phrases, une piste en couvre plusieurs). Ce script ajoute un alignement par
phrase :

  - chaque piste est découpée en phrases, avec la durée de chacune estimée au
    prorata des caractères prononcés (les MP3 n'ont pas d'horodatage interne) ;
  - chaque phrase des leçons est rattachée à la phrase de la piste qui lui
    correspond ;

Résultat, pour chaque leçon, dans `lessons[lessonId]["sync"]` :
  { "<indexBloc>": [ {"s": début, "e": fin, "p": piste, "t0": s, "t1": s}, … ] }
où « s » et « e » sont des positions de caractères DANS le texte du bloc : le
lecteur peut donc surligner exactement la phrase prononcée, et la faire défiler.
"""
import json, os, re, unicodedata

PLAT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAN = f"{PLAT}/public/content/audio.json"
LESSONS = f"{PLAT}/public/content/lessons"

# ---------------------------------------------------------------- normalisation

def norm(s: str) -> str:
    s = s.lower()
    s = "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")
    s = (s.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا")
          .replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي"))
    s = re.sub(r"[^a-z0-9\u0600-\u06FF]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def grams(s: str, n: int = 5) -> set:
    s = norm(s).replace(" ", "")
    return {s[i:i + n] for i in range(len(s) - n + 1)}


def sim(a: str, b: str) -> float:
    ga = grams(a)
    if not ga:
        return 0.0
    return len(ga & grams(b)) / len(ga)


# ---------------------------------------------------------------- découpage

# fin de phrase : point, point d'interrogation, point d'exclamation, deux-points
# longs, point arabe (۔), ou les trois points de suspension. Les abréviations
# courantes et les nombres décimaux sont protégés.
ABBR = {"m", "mm", "dr", "st", "cf", "ex", "p", "pp", "vol", "no", "art", "al", "etc"}
# arabe : point de fin de phrase, point d'interrogation, point-virgule...
SPLIT_RE = re.compile(r"[.!?…؟۔۔︒。،؛]*[.!?…؟۔。][\s»\"')\]]*|[.!?…؟۔。]")


def sentences(text: str):
    """[(start, end, phrase)] — les bornes sont des index dans `text`."""
    out, start = [], 0
    for m in SPLIT_RE.finditer(text):
        end = m.end()
        chunk = text[start:end]
        if not chunk.strip():
            start = end
            continue
        # abréviation ou nombre décimal : on ne coupe pas
        before = text[max(0, m.start() - 6):m.start() + 1]
        word = re.sub(r"[^A-Za-zÀ-ÿ]", "", before).lower()
        if word in ABBR or re.search(r"\d[.,]$", before):
            continue
        out.append((start, end, chunk.strip()))
        start = end
    tail = text[start:]
    if tail.strip():
        out.append((start, len(text), tail.strip()))
    # une « phrase » de moins de 3 mots est recollée à la précédente
    merged = []
    for s in out:
        if merged and len(s[2].split()) < 3:
            p = merged[-1]
            merged[-1] = (p[0], s[1], text[p[0]:s[1]].strip())
        else:
            merged.append(s)
    return merged


def part_sentences(part):
    """Phrases d'une piste, avec leur créneau horaire estimé."""
    d = part["dur"]
    ss = sentences(part["text"])
    total = sum(max(1, len(norm(s[2]))) for s in ss) or 1
    out, acc = [], 0.0
    for (a, b, txt) in ss:
        w = max(1, len(norm(txt))) / total
        out.append({"txt": txt, "t0": round(d * acc, 2), "t1": round(d * (acc + w), 2)})
        acc += w
    return out


# ---------------------------------------------------------------- alignement

def align_lesson(blocks, parts):
    """Phrases des blocs -> phrases des pistes, dans l'ordre, sans retour arrière."""
    sync = {}
    for bi, block in enumerate(blocks):
        text = (block.get("text") or "").strip()
        if len(text) < 25:
            continue
        # seuls les blocs réellement prononcés sont alignés : les tableaux, fiches
        # et références ne font pas partie du livre audio
        if block.get("voice") is False:
            continue
        cand = []
        for (ps, part) in parts:
            for si, s in enumerate(ps):
                cand.append((part["n"], si, s))
        used = {p["n"]: 0 for _, p in parts}
        rows = []
        for (a, b, sent) in sentences(text):
            if len(sent.split()) < 3:
                continue
            best, best_i = 0.0, None
            for i, (pn, si, s) in enumerate(cand):
                if si < used.get(pn, 0):          # déjà passé dans cette piste
                    continue
                score = sim(sent, s["txt"])
                if score > best:
                    best, best_i = score, i
            if best_i is None or best < 0.28:
                continue
            pn, si, s = cand[best_i]
            used[pn] = si
            rows.append({"s": a, "e": b, "p": pn, "t0": s["t0"], "t1": s["t1"], "score": round(best, 2)})
        if rows:
            sync[str(bi)] = rows
    return sync


# ---------------------------------------------------------------- principal

def main():
    man = json.load(open(MAN, encoding="utf-8"))
    tot_parts = tot_sent = 0
    for lang in ("ar", "fr"):
        for cid, ch in man[lang].items():
            by_num = {p["n"]: p for p in ch["parts"]}
            psent = {p["n"]: part_sentences(p) for p in ch["parts"]}
            for lid, nums in ch["lessons"].items():
                path = f"{LESSONS}/{lid}.json"
                if not os.path.exists(path):
                    continue
                body = json.load(open(path, encoding="utf-8"))[lang]["blocks"]
                parts = [(psent[n], by_num[n]) for n in nums if n in by_num]
                if not parts:
                    continue
                # les pistes de la leçon = celles réellement citées par les phrases
                # alignées ; les autres ne font que déborder du voisinage
                align_rows = align_lesson(body, parts)
                linked = sorted({r["p"] for rows in align_rows.values() for r in rows})
                if linked and linked != nums:
                    ch["lessons"][lid] = linked
                nums = ch["lessons"][lid]
                entry = ch.setdefault("sync", {})
                entry[lid] = align_rows
                tot_sent += sum(len(v) for v in entry[lid].values())
                tot_parts += 1
    json.dump(man, open(MAN, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(f"leçons alignées : {tot_parts} · phrases horodatées : {tot_sent}")
    print(f"audio.json : {os.path.getsize(MAN)/1024:.0f} Ko")


if __name__ == "__main__":
    main()
