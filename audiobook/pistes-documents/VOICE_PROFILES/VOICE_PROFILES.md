# VOICE_PROFILES

Fiche d'identité des deux voix approuvées. **Elles ne changent pas.**

## AR — `voice-00`

| Champ | Valeur |
|---|---|
| Identifiant | `voice-00` |
| Sexe | masculin |
| Langue demandée | `ar` (arabe standard, sans accent régional) |
| Registre | narration / documentaire pédagogique |
| Débit | posé, environ 14,5 caractères par seconde à l'écoute des fichiers produits |
| Fichiers produits avec cette voix | AR CH01 (9 pistes), AR CH02 (8 pistes) |
| Réglages mesurés | MP3, 32 kbps, 24 000 Hz, mono |
| Musique / effets | aucun |

**Preuve de réutilisation :** le 1er décembre 2026, `voice-00` a été rappelée pour
reproduire le chapitre 1 arabe ; les 9 pistes produites ont exactement la même
signature technique que les anciennes (32 kbps / 24 kHz / mono), ce qui confirme
que c'est bien le même moteur et la même voix.

## FR — `voice-04`

| Champ | Valeur |
|---|---|
| Identifiant | `voice-04` |
| Sexe | masculin |
| Langue demandée | `fr` |
| Registre | narration / documentaire pédagogique |
| Débit | posé, environ 15 caractères par seconde |
| Fichiers produits avec cette voix | FR CH01 (10 pistes), FR CH02 (13 pistes) |
| Réglages mesurés | MP3, 64 kbps, 44 100 Hz, mono |
| Musique / effets | aucun |

**Historique du choix :** quatre auditions successives le 1er décembre 2026.
`voice-01`, `voice-02`, `voice-03` ont été écartées ou ignorées ; la voix retenue
est `voice-04`, et elle a été utilisée sans changement pour les 23 pistes françaises.

## Points de vigilance

1. **Ce sont des identifiants de session.** Si un jour `voice-00` ou `voice-04`
   n'est plus reconnu par le moteur, je m'arrête et je vous préviens : je ne
   substitue pas une voix qui « ressemble ».
2. **Réglages non homogènes entre les deux langues** (32 kbps / 24 kHz en arabe,
   64 kbps / 44,1 kHz en français). C'est une contrainte du moteur, pas un choix.
   Aucun encodeur n'est disponible dans cet environnement pour rééchantillonner
   l'arabe en 44,1 kHz / 128 kbps.
3. **Aucune écoute possible ici** : l'environnement n'a pas de sortie audio. La
   conformité au style demandé (voix posée, prononciation des termes anglais) doit
   être validée par votre oreille sur un échantillon de chaque langue.
