# Drive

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
Le jeu est ensuite disponible sur `https://koulfi.github.io/Drive/`.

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
