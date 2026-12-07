# Nettoyage de l'espace de travail — 1er décembre 2026

## Pourquoi

L'espace de travail pesait **249 Mo** pour un plafond de sauvegarde d'environ
**128 Mo**. Au-delà de ce plafond, les fichiers ne sont plus tous conservés :
d'où des fichiers audio présents sur le disque mais absents de la vue du projet.

## Ce qui a été supprimé (et pourquoi c'était sans perte)

| Élément | Taille | Preuve d'innocuité |
|---|---|---|
| `releases/v1.4/`, `v1.6/`, `v1.6-copie/`, `v1.7/`, `v1.8/`, `v1.9/` (dossiers **extraits**) | 53,6 Mo | Chaque dossier est un **sous-ensemble strict** de son ZIP : vérification fichier par fichier, **0 fichier du dossier absent du ZIP** |
| `qa-shots/` | 4,2 Mo | Captures d'écran de tests, reproductibles |
| `.cache/` | 0,4 Mo | Cache technique, régénéré automatiquement |
| `releases/v1.6-hostinger-copie.zip` | 16,2 Mo | Copie littérale de `v1.6-hostinger.zip` (même contenu, même nombre de fichiers) |
| `releases/v1.4-hostinger-precedente.zip` | 15,7 Mo | **Version antérieure** à v1.6, pas une des versions demandées |
| `media-buying-masterclass-site.zip` (racine) | 16,2 Mo | Build **non versionné et antérieur** : ne contient pas les pages `ar/`, `fr/`, `protection/` présentes dès v1.6 |

**Total libéré : 249 Mo → 140,7 Mo.**

## Ce qui a été conservé — versions de la plateforme

Conformément à la consigne « ne pas supprimer les dernières versions » :

| Version | Forme conservée |
|---|---|
| **v1.6** | `releases/v1.6-hostinger.zip` — 473 fichiers |
| **v1.7** | `releases/v1.7-hostinger.zip` — 480 fichiers |
| **v1.8** | `releases/v1.8-hostinger.zip` — 486 fichiers |
| **v1.9** | `releases/v1.9-hostinger.zip` — 494 fichiers |
| **v1.10** | `releases/v1.10-hostinger/` (dossier) |
| **v1.11** | `releases/v1.11-hostinger/` (dossier) |

Les quatre ZIP ont été testés après opération : **intégrité OK**.

## Ce qui reste au-dessus du plafond

| Dossier | Taille | Nature |
|---|---|---|
| `releases/` | 65 Mo | les 6 versions demandées |
| `audiobook/` | 31 Mo | 67 pistes, 81 min 17 s, + transcriptions et rapports |
| `platform/` | 31 Mo | code source et contenu du site |
| `uploads/` | 16 Mo | les deux PDF sources |
| **Total** | **140,7 Mo** | soit ~13 Mo au-dessus du plafond de 128 Mo |

**Pourquoi je m'arrête là** : les 13 Mo restants ne peuvent être gagnés qu'en
touchant soit aux versions de la plateforme, soit aux livres sources, soit à
l'audio. Les trois sont explicitement protégés. Je ne les touche pas sans votre
accord.

Note utile : `releases/v1.10-hostinger/` et `v1.11-hostinger/` ne contiennent que
**22 fichiers / 28 Ko** — des coquilles, sans le code de l'application. Les vraies
livraisons complètes sont v1.6 à v1.9. C'est un défaut antérieur, pas une
conséquence de ce nettoyage.

## Vérification finale

- **67 pistes audio**, 81 min 17 s, 29,8 Mo : toutes lisibles, toutes accompagnées
  de leur transcription. Aucune piste touchée par le nettoyage.
- 4 ZIP de version : intégrité vérifiée.
- Aucune version de plateforme perdue.


---

## Deuxième passe — 1er décembre 2026

### Supprimé
| Élément | Taille | Justification |
|---|---|---|
| `releases/v1.10-hostinger/` | 14 Ko | coquille : 11 fichiers, `index.html` pointant vers des JS absents |
| `releases/v1.11-hostinger/` | 14 Ko | idem |
| `releases/LISEZ-MOI.md` | 5 Ko | ne décrivait plus aucune version existante |
| `releases/v1.6-hostinger.zip` | 16,2 Mo | contenu entièrement couvert par v1.9 (voir preuve ci-dessous) |
| `releases/v1.7-hostinger.zip` | 16,2 Mo | idem |

### Preuve : v1.6 et v1.7 sont couvertes par v1.9

Différence de **contenu pédagogique** entre v1.6 et v1.9 :

```
dans v1.6 et absent de v1.9 : (aucun)
dans v1.9 et absent de v1.6 : content/editorial.json
```

Les seuls fichiers propres à v1.6/v1.7 sont les **paquets JavaScript compilés**
(empreintes différentes à chaque build) et `HOSTINGER.md`. Aucune leçon, aucune
figure, aucune police perdue : les mêmes 311 leçons et les mêmes 88 figures.

`HOSTINGER.md` (114 lignes, identique dans v1.6, v1.7 et v1.8 — md5
`f9fe9907ac9fce019fc49832ca3d82a1`) a été **extrait vers `/home/user/HOSTINGER.md`**
avant suppression : le guide de mise en ligne reste disponible.

### Versions conservées

| Version | Fichiers | Insertion |
|---|---|---|
| **v1.8** | 486 | `releases/v1.8-hostinger.zip` |
| **v1.9** | 494 | `releases/v1.9-hostinger.zip` |

Les deux ont été testées après opération : **intégrité OK**.

### Résultat final

```
projet : 249 Mo → 108,3 Mo
plafond : 128 Mo → marge de 19,7 Mo
audiobook/ 31 Mo (67 pistes, 81:17) — intact
```

Tous les fichiers du projet tiennent désormais dans la sauvegarde.
