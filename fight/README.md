# Furie ’98 — World Tour

Jeu de combat autonome, sans dépendance ni compilation. Ouvrir depuis un serveur HTTP, par exemple `python3 -m http.server 8765` depuis le dossier parent, puis visiter `http://127.0.0.1:8765/fight/`.

## Personnages et décors

Chaque combattant dispose de 40 poses réparties entre une planche de 24 poses et une seconde de 16. Le jeu charge les portraits et trois panoramas au lancement, puis les planches et le décor de la rencontre. Les portraits de sélection et de duel sont extraits directement de huit planches en haute définition.

Pour la marche en garde, le moteur articule la pose debout. Le pied d'appui se déplace en sens inverse du déplacement du corps. Le pied libre se soulève et revient à son prochain point de contact. Le calcul se fait après la résolution des collisions pour qu'un combattant arrêté par un mur cesse de marcher. Chiron utilise quatre appuis décalés. Les épaules et les avant-bras suivent des trajectoires décalées, avec des repères calibrés sur chaque garde. Les directs et les coups de pied debout suivent des trajectoires articulées, de la préparation au retour en garde. Un enchaînement reprend les angles du geste précédent. Chiron conserve ses frappes illustrées avec les sabots. Les rotations et les techniques aériennes utilisent des poses distinctes, sans superposition de silhouettes pendant les attaques.

Le bouclier d’Ada se déploie comme un astrolabe. Ses trois étoiles indiquent les charges disponibles et son champ hexagonal réagit aux impacts. La commande reste **arrière + SP**. Les mouvements restent des animations 2D et certaines techniques partagent des poses.

Les 27 panoramas ont été refaits avec des matières réalistes. Les animations sont placées dans les coordonnées de chaque décor. Au sanctuaire, l'eau tombe devant la falaise et soulève des embruns. Les cuves du laboratoire bouillonnent, des arcs électriques parcourent le réacteur et les projecteurs du stade balayent la pelouse. Les effets de feu ont des séquences différentes pour le lancer, les flammes au sol et l'impact. L'option « Effets réduits » désactive les animations d'ambiance et les éclairages additionnels.

Les images du jeu ont été créées avec ImageGen intégré. Les fichiers WebP, les prompts et les correspondances des nouveaux visuels sont dans `assets/cinema/` et `CINEMA-ASSETS.json`. Les autres poses de base viennent de `assets/fighters-v2/` et de `REALISM-ASSETS.json`. Les anciens visuels et leurs descriptions sont conservés dans le dépôt pour l'historique.

## Menu, musique et voix

Le menu donne directement accès aux cinq modes de combat et aux trois défis. L’illustration d’accueil originale réunit Akio et Nyx. Barlow Condensed et Inter sont hébergées dans `assets/fonts/` avec leurs licences OFL.

Neuf compositions originales de 32 mesures se répartissent entre les 27 arènes. La musique change d’intensité quand la vie baisse. Chacun des 32 combattants possède son propre enregistrement vocal. Les 487 extraits proviennent de 32 sources différentes. Les prises alternent selon le combattant et l’action. Le jeu charge les voix des participants pendant la présentation et réduit brièvement le niveau de la musique sous les cris les plus marqués. Les fichiers sont hébergés avec le jeu. Voir les [interprètes, sources et licences](assets/voices/credits.html).

Dans **Réglages**, choisissez une arène pour écouter son thème et choisissez un combattant et une réaction, puis appuyez sur **Tester la voix**. Un nouvel appui permet d’entendre une autre prise. Les flèches à côté du nom font écouter la même réaction avec la voix précédente ou suivante. Les volumes de la musique, des effets et des voix sont indépendants et mémorisés dans le navigateur.

## Commandes

- J1 : positions physiques WASD (ZQSD sur AZERTY), U/I poings, J/K pieds, Espace spécial.
- J2 : flèches, O/P poings, L/M sur AZERTY (L/; sur QWERTY) pieds, Maj droite spécial.
- Solo : flèches aussi disponibles pour J1. Reculer bloque ; avant deux fois déclenche la course.
- Espace + direction : spécial. Espace + coup fort : furie avec la jauge pleine.
- Échap/Entrée : pause. F2 : son. V : filtre CRT.
- Entraînement : R remet les positions et la vie ; B active la garde immobile du mannequin. Vie récupérée au repos, furie illimitée et chrono arrêté.

Manettes et commandes tactiles sont conservées. Les modes et les portraits sont sélectionnables à la souris. La perte de focus met le combat en pause.

