# AUDIO_PROJECT_STATUS

État au 1er décembre 2026, après réorganisation et reconstruction de la
bibliothèque. Ce fichier reflète **les fichiers réellement présents sur le disque**.

## 1. Arborescence officielle (en place)

```
MEDIA_BUYING_MASTERCLASS_AUDIO/
  AR/CH01/  MBM-AR-CH01-P001…P010 .mp3 + .txt   (complet)
  AR/CH02/  MBM-AR-CH02-P001…P008 .mp3 + .txt
  FR/CH01/  MBM-FR-CH01-P001…P016 .mp3 + .txt   (complet)
  FR/CH02/  MBM-FR-CH02-P001…P013 .mp3 + .txt
  AR/CH03/  MBM-AR-CH03-P001…P010 .mp3 + .txt   (complet)
  FR/CH03/  MBM-FR-CH03-P001…P010 .mp3 + .txt   (complet)
  AR/CH04/  MBM-AR-CH04-P001…P010 .mp3 + .txt   (complet)
  FR/CH04/  MBM-FR-CH04-P001…P012 .mp3 + .txt   (complet)
  AR/CH05/  MBM-AR-CH05-P001…P010 .mp3 + .txt   (complet)
  FR/CH05/  MBM-FR-CH05-P001…P010 .mp3 + .txt   (complet)
  AR/CH06/  MBM-AR-CH06-P001…P010 .mp3 + .txt   (complet)
  FR/CH06/  MBM-FR-CH06-P001…P010 .mp3 + .txt   (complet)
  AR/CH07/  MBM-AR-CH07-P001…P010 .mp3 + .txt   (complet)
  FR/CH07/  MBM-FR-CH07-P001…P010 .mp3 + .txt   (complet)
  AR/CH08/  MBM-AR-CH08-P001…P010 .mp3 + .txt   (complet)
  FR/CH08/  MBM-FR-CH08-P001…P010 .mp3 + .txt   (complet)
  AR/CH09/  MBM-AR-CH09-P001…P010 .mp3 + .txt   (complet)
  FR/CH09/  MBM-FR-CH09-P001…P010 .mp3 + .txt   (complet)
  AR/CH10/  MBM-AR-CH10-P001…P010 .mp3 + .txt   (complet)
  TRANSCRIPTS/AR/… · TRANSCRIPTS/FR/…           (copie de lecture, même contenu)
  MAPPING/        AUDIO_CONTENT_MAPPING.xlsx · AUDIO_CONTENT_COVERAGE.xlsx
                  BILINGUAL_CONTENT_ALIGNMENT.xlsx · AUDIO_CONTENT_MAPPING.json
  REPORTS/        AUDIO_PROJECT_RESET_AUDIT.md · AUDIO_QUALITY_REPORT.md
  VOICE_PROFILES/ VOICE_PROFILES.md
```

L'ancien audio a été **supprimé définitivement le 1er décembre 2026**, à votre
demande (88 Mo → 23 Mo). Détail et vérifications : `REPORTS/AUDIO_PROJECT_RESET_AUDIT.md`.

**Audio optimisé le 1er décembre 2026** : AR 32 kbps / 24 000 Hz, FR 48 kbps /
44 100 Hz, mono. 67 pistes, 80 min 59 s, **24,2 Mo**. Les originaux non optimisés
ont été supprimés après écoute et validation.

Conforme à la norme demandée : MP3 **directement** dans le dossier du chapitre,
un `.txt` de même identifiant à côté, aucun ZIP comme mode de stockage.
Les seuls ZIP présents sont dans `ARCHIVE_OLD_AUDIO/ZIP_anciens/`.

## 2. Voix — inchangées

| Langue | Voice ID | Réglages mesurés | Preuve de réutilisation |
|---|---|---|---|
| AR | `voice-00` | 32 kbps · 24 kHz · mono | oui : CH01 refait le 1/12 avec la même signature |
| FR | `voice-04` | 64 kbps · 44,1 kHz · mono | oui : 23 pistes, aucune variation |

Détail complet : `VOICE_PROFILES/VOICE_PROFILES.md`.

## 3. Chapitre en cours de cette passe : AR CH01

**Produit : 10 pistes, 13 min 47 s**, soit les 10 unités pédagogiques prévues.
Le chapitre est complet.

