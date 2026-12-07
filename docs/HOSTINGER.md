# Mise en ligne sur Hostinger

Site 100 % statique : HTML + JS + CSS + fichiers JSON + images. **Aucun PHP, aucune base
de données, aucun Node.js sur le serveur.** Le plan le moins cher suffit.

Durée : environ 5 minutes.

---

## Méthode A — Gestionnaire de fichiers (la plus rapide, recommandée)

1. **hPanel** → `Sites web` → `Gérer` → **`Gestionnaire de fichiers`**.
2. Ouvrir le dossier **`public_html`** (c'est la racine de votre domaine).
3. Si Hostinger y a laissé un `index.html` ou `default.php` de démonstration : **supprimez-le**.
4. Cliquez sur **`Téléverser`** (icône flèche vers le haut) et envoyez
   `media-buying-masterclass-hostinger.zip`.
5. Une fois le fichier visible dans la liste : clic droit → **`Extraire`** →
   extraire **dans `public_html/`** (pas dans un sous-dossier).
6. Vérifiez que `public_html` contient bien : `index.html`, `.htaccess`, `assets/`,
   `content/`, `figures/`, `404.html`.
7. Supprimez le fichier `.zip` (il ne sert plus à rien).
8. Ouvrez `https://votredomaine.com` → la page de choix de langue doit s'afficher.

> Le `.htaccess` est un fichier caché : activez **`Afficher les fichiers cachés`**
> (icône engrenage / « Settings ») dans le gestionnaire de fichiers pour le voir.

## Méthode B — FTP (FileZilla)

1. hPanel → `Fichiers` → **`Comptes FTP`** : notez l'hôte, l'utilisateur, le mot de passe
   et le port **21**.
2. Dans FileZilla : `Fichier` → `Gestionnaire de sites` → `Nouveau site`, renseignez les
   4 informations, `Connexion`.
3. Panneau de droite : entrez dans **`public_html`**.
4. Panneau de gauche : ouvrez le dossier dézippé et sélectionnez **tout son contenu**
   (Ctrl+A) → clic droit → `Envoyer`.
5. Attendez la fin du transfert (~24 Mo).

## Méthode C — SSH / Git (plans Business et supérieurs)

```bash
ssh u123456789@votredomaine.com -p 65002
cd ~/public_html
rm -f index.html default.php          # page de démonstration éventuelle
unzip ~/media-buying-masterclass-hostinger.zip -d .
```

---

## 2. SSL (HTTPS)

hPanel → `Sécurité` → **`SSL`** → `Installer un SSL gratuit` pour le domaine.
Le `.htaccess` fourni redirige automatiquement tout `http://` vers `https://`.
Comptez jusqu'à 15 minutes après l'installation pour que le certificat soit actif.

---

## 3. Sous-dossier (optionnel)

Pour servir le site sur `votredomaine.com/formation/` au lieu de la racine :

1. Créez `public_html/formation/` et dézippez-y le site.
2. Le build livré fonctionne **aussi** à la racine, mais dans ce cas précis il faut
   reconstruire avec le préfixe correspondant :

```bash
npm run build -- --base=/formation/
```

puis remplacer le contenu du zip par le nouveau `dist/`.
*(Sans cette étape, le site s'affiche mais les leçons et les images ne se chargent pas.)*

---

## 4. Vérifications après mise en ligne

| À tester | Résultat attendu |
|---|---|
| `https://votredomaine.com` | page de choix AR / FR |
| `https://votredomaine.com/fr/lesson/MBM-C07-L03` | la leçon s'affiche directement (pas de 404) |
| Une leçon avec infographie | l'image apparaît (dossier `figures/`) |
| Onglet « Examens » | les 24 quiz se chargent |
| Recherche ⌘K / Ctrl+K | résultats après ~2 s |

Si les URL directes renvoient une erreur 404 : le `.htaccess` n'a pas été copié, ou
`mod_rewrite` doit être activé (hPanel → `Avancé` → `Configuration PHP` ne le concerne pas ;
contactez le support Hostinger pour vérifier `mod_rewrite`, activé par défaut sur leurs
plans mutualisés).

---

## 5. Ce qui tourne côté serveur

Rien. Toute la logique est dans le navigateur :

- la progression, les signets, les notes et les scores d'examen sont enregistrés dans le
  **`localStorage`** du visiteur, séparément pour l'arabe et le français ;
- aucune inscription, aucun cookie de suivi, aucune requête vers un serveur externe
  hormis **Google Fonts** (les 4 polices du livre).

### Passer en 100 % autonome (sans Google Fonts)

Dites-le-moi et je fournis une variante où les polices sont téléchargées dans
`assets/fonts/` — utile si votre hébergement doit rester hors-ligne ou si vous voulez
supprimer toute dépendance externe (RGPD).

---

## 6. Mise à jour du contenu plus tard

1. Modifier le contenu ou l'interface dans le projet.
2. `npm run data` (réécrit `content/`) puis `npm run build`.
3. Renvoyer le nouveau `dist/` par-dessus l'ancien dans `public_html`.
   Les noms de fichiers compilés étant hachés, les visiteurs reçoivent la nouvelle
   version immédiatement ; le cache navigateur ne bloque rien.
