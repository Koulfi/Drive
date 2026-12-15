# Furie ’98 — World Tour

Jeu de combat autonome, sans dépendance ni compilation. Ouvrir depuis un serveur HTTP, par exemple `python3 -m http.server 8765` depuis le dossier parent, puis visiter `http://127.0.0.1:8765/fight/`.

## Direction artistique

Trente-deux combattants illustrés dans un style réaliste inspiré des jeux de combat japonais, chacun avec une planche transparente de 24 poses. Le moteur sélectionne les poses selon l'état et la phase du mouvement : garde, marche, accroupissement, saut, anticipation, poing, pied, uppercut, spécial, réaction, chute et victoire. Les nombreux coups partagent ces poses ; les planches constituent une base jouable, et non une animation dessinée image par image pour chaque technique.

Les vingt-sept décors peints sont accompagnés d'effets animés : pétales et brume au sanctuaire, pluie et ronds dans l'eau sur le toit, scintillements et poussières lumineuses sur le port. Le rendu adapte sa résolution au viewport et à sa densité, avec lissage des illustrations et filtre CRT facultatif.

Les fichiers de `assets/fighters/` et `assets/stages/` ont été créés avec l'outil intégré ImageGen. Les PNG sources sont conservés dans le projet, avec les copies WebP servies par le jeu. Les illustrations utilisent des personnages originaux décrits dans `src/chars.js`.

## Musique

Trois compositions synthétisées originales de 32 mesures : **Moonlit Resolve**, **Neon Breaker**, **Ember Horizon**. Chaque thème possède sa progression, son tempo et sa mélodie, avec basse à deux couches, percussion, nappes stéréo, accords rythmiques, écho et variations d'arrangement. La faible vie ajoute de l'intensité. Le volume musical est indépendant du bouton de coupure générale. Il s'agit de synthèse Web Audio, sans enregistrement de vrais instruments.

## Commandes

- J1 : positions physiques WASD (ZQSD sur AZERTY), U/I poings, J/K pieds, Espace spécial.
- J2 : flèches, O/P poings, L/M sur AZERTY (L/; sur QWERTY) pieds, Maj droite spécial.
- Solo : flèches aussi disponibles pour J1. Reculer bloque ; avant deux fois déclenche la course.
- Espace + direction : spécial. Espace + coup fort : furie avec la jauge pleine.
- Échap/Entrée : pause. F2 : son. V : filtre CRT.
- Entraînement : R remet les positions et la vie ; B active la garde immobile du mannequin. Vie récupérée au repos, furie illimitée et chrono arrêté.

Manettes et commandes tactiles sont conservées. Les modes et les portraits sont sélectionnables à la souris. La perte de focus met le combat en pause.

## Vérification

Visiter `fight/tests/` sur le serveur local : 4 000 pas de simulation pour chacun des huit combattants, contrôles du mode entraînement et rendu hors ligne des 32 mesures des trois morceaux, avec validation du signal et de sa crête. Les vérifications de syntaxe s'effectuent avec `node --experimental-default-type=module --check src/main.js` (et les autres modules).

## Publication

Remplacer le dossier `fight` du dépôt `Koulfi/Drive` par ce dossier complet, y compris `assets`, puis publier sur la branche utilisée par GitHub Pages. Le workflow GitHub Pages construit le jeu de course à la racine et copie ce dossier complet dans `dist/fight`, en conservant les modules ES natifs et les chemins dynamiques des images.

## Extension World Tour

Le jeu comprend désormais **32 combattants, 27 arènes et 3 mini-jeux**. Les douze ajouts ont chacun un décor sélectionné automatiquement avec l'option « Décor du personnage » :

