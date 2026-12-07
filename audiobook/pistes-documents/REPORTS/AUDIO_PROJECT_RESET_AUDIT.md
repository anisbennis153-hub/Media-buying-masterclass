# AUDIO_PROJECT_RESET_AUDIT

Inventaire complet établi **avant toute suppression ou déplacement**.
Date : 1er décembre 2026. Aucun fichier audio n'a été détruit.

## 1. Sources du livre (jamais touchées)

| Fichier | Rôle |
|---|---|
| `uploads/MEDIA_BUYING_MASTERCLASS_AR.pdf` (324 p) | source unique de l'édition arabe |
| `uploads/MEDIA_BUYING_MASTERCLASS_FR.pdf` (314 p) | source de l'édition française |
| `platform/public/content/lessons/MBM-Cxx-Lyy.json` | texte lu, FR et AR, bloc par bloc |

## 2. Fichiers audio trouvés (45 MP3, 22,1 Mo, 54 min 58 s)

### Édition arabe — arborescence déjà conforme

| Chapitre | Pistes | Durée | Dossier |
|---|---|---|---|
| AR CH01 | 4 | 6:09 | `MEDIA_BUYING_MASTERCLASS_AUDIO/AR/CH01/` |
| AR CH02 | 8 | 7:43 | `MEDIA_BUYING_MASTERCLASS_AUDIO/AR/CH02/` |

### Édition française

| Chapitre | Pistes | Durée | Dossier | Observation |
|---|---|---|---|---|
| FR CH01 | 10 | 13:05 | `MEDIA_BUYING_MASTERCLASS_AUDIO/FR/CH01/` | chapitre incomplet (16 pistes prévues) |
| FR CH02 | 13 | 15:48 | `MEDIA_BUYING_MASTERCLASS_AUDIO/FR/CH02/` | **complet** |
| FR CH02 | 10 | idem P001–P010 | **doublon de dossier** `FR/AUDIO_FILES/CH02/` | copies de travail, mêmes durées, à archiver |

### Doublons binaires
Recherche par empreinte MD5 sur les 45 fichiers : **aucun doublon exact**.
Le dossier `FR/AUDIO_FILES/CH02/` contient des copies **différentes** des mêmes
pistes (réencodées ou régénérées : 44 100 Hz comme les autres, mais octet pour octet
différentes). Elles ne sont pas utilisées ; elles seront archivées, pas supprimées.

## 3. Fichiers ZIP existants (27,7 Mo au total)

| Archive | Taille | Contenu | Destination |
|---|---|---|---|
| `MEDIA_BUYING_MASTERCLASS_AUDIO_CH01.zip` | 1,5 Mo | AR CH01 + rapports | archive |
| `MEDIA_BUYING_MASTERCLASS_AUDIO_CH01-CH02.zip` | 3,2 Mo | AR CH01+CH02 | archive |
| `MEDIA_BUYING_MASTERCLASS_AUDIO_FR_CH01_partiel.zip` | 6,0 Mo | FR CH01 (10 pistes) + textes | archive |
| `MEDIA_BUYING_MASTERCLASS_AUDIO_LIBRARY.zip` | 17 Mo | tout le disponible au 1/12 | archive |

Aucune de ces archives n'est la source de vérité : les MP3 directs le sont.

## 4. Textes associés (77 fichiers `.txt`)

| Emplacement | Contenu | Action |
|---|---|---|
| `MEDIA_BUYING_MASTERCLASS_AUDIO/{AR,FR}/CHxx/*.txt` | texte exact de chaque piste | **conservé à sa place** (norme) |
| `MEDIA_BUYING_MASTERCLASS_AUDIO/FR/CH01_A_VENIR/` | P011–P016 écrites, non enregistrées | conservé, renommé en `TRANSCRIPTS/FR/CH01/` |
| `TRANSCRIPTS/` (racine) | copie arabe historique `CH01_P00n.txt` | archivé |
| `FR/TRANSCRIPTS/CH02/` | copie française de travail | archivé |
| `FR/TRANSCRIPTS/CH01_SPOKEN/` | ancienne version | archivé |

## 5. Voix et réglages — état réel

| Langue | Voice ID | Où est l'information | Statut |
|---|---|---|---|
| AR | **`voice-00`** | consigné dans les rapports du projet | ⚠️ identifiant de session, **non re-testable** ; réutilisation possible seulement si le moteur l'expose encore |
| FR | **`voice-04`** | idem, choisi le 1/12/2026 après trois essais | ⚠️ même réserve |

**Réglages techniques mesurés sur les fichiers existants :**

| Langue | Bitrate | Fréquence | Canaux | Débit de lecture |
|---|---|---|---|---|
| AR | 32 kbps | 24 000 Hz | mono | ~14,5 car/s |
| FR | 64 kbps | 44 100 Hz | mono | ~15,0 car/s |

