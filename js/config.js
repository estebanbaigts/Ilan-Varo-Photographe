/**
 * Constantes partagées par tout le site.
 * Les modifier ici suffit pour qu'elles s'appliquent partout.
 */

/** Taille en pixels des canvas dans lesquels on dessine chaque tirage (format portrait 2:3). */
export const LARGEUR_TIRAGE = 640;
export const HAUTEUR_TIRAGE = 960;

/** Taille d'un tirage dans la scène 3D, en unités three.js (même rapport 2:3). */
export const TAILLE_PLAN = { largeur: 1.2, hauteur: 1.8 };

/** Caméra : champ de vision vertical (degrés) et recul par rapport au centre de la scène. */
export const CAMERA = { champ: 40, recul: 6 };

/** Couleur de fond de la scène, identique à la variable CSS --ink. */
export const COULEUR_FOND = 0x0b0c0e;

/**
 * Hauteur visible (en unités 3D) dans le plan z = 0.
 * Sert à dimensionner les formations pour qu'elles tiennent à l'écran.
 */
export const HAUTEUR_VISIBLE = 2 * CAMERA.recul * Math.tan((CAMERA.champ / 2) * Math.PI / 180);

/** Préférences de l'utilisateur, lues une fois au chargement. */
export const PREFERENCES = {
  /** Le système demande de limiter les animations. */
  mouvementReduit: matchMedia('(prefers-reduced-motion: reduce)').matches,
  /** Souris ou pavé tactile (et non un écran tactile) : on affiche le curseur personnalisé. */
  pointeurPrecis: matchMedia('(pointer: fine)').matches,
};

/** Résolution maximale du rendu : plafonnée pour épargner les GPU modestes. */
export const RESOLUTION_MAX = Math.min(window.devicePixelRatio || 1, PREFERENCES.pointeurPrecis ? 2 : 1.5);
