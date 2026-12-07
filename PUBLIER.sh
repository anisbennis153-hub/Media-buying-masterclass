#!/usr/bin/env bash
# Envoie UNIQUEMENT les fichiers du projet sur
#   https://github.com/anisbennis153-hub/Media-buying-masterclass
# Aucun déploiement : aucun workflow n'est fourni, GitHub Pages n'est pas touché.
# À lancer depuis ce dossier (celui qui contient package.json).
set -e

REPO="https://github.com/anisbennis153-hub/Media-buying-masterclass.git"

if [ ! -f package.json ]; then
  echo "Lancez ce script depuis le dossier du site (celui qui contient package.json)."
  exit 1
fi

# l'audio part en une seule fois : on évite les coupures sur les gros envois
git config http.postBuffer 524288000

git init
git add .
git commit -m "Plateforme bilingue AR/FR avec livre audio intégré (217 pistes)" || true
git branch -M main
git remote remove origin 2>/dev/null || true
git remote add origin "$REPO"

echo
echo "Envoi vers $REPO (fichiers seulement, aucun déploiement)"
echo "Identifiant : votre nom d'utilisateur GitHub"
echo "Mot de passe  : un jeton personnel (droit 'repo' suffit ici)"
echo
git push -u origin main

echo
echo "Terminé. Les fichiers sont sur GitHub ; le site n'est pas publié."