Les deux versions n'ont donc **pas** les mêmes réglages : l'arabe a été produit par
un moteur à 32 kbps / 24 kHz, le français à 64 kbps / 44,1 kHz. Aucun encodage
n'est disponible dans cet environnement (ni ffmpeg ni encodeur MP3) pour aligner
l'arabe sur 128–160 kbps / 44,1 kHz. **Je ne peux pas produire de l'arabe en 44,1 kHz**
tant que le moteur vocal ne le fait pas lui-même.

## 6. Rapports et tables existants

| Fichier | Contenu | Action |
|---|---|---|
| `MEDIA_BUYING_MASTERCLASS_AUDIO/AUDIO_CONTENT_MAPPING.xlsx` | 35 pistes mappées | remplacé par la version à 18 colonnes |
| `MAPPING/AUDIO_CONTENT_MAPPING.xlsx` | ancienne table arabe | archivé |
| `MAPPING/CONTENT_COVERAGE_REPORT.xlsx` | couverture | remplacé par `AUDIO_CONTENT_COVERAGE.xlsx` |
| `MAPPING/audio_manifest.json`, `ch01_rows.json`, `ch02_rows.json` | données sources | conservés |
| `PROJECT_STATE.md`, `QUALITY_REPORTS/AUDIO_QUALITY_REPORT.md` | état et QA | conservés, mis à jour |
| `PRONUNCIATION_GLOSSARY.md` | glossaire de prononciation | conservé |

## 7. État d'avancement réel

| Langue | Chapitre | Pistes | Statut |
|---|---|---|---|
| AR | CH01 | 4 | terminé |
| AR | CH02 | 8 | terminé, **mais 4 sections non enregistrées** (étapes pratiques, erreurs, conseil, synthèse) |
| FR | CH01 | 10 / 16 | incomplet : P008 à refaire (phrase sautée), P011–P016 à produire |
| FR | CH02 | 13 | terminé |
| AR/FR | CH03 → CH32 | 0 | non commencé |

## 8. Écarts entre le cahier des charges et la réalité du moteur vocal

1. **10 clips par chapitre** : tenable pour le français (13), tenable pour l'arabe
   (8). Les chapitres longs qui suivront (8 000 à 17 000 caractères) demanderont
   13 à 18 pistes ; je le signalerai à chaque fois.
2. **Bitrate 128–160 kbps / 44,1 kHz** : le moteur produit 32 kbps / 24 kHz en
   arabe. Non corrigeable sans encodeur.
3. **Preuve d'écoute** : impossible dans cet environnement. Les contrôles sont
   mécaniques (durée, taille, structure, correspondance texte/piste).
4. **Voix « approuvées »** : les identifiants `voice-00` et `voice-04` sont des
   références de session. Si un `generate_speech` avec `voice-00` échoue, je
   m'arrête et vous le dis — je ne substitue pas une voix.

---

## Suppression définitive de l'archive — 1er décembre 2026

**Décision de l'utilisateur**, en réponse à une demande de confirmation explicite
(choix « tout l'ancien », puis « oui, supprimer »).

### Ce qui a été supprimé (irréversible)

| Élément | Taille | Contenu |
|---|---|---|
| `ARCHIVE_OLD_AUDIO/` | 33 Mo | 10 anciens MP3 (copies de travail FR CH02), 4 anciens ZIP (dont l'ancien CH01 arabe à 4 pistes), 31 transcriptions, anciennes tables et rapports |
| `audiobook/FR/` | 5,7 Mo | ancienne arborescence du chapitre 1 français |
| `audiobook/fr/` | 28 Ko | composeurs (copies conservées dans `TOOLS/`) |
| `audiobook/TRANSCRIPTS/` | 52 Ko | transcriptions racine, noms non conformes |
| `audiobook/MAPPING/` | 48 Ko | anciennes tables (14 colonnes, obsolètes) |
| `audiobook/QUALITY_REPORTS/` | 12 Ko | ancien rapport qualité |
| 4 ZIP de la racine | 27,7 Mo | doublons de ceux de l'archive |

**Total libéré : 88 Mo → 23 Mo.**

### Ce qui a été conservé volontairement

- `TOOLS/CH01_compose.py` et `TOOLS/CH02_compose.py` — les composeurs
  (filtre de cellules collées, correctifs OCR) ont été extraits de `fr/` avant
  suppression, car ce sont des outils, pas de l'audio.
- `PRONUNCIATION_GLOSSAIRE`, `plan_ch01.json`, `build_plan*.py`, `mp3info.py`,
  `serve-test.mjs`, `LISEZ-MOI.txt`, `PROJECT_STATE.md` — inchangés.

### Vérification après suppression

- 47 pistes MP3, 57 min 31 s, 21,5 Mo : **toutes lisibles**, toutes accompagnées
  de leur `.txt` homonyme, aucun identifiant en double.
- Aucun ZIP, aucun dossier d'archive ne subsiste dans la bibliothèque active.

⚠️ **Conséquence assumée** : l'ancien enregistrement arabe du chapitre 1
(4 pistes, 6:09) n'existe plus. La version actuelle (10 pistes, 13:47) le
remplace définitivement. Aucune copie de sauvegarde ne subsiste.
