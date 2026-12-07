# Espace de travail — comment l'augmenter, et ce qui est réellement possible

## 1. Réponse directe

**Je ne peux rien augmenter depuis ici.** Le plafond du snapshot (~128 Mo) est
fixé par la plateforme Arena, pas par le conteneur : le disque du sandbox affiche
**25 Go disponibles**, donc la contrainte n'est pas un manque de place mais une
limite de sauvegarde côté produit.

Il n'existe aucun réglage, aucune variable d'environnement, aucune commande dans
cette session qui modifie cette limite. Si vous voulez un quota plus large, c'est
auprès d'Arena qu'il faut le demander (paramètres du compte / offre).

## 2. Ce qui fonctionne vraiment

Le fichier de sauvegarde suit la règle **« au mieux, dans l'ordre alphabétique »** :

```
.pki  BILINGUAL…  CLEANUP…  CONTENT…  EXISTING…  HOSTINGER…  IMPLEMENTATION…
audiobook   platform   releases   uploads
   ↑9e        ↑10e       ↑11e       ↑12e
```

Les entrées qui passent avant le quota sont conservées, les suivantes sont
abandonnées. Conséquence pratique : **ce qui commence par une lettre précoce est
sauvegardé en premier**. `audiobook/` est en 8e position sur 12 — il passe
désormais (108,3 Mo < 128 Mo), mais toute croissance forte le remettra en danger.

## 3. Découverte importante : le réencodage est possible

Jusqu'ici j'avais indiqué qu'aucun encodeur n'était disponible. C'est faux :
`lameenc` et `soundfile` s'installent et **décodent/réencodent réellement l'audio**.
Test effectué sur un fichier arabe :

| | |
|---|---|
| Source | 44,32 s, 24 000 Hz, 32 kbps — 174 Ko |
| Réencodé en 24 kbps | 44,42 s, durée identique — **130 Ko** |
| Gain | **26 %** |

Mesure sur la bibliothèque entière (test en mémoire, sans rien écrire) :

| Langue | Aujourd'hui | Réencodé | Gain |
|---|---|---|---|
| AR (28 pistes) | 7,6 Mo | 5,6 Mo (24 kbps) | −25 % |
| FR (39 pistes) | 22,3 Mo | 13,9 Mo (40 kbps) | −38 % |

⚠️ **Contrepartie honnête** : réencoder un MP3 **dégrade le son** (double
compression). Sur de la parole c'est supportable, mais ce n'est pas gratuit, et
je ne peux pas vous faire écouter la différence d'ici. À ne faire qu'avec votre
accord et après écoute comparée.

## 4. Le vrai problème : 32 chapitres ne tiendront jamais

Projection à partir des 3 chapitres déjà produits :

| | Actuel | Optimisé | Écoute |
|---|---|---|---|
| AR (32 chapitres) | 81 Mo | 60 Mo | 5,8 h |
| FR (32 chapitres) | 238 Mo | 148 Mo | 8,6 h |
| **Total** | **319 Mo** | **208 Mo** | 14,4 h |

Le projet hors audio pèse déjà **77 Mo**. Dans un espace de 128 Mo, il ne reste
que **51 Mo pour l'audio** : de quoi tenir environ **5 chapitres bilingues sur 32**.

## 5. Les options, honnêtement classées

| Option | Effet | Coût |
|---|---|---|
| **A. Demander un quota plus large à Arena** | seul vrai déblocage | rien, mais dépend d'eux |
| **B. Stocker l'audio hors de l'espace de travail** (vos vidéos/audio sont déjà hébergés chez vous) : je produis, vous téléchargez, puis je supprime du workspace | illimité en pratique | une manipe par chapitre |
| **C. Réencoder** en 24/40 kbps | −35 % | perte de qualité, non réversible |
| **D. Ne garder qu'une langue à la fois** dans le workspace | −50 % | aller-retour |
| **E. Archiver par chapitre** : chaque chapitre livré devient un ZIP, le MP3 brut est retiré | −30 à −40 % | un ZIP à décompresser pour écouter |
| **F. Raccourcir les pistes** (fusionner, réduire les silences) | −5 à −10 % | marginal |

Mon avis : **B est la seule solution qui permette d'aller au bout des 32 chapitres
sans rien sacrifier**. C'est aussi cohérent avec votre architecture — le site est
hébergé chez vous, l'audio n'a pas besoin de rester ici.

## 6. Ce que je ne ferai pas sans votre ordre

- réencoder les 67 pistes existantes ;
- supprimer un MP3 de la bibliothèque ;
- toucher aux livres PDF ou aux ZIP de versions restants.
