# Ilan Varo — Portfolio photographe en 3D

**🌐 Voir le site en ligne : [https://estebanbaigts.github.io/Ilan-Varo-Photographe/](https://estebanbaigts.github.io/Ilan-Varo-Photographe/)**

Site vitrine d'un photographe (personnage fictif), construit avec **three.js**.
Les douze tirages sont générés en temps réel dans des `<canvas>` : le site ne
contient aucune image et fonctionne sans étape de compilation.

## Ce que fait le site

| Section | Animation |
| --- | --- |
| Chargement | Compteur 0 → 100 pendant le « développement » des 12 tirages, puis rideau qui se lève. |
| Accueil | Les tirages forment un anneau 3D qui tourne, suit la souris et accélère au défilement. |
| Série | L'anneau se déplie en couloir : on avance dans la série, le tirage au centre reprend ses couleurs. |
| Planche-contact | Les tirages se rangent en grille ; au survol, une onde part du curseur et révèle la couleur. |
| Visionneuse | Au clic, le tirage s'agrandit depuis sa position. ← / → : transition 3D en tuiles qui pivotent. |
| Contact | Les tirages dérivent en arrière-plan derrière l'adresse e-mail. |

Effets transverses : déformation et décalage chromatique proportionnels à la
vitesse de défilement, grain argentique, poussière en suspension, curseur
personnalisé et résolution adaptative pour rester fluide (objectif 60 i/s).

## Lancer le projet en local

Le code utilise des modules JavaScript (`import`), qui ne fonctionnent pas en
ouvrant `index.html` directement depuis le disque. Il faut un petit serveur :

```bash
python3 -m http.server 8000
```

puis ouvrir <http://localhost:8000>.

Avec Node.js, `npx serve .` fonctionne aussi.

## Déploiement

Le dossier est un site statique : il se déploie tel quel sur Vercel, Netlify
ou GitHub Pages, sans configuration ni build.

## Organisation du code

```
index.html                     Structure de la page (sections, HUD, visionneuse)
css/style.css                  Styles, thème, responsive
js/
├── main.js                    Point d'entrée : assemble tout et fait tourner la boucle d'animation
├── config.js                  Constantes partagées (tailles, caméra, préférences utilisateur)
├── utils.js                   Petites fonctions mathématiques (interpolation, courbes, aléatoire)
├── donnees/tirages.js         Titres, lieux et réglages de prise de vue des 12 tirages
├── generation/
│   ├── outils-dessin.js       Aides de dessin Canvas 2D (dégradés, halos, crêtes)
│   ├── dessins.js             Les 12 « photos » dessinées de façon procédurale
│   └── developpement.js       Finition façon argentique (grain, vignettage, numéro de vue)
├── scene/
│   ├── shaders.js             Shaders GLSL (tirages et transition en tuiles)
│   ├── formations.js          Les 4 dispositions des tirages : anneau, couloir, planche, dérive
│   └── galerie.js             Scène three.js : rendu, tirages, poussière, survol, résolution adaptative
├── visionneuse/
│   ├── visionneuse.js         Ouverture/fermeture d'un tirage en grand et fiche technique
│   └── transition-tuiles.js   Transition 3D entre deux tirages
└── interface/
    ├── curseur.js             Curseur personnalisé
    ├── hud.js                 Compteur de vue, bande de film, réglages affichés
    └── contact.js             Bouton « Copier l'adresse »
```

## Remplacer les images générées par de vraies photos

Dans `js/scene/galerie.js`, la méthode `definirTirage(index, source)` accepte
n'importe quelle source d'image utilisable par une texture three.js
(`<canvas>`, `<img>` chargée…). Il suffit de charger vos fichiers (format
portrait 2:3 conseillé) et de les passer à cette méthode à la place des
canvas produits par `developperTirage()` dans `js/main.js`. Les informations
affichées se modifient dans `js/donnees/tirages.js`.

## Accessibilité et performances

- Si le système demande de **réduire les animations**, la rotation ralentit,
  les déformations sont désactivées et la visionneuse utilise un simple fondu.
- La résolution du rendu 3D s'ajuste en continu selon la fluidité mesurée.
- Appuyer sur **F** affiche un compteur d'images par seconde.
- Sans WebGL, une grille d'images simple remplace la scène 3D.
