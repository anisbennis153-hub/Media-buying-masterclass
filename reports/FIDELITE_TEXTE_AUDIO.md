# Fidélité du texte du livre à l'audio

Chaque bloc de texte est comparé mot pour mot aux transcriptions des pistes
(5-grammes normalisés, seuil 0,5). Les blocs marqués `voice: true` sont
exactement ceux que l'on entend ; les autres sont signalés à la lecture.

## Arabe

| Mesure | Valeur |
|---|---|
| Blocs avant nettoyage | 8089 |
| Doublons supprimés | 297 |
| Fragments supprimés | 111 |
| Schémas ASCII convertis ou retirés | 65 |
| Blocs restants | 7676 |
| Blocs prononcés dans l'audio | 783 (**10 %**) |
| Blocs non prononcés (tableaux, références, fiches) | 6893 |

## Français

| Mesure | Valeur |
|---|---|
| Blocs avant nettoyage | 7444 |
| Doublons supprimés | 247 |
| Fragments supprimés | 402 |
| Schémas ASCII convertis ou retirés | 58 |
| Blocs restants | 6789 |
| Blocs prononcés dans l'audio | 1410 (**21 %**) |
| Blocs non prononcés (tableaux, références, fiches) | 5379 |
