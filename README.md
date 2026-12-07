# MEDIA BUYING MASTERCLASS — plateforme bilingue (AR / FR)

Plateforme de formation complète **arabe ↔ français** avec livre audio intégré.

- **10 parties · 32 chapitres · 311 leçons** ; examen final de 60 questions (seuil 85 %, 60 min).
- **217 pistes audio enregistrées** (106 arabes · 111 françaises, 75,5 Mo, 4 h 22)
  et un lecteur à trois modes : aucun audio · section affichée · livre complet.
- Arabe de droite à gauche, français, changement de langue instantané.
- Application web installable (PWA) et lisible hors ligne.

---

## Démarrer

```bash
npm install
npm run dev          # http://localhost:5173
```

## Construire pour la mise en ligne

```bash
npm run build               # à la racine d'un domaine
npm run build -- --base=/media-buying/    # dans un sous-dossier (GitHub Pages)
```

Le dossier `dist/` obtenu (~101 Mo, audio compris) est à déposer sur n'importe
quel serveur statique : Hostinger, Netlify, Vercel, GitHub Pages…

## Structure

```
public/content/     contenu : leçons, glossaire, examen, audio.json (alignement texte ↔ voix)
public/audio/       les 217 MP3 : ar/CH01…CH10, fr/CH01…CH10
public/figures/     les 44 infographies
src/                code source TypeScript (React 18 + Vite)
scripts/            outils de fabrication, dont build_audio.py
deploy/             configurations d'hébergement (Hostinger, Netlify, Vercel)
docs/               guides, roadmap, rapports d'audit audio
AUDIO.md            fonctionnement du lecteur audio
```

## Le lecteur audio

| Mode | Comportement |
|---|---|
| Aucun audio | rien ne démarre tout seul |
| Section affichée | joue les pistes enregistrées pour la leçon ouverte |
| Livre complet | enchaîne tout le chapitre, texte à l'écran, passage prononcé surligné |

Vitesse 0,75× à 2×, volume, saut ±15 s, minuterie d'arrêt, reprise de la position,
mini-lecteur persistant entre les pages, touches matérielles.
Détails : [AUDIO.md](AUDIO.md).

## Déploiement

Dépôt : https://github.com/anisbennis153-hub/Media-buying-masterclass
(les fichiers y sont déposés ; **aucun déploiement automatique n'est configuré**)

- **Envoyer les fichiers** : `bash PUBLIER.sh` depuis ce dossier, ou voir
  [DEPLOY-GITHUB.md](DEPLOY-GITHUB.md).
- **Hostinger / Netlify / Vercel** : voir `deploy/`.
- En local : `npm install && npm run dev`.
- Construire pour un sous-dossier : `BASE_PATH=/Media-buying-masterclass/ npm run build`.

## Licence

Contenu pédagogique et enregistrements : tous droits réservés.
