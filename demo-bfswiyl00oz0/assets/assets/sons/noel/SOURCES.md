# Sources des sons du Village des Neiges

Deux sons existants, pris sur Wikimedia Commons (pages consultées le 2026-11-04), tous
deux libres de droits. Modifications faites avec ffmpeg seulement (détail ci-dessous).
La première version, synthétisée par tool/composer_sons_noel.py, n'est plus embarquée
(le script reste dans tool/).

## village.ogg : musique d'ambiance (33,6 s, boucle)
- Titre : « Anonimo - Oh Tannenbaum.ogg » (« Mon beau sapin », version pour piano)
- Interprète : Pracchia-78 (piano à queue échantillonné, Yamaha CF3, avec une légère réverbération)
- Page : https://commons.wikimedia.org/wiki/File:Anonimo_-_Oh_Tannenbaum.ogg
- Licence : domaine public, modèle PD-self (l'auteur de l'enregistrement le place lui-même dans
  le domaine public). L'air est un chant populaire ancien : domaine public aussi.
- Modifications : extrait de 35,6 s à partir de 2,61 s ; mono ; passe-bas à 5,5 kHz (aigus
  atténués) ; boucle de 33,6 s (16 mesures à 3/4) dont le début est fondu en enchaîné (2 s) avec
  la queue de l'extrait, pour un raccord sans clic ; volume homogénéisé (loudnorm) ;
  22,05 kHz, OGG Vorbis qualité 1.

## fin.ogg : séquence de fin (7 s)
Mélange de deux sons :
1. Clochettes de traîneau
   - Titre : « Sleigh bells.wav »
   - Auteur : The Midnite Wolf (ses clochettes, micro AKG C414)
   - Page : https://commons.wikimedia.org/wiki/File:Sleigh_bells.wav
   - Licence : CC0 1.0 (http://creativecommons.org/publicdomain/zero/1.0/)
   - Modifications : 5 premières secondes ; passe-haut 800 Hz et passe-bas 5,5 kHz (moins
     stridentes) ; volume homogénéisé ; entrée à 1,7 s, puis enveloppe qui monte jusqu'au
     décollage du traîneau et s'éteint vers 6,6 s.
2. Motif joyeux au piano
   - Titre : « Joy to the World (piano).ogg » (début du refrain, 3,4 s)
   - Interprète : User:Orthologist
   - Page : https://commons.wikimedia.org/wiki/File:Joy_to_the_World_(piano).ogg
   - Licence : domaine public, modèle PD-self ; air de Lowell Mason (1839) d'après Handel.
   - Modifications : 3,4 s du début ; passe-bas à 5 kHz ; fondu d'entrée de 10 ms et de sortie
     de 0,5 s ; placé à 4,3 s, au moment de « Joyeux Noël ! ».
- Mixage : mono, 22,05 kHz, OGG Vorbis qualité 2, fondu final de 0,4 s.

Fichiers d'origine (non embarqués) : ~/Documents/DEVINONS/lancement-devinons/carte-mondes/noel/sons/sources/
