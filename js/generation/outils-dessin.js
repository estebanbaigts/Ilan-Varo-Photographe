/**
 * Aides de dessin Canvas 2D utilisées par les fonctions de js/generation/dessins.js.
 */
import { LARGEUR_TIRAGE as L, HAUTEUR_TIRAGE as H } from '../config.js';

/** Mélange deux couleurs [r, g, b] : t = 0 donne a, t = 1 donne b. */
export const melangerCouleurs = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

/** Convertit [r, g, b] et une opacité en chaîne CSS « rgba(...) ». */
export const rgba = (c, alpha = 1) => `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;

/**
 * Crée un dégradé vertical.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} y0 ordonnée de départ
 * @param {number} y1 ordonnée d'arrivée
 * @param {Array<[number, string]>} arrets liste de [position 0→1, couleur]
 */
export function degradeVertical(ctx, y0, y1, arrets) {
  const degrade = ctx.createLinearGradient(0, y0, 0, y1);
  arrets.forEach(([position, couleur]) => degrade.addColorStop(position, couleur));
  return degrade;
}

/** Dessine un halo lumineux circulaire qui s'estompe vers l'extérieur. */
export function halo(ctx, x, y, rayon, couleur, opacite) {
  const degrade = ctx.createRadialGradient(x, y, 0, x, y, rayon);
  degrade.addColorStop(0, rgba(couleur, opacite));
  degrade.addColorStop(1, rgba(couleur, 0));
  ctx.fillStyle = degrade;
  ctx.fillRect(x - rayon, y - rayon, rayon * 2, rayon * 2);
}

/**
 * Calcule le profil d'une ligne de crête (montagne, dune) : une somme de sinusoïdes
 * à laquelle s'ajoute une petite marche aléatoire pour casser la régularité.
 *
 * @param {() => number} alea générateur aléatoire
 * @param {number} base       hauteur moyenne de la crête (px)
 * @param {number} amplitude  hauteur des ondulations (px)
 * @param {number} frequence  fréquence horizontale des ondulations
 * @returns {Array<[number, number]>} points [x, y] de gauche à droite
 */
export function ligneDeCrete(alea, base, amplitude, frequence) {
  const phase1 = alea() * 10;
  const phase2 = alea() * 10;
  const points = [];
  let derive = 0;
  for (let x = -8; x <= L + 8; x += 4) {
    derive = (derive + (alea() - 0.5) * amplitude * 0.08) * 0.96;
    const y = base
      + Math.sin(x * frequence + phase1) * amplitude
      + Math.sin(x * frequence * 2.9 + phase2) * amplitude * 0.35
      + derive;
    points.push([x, y]);
  }
  return points;
}

/** Remplit la zone située sous une ligne de crête, jusqu'en bas de l'image. */
export function remplirSousLaCrete(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(-10, H + 10);
  points.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.lineTo(L + 10, H + 10);
  ctx.closePath();
  ctx.fill();
}

/** Trace uniquement la ligne de crête (pour un liseré de lumière). */
export function tracerCrete(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

/** Dessine un disque plein. */
export function disque(ctx, x, y, rayon) {
  ctx.beginPath();
  ctx.arc(x, y, rayon, 0, Math.PI * 2);
  ctx.fill();
}