| Personnage | Rôle | Arène |
|---|---|---|
| Orion | Astronaute | Station orbitale |
| Élise | Danseuse classique | Opéra des étoiles |
| Ace | Joueuse de tennis | Court des championnes |
| Iris | Scientifique | Laboratoire Prisme |
| Volt | Savant fou | Manoir électrique |
| Pip | Clown | Cirque de minuit |
| Razor | Punk | Club des insoumis |
| Zeta | Alien | Jardin exoplanétaire |
| Kick | Skateur | Skatepark du canal |
| Riley | Skateuse | Promenade Pacifique |
| Maya | Employée de bureau | Open space minuit |
| Lyra | Danseuse hip-hop | Battle sous le métro |

Le **2v2 en relais** existe contre l'ordinateur et en duel local. Chaque camp choisit deux membres différents. T (J1), Y (J2), R3 sur manette ou le bouton tactile demandent un relais. Le combattant doit être libre et au sol. Le délai entre relais est de cinq secondes ; la vie et l'énergie de chacun sont conservées. Un équipier prend automatiquement la relève après un K.-O. La victoire exige d'éliminer les deux membres adverses. Il y a un combattant actif par équipe à la fois, pas quatre combattants simultanés.

Les mini-jeux sont **Cibles express** (détruire les cibles au corps à corps ou par projectile), **Pluie cosmique** (éviter les orbes bas et hauts avec trois vies) et **Battle rythmique** (60 notes sur les quatre boutons de frappe, au tempo du thème musical). Les meilleurs scores sont sauvegardés localement dans le navigateur. Les tests utilisent une sauvegarde désactivée.

Les effets incluent halos d'impact, ondes de choc, traînées lumineuses, aura de jauge pleine, effets de relais et éclairages d'ambiance. L'option « Effets réduits » désactive les effets de combat supplémentaires ; elle est activée initialement si le système demande une réduction des animations.

Les 24 nouveaux assets ImageGen (douze planches et douze décors) et leurs prompts complets figurent dans `EXPANSION-ASSETS.json`.

## Mobile et plein écran

- Sur écran tactile, sélectionner un mode ouvre une vue dédiée au jeu et tente d'activer le plein écran natif depuis le geste de l'utilisateur.
- Si le navigateur refuse le plein écran natif, la vue immersive CSS conserve l'arène et les commandes à la taille du viewport disponible ; elle ne peut pas forcer la disparition des barres du navigateur.
- En paysage immersif, le combat occupe toute la largeur et toute la hauteur ; les commandes transparentes se superposent à l'arène. En portrait, une zone inférieure est réservée aux commandes. Le ratio de l'image est conservé.
- Les encoches, les marges système et les variations de hauteur du navigateur sont prises en compte avec `safe-area-inset-*`, `viewport-fit=cover` et `visualViewport`.
- La barre supérieure donne accès aux modes, au plein écran, à la pause et à l'action contextuelle : replacer, relais ou rejouer. « Modes » sort de la vue immersive.
- Une rotation remet les commandes à zéro et met un combat actif en pause. Les captures tactiles sont relâchées lors d'une annulation ou perte de focus.
- La case « Tactile » permet de forcer les commandes sur un appareil hybride ou de les tester avec une souris. Le mode rythmique dispose d'une disposition dédiée en portrait.
- Le rendu procédural historique alloue ses buffers uniquement en cas de repli, pour réduire l'utilisation mémoire avec les illustrations.

Vérifications supplémentaires : `tests/expansion.html` pour le casting, les relais et les mini-jeux ; `node --experimental-default-type=module tests/mobile.mjs` pour onze formats téléphone/tablette et le plein écran de bureau. Vérifications visuelles réalisées avec viewport simulé 390 × 844 et 844 × 390 ; validation sur téléphone physique restant à effectuer.

Les assets servis utilisent des copies WebP optimisées. Les PNG originaux sont conservés sans modification et servent de repli aux navigateurs ne décodant pas WebP.

## Refonte des combats

