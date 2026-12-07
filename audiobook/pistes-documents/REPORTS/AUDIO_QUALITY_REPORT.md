# Rapport qualité audio — Media Buying Masterclass

Vérification indépendante du 1er décembre 2026, exécutée sur **l'intégralité de la bibliothèque** (et non sur le seul dernier lot).

## Contrôles automatiques — résultats

| Contrôle | Portée | Résultat |
|---|---|---|
| Fréquence et canaux conformes (AR 24 000 Hz / FR 44 100 Hz, mono) | 215 pistes | **0 écart** |
| Débit dans la tolérance (AR 32 kbps / FR 48 kbps) | 215 pistes | **0 écart** |
| Tags ID3 complets (TIT2, TALB, TPE1, TRCK, TDRC) | 215 pistes | **0 manquant** |
| Transcript présent aux deux emplacements | 215 pistes | **0 manquant** |
| Écrêtage (échantillon ≥ 32 760) | 215 pistes | **0 échantillon** |
| Silence en bord de piste (> 400 ms) | 215 pistes | **0 piste** |
| Trou de silence interne (> 2,5 s) | 215 pistes | **0 piste** |
| Niveau RMS anormalement bas | 215 pistes | **0 piste** |
| Doublons audio (similarité d'enveloppe > 0,995) | 23 005 paires | **0 doublon** |
| Répétition de contenu entre pistes d'un même chapitre (Jaccard 5-grammes) | 20 chapitres | **0 paire > 0,16** |
| Séquences P001…Pnn continues et `TRCK n/total` exact | 20 chapitres | **conformes** |

- Pistes : **215** · durée **258:39.0** · **74.7 Mo**
- RMS médian : AR 0,104 · FR 0,101 · pic maximal 0,801 (aucune saturation)

## Détail par chapitre

| Langue | Chapitre | Pistes | Durée | Min | Max |
|---|---|---|---|---|---|
| AR | CH01 | 11 | 14:39.6 | 52s | 105s |
| AR | CH02 | 12 | 12:42.6 | 44s | 79s |
| AR | CH03 | 10 | 11:17.3 | 44s | 98s |
| AR | CH04 | 10 | 11:49.8 | 48s | 109s |
| AR | CH05 | 10 | 12:30.3 | 36s | 111s |
| AR | CH06 | 11 | 13:43.8 | 59s | 98s |
| AR | CH07 | 10 | 12:01.2 | 63s | 93s |
| AR | CH08 | 10 | 11:16.6 | 58s | 75s |
| AR | CH09 | 10 | 10:20.7 | 54s | 75s |
| AR | CH10 | 10 | 10:32.9 | 55s | 73s |
| FR | CH01 | 16 | 20:19.4 | 19s | 107s |
| FR | CH02 | 13 | 15:54.6 | 43s | 104s |
| FR | CH03 | 10 | 12:32.5 | 41s | 100s |
| FR | CH04 | 12 | 12:05.8 | 44s | 81s |
| FR | CH05 | 10 | 13:14.0 | 61s | 104s |
| FR | CH06 | 10 | 14:18.1 | 66s | 96s |
| FR | CH07 | 10 | 13:08.9 | 58s | 96s |
| FR | CH08 | 10 | 11:16.9 | 60s | 74s |
| FR | CH09 | 10 | 10:45.3 | 56s | 101s |
| FR | CH10 | 10 | 14:08.8 | 67s | 96s |

## Corrections apportées lors de cette vérification

| Piste | Motif |
|---|---|
| MBM-AR-CH02-P009 à P012 | Sections 5, 6, 7 et résumé jamais enregistrées en arabe |
| MBM-AR-CH06-P011 | Section 5 (erreurs) et section 6 (conseil d'expert) absentes |
| MBM-AR-CH01-P011 | « Recommandation professionnelle » de la section 7 absente (Meta Ad Library) |

## Ce que ces contrôles ne peuvent pas établir

Aucun test automatisé ne juge la prononciation, la prosodie, l'enchaînement naturel entre pistes, ni la fidélité exacte du texte lu au texte écrit au-delà de la correspondance de fichiers. **Aucune écoute humaine n'a été effectuée** sur les 6 pistes produites ou corrigées aujourd'hui. L'audit de couverture textuelle, lui, a été mené par comparaison automatique source/transcripts : il atteste la présence des thèmes et des sections, pas la qualité de leur restitution orale.