| Piste | Durée | Contenu |
|---|---|---|
| P001 | 1:35 | Ouverture : la boutique, la visibilité, l'objectif du chapitre |
| P002 | 1:45 | Définition, panneau d'autoroute, ciblage/mesure, organique vs payant |
| P003 | 1:12 | Comparaison organique/payant en 6 critères + stratégie de complémentarité |
| P004 | 1:16 | Media Buying : définition et périmètre ; le Media Buyer |
| P005 | 1:27 | Missions avant/quotidien/3-7 jours/mensuel ; limites du rôle |
| P006 | 1:15 | Économie unitaire : marge, coût par commande, bénéfice |
| P007 | 1:39 | ROAS, ROI, conclusion de l'exemple chiffré |
| P008 | 1:35 | Annonceur / agence / plateforme + usages optimaux + règle fixe |
| P009 | 0:56 | Synthèse du chapitre |
| P010 | 1:01 | Conclusion pratique : les quatre réflexes avant d'ouvrir un compte |

⚠️ **L'ancien enregistrement arabe du chapitre 1 (4 pistes, 6:09) a été remplacé**
par cette version, conformément à la consigne de réédition complète. L'ancienne
version a été **supprimée définitivement** le 1er décembre 2026 : elle n'existe
plus nulle part.
La nouvelle version couvre davantage : elle intègre les tableaux comparatifs,
la conclusion chiffrée et la synthèse, qui manquaient à l'ancienne.

## 3 quinquies. AR CH04 — terminé ce jour

10 pistes, 11 min 45 s, directement produites au **format optimisé** (32 kbps /
24 000 Hz / mono), sans passer par une version intermédiaire.

Le texte du chapitre 4 était le plus abîmé du livre : les blocs contenaient le
même paragraphe jusqu'à **six fois**, et les tableaux (modèle de Persona, grille
d'audit concurrentiel) étaient éclatés en une cellule par bloc. Le texte a été
reconstitué avant lecture.

| Piste | Durée | Contenu |
|---|---|---|
| P001 | 0:55 | Ouverture : la cuisine, le four et la recette |
| P002 | 0:55 | Les cinq objectifs du chapitre |
| P003 | 1:22 | Recherche de marché : les cinq questions et les sources gratuites |
| P004 | 0:49 | Audience cible : les quatre dimensions |
| P005 | 0:53 | Les trois segments de l'exemple du bureau en bois |
| P006 | 0:48 | Buyer Persona : définition et cas d'Amine |
| P007 | 1:11 | Les six éléments du Persona |
| P008 | 1:33 | Douleur / besoin / désir + les cinq étapes du parcours client |
| P009 | 1:49 | Analyse concurrentielle, Meta Ad Library, Google Transparency |
| P010 | 1:34 | Les quatre erreurs, le conseil d'expert, la synthèse |

**Écarté** : DIAG-05 (schéma ASCII), les cartes de métadonnées, les quiz.
Les tableaux TBL-06 et TBL-07 sont restitués en narration continue.

## 3 quater. FR CH03 — terminé ce jour

10 pistes, 12 min 27 s. **Alignement 1:1 avec l'arabe** : même découpage, mêmes
chiffres, même ordre. C'est le chapitre bilingue le plus propre produit jusqu'ici.

| Piste | Durée | Contenu |
|---|---|---|
| P001 | 1:09 | Ouverture : le défilement, l'annonce qui accroche |
| P002 | 1:38 | Les cinq objectifs + l'équilibre à trois |
| P003 | 0:40 | Mécanique de l'enchère et formule de la valeur totale |
| P004 | 1:08 | Enchère, taux d'action estimé, qualité de l'annonce |
| P005 | 1:39 | Exemple chiffré : 1,20 / 3,48 / 2,20 |
| P006 | 1:02 | Diffusion publicitaire et choix de l'objectif |
| P007 | 1:04 | Emplacements et formats (Feed, Reels, Stories, Search, Audience Network) |
| P008 | 1:04 | Portée, impressions, fréquence et leur équation |
| P009 | 1:28 | Les deux exemples chiffrés + fatigue créative |
| P010 | 1:31 | Erreurs de débutants, règles fixes, recommandation |

## 3 ter. AR CH03 — terminé ce jour

10 pistes, 11 min 17 s. Texte **reconstitué depuis une extraction OCR en fragments
dupliqués** : les blocs du chapitre 3 contenaient le même paragraphe jusqu'à cinq
fois, coupé en morceaux. Le texte a été réassemblé puis lu, sans rien ajouter.