## Vérification

Visiter `fight/tests/` sur le serveur local : 4 000 pas de simulation pour chacun des huit combattants d’origine, contrôles du mode entraînement et rendu hors ligne des 32 mesures des neuf morceaux, avec validation du signal et de sa crête. Les vérifications de syntaxe s'effectuent avec `node --experimental-default-type=module --check src/main.js` (et les autres modules).

## Publication

Remplacer le dossier `fight` du dépôt `Koulfi/Drive` par ce dossier complet, y compris `assets`, puis publier sur la branche utilisée par GitHub Pages. Le workflow construit le jeu de course à la racine et publie le jeu de combat dans `dist/fight`. Le dossier des modules est versionné à partir de leur contenu. Les panoramas et les planches sont servis en WebP.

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

## Les trois défis

- **Casse express** dure 45 secondes. Brisez les piles de caisses, les cibles mobiles, les blocs de glace et les fûts. Ces derniers demandent deux coups distincts. Chaque série de quatre réussites augmente le multiplicateur jusqu'à ×4.
- **Zone d’esquive** dure 30 secondes. Surveillez la direction annoncée, sautez au-dessus des pneus, baissez-vous sous les balles hautes et frappez les ballons pour marquer davantage. Vous disposez de trois vies.
- **Studio rythme** propose 60 notes au tempo de l'arène. Jouez la grosse caisse, la caisse claire, les congas ou la cymbale avec U, I, J et K ou en touchant directement les instruments à l'arrivée des notes sur la ligne. Une frappe parfaite rapporte dix points.

Chaque épreuve conserve son record sur l'appareil. Les tests utilisent une sauvegarde désactivée.

## Mobile et plein écran

Le haut-parleur de la barre mobile et le bouton du menu commandent le même son. Une icône ambrée indique que le navigateur attend un geste. Le jeu réessaie à la fin du toucher et au retour dans l’application. Si le combat est en pause, reprenez-le pour relancer la musique. Le mode muet reste actif après une interruption.

- Sur écran tactile, sélectionner un mode ouvre une vue dédiée au jeu et tente d'activer le plein écran natif depuis le geste de l'utilisateur.
- Si le navigateur refuse le plein écran natif, la vue immersive CSS conserve l'arène et les commandes à la taille du viewport disponible ; elle ne peut pas forcer la disparition des barres du navigateur.
- En paysage immersif, le combat occupe toute la largeur et toute la hauteur ; les commandes transparentes se superposent à l'arène. En portrait, une zone inférieure est réservée aux commandes. Le ratio de l'image est conservé.
- Les encoches, les marges système et les variations de hauteur du navigateur sont prises en compte avec `safe-area-inset-*`, `viewport-fit=cover` et `visualViewport`.
- La barre supérieure donne accès aux modes, au plein écran, à la pause et à l'action contextuelle : replacer, relais ou rejouer. « Modes » sort de la vue immersive.
- Une rotation remet les commandes à zéro et met un combat actif en pause. Les captures tactiles sont relâchées lors d'une annulation ou perte de focus.
- La case « Tactile » permet de forcer les commandes sur un appareil hybride ou de les tester avec une souris. Le mode rythmique dispose d'une disposition dédiée en portrait.

## Combattants et techniques

Les sauts suivent la vitesse verticale et la hauteur du combattant, avec une flexion des jambes à la réception. Le pivot du bassin, le mouvement des épaules et le passage du talon en profondeur accompagnent les coups rotatifs. Les enchaînements reprennent la position des membres au moment où le coup précédent est interrompu. Maya lance désormais un dossier dont les feuilles se détachent en vol. Son piège prend la forme d’une horloge.

La seconde série regroupe Nyx, Scarlet, Diya, Amina, Pixel, Ada, Verse, Skye, Morgan, Nora, Chiron et Bront. Skye, la cheerleader, combat au Stade des étoiles.

Chaque personnage dispose de six spéciaux directionnels et de deux furies, avec un ensemble de techniques distinct. Les effets comprennent flammes, pieds rotatifs, lames, foudre, projectiles guidés, boomerangs, mines, ondes sonores, boucliers et soins selon le personnage. Le terrain mesure 1 200 unités et la caméra défile dans les décors.

Le terrain défile avec la caméra. L'ombre reste au sol et s'estompe pendant le saut. Le manifeste permet une installation en plein écran paysage sur les navigateurs compatibles.

