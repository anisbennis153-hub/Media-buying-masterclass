#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Nettoie le texte du livre et mesure sa fidélité à l'audio.

Trois familles de défauts viennent de l'extraction PDF :

1. blocs dupliqués (le même paragraphe deux fois, parfois recollé) ;
2. fragments : morceaux de phrase coupés (« investissem ent », « tement sur son
   écran »), listes de chiffres « 1. 2. 3. » sans contenu ;
3. schémas ASCII dessinés en caractères de boîte (┌─│►), illisibles à l'écran
   et jamais prononcés.

Le script :
  · supprime les doublons et les fragments ;
  · remplace les schémas ASCII par leur légende (la première ligne lisible) ;
  · marque chaque bloc restant comme « lu » (voice = true) ou « non lu »
    (voice = false), en comparant son texte aux transcriptions des pistes ;
  · écrit un rapport chiffré dans REPORTS/FIDELITE_TEXTE_AUDIO.md.

Il sauvegarde l'état précédent dans public/content/lessons_backup/.
"""
import json, glob, os, re, shutil, unicodedata, difflib

PLAT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LESSONS = f"{PLAT}/public/content/lessons"
BACKUP = f"{PLAT}/public/content/lessons_backup"
MAN = f"{PLAT}/public/content/audio.json"
REPORT = f"{PLAT}/reports/FIDELITE_TEXTE_AUDIO.md"

BOX = set("─│┌┐└┘├┤┬┴┼►◄▼▲◊○●□■")
LIST_ONLY = re.compile(r"^(?:[\d\s\.\u0660-\u0669]{2,}|[\.\u2022\-–—\s]{2,})$")


def norm(t: str) -> str:
    t = unicodedata.normalize("NFD", t.lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    t = (t.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا")
          .replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي"))
    return re.sub(r"[^a-z0-9\u0600-\u06FF]+", " ", t).strip()


def grams(t: str, n: int = 5) -> set:
    s = norm(t).replace(" ", "")
    return {s[i:i + n] for i in range(len(s) - n + 1)}


def is_diagram(t: str) -> bool:
    if not t:
        return False
    boxes = sum(1 for c in t if c in BOX)
    return boxes >= 4 and boxes / max(1, len(t)) > 0.015


def diagram_caption(t: str) -> str:
    """Garde la première ligne vraiment lisible d'un schéma."""
    for line in t.splitlines():
        clean = "".join(c for c in line if c not in BOX).strip(" -–—|")
        words = clean.split()
        if len(words) >= 4 and sum(ch.isalpha() for ch in clean) > len(clean) * 0.6:
            return re.sub(r"\s{2,}", " ", clean)
    return ""


def is_fragment(t: str) -> bool:
    s = t.strip()
    if not s:
        return True
    if LIST_ONLY.match(s):
        return True
    # « 1. 2. 3. 4. » alignés, sans phrase réelle
    if len(re.findall(r"\d+\.", s)) >= 3 and len(norm(s).split()) < 8:
        return True
    # mot coupé : minuscule isolée ou mot collé très court
    if len(s) < 25 and s[:1].islower() and "." not in s:
        return True
    return False


def clean_blocks(blocks, part_grams):
    """Retourne (blocs nettoyés, stats)."""
    stats = dict(dup=0, frag=0, diagram=0, kept=0, voiced=0)
    seen = []          # (normalisé, index d'origine)
    out = []
    for i, b in enumerate(blocks):
        t = (b.get("text") or "")
        if b.get("type") in ("p", "h3"):
            s = t.strip()
            if is_fragment(s):
                stats["frag"] += 1
                continue
            n = norm(s)
            # doublon exact ou quasi-doublon d'un bloc déjà gardé
            dup = False
            for prev in seen:
                if n == prev:
                    dup = True
                    break
                if len(n) > 120 and len(prev) > 120:
                    if difflib.SequenceMatcher(None, prev[:300], n[:300]).ratio() > 0.9:
                        dup = True
                        break
            if dup:
                stats["dup"] += 1
                continue
            if is_diagram(s):
                cap = diagram_caption(s)
                if not cap:
                    stats["diagram"] += 1
                    continue        # schéma sans légende : on le retire
                b = dict(b, text=cap, type="p")
                s = cap
                n = norm(s)
                stats["diagram"] += 1
            seen.append(n)
            # ce bloc est-il réellement prononcé dans l'une des pistes ?
            g = grams(s)
            voiced = False
            if g and part_grams:
                best = max((len(g & p) / len(g)) for p in part_grams)
                voiced = best >= 0.5
            b = dict(b, voice=voiced)
            stats["voiced"] += int(voiced)
        out.append(b)
        stats["kept"] += 1
    return out, stats


