/**
 * « Développement » des tirages : dessine une image puis lui donne l'aspect
 * d'un scan argentique (grain, vignettage, numéro de vue dans la marge).
 */
import { LARGEUR_TIRAGE as L, HAUTEUR_TIRAGE as H } from '../config.js';
import { creerAleatoire, deuxChiffres } from '../utils.js';
import { TIRAGES } from '../donnees/tirages.js';
import { DESSINS } from './dessins.js';

/**
 * Produit le canvas d'un tirage.
 * @param {number} index position du tirage dans TIRAGES
 * @returns {HTMLCanvasElement}
 */
export function developperTirage(index) {
  const canvas = document.createElement('canvas');
  canvas.width = L;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const alea = creerAleatoire(1337 + index * 97); // graine propre à chaque tirage

  DESSINS[TIRAGES[index].dessin](ctx, alea);

  // Remet le contexte à zéro au cas où un dessin aurait laissé un réglage actif
  ctx.filter = 'none';
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  ajouterGrain(ctx, alea);
  ajouterVignettage(ctx);
  ajouterNumeroDeVue(ctx, index);
  return canvas;
}

/** Ajoute un bruit monochrome à chaque pixel, comme le grain d'une pellicule. */
function ajouterGrain(ctx, alea, intensite = 30) {
  const image = ctx.getImageData(0, 0, L, H);
  const pixels = image.data; // suite de valeurs [r, g, b, a, r, g, b, a, ...]
  for (let p = 0; p < pixels.length; p += 4) {
    const bruit = (alea() - 0.5) * intensite;
    pixels[p] += bruit;
    pixels[p + 1] += bruit;
    pixels[p + 2] += bruit;
  }
  ctx.putImageData(image, 0, 0);
}

/** Assombrit doucement les bords de l'image. */
function ajouterVignettage(ctx) {
  const degrade = ctx.createRadialGradient(L / 2, H / 2, H * 0.25, L / 2, H / 2, H * 0.75);
  degrade.addColorStop(0, 'rgba(0,0,0,0)');
  degrade.addColorStop(1, 'rgba(0,0,0,.45)');
  ctx.fillStyle = degrade;
  ctx.fillRect(0, 0, L, H);
}

/** Inscrit le numéro de vue, à la manière des marquages imprimés sur le bord d'un film. */
function ajouterNumeroDeVue(ctx, index) {
  ctx.font = '500 13px "IBM Plex Mono", monospace';
  ctx.fillStyle = 'rgba(255,236,190,.55)';
  ctx.fillText(`${deuxChiffres(index + 1)}A  ▸`, 18, H - 18);
}

/**
 * Crée une petite texture de bruit pour le voile de grain posé sur toute la page.
 * @returns {string} image au format data URL, utilisable en background-image
 */
export function creerTextureGrain(taille = 180) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = taille;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(taille, taille);
  for (let p = 0; p < image.data.length; p += 4) {
    const gris = Math.random() * 255;
    image.data[p] = image.data[p + 1] = image.data[p + 2] = gris;
    image.data[p + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}
