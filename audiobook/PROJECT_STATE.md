# État du projet

## Phase

Phase **audio** ; le site, `content/audio.json`, `sw.js` et les releases restent gelés.

## Avancement

| Langue | CH01 | CH02 | CH03 | CH04 | CH05 | CH06 | CH07 | CH08 | CH09 | CH10 | Total |
|---|---|---|---|---|---|---|---|---|---|---|---|
| AR | 12 | 13 | 10 | 10 | 10 | 11 | 10 | 10 | 10 | 10 | **106** |
| FR | 16 | 13 | 10 | 12 | 10 | 10 | 10 | 10 | 10 | 10 | **111** |

217 pistes · 261:58 · 75,5 Mo.

## Dernière action

**Audit intégral de la version française**, après celui de l'arabe. Les 111 transcripts ont été lus et
confrontés au texte de la plateforme : **aucun défaut de contenu, aucune correction nécessaire**.
Trois alertes ont été levées puis écartées après inspection (formulations différentes du livre, schémas
et tableaux hors périmètre).

Deux compléments arabes ont toutefois été produits dans la même foulée, l'audit français ayant révélé
par contraste deux manques côté arabe que le premier audit n'avait pas vus :

- `MBM-AR-CH01-P012` — objectifs d'apprentissage et les 4 erreurs fondamentales du chapitre 1.
- `MBM-AR-CH02-P013` — objectifs d'apprentissage du chapitre 2.

Rapports : `REPORTS/AUDIT_FR_COMPLET.md` et `REPORTS/AUDIT_AR_COMPLET.md`.

## Commandes

`STATUS` · `VERIFY` · `RETRY [Audio ID]` · `PAUSE`


## Intégration dans la plateforme — 2026-12-01

- MP3 copiés dans `platform/public/audio/{ar,fr}/CHnn/` (75,5 Mo) ;
  manifeste `platform/public/content/audio.json` (306 Ko) avec durées, textes et
  **alignement bloc du livre → piste** (609 blocs).
- Modes : aucun audio / section affichée / livre complet, fenêtre dédiée `/listen/:chapterId`
  avec surlignage du passage prononcé, vitesse 0,75–2×, ±15 s, minuterie, reprise de position,
  mini-lecteur persistant. Détails : `platform/AUDIO.md`.
- Build vérifié : `tsc` propre, `npm run build` = 101,4 Mo, 311 leçons, 0 erreur console
  (chromium headless, FR + AR + mobile). Ancien lecteur `speechSynthesis` conservé en repli.
