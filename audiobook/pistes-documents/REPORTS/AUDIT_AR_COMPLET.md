# Audit de la version arabe — comparaison pistes / texte de la plateforme

Audit demandé le 1er décembre 2026. Méthode : lecture intégrale des **104 transcripts arabes** et confrontation, chapitre par chapitre, au texte source `platform/public/content/lessons/` (leçons 01 à 08, clé `ar`), sections par sections.

## Résultat d'ensemble

| Élément | Valeur |
|---|---|
| Chapitres audités | 10 / 10 |
| Pistes arabes | 104 |
| Durée | 121:28 |
| Pistes conformes | 101 |
| Pistes corrigées | 3 |
| Sections du livre absentes de l'audio | 0 |

## Chapitre par chapitre

| Ch. | Titre | Pistes | Sections couvertes | Verdict |
|---|---|---|---|---|
| CH01 | ما هو التسويق الرقمي | 11 | 3.1–3.6 + conseil + résumé | couvert |
| CH02 | خريطة تخصصات الإعلانات | 12 | 3.1–3.7 + erreurs + conseil + résumé | couvert |
| CH03 | كيف يعمل نظام الإعلانات | 10 | 3.1–3.5 + erreurs + règle + résumé | couvert |
| CH04 | بحث السوق والجمهور | 10 | 3.1–3.6 + erreurs + conseil + résumé | couvert |
| CH05 | القمع التسويقي | 10 | 3.1–3.5 + erreurs + conseil + résumé + glossaire | couvert |
| CH06 | كتابة الإعلانات | 11 | 3.1–3.8 + erreurs + conseil | couvert |
| CH07 | منظومة ميتا | 10 | 3.1–3.5 + 10 éléments + erreurs + conseil | couvert |
| CH08 | هيكل الحملات الإعلانية | 10 | 3.1–3.3 + 6 objectifs + 4.1–4.2 + erreurs + conseil | couvert |
| CH09 | إطلاق أول حملة | 10 | 10 étapes + statuts + erreurs + conseil | couvert |
| CH10 | استراتيجيات الاستهداف | 10 | 3.1–3.6 + matrice + 4 erreurs + conseil | couvert |

## Les trois défauts trouvés et corrigés

### 1. AR CH08-P010 — erreur inventée (gravité haute)

La piste annonçait « والأربعاء والأخير من الأخطاء », c'est-à-dire **« et mercredi, et le dernier des erreurs »** : le mot « الأربعاء » (mercredi) avait pris la place de « الرابع » (quatrième). Pire, la quatrième erreur réelle du livre — **introduire 20 publicités d'un coup dans un ensemble à petit budget** — n'était pas énoncée du tout : la piste sautait directement au conseil d'expert. La piste est réenregistrée avec les quatre erreurs complètes et la formulation correcte.

### 2. AR CH10-P010 — quatrième erreur manquante (gravité moyenne)

La version arabe n'énonçait que trois erreurs sur quatre. La quatrième du livre — **oublier de mettre à jour ou d'exclure sa liste clients**, et le fait qu'une telle mise à jour ne réinitialise pas la phase d'apprentissage — était absente, alors que la version française la contient. Ajoutée.

### 3. AR CH06-P011 — perte de contenu lors d'une réécriture (gravité moyenne)

Cette piste avait dû être reformulée en novembre pour franchir le filtre de synthèse. La reformulation avait supprimé le point du livre sur **la conformité aux politiques des plateformes et le risque de rejet de l'annonce**. Le point est rétabli dans une formulation qui passe le filtre.

## Ce qui a été vérifié et jugé conforme

- **Les dix chapitres** contiennent leurs sections 3.x, leurs sections « erreurs », leur règle fixe ou recommandation professionnelle, et leur résumé quand le livre en comporte un.
- **Les exemples chiffrés** sont conservés : le calcul de rentabilité de CH01 (ROAS 3,75 · ROI +30,4 %), la simulation d'enchère de CH03, l'exemple de fréquence 2,5.
- **Aucune section fantaisiste** : tout ce qui est dit se retrouve dans le livre ; aucune invention détectée.
- **Aucune répétition** : la similarité maximale entre deux pistes d'un même chapitre reste inférieure à 0,16.

## Hors périmètre, par décision et non par oubli

| Élément | Décision |
|---|---|
| Questions de révision (leçon 09) | exclues : ce ne sont pas des chapitres |
| Quiz et corrigé (leçon 10) | exclus |
| Schémas ASCII DIAG-01 à DIAG-11 | écartés : illisibles à voix haute, contenu redit en prose |
| Tableaux TBL-xx cellule par cellule | non lus comme des tableaux ; leur contenu est redit en prose |

Si vous voulez que ces éléments soient **lus intégralement**, dites-le : les questions de révision et les quiz peuvent être enregistrés comme chapitres séparés.

## Limite de cet audit

La confrontation a été faite **sur les transcripts**, c'est-à-dire sur le texte réellement envoyé à la synthèse. Elle prouve que le contenu du livre est bien présent et qu'aucune piste ne dit autre chose. Elle ne prouve pas que la prononciation est correcte : **aucune écoute humaine n'a été faite**.