- **Esquive**. Au sol, utilisez Maj gauche ou U + J pour J1, le + du pavé numérique ou O + L pour J2, Select sur manette ou le bouton tactile. Maintenez la direction arrière pour reculer. Chaque manche commence avec au moins 20 POW, le prix d’une esquive. La protection contre les frappes commence dès la première image et dure 0,25 seconde. Les projections restent efficaces. La recharge dure 0,7 seconde.
- **Déplacements**. Marche accélérée de 12 % en avant et en arrière, courses plus rapides et portée horizontale des sauts légèrement augmentée. L’élan accompagne les transitions entre les appuis, le saut et les techniques spéciales.
- **Garde parfaite** : reculer moins de cinq images avant l’impact. Évite les dégâts résiduels, réduit la durée de garde et rend 6 POW.
- **Entrée en combat et provocation**. Chaque combattant joue son entrée pendant le compte à rebours. Relâchez les directions et appuyez sur F (J1), N (J2), le stick gauche (L3) ou **Provoquer** sur mobile. Vous restez vulnérable pendant le geste. Après 0,3 s, vous pouvez l’interrompre en vous déplaçant, en vous protégeant ou en attaquant. Le bouton tactile s’éclaircit quand la provocation redevient disponible.
- **Prise avant et projection arrière**. Au contact, maintenez avant ou arrière et appuyez sur poing fort (I pour J1, P pour J2, P+ sur mobile). La projection arrière inverse les positions, même dos au mur. Chacun des 32 personnages a son rythme de saisie, sa hauteur de levée et ses trajectoires de projection.
- **Dégagement**. Appuyez une fois sur poing fort juste avant le contact ou pendant les quatre premiers temps de simulation de la saisie ordinaire. Maintenir le bouton ne suffit pas. Les quatre prises spéciales restent garanties une fois la saisie réussie.
- **Contre**. Après une garde parfaite contre une frappe rapprochée au sol, appuyez sur poing léger (U pour J1, O pour J2, P sur mobile) pendant la pause d’impact ou dans les 11 images suivantes. Chaque combattant riposte avec un coup personnel. Sur une touche réussie, enchaînez avec Spécial.
- **Enchaînements** : léger vers lourd sur contact, puis spécial ; certaines techniques confirmées peuvent être annulées en furie. Un coup dans le vide n’ouvre pas d’enchaînement. Les spéciaux lancés dans le vide ne donnent plus d’énergie gratuite.
- **Réactivité** : les appuis brefs pendant les pauses d’impact restent en mémoire. L’entraînement affiche les dégâts du dernier enchaînement. L’ordinateur peut esquiver, punir une récupération et utiliser les soins lorsqu’ils sont utiles.

## Enchaînements

Le **Dojo** du menu présente les 32 combattants dans leur arène. Sélectionnez un nom pour voir sa garde, sa marche et son recul. Les boutons **Saut** et **Esquive** montrent le déplacement avant puis arrière. Le menu **Gestes, spéciaux et furies** présente les réactions aux frappes hautes et basses, la garde, la chute suivie du relevé, la victoire et les coups de poing et de pied. Il propose aussi les six techniques et les deux furies du personnage et affiche la commande à reproduire. En changeant de combattant, le Dojo conserve le geste sélectionné. Les deux boutons de combinaison montrent les frappes à vitesse normale ou au ralenti. **S’entraîner** ouvre directement la rencontre avec ce combattant.

Choisissez **Entrée en combat** ou **Provocation** dans le Dojo pour voir les deux gestes propres à chaque combattant. La [planche des 32 combattants](tests/presence.html) permet aussi de comparer les appuis au sol, les poses de K.-O. et les trois temps d’un coup de pied. Le genou monte avant le déploiement du tibia et reste levé pendant le retour du talon. Lors d’un enchaînement, les épaules et le bassin conservent leur élan entre les frappes.

Dans **Prises et contres**, comparez les quatre démonstrations de chaque combattant en conservant la même action au changement de personnage. Le partenaire reçoit de véritables commandes de combat. Au sol, le bassin, les épaules, les mains et les talons se posent à des instants différents. Les appuis se resserrent au relevé, tandis que le corps se relâche après un K.-O.

Chaque combattant possède deux séries personnelles à trois frappes. Les deux premiers appuis sont communs aux deux séries d’un même personnage. La dernière touche choisit une finition du poing ou du pied. Pour Akio, essayez U → U → I ou U → U → K. Sur l’écran tactile, ces commandes correspondent à P → P → P+ et P → P → K+. Relâchez la direction et appuyez une fois par coup. Les deux premières frappes doivent toucher un adversaire debout. L’entraînement affiche la progression en haut de l’écran.

