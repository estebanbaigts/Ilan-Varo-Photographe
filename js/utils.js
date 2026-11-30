/**
 * Petites fonctions mathématiques utilisées partout dans les animations.
 */

/** Contraint une valeur entre un minimum et un maximum (0 et 1 par défaut). */
export const borner = (valeur, min = 0, max = 1) => Math.min(max, Math.max(min, valeur));

/** Interpolation linéaire : renvoie a quand t = 0, b quand t = 1. */
export const interpoler = (a, b, t) => a + (b - a) * t;

/** Courbe d'accélération puis de décélération (cubique). Entrée et sortie entre 0 et 1. */
export const lisser = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Courbe qui démarre vite et ralentit fortement à la fin. */
export const ralentir = (t) => 1 - Math.pow(1 - t, 4);

/** Écrit un nombre sur deux chiffres : 7 → "07". */
export const deuxChiffres = (n) => String(n).padStart(2, '0');

/**
 * Générateur de nombres pseudo-aléatoires déterministe (algorithme « mulberry32 »).
 * Avec la même graine, on obtient toujours la même suite de nombres :
 * chaque tirage est donc identique d'un chargement à l'autre.
 *
 * @param {number} graine
 * @returns {() => number} fonction qui renvoie un nombre entre 0 (inclus) et 1 (exclu)
 */
export function creerAleatoire(graine) {
  return function () {
    graine |= 0;
    graine = (graine + 0x6d2b79f5) | 0;
    let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Lissage indépendant de la fréquence d'affichage.
 * Renvoie le coefficient à passer à `interpoler` pour qu'une valeur rattrape sa cible
 * à la même vitesse, que l'écran tourne à 60 ou à 120 images par seconde.
 *
 * @param {number} reste   part de l'écart qui subsiste au bout d'une seconde (ex. 0,001)
 * @param {number} duree   durée de l'image en secondes
 */
export const coefficientDeSuivi = (reste, duree) => 1 - Math.pow(reste, duree);