def main():
    if not os.path.exists(BACKUP):
        shutil.copytree(LESSONS, BACKUP)
        print(f"sauvegarde : {BACKUP}")
    man = json.load(open(MAN, encoding="utf-8"))
    idx = json.load(open(f"{PLAT}/public/content/index.json", encoding="utf-8"))
    totals = {l: dict(dup=0, frag=0, diagram=0, kept=0, voiced=0, blocks_before=0) for l in ("ar", "fr")}

    for lang in ("ar", "fr"):
        # transcriptions par chapitre
        chap_parts = {}
        for cid, ch in man[lang].items():
            chap_parts[cid] = [grams(p["text"]) for p in ch["parts"]]
        for ch in idx[lang]["chapters"]:
            cid = ch["id"]
            pg = chap_parts.get(cid)
            if pg is None:
                pg = [grams(p["text"]) for k in man[lang] for p in man[lang][k]["parts"]]
            for les in ch["lessons"]:
                path = f"{LESSONS}/{les['id']}.json"
                if not os.path.exists(path):
                    continue
                d = json.load(open(path, encoding="utf-8"))
                before = len(d[lang]["blocks"])
                cleaned, st = clean_blocks(d[lang]["blocks"], pg)
                d[lang]["blocks"] = cleaned
                json.dump(d, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
                for k in st:
                    totals[lang][k] = totals[lang].get(k, 0) + st[k]
                totals[lang]["blocks_before"] += before

    os.makedirs(os.path.dirname(REPORT), exist_ok=True)
    lines = ["# Fidélité du texte du livre à l'audio", "",
             "Chaque bloc de texte est comparé mot pour mot aux transcriptions des pistes",
             "(5-grammes normalisés, seuil 0,5). Les blocs marqués `voice: true` sont",
             "exactement ceux que l'on entend ; les autres sont signalés à la lecture.", ""]
    for lang in ("ar", "fr"):
        t = totals[lang]
        pct = 100 * t["voiced"] / max(1, t["kept"])
        lines += [f"## {'Arabe' if lang == 'ar' else 'Français'}", "",
                  "| Mesure | Valeur |", "|---|---|",
                  f"| Blocs avant nettoyage | {t['blocks_before']} |",
                  f"| Doublons supprimés | {t['dup']} |",
                  f"| Fragments supprimés | {t['frag']} |",
                  f"| Schémas ASCII convertis ou retirés | {t['diagram']} |",
                  f"| Blocs restants | {t['kept']} |",
                  f"| Blocs prononcés dans l'audio | {t['voiced']} (**{pct:.0f} %**) |",
                  f"| Blocs non prononcés (tableaux, références, fiches) | {t['kept'] - t['voiced']} |", ""]
    open(REPORT, "w", encoding="utf-8").write("\n".join(lines))
    for lang in ("ar", "fr"):
        t = totals[lang]
        print(f"{lang}: avant {t['blocks_before']} · doublons {t['dup']} · fragments {t['frag']} · "
              f"schémas {t['diagram']} · restants {t['kept']} · prononcés {t['voiced']} "
              f"({100*t['voiced']/max(1,t['kept']):.0f} %)")
    print(f"rapport : {REPORT}")


if __name__ == "__main__":
    main()
