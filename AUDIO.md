# Audio intégré à la plateforme — notes d'implémentation

Les 217 pistes du livre audio (AR 106 · FR 111) sont désormais lisibles **dans** la
plateforme, à la place de la voix de synthèse du navigateur.

## Les trois modes demandés

| Mode | Où | Ce qui se passe |
|---|---|---|
| **Aucun audio** | partout | par défaut, rien ne se déclenche tout seul ; le mode est mémorisé dans les réglages (`listen.mode`) |
| **Section affichée** | carte « Livre audio » en haut d'une leçon, ou onglet *Pistes* | ne lit que les pistes enregistrées pour la leçon ouverte (`audio.json → lessons[lessonId]`) |
| **Livre complet** | fenêtre dédiée `/fr/listen/MBM-Cxx` (lien « Lire le livre complet ») | enchaîne toutes les pistes du chapitre, une après l'autre, sans interruption, et affiche le texte en continu avec le passage prononcé surligné |

## Fenêtre dédiée (`/listen` et `/listen/:chapterId`)

* **Onglet « Pistes »** : la liste numérotée ; la piste en cours est encadrée en or et
  marquée d'une petite animation ; un clic saute à cette piste.
* **Onglet « Texte du livre »** : le chapitre entier, leçon par leçon, dépliable. Les
  blocs (paragraphes, titres, tableaux) **lus par la piste en cours prennent un fond
  doré** et le premier est automatiquement amené à l'écran. Chaque leçon a son bouton
  « lire cette section ».
* L'alignement texte ↔ audio vient de `public/content/audio.json`, calculé par
  `scripts/build_audio.py` (5-grammes normalisés, seuil 0,45) : **609 blocs** sont
  alignés sur les 217 pistes.

## Options de lecture

Vitesse **0,75× à 2×** (menu + flèches ↑ ↓), volume, saut **±15 s**, piste
précédente / suivante, enchaînement automatique, **minuterie d'arrêt** (5 à 60 min),
**reprise où vous en étiez** (position enregistrée toutes les 3 s, rechargée à l'ouverture
du chapitre), bascule AR/FR du même chapitre, barre de progression cliquable.
Raccourcis : `Espace` lecture/pause, `←` `→` ±15 s, `↑` `↓` vitesse, `Échap` retour au programme.

## Mini-lecteur persistant

Dès qu'une piste joue, une barre apparaît en bas de **toutes** les pages (progression,
titre, vitesse, volume, retour à la fenêtre d'écoute). La lecture continue pendant la
navigation : on peut lire le programme ou une leçon en écoutant le chapitre. Le lecteur
est aussi exposé aux touches matérielles / écran verrouillé (Media Session).

## Points techniques

* Un seul élément `<audio>` vit dans `AudioPlayerProvider` (`src/lib/player-context.tsx`).
* **Service worker corrigé** : il réécrivait les requêtes audio avec un en-tête `Range`
  et mettait en cache la réponse 206, ce qui bloquait le seek ; les pistes passent
  maintenant telles quelles, avec un cache hors-ligne séparé (`mbm-media-*`, budget 40 Mo).
* Les MP3 ne sont **pas** dans le précache (`public/sw.js`), mais `audio.json` (306 Ko) l'est.
* Repli : si un chapitre n'avait pas d'enregistrement, la carte réaffiche l'ancien
  lecteur `speechSynthesis` — aujourd'hui aucun chapitre n'est dans ce cas.

## Régénérer l'audio

```bash
python3 scripts/build_audio.py     # recopie les MP3, recalcule durées et alignement
npm run build                      # ~101 Mo avec l'audio
```

Source des MP3 : `audiobook/MEDIA_BUYING_MASTERCLASS_AUDIO/{AR,FR}/CHnn/`.