Douze combattants et douze panoramas supplémentaires : Nyx (punk), Scarlet (actrice), Diya (combattante de Jaipur), Amina (cheffe fictive inspirée du Sahel), Pixel (geek), Ada (nerd), Verse (chanteur hip-hop), Ruby (artiste burlesque adulte), Morgan (gothique), Nora (infirmière), Chiron (centaure) et Bront (cyclope). Leurs prompts figurent dans `REFONTE-ASSETS.json`.

Chaque personnage dispose de six spéciaux directionnels et de deux furies, avec un ensemble de techniques distinct. Les effets comprennent flammes, pieds rotatifs, lames, foudre, projectiles guidés, boomerangs, mines, ondes sonores, boucliers et soins selon le personnage. Le terrain mesure 1 200 unités et la caméra défile dans les décors.

Les 24 poses comportent des dessins intermédiaires de marche et de frappe. Le rendu utilise des transitions courtes et l’interpolation de position entre les pas de simulation. Les pauses d'impact ont été raccourcies. L'ombre reste au sol et s'estompe pendant le saut ; l'aura de pleine jauge ne dessine plus de cercle sous le personnage.

Le manifeste permet une installation en plein écran paysage sur les navigateurs compatibles. Le bouton de plein écran tente également le verrouillage paysage. Les restrictions natives de chaque navigateur continuent de s'appliquer.

`tests/refonte.html` valide les 256 techniques, les effets, les soins, les limites de caméra et le chargement des illustrations. `node --experimental-default-type=module tests/combat.mjs` vérifie les profils et les transitions de pose. Les planches sont chargées par lots de quatre et réduites en mémoire pour limiter le coût sur mobile.

## Animation naturelle et gameplay — nouvelle version

Les 32 planches sont refaites dans un style réaliste, avec matières et visages plus naturels. Les 768 poses se trouvent dans `assets/fighters-v2/` ; les prompts ImageGen sont dans `REALISM-ASSETS.json`. Les anciennes images restent archivées, mais ne sont plus chargées. Le moteur retire les fragments déconnectés et le voile alpha avant le rendu, conserve l’échelle des corps et n’utilise plus de maillage anatomique approximatif, de silhouettes rémanentes, de cercle d’aura ou de traînées en pixels.

La marche démarre et s’arrête progressivement. Les coups disposent de poses intermédiaires de préparation, extension et retour, avec des effets limités à leur fenêtre active. Les positions des projectiles sont interpolées. Les décors ont chacun au moins trois animations attachées au panorama (trains, trafic, eau, rideaux, drapeaux, ventilateurs, écrans, foule, braises selon le lieu). L’option « Effets réduits » les fige.

- **Esquive** : touche physique Q pour J1, pavé numérique + pour J2, P léger + K léger, Select sur manette ou bouton tactile. Coût : 20 POW. Invulnérabilité limitée au milieu du déplacement, récupération vulnérable, délai d’une seconde. Les projections restent efficaces.
- **Garde parfaite** : reculer moins de cinq images avant l’impact. Évite les dégâts résiduels, réduit la durée de garde et rend 6 POW.
- **Dégagement** : poing fort dans les six images précédant une projection simple. Les projections spéciales ne se dégagent pas.
- **Enchaînements** : léger vers lourd sur contact, puis spécial ; certaines techniques confirmées peuvent être annulées en furie. Un coup dans le vide n’ouvre pas d’enchaînement. Les spéciaux lancés dans le vide ne donnent plus d’énergie gratuite.
- **Réactivité** : les appuis brefs pendant les pauses d’impact restent en mémoire. L’entraînement affiche les dégâts du dernier enchaînement. L’ordinateur peut esquiver, punir une récupération et utiliser les soins lorsqu’ils sont utiles.

Contrôle dédié : `tests/natural.html` vérifie les nouvelles règles, le détourage, les 768 poses et la variation visible des 27 décors. Les tests de relais, mini-jeux, spéciaux et formats mobiles restent applicables. Les animations restent basées sur des planches 2D ; ce n’est pas de la capture de mouvement.
