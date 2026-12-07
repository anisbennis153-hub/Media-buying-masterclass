# Audit de la version française — comparaison pistes / texte de la plateforme

Audit demandé le 1er décembre 2026, mené juste après celui de la version arabe, avec la même méthode : lecture des **111 transcripts français** et confrontation, chapitre par chapitre, au texte source `platform/public/content/lessons/`, clé `fr`.

## Résultat d'ensemble

| Élément | Valeur |
|---|---|
| Chapitres audités | 10 / 10 |
| Pistes françaises | 111 |
| Sections du livre absentes de l'audio | **0** |
| Pistes à corriger | **0** |
| Pistes ajoutées | **0** |

La version française était **déjà complète**. Aucune correction n'a été nécessaire.

## Chapitre par chapitre

| Ch. | Pistes | Contenu vérifié |
|---|---|---|
| CH01 | 16 | 6 sections, calculs de rentabilité, 4 erreurs fondamentales, règle fixe, recommandation (Meta Ad Library), synthèse |
| CH02 | 13 | 6 spécialités, comparatif des 3 plateformes, exemple d'application, 4 étapes, 4 erreurs, conseil, synthèse |
| CH03 | 10 | 5 sections, simulation d'enchère chiffrée, 4 erreurs, règle fixe, recommandation professionnelle |
| CH04 | 12 | 6 sections, persona en 6 éléments, parcours client en 5 étapes, méthode des 5 concurrents, 4 erreurs, conseil |
| CH05 | 10 | 5 sections, exemples de messages par étage, tableau récapitulatif, 4 erreurs, conseil, glossaire de 7 termes |
| CH06 | 10 | 8 sections, 5 modèles d'accroches, AIDA et PAS appliqués, 10 angles, 5 erreurs, conseil |
| CH07 | 10 | 5 sections, 10 éléments de l'écosystème, comparatif des deux voies de suivi, 7 étapes, 4 erreurs, conseil |
| CH08 | 10 | 3 niveaux, 6 objectifs ODAX, nommage, simplification, 4 erreurs structurelles, conseil diagnostic |
| CH09 | 10 | 10 étapes, 5 statuts de diffusion, 4 erreurs récurrentes, conseil |
| CH10 | 10 | 6 stratégies, matrice de décision, 4 erreurs, conseil 20/80 |

## Ce que la vérification a cherché, et écarté

Trois alertes ont été levées puis écartées après inspection, pour éviter de « corriger » ce qui était bon :

- **FR CH06** semblait dépourvu d'objectifs d'apprentissage : il les énonce sous la forme **« vous saurez faire cinq choses »**, et non « vous serez capable de ». Faux positif.
- **FR CH05** semblait dépourvu de résumé : le chapitre se clôt par la **synthèse et le glossaire des sept termes**, sans le mot « résumé ». Faux positif.
- **FR CH08, CH04 et CH05** semblaient avoir des sections manquantes : l'écart venait des **accents non normalisés** dans ma mesure et de l'exclusion volontaire des **schémas ASCII** et des **tableaux lus cellule par cellule**. Faux positifs.

## Contrôles de forme

| Contrôle | Résultat |
|---|---|
| Format 48 kbps / 44 100 Hz / mono | 111 / 111 conformes |
| Transcripts présents aux deux emplacements | 111 / 111 |
| Séquences P001…Pnn et `TRCK n/total` | conformes sur les 10 chapitres |
| Doublons audio | 0 |
| Répétitions de contenu entre pistes d'un chapitre | 0 (similarité max 0,16) |
| Textes corrompus (coquilles du type « mercredi » pour « quatrième ») | 0 détecté |

## Ce que cet audit ne prouve pas

La confrontation porte sur le **texte réellement envoyé à la synthèse**, pas sur le son. Elle établit que le contenu du livre est présent et qu'aucune piste ne s'écarte du texte. Elle ne juge **ni la prononciation, ni la prosodie, ni les enchaînements** : **aucune écoute humaine n'a été faite** sur la version française.

## Comparaison des deux versions

| | Arabe | Français |
|---|---|---|
| Pistes | 106 | 111 |
| Durée | 124:14 | 137:44 |
| Trous trouvés à l'audit | 7 (CH01 ×3, CH02 ×2, CH06, CH08, CH10) | 0 |
| Corrections appliquées | 5 pistes corrigées, 2 ajoutées | 0 |

L'écart s'explique : la version arabe avait été produite plus tôt, par lots, avec des coupures de fin de chapitre ; la version française a été produite selon un plan plus systématique qui incluait dès le départ les objectifs, les sections d'erreurs et les conseils d'expert.
