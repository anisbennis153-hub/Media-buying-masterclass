#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Rassemble les encadrés « نصيحة خبير » et « أخطاء شائعة » du livre dans une
page dédiée, pour les deux langues.

Ces conseils et ces pièges sont dispersés dans les 32 chapitres, à l'intérieur des
leçons. Le lecteur veut pouvoir les retrouver à un seul endroit. Ce script ne
fabrique aucun contenu : il recopie les encadrés existants, avec leur chapitre,
leur leçon et l'ancre vers laquelle pointer.

Sortie : public/content/toolbox.json

  {
    "ar": { "expert": [{...}], "errors": [{...}] },
    "fr": { ... }
  }

Chaque entrée : { chapterId, chapterNo, chapterTitle, lessonId, lessonNo,
                  lessonTitle, blockIndex, title, text, items[], badge }
"""
import json, os, re, glob

PLAT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = f"{PLAT}/public/content/index.json"
LESSONS = f"{PLAT}/public/content/lessons"
OUT = f"{PLAT}/public/content/toolbox.json"

# « نصيحة خبير » / « Conseil d'expert » — les conseils de terrain
EXPERT = re.compile(r"نصيحة خبير|نصائح الخبراء|Conseil d[’']expert", re.I)
# « تحذير » / « Avertissement » / « أخطاء شائعة » — les pièges et erreurs
ERRORS = re.compile(r"تحذير|أخطاء شائعة|أخطاء المبتدئين|خطأ شائع|Avertissement|Erreurs? (?:fr[eé]quentes?|de d[eé]butants?)", re.I)

BODY_TYPES = ("bullet", "numbered", "p", "callout", "option", "scenario")

# le marqueur doit ouvrir l'encadré : on ne veut pas d'un « conseil d'expert »
# cité au milieu d'un paragraphe
LEAD_MAX = 90


def marked(text: str, rx) -> bool:
    return bool(rx.search((text or "")[:LEAD_MAX]))


SECTION_TITLE = re.compile(r"^\s*\d+\s*[\.\)]\s*\S")


def clean(text: str) -> str:
    """Débarrasse un encadré de son étiquette et des puces de liste."""
    t = (text or "").strip()
    t = re.sub(r"^\[[^\]]{0,60}\]\s*:?", "", t)
    t = re.sub(r"^[•\-\u2022\u00b7]+\s*", "", t)
    return re.sub(r"\s{2,}", " ", t).strip()


def split_items(text: str) -> list:
    """Découpe un bloc en puces quand il en contient plusieurs."""
    t = (text or "").strip()
    parts = [p.strip() for p in re.split(r"\s*[•\u2022]\s*", t) if p.strip()]
    if len(parts) <= 1:
        parts = [p.strip() for p in re.split(r"(?=\b\d+\.\s)", t) if p.strip()]
    return [clean(p) for p in parts if len(clean(p)) > 12]


def harvest(blocks):
    """Extrait les sections figées : conseil d'expert, erreurs / avertissements.

    Une section commence à un titre « نصيحة خبير », « أخطاء المبتدئين »,
    « Conseil d'expert », « Avertissement »… et s'arrête au titre de rubrique
    suivant. On recopie les blocs tels quels : aucun texte n'est inventé.
    """
    out = {"expert": [], "errors": []}
    i, n = 0, len(blocks)
    while i < n:
        b = blocks[i]
        t = b.get("text") or ""
        kind = None
        if b.get("type") in ("h3", "callout", "label") and len(t.strip()) >= 8:
            if marked(t, EXPERT):
                kind = "expert"
            elif marked(t, ERRORS):
                kind = "errors"
        if not kind:
            i += 1
            continue
        # collecte jusqu'au titre de rubrique suivant
        body = [t]
        j = i + 1
        while j < n and len(body) < 8:
            nb = blocks[j]
            nt = nb.get("text") or ""
            if nb.get("type") in ("h3", "label") and SECTION_TITLE.match(nt):
                break
            if nb.get("type") in ("h3", "label") and (marked(nt, EXPERT) or marked(nt, ERRORS)):
                break
            if nb.get("type") in BODY_TYPES and nt.strip():
                body.append(nt)
            j += 1
        # on écarte les queues de glossaire et les miettes d'extraction
        entered = []
        for y in body:
            x = clean(y)
            if len(x) < 25:
                continue
            if not re.search(r"[.!?؟…:؛]", x) and len(x.split()) < 8:
                continue
            entered.append(re.sub(r"\s*[•\u2022]\s*", " • ", x))
        if entered:
            out[kind].append({
                "block": i,
                "heading": clean(t)[:110],
                "paragraphs": entered[:6],
            })
        i = j if j > i else i + 1
    return out


def main():
    idx = json.load(open(INDEX, encoding="utf-8"))
    out = {}
    for lang in ("ar", "fr"):
        buckets = {"expert": [], "errors": []}
        for ch in idx[lang]["chapters"]:
            for les in ch["lessons"]:
                path = f"{LESSONS}/{les['id']}.json"
                if not os.path.exists(path):
                    continue
                blocks = json.load(open(path, encoding="utf-8"))[lang]["blocks"]
                found = harvest(blocks)
                for kind in ("expert", "errors"):
                    for e in found[kind]:
                        buckets[kind].append({
                            "chapterId": ch["id"],
                            "chapterNo": ch["number"],
                            "chapterTitle": ch["title"],
                            "lessonId": les["id"],
                            "lessonNo": les.get("number"),
                            "lessonTitle": les.get("title"),
                            "block": e["block"],
                            "heading": e["heading"] or (les.get("title") or ""),
                            "paragraphs": e["paragraphs"],
                        })
        # un même encadré revient parfois deux fois (doublon d'extraction)
        for k in ("expert", "errors"):
            seen, keep = set(), []
            for e in buckets[k]:
                key = (e["chapterId"], re.sub(r"\W+", "", " ".join(e["paragraphs"]))[:180])
                if key in seen:
                    continue
                seen.add(key)
                keep.append(e)
            buckets[k] = keep
        out[lang] = buckets
    json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    for lang in ("ar", "fr"):
        ex = len(out[lang]["expert"]); er = len(out[lang]["errors"])
        pe = sum(len(e["paragraphs"]) for e in out[lang]["expert"])
        pr = sum(len(e["paragraphs"]) for e in out[lang]["errors"])
        print(f"{lang} : {ex} conseils ({pe} paragraphes) · {er} avertissements/erreurs ({pr} paragraphes)")
    print(f"toolbox.json : {os.path.getsize(OUT)/1024:.0f} Ko")


if __name__ == "__main__":
    main()
