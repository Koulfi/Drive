# Drive

Ce dépôt contient deux jeux jouables dans le navigateur : **Drive**, une course 3D (page d'accueil), et **Furie '98**, un jeu de combat 2D en pixel art (dossier `fight/`, décrit en fin de page).

Jeu de course 3D réaliste jouable dans le navigateur, construit avec [Three.js](https://threejs.org/).
Tout est généré par le code : circuit, relief, décor, voitures, textures et sons — aucun fichier externe à charger.

## Lancer le jeu

```bash
npm install
npm run dev      # serveur de développement (http://localhost:5173)
npm run build    # version de production dans dist/
npm run preview  # sert la version de production
```

## Jouer en ligne

Le workflow `.github/workflows/pages.yml` publie le jeu sur GitHub Pages à chaque mise à jour de `main`.
Il faut activer Pages une fois dans le dépôt : **Settings → Pages → Source : GitHub Actions**.
Le jeu de course est ensuite disponible sur `https://koulfi.github.io/Drive/` et le jeu de combat sur `https://koulfi.github.io/Drive/fight/`.

## Commandes

| Action | Clavier | Manette |
| --- | --- | --- |
| Accélérer / freiner (marche arrière à l'arrêt) | `↑` `↓` ou `Z` `S` | gâchettes |
| Tourner | `←` `→` ou `Q` `D` | stick gauche |
| Frein à main | `Espace` | bouton A |
| Changer de caméra (poursuite, large, capot) | `C` | |
| Revenir sur la piste | `R` | |
| Pause | `P` / `Échap` | |
| Couper le son | `M` | |

Sur écran tactile, des boutons apparaissent à l'écran. Les touches sont lues par position
physique : `WASD` sur un clavier QWERTY correspond à `ZQSD` en AZERTY.

## Contenu

- **Circuit du Val d'Azur** : 3,1 km, tracé vallonné avec vibreurs, tribunes, portique et panneaux.
- **Course** : départ aux feux, 1 à 5 tours, jusqu'à 7 adversaires, trois niveaux de difficulté,
  chronos par tour, classement en direct, mini-carte et tableau d'arrivée.
- **Physique** : modèle « bicyclette » avec pneus de type Pacejka, cercle d'adhérence,
  transfert de masse, appui et traînée aérodynamiques, courbe de couple, boîte automatique
  6 rapports, ABS / antipatinage / contrôle de stabilité, adhérence réduite dans l'herbe,
  effet des pentes et collisions entre voitures.
- **Adversaires** : pilotes IA utilisant la même physique (trajectoire, profil de freinage, dépassements).
- **Rendu** : matériaux PBR, ciel atmosphérique, ombres portées, brouillard de distance,
  fumée et traces de pneus, forêts instanciées.
- **Son** : moteur, crissements, vent et roulage sur l'herbe synthétisés avec Web Audio.

## Organisation du code

| Fichier | Rôle |
| --- | --- |
| `src/main.js` | boucle de jeu, état de la course, caméra, collisions |
| `src/car.js` | physique du véhicule et modèle 3D |
| `src/track.js` | tracé (spline), maillage de la route, localisation sur la piste |
| `src/terrain.js` | relief analytique et maillage du terrain |
| `src/scenery.js` | ciel, lumières, tribunes, panneaux, arbres |
| `src/ai.js` | pilotes adverses |
| `src/effects.js` | fumée et traces de gomme |
| `src/audio.js` | sons synthétisés |
| `src/hud.js`, `src/input.js` | affichage tête haute et commandes |

## Furie '98 — jeu de combat 2D

Jeu de combat original dans l'esprit des bornes d'arcade de la fin des années 90 : image en 320×224 agrandie
en pixels nets, quatre boutons, jauge de puissance et filtre « écran cathodique ». Personnages, décors, police
et sons sont générés par le code.

En développement : `npm run dev`, puis ouvrir `http://localhost:5173/fight/`.

- **Modes** : arcade (six combats, dont le dernier contre son double), versus à deux joueurs, trois niveaux de difficulté.
- **Combattants** : huit personnages originaux — Akio (karatéka), Shen (moine), Jules (hipster), Deon (basketteur),
  Kage (ninja), Aran (boxeur thaï), Victor (homme d'affaires) et Nova (super-héros). Chacun a sa garde, sa tenue,
  son projectile ou ses coups propres (vinyle, ballon, kunai, cartes de visite, rayon…).
- **Rendu des personnages** : sprites dessinés par le code à deux fois la résolution du décor, proportions réalistes
  (environ 7 têtes), profils musculaires, visages, ombres portées, vêtements et accessoires animés (cape, écharpe, cravate).
- **Système** : coups faibles et forts debout, accroupi et en saut, garde haute et basse, projections, course et
  esquive arrière, enchaînements avec annulation en coup spécial, six coups spéciaux et deux « furies » par personnage
  (projectiles au sol et en saut, coups ascendants, charges, plongeon, saisie, téléportation, piège).
- **Animation** : poses interpolées à 60 images par seconde avec fondu entre les mouvements, cycle de marche lié à la
  distance parcourue, saltos, traînées des coups, images rémanentes, cheveux, bandeaux et ceintures animés.

| Action | Joueur 1 | Joueur 2 |
| --- | --- | --- |
| Se déplacer, sauter, s'accroupir | `Z` `Q` `S` `D` (ou flèches en solo) | flèches |
| Poing faible / fort | `U` / `I` | `O` / `P` (ou pavé `4` / `5`) |
| Pied faible / fort | `J` / `K` | `L` / `M` (ou pavé `1` / `2`) |
| Spécial | `Espace` | `Maj droite` (ou pavé `0`) |

- Garde : reculer (accroupi pour les coups bas). Course : avant deux fois. Projection : direction + poing fort, au contact.
- **Coups spéciaux simplifiés** : bouton Spécial seul, ou avec une direction (`→`, `←`, `↓`, `↑`), ou en saut — un coup différent à chaque fois.
- **Furies** (jauge pleine) : Spécial + poing fort, ou Spécial + pied fort. Sur écran tactile, un bouton « Furie » apparaît.
- Les manipulations classiques restent disponibles (`↓↘→`, `↓↙←`, `→↓↘` + poing ou pied) et donnent accès aux versions faibles des coups.
- Le nom du coup s'affiche à l'écran quand il sort ; la liste complète est dans le menu de pause.
- Directions : sur écran tactile, un manche flottant à 8 directions se centre sous le pouce ; à la manette, croix ou stick.
  Au clavier, si gauche et droite sont enfoncées ensemble, la dernière pressée l'emporte.
- `P` ou `Entrée` : pause · `M` : son · `V` : filtre d'écran. Manettes et commandes tactiles prises en charge.

Le code est dans `fight/src/` : `sprite.js` (squelette et rendu des personnages en pixel art), `fighter.js` (états et coups),
`game.js` (manches, collisions, projectiles, affichage), `chars.js` (les huit combattants), `data.js` (coups communs), `ai.js`, `stages.js`,
`audio.js`, `input.js`, `font.js` et `main.js` (menus).