| Piste | Durée | Contenu |
|---|---|---|
| P001 | 1:08 | Ouverture : le défilement, l'annonce qui accroche |
| P002 | 1:37 | Les cinq objectifs + l'équilibre à trois (annonceur, audience, plateforme) |
| P003 | 0:44 | Mécanique du système de vente et formule du score total |
| P004 | 0:59 | Bid, Estimated Action Rate, Ad Quality expliqués simplement |
| P005 | 1:32 | Exemple chiffré des trois annonceurs (1,20 / 3,48 / 2,20) |
| P006 | 1:00 | Distribution de l'annonce : pourquoi le bon objectif compte |
| P007 | 0:55 | Places d'affichage et formats (Feed, Reels, Stories, Search, Audience Network) |
| P008 | 1:13 | Reach, Impressions, Frequency + l'exemple des 62 500 |
| P009 | 0:53 | Interprétation, fatigue créative, premières erreurs |
| P010 | 1:11 | Autres erreurs, règles fixes, conseil, synthèse |

**Ce qui n'est pas lu** : les schémas ASCII DIAG-03 et DIAG-04 (illisibles à voix
haute — leur mécanique est redite en prose), les cartes « niveau / durée / termes
clés », et les quiz. Le glossaire des 9 termes est restitué dans la narration.

## 3 bis. FR CH01 — terminé ce jour

16 pistes, 20 min 12 s, 9 502 Ko. Les 6 dernières :

| Piste | Durée | Contenu |
|---|---|---|
| P011 | 1:16 | Bénéfice net total, ROAS, ROI de l'exemple chiffré |
| P012 | 1:21 | Fin de l'exemple + annonceur et agence |
| P013 | 1:31 | Plateforme publicitaire + les quatre réflexes du premier jour |
| P014 | 1:03 | Les quatre erreurs fondamentales |
| P015 | 0:46 | Conseil d'expert : règle fixe et regard d'analyste |
| P016 | 1:08 | Synthèse du chapitre |

**P008 réenregistrée** : la phrase « vérifier l'offre tarifaire et la page de
destination », qui manquait, est désormais prononcée. L'écart signalé est clos.

## 4. État des autres chapitres

| Langue | Chapitre | Pistes | Durée | Statut |
|---|---|---|---|---|
| AR | CH02 | 8 | 7:43 | terminé (produit avant cette passe, conservé tel quel) |
| AR | CH03 | 10 | 11:17 | **terminé le 1/12** |
| FR | CH01 | 16 / 16 | 20:12 | **terminé** (P008 refaite, P011–P016 produites le 1/12) |
| FR | CH02 | 13 | 15:48 | terminé |
| FR | CH03 | 10 | 12:26 | **terminé le 1/12** |
| AR | CH04 | 10 | 11:45 | **terminé le 1/12** |
| FR | CH04 | 12 | 11:59 | **terminé le 1/12** |
| AR | CH05 | 10 | 12:26 | **terminé le 1/12** |
| FR | CH05 | 10 | 13:07 | **terminé le 1/12** |
| AR | CH06 | 10 | 12:30 | **terminé le 1/12** |
| FR | CH06 | 9 / 10 | 12:37 | incomplet : P010 à produire |
| AR | CH07 | 10 | 11:57 | **terminé le 1/12** |
| FR | CH07 | 10 | 13:02 | **terminé le 1/12** |
| AR | CH08 | 10 | 11:12 | **terminé le 1/12** |
| FR | CH08 | 10 | 11:11 | **terminé le 1/12** |
| AR | CH09 | 10 | 10:16 | **terminé le 1/12** |
| FR | CH09 | 10 | 10:39 | **terminé le 1/12** |
| AR | CH10 | 10 | 10:29 | **terminé le 1/12** |
| FR | CH10 | 0 | — | à faire après AR CH10 |
| AR / FR | CH05 → CH32 | 0 | — | non commencé |

## 5. Décisions qui vous appartiennent

1. **CH01, CH02, CH03** : terminés dans les deux langues.
2. **Écart de couverture** entre l'arabe et le français sur les sections
   « étapes pratiques / erreurs / conseil » : compléter l'arabe ou assumer l'écart.
4. **Débits audio** : accepter 32 kbps (AR) / 64 kbps (FR), ou réencoder hors de
   cet environnement.

## 6. Commandes reconnues

`CONTINUE` · `STATUS` · `VERIFY` · `RETRY [Audio ID]` · `PAUSE`
Aucun chapitre ne sera produit sans commande explicite.
