# Publier sur GitHub — anisbennis153-hub/Media-buying-masterclass

Dépôt visé : <https://github.com/anisbennis153-hub/Media-buying-masterclass>

> **À faire d'abord** : à l'heure où ces lignes sont écrites, l'adresse renvoie
> « 404 Not Found » — le dépôt n'est pas encore créé. Sur GitHub :
> **New repository** → nom `Media-buying-masterclass`, visibilité au choix,
> et **ne cochez rien** (pas de README, pas de .gitignore : ils existent déjà ici).

## 1. Envoyer le projet (une seule fois)

Depuis le dossier `site/` de ce zip :

```bash
git init
git add .
git commit -m "Plateforme bilingue AR/FR avec livre audio intégré (217 pistes)"
git branch -M main
git remote add origin https://github.com/anisbennis153-hub/Media-buying-masterclass.git
git push -u origin main
```

GitHub ne prend plus les mots de passe : au moment du `push`, mettez votre nom
d'utilisateur et, comme mot de passe, un **jeton personnel** (Settings →
Developer settings → Personal access tokens → *Fine-grained*, droit
« Contents : Read and write » sur ce dépôt). Pour ne pas le retaper :

```bash
git config --global credential.helper store
```

Vous pouvez aussi lancer le script fourni, qui fait les cinq commandes :

```bash
bash PUBLIER.sh
```

## 2. Aucun déploiement automatique

Ce paquet contient **les fichiers du projet, rien d'autre** : il n'y a pas de
`.github/workflows/`, donc GitHub Actions ne se déclenche pas et Pages n'est pas
touché. Le workflow de publication est fourni **désactivé** dans
`workflows-desactives/deploy-pages.yml.disable`, pour plus tard.

Pour le site plus tard, quand vous le voudrez :
1. `mkdir -p .github/workflows && cp workflows-desactives/deploy-pages.yml.disable .github/workflows/deploy.yml`
2. **Settings → Pages → Source : GitHub Actions**.
3. Envoi sur `main` → construction et publication automatiques.

Adresse qui serait alors utilisée :
**https://anisbennis153-hub.github.io/Media-buying-masterclass/**

## 3. Ce qui est déjà réglé pour ce dépôt

| Point | Traitement |
|---|---|
| Le site vit dans un sous-dossier `**/Media-buying-masterclass/**` | le workflow construit avec `BASE_PATH=/${{ github.event.repository.name }}/`, donc `/Media-buying-masterclass/` — majuscules comprises, c'est important |
| Le routeur de l'application | il lit `import.meta.env.BASE_URL` et retire ce préfixe (`basename`) |
| Rechargement direct sur une adresse comme `/fr/lesson/MBM-C01-L01` | le build produit un `404.html` identique à `index.html` ; Pages le sert et l'application reprend la main |
| Les 217 MP3 | servis comme fichiers statiques, avec les requêtes partielles (`Range`) nécessaires au déplacement dans une piste |
| Poids | dépôt ≈ 110 Mo : sous la limite GitHub de 100 Mo par fichier et 1 Go par dépôt |

## 4. Mises à jour ensuite

```bash
git add . && git commit -m "mise à jour" && git push
```

Le site se reconstruit en une à deux minutes (onglet **Actions**). **Incrémentez
`VERSION` dans `public/sw.js`** à chaque mise à jour : sans cela, les visiteurs
qui ont déjà ouvert le site continueront de voir l'ancienne version servie par le
service worker.

## 5. Si Git refuse le push (dépôt trop lourd)

```bash
git lfs install
git lfs track "public/audio/**/*.mp3"
git add .gitattributes && git commit -m "audio via LFS"
git push -u origin main
```

## 6. Alternative plus simple pour l'audio lourd

GitHub Pages convient très bien à ce projet, mais si la bande passante ou le poids
du dépôt posent problème, Netlify ou Vercel acceptent le même `dist/` sans
sous-dossier et sans limite gênante : le fichier `netlify.toml` est déjà fourni.
