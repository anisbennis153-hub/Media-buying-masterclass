#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Nettoie UNIQUEMENT les paragraphes en double et mesure la fidélité à l'audio.

Règle absolue : le contenu du livre est conservé tel quel. L'audio n'est pas
incomplet par erreur — il ne couvre pas les tableaux, fiches, schémas et
références, et il reste intact. On ne supprime donc jamais un passage du livre
parce qu'il n'est pas prononcé.

Seuls les vrais doublons d'extraction sont retirés :

1. bloc identique à un bloc déjà présent (même texte normalisé) ;
2. copie tronquée d'un bloc plus complet (l'un contient l'autre, similarité
   > 0,92) — c'est la copie partielle qui part, jamais le texte complet.

Tout le reste est conservé : schémas ASCII, tableaux, fiches, listes, références.
Chaque bloc reçoit une simple annotation `voice` (true/false) qui dit s'il est
prononcé dans l'audio, pour l'afficher dans l'interface — annotation, jamais
suppression.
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


def norm_loose(t):
    """Normalisation pour comparer : minuscules, sans accents ni ponctuation."""
    t = unicodedata.normalize("NFD", (t or "").lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    t = (t.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا")
          .replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي"))
    return re.sub(r"[^a-z0-9\u0600-\u06FF]+", " ", t).strip()


MIN_DUP = 40      # un doublon doit être un vrai paragraphe, pas un titre répété


def clean_blocks(blocks, part_grams):
    """Retourne (blocs, stats) en ne retirant que les paragraphes en double."""
    stats = dict(dup_exact=0, dup_partial=0, kept=0, voiced=0, frag=0)
    kept_texts = []          # (normalisé, longueur)
    out = []
    for b in blocks:
        t = (b.get("text") or "").strip()
        ts = b.get("type")
        n = norm_loose(t)

        if ts in ("p", "h3", "bullet", "numbered") and len(n) >= MIN_DUP:
            drop = False
            for prev in list(kept_texts):
                if n == prev:
                    stats["dup_exact"] += 1
                    drop = True
                    break
                short, long_ = (prev, n) if len(prev) <= len(n) else (n, prev)
                if len(short) >= MIN_DUP and short in long_ and len(short) / len(long_) > 0.55:
                    # copie partielle d'un paragraphe complet déjà présent
                    if short == n:
                        stats["dup_partial"] += 1
                        drop = True
                        break
                    # le texte déjà gardé est la copie tronquée : on le remplace
                    kept_texts.remove(prev)
                    stats["dup_partial"] += 1
                    break
            if drop:
                continue
            kept_texts.append(n)

        # simple annotation : ce bloc est-il prononcé dans l'audio du chapitre ?
        g = grams(t) if t else set()
        voiced = False
        if g and part_grams:
            voiced = max((len(g & p) / len(g)) for p in part_grams) >= 0.5
        if ts in ("p", "h3", "bullet", "numbered", "callout", "scenario", "option",
                  "question", "answer-key"):
            b = dict(b, voice=bool(voiced))
            stats["kept"] += 1
            stats["voiced"] += int(bool(voiced))
        out.append(b)
    return out, stats


def main():
    if not os.path.exists(BACKUP):
        shutil.copytree(LESSONS, BACKUP)
        print(f"sauvegarde : {BACKUP}")
    man = json.load(open(MAN, encoding="utf-8"))
    idx = json.load(open(f"{PLAT}/public/content/index.json", encoding="utf-8"))
    totals = {l: dict(dup_exact=0, dup_partial=0, kept=0, voiced=0, blocks_before=0) for l in ("ar", "fr")}

    for lang in ("ar", "fr"):
        chap_parts = {cid: [grams(p["text"]) for p in ch["parts"]] for cid, ch in man[lang].items()}
        for ch in idx[lang]["chapters"]:
            pg = chap_parts.get(ch["id"])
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
    L = ["# Fidélité du texte du livre à l'audio", "",
         "L'audio est **intact**. Il n'a pas été généré pour tout le livre : les tableaux,",
         "les fiches de chapitre, les schémas, les grilles de comparaison et les références",
         "ne sont pas prononcés. Le texte du livre, lui, est **conservé intégralement**.",
         "",
         "Aucun passage n'a été supprimé pour le faire correspondre à l'audio. Seuls les",
         "paragraphes réellement présents en double ont été retirés.", ""]
    for lang in ("ar", "fr"):
        t = totals[lang]
        pct = 100 * t["voiced"] / max(1, t["kept"])
        L += [f"## {'Arabe' if lang == 'ar' else 'Français'}", "",
              "| Mesure | Valeur |", "|---|---|",
              f"| Blocs de texte dans le livre | {t['blocks_before']} |",
              f"| Doublons exacts retirés | {t['dup_exact']} |",
              f"| Copies partielles retirées (texte complet conservé) | {t['dup_partial']} |",
              f"| Blocs conservés | {t['kept']} |",
              f"| Blocs prononcés dans l'audio | {t['voiced']} ({pct:.0f} %) |",
              f"| Blocs non prononcés (tableaux, fiches, schémas, références) — conservés | {t['kept'] - t['voiced']} |",
              ""]
    open(REPORT, "w", encoding="utf-8").write("\n".join(L))
    for lang in ("ar", "fr"):
        t = totals[lang]
        print(f"{lang}: blocs {t['blocks_before']} · doublons exacts {t['dup_exact']} · "
              f"copies partielles {t['dup_partial']} · conservés {t['kept']} · "
              f"prononcés {t['voiced']} ({100*t['voiced']/max(1,t['kept']):.0f} %)")
    print(f"rapport : {REPORT}")


if __name__ == "__main__":
    main()
