#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Prépare l'audio pour la plateforme : copie des MP3, calcul des durées,
   alignement texte du livre -> piste audio, et écriture de content/audio.json."""
import os, json, glob, re, shutil, unicodedata
import soundfile as sf

PLAT = "/home/user/platform"
SRC = "/home/user/audiobook/MEDIA_BUYING_MASTERCLASS_AUDIO"
OUT = f"{PLAT}/public/audio"
MAN = f"{PLAT}/public/content/audio.json"

def norm(s):
    s = s.lower()
    s = "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")
    s = s.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ى", "ي").replace("ة", "ه")
    s = re.sub(r"[^a-z0-9\u0600-\u06FF]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()

def grams(s, n=5):
    s = norm(s).replace(" ", "")
    return {s[i:i+n] for i in range(len(s)-n+1)}

index = json.load(open(f"{PLAT}/public/content/index.json"))
manifest = {}
os.makedirs(OUT, exist_ok=True)

stats = []
for lang in ("ar", "fr"):
    manifest[lang] = {}
    langdir = "AR" if lang == "ar" else "FR"
    chapters = index[lang]["chapters"]
    for ch in chapters:
        cid = ch["id"]                      # MBM-C10
        num = cid.replace("MBM-C", "CH")    # CH10
        files = sorted(glob.glob(f"{SRC}/{langdir}/{num}/MBM-*.mp3"))
        if not files:
            continue
        # --- copie + durées ---
        dst_dir = f"{OUT}/{lang}/{num}"
        os.makedirs(dst_dir, exist_ok=True)
        parts = []
        for i, f in enumerate(files, 1):
            aid = os.path.basename(f)[:-4]
            shutil.copy2(f, f"{dst_dir}/{aid}.mp3")
            info = sf.info(f)
            txt = open(f"{SRC}/TRANSCRIPTS/{langdir}/{num}/{aid}.txt", encoding="utf-8").read().strip()
            parts.append(dict(n=i, id=aid, file=f"audio/{lang}/{num}/{aid}.mp3",
                              dur=round(info.frames/info.samplerate, 2), text=txt))
        # --- alignement bloc -> piste ---
        pg = [grams(p["text"]) for p in parts]
        blocks_map = {}   # lessonId -> {blockIndex: partNumber}
        lesson_parts = {} # lessonId -> [partNumbers]
        for les in ch["lessons"]:
            lid = les["id"]
            path = f"{PLAT}/public/content/lessons/{lid}.json"
            if not os.path.exists(path):
                continue
            body = json.load(open(path))[lang]["blocks"]
            bm, lp = {}, []
            for bi, b in enumerate(body):
                t = (b.get("text") or "").strip()
                if len(t) < 80:
                    continue
                g = grams(t)
                if not g:
                    continue
                scores = [(len(g & pg[k]) / len(g), k + 1) for k in range(len(parts))]
                best, pn = max(scores)
                if best >= 0.45:
                    bm[str(bi)] = pn
                    if pn not in lp:
                        lp.append(pn)
            if bm:
                blocks_map[lid] = bm
                lesson_parts[lid] = sorted(lp)
        manifest[lang][cid] = dict(
            chapter=cid, num=num, title=ch["title"], parts=parts,
            lessons=lesson_parts, blocks=blocks_map,
        )
        stats.append((lang, num, len(parts), len(lesson_parts), sum(len(v) for v in blocks_map.values())))

json.dump(manifest, open(MAN, "w"), ensure_ascii=False, separators=(",", ":"))
size = os.path.getsize(MAN)/1024
print(f"{'LANG':<5}{'CH':<6}{'pistes':>7}{'leçons alignées':>16}{'blocs alignés':>14}")
for s in stats:
    print(f"{s[0]:<5}{s[1]:<6}{s[2]:>7}{s[3]:>16}{s[4]:>14}")
tot = sum(os.path.getsize(f) for f in glob.glob(f"{OUT}/*/*/*.mp3"))
print(f"\naudio.json : {size:.0f} Ko · MP3 copiés : {tot/1048576:.1f} Mo")