Les profils règlent le temps d’appui, la longueur du pas, la hauteur du pied, le mouvement des épaules et la garde. Le centaure avance au trot diagonal. Les séries changent de bras, déplacent le poids du corps et donnent à chaque style un angle de frappe et une récupération propres. Les 64 séquences se jouent avec les quatre boutons de frappe habituels.

Après un direct léger, saisissez le poing fort ou le pied fort puis le spécial, en conservant la direction voulue au moment de presser le bouton. Le jeu mémorise ces appuis pendant la pause d’impact. Le pied haut peut déboucher sur un spécial s’il a touché l’adversaire. S’il est bloqué ou frappe dans le vide, il faut terminer la récupération.

La marche, les appuis bas, les frappes et la garde utilisent les mêmes articulations. Le poing suit une trajectoire guidée et le coude se replie avant un nouveau direct. Sur un enchaînement poing-pied, la jambe démarre pendant le retour du bras. Les appuis se décalent selon le pied au sol. À l’impact, les épaules et le buste continuent de bouger pendant la courte pause du jeu.

## Vérifications complémentaires

- [Le banc d’essai vocal](tests/voices.html) charge chaque voix et mesure le signal produit par le navigateur.
- `node --experimental-default-type=module tests/flow.mjs` contrôle les trajectoires des bras et les pauses d’impact.
- `node --experimental-default-type=module tests/responses.mjs` compare les réactions des 32 combattants, vérifie les K.-O. des deux côtés et suit les trajectoires des bras et des jambes.
- `node --experimental-default-type=module tests/mobility.mjs` vérifie les trajectoires, la protection de l’esquive, les sauts anticipés, les deux puissances des spéciaux et les 320 démonstrations de mobilité et de techniques.
- `node --experimental-default-type=module tests/styles.mjs` reproduit les 64 séries des deux côtés, à plusieurs distances et cadences, avec défense, sans contact et avec des doubles appuis rapides.
- `node --experimental-default-type=module tests/chains.mjs` vérifie les transitions et les enchaînements en match pour les 32 combattants.

- `node --experimental-default-type=module tests/responsiveness.mjs` contrôle les appuis très brefs, les pauses d’impact, les directions d’esquive, la recharge, les vitesses de marche et les transitions en plein saut.
- `node --experimental-default-type=module tests/presence.mjs` vérifie les 64 gestes d’entrée et de provocation, leurs commandes et interruptions, 512 transitions entre frappes et les appuis au sol.
- `node --experimental-default-type=module tests/grappling.mjs` vérifie les prises dans les deux sens et près des murs, les contres, le dégagement, le relais, les appuis au sol et les 128 démonstrations du Dojo correspondantes.
- `node --experimental-default-type=module tests/soundtrack.mjs` vérifie les 487 prises pour les 224 combinaisons de combattant et de réaction et les neuf thèmes aux deux intensités.

- `node --experimental-default-type=module tests/cinema.mjs` contrôle les appuis, les arrêts au mur, les objets, les trajectoires et les trois tempos.
- `node --experimental-default-type=module tests/combat.mjs` contrôle les profils et les transitions de pose.
- `node --experimental-default-type=module tests/mobile.mjs` vérifie les formats de téléphone et de tablette.
- `node --experimental-default-type=module tests/movement.mjs` vérifie le cycle des bras, les transitions, le retour en garde et le bouclier.
- `node --experimental-default-type=module tests/flight.mjs` échantillonne les 256 techniques à deux puissances et contrôle les trois directions du saut.
- `node --experimental-default-type=module tests/audio.mjs` simule refus, interruptions, reprise et mode muet. [Le test sonore](tests/audio.html) mesure le signal musical avant et après suspension du navigateur.
- [Le studio des techniques](tests/techniques.html) présente les enchaînements, les balayages, les sauts, les spéciaux et les furies à trois vitesses ou sur une planche de vingt poses, avec et sans effets.
- [Le décomposé des mouvements](tests/movement.html) permet de choisir un personnage et de revoir la marche et les coups à vitesse normale, à mi-vitesse ou au quart de la vitesse.
- `tests/natural.html` contrôle le détourage, les 1 280 poses, les règles de combat et la variation visible des 27 décors.
- `tests/refonte.html` et `tests/expansion.html` contrôlent les techniques, les relais et les défis.
- `tests/studio.html` permet d'examiner les appuis au ralenti, les portraits, les arènes, les défis et les flammes.
