/**
 * Shaders GLSL du site.
 *
 * Un shader est un petit programme exécuté par la carte graphique :
 *  - le « vertex shader » place chaque sommet du maillage ;
 *  - le « fragment shader » calcule la couleur de chaque pixel.
 */

/* -----------------------------------------------------------------------------
   1. Tirages de la galerie
   -------------------------------------------------------------------------- */

/**
 * Uniforms (paramètres envoyés depuis JavaScript) :
 *  uTemps     temps écoulé en secondes
 *  uVitesse   vitesse de défilement lissée (environ -1 à 1)
 *  uSurvol    0 → 1 quand la souris survole le tirage
 *  uSouris    position de la souris sur le tirage, en coordonnées de texture (0 → 1)
 */
export const VERTEX_TIRAGE = /* glsl */ `
  uniform float uTemps;
  uniform float uVitesse;
  uniform float uSurvol;
  uniform vec2 uSouris;

  varying vec2 vUv;
  varying float vOnde;

  void main() {
    vUv = uv;
    vec3 p = position;

    // Le tirage se courbe comme une feuille quand on fait défiler vite
    float courbure = sin(uv.y * 3.14159);
    p.z += courbure * uVitesse * 0.55;
    p.x += courbure * uVitesse * 0.08;

    // Onde circulaire qui part du curseur, amortie avec la distance
    float ecart = distance(uv, uSouris);
    float onde = sin(ecart * 22.0 - uTemps * 6.0) * exp(-ecart * 5.0) * 0.07 * uSurvol;
    p.z += onde;
    vOnde = onde;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

/**
 * Uniforms supplémentaires :
 *  uTexture     image du tirage
 *  uSaturation  0 = noir et blanc, 1 = couleurs d'origine
 *  uOpacite     transparence globale
 *  uRevelation  0 → 1 : le tirage apparaît de bas en haut au chargement
 */
export const FRAGMENT_TIRAGE = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uVitesse;
  uniform float uSurvol;
  uniform float uSaturation;
  uniform float uOpacite;
  uniform float uRevelation;

  varying vec2 vUv;
  varying float vOnde;

  void main() {
    // Léger zoom dans l'image, accentué au survol ; l'onde déforme aussi l'image
    vec2 uv = (vUv - 0.5) * mix(0.94, 0.86, uSurvol) + 0.5;
    uv += vOnde * 0.25;

    // Décalage chromatique : rouge et bleu lus à des positions un peu différentes
    float decalage = uVitesse * 0.018 + vOnde * 0.06;
    vec3 couleur = vec3(
      texture2D(uTexture, uv + vec2(decalage, 0.0)).r,
      texture2D(uTexture, uv).g,
      texture2D(uTexture, uv - vec2(decalage, 0.0)).b
    );

    // Passage en noir et blanc légèrement réchauffé (virage), dosé par uSaturation
    float luminance = dot(couleur, vec3(0.299, 0.587, 0.114));
    vec3 virage = vec3(luminance) * vec3(1.02, 1.0, 0.97);
    couleur = mix(virage, couleur, uSaturation);

    // Révélation de bas en haut, avec un liseré lumineux sur le bord qui monte
    float bord = uRevelation * 1.15 - 0.075;
    if (vUv.y > bord + 0.075) discard;
    couleur += smoothstep(bord - 0.075, bord + 0.075, vUv.y) * 0.6;

    gl_FragColor = vec4(couleur, uOpacite);
  }
`;

/* -----------------------------------------------------------------------------
   2. Transition 3D de la visionneuse
   Le tirage est découpé en tuiles. Chaque tuile pivote de 180° autour de son
   axe vertical, avec un léger décalage dans le temps, et révèle au verso le
   morceau correspondant du tirage suivant.
   -------------------------------------------------------------------------- */

/**
 * Attributs propres à chaque sommet :
 *  aCentre    centre de la tuile à laquelle appartient le sommet
 *  aUvCentre  coordonnées de texture de ce centre
 *  aGrille    (colonne 0 → 1, ligne 0 → 1, valeur aléatoire) pour échelonner les départs
 * Uniforms :
 *  uProgression  0 → 1 sur toute la durée de la transition
 *  uDirection    1 = vers la droite (suivant), -1 = vers la gauche (précédent)
 */
export const VERTEX_TUILES = /* glsl */ `
  attribute vec3 aCentre;
  attribute vec2 aUvCentre;
  attribute vec3 aGrille;

  uniform float uProgression;
  uniform float uDirection;

  varying vec2 vUv;
  varying vec2 vUvCentre;
  varying float vEclairage;
  varying float vFace;

  void main() {
    // Moment de départ de la tuile : surtout selon sa colonne (vague horizontale),
    // un peu selon sa ligne et un peu au hasard pour un rendu organique
    float colonne = uDirection > 0.0 ? aGrille.x : 1.0 - aGrille.x;
    float depart = colonne * 0.72 + aGrille.y * 0.16 + aGrille.z * 0.12;
    float avancee = smoothstep(0.0, 1.0, clamp((uProgression - depart * 0.55) / 0.45, 0.0, 1.0));

    float angle = avancee * 3.14159265 * uDirection;
    float milieu = sin(avancee * 3.14159265); // 0 au début et à la fin, 1 à mi-rotation

    // La tuile rétrécit un peu pendant qu'elle tourne pour laisser voir les joints
    vec3 p = position * (1.0 - 0.18 * milieu);

    // Rotation autour de l'axe vertical (Y)
    vec3 tournee = vec3(
      p.x * cos(angle) + p.z * sin(angle),
      p.y,
     -p.x * sin(angle) + p.z * cos(angle)
    );

    // Pendant la rotation, la tuile avance vers le spectateur et se décale un peu
    tournee.z += milieu * 0.32;
    tournee.y += milieu * 0.05 * (aGrille.z - 0.5);

    // Ombrage : la tuile s'assombrit quand on la voit de profil
    vEclairage = 0.45 + 0.55 * abs(cos(angle));
    // Face visible déduite de l'angle (plus fiable que gl_FrontFacing selon les GPU)
    vFace = cos(angle);
    vUv = uv;
    vUvCentre = aUvCentre;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(aCentre + tournee, 1.0);
  }
`;

export const FRAGMENT_TUILES = /* glsl */ `
  uniform sampler2D uDepart;
  uniform sampler2D uArrivee;

  varying vec2 vUv;
  varying vec2 vUvCentre;
  varying float vEclairage;
  varying float vFace;

  void main() {
    vec3 couleur;
    if (vFace > 0.0) {
      couleur = texture2D(uDepart, vUv).rgb;
    } else {
      // Au verso, l'image apparaîtrait inversée : on la retourne
      // horizontalement autour du centre de la tuile
      vec2 uvVerso = vec2(2.0 * vUvCentre.x - vUv.x, vUv.y);
      couleur = texture2D(uArrivee, uvVerso).rgb;
    }
    gl_FragColor = vec4(couleur * vEclairage, 1.0);
  }
`;
