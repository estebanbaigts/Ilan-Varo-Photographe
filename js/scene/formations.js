/**
 * Les quatre dispositions (« formations ») que prennent les tirages selon la section affichée.
 *
 * Chaque fonction calcule la position cible d'UN tirage et l'écrit dans l'objet `sortie` :
 *   { x, y, z, rotX, rotY, rotZ, echelle, opacite }
 * Pendant le défilement, on passe d'une formation à la suivante en mélangeant ces valeurs
 * (voir `melangerFormations`) : c'est ce qui fait se réorganiser les tirages.
 */
import { HAUTEUR_VISIBLE, TAILLE_PLAN } from '../config.js';
import { borner, interpoler } from '../utils.js';

/** Un écran plus haut que large (téléphone en portrait) : formations resserrées. */
const estPortrait = (aspect) => aspect < 0.8;

/** Ramène un angle dans l'intervalle [-π, π] pour que les interpolations restent courtes. */
function normaliserAngle(angle) {
  const tour = Math.PI * 2;
  angle = (angle + Math.PI) % tour;
  if (angle < 0) angle += tour;
  return angle - Math.PI;
}

/**
 * 1. ACCUEIL — Anneau : les tirages sont répartis sur un cylindre vertical qui tourne.
 * @param {number} rotation angle actuel de l'anneau (radians)
 * @param {number} temps    temps écoulé, pour la légère ondulation verticale
 */
export function formationAnneau(index, total, rotation, temps, aspect, sortie) {
  const rayon = estPortrait(aspect) ? 1.9 : 3.3;
  const angle = normaliserAngle((index / total) * Math.PI * 2 + rotation);
  sortie.x = Math.sin(angle) * rayon;
  sortie.y = Math.sin(angle * 2 + temps * 0.5) * 0.22;
  sortie.z = -2.6 + Math.cos(angle) * rayon;
  sortie.rotX = 0;
  sortie.rotY = angle; // chaque tirage regarde vers l'extérieur de l'anneau
  sortie.rotZ = 0;
  sortie.echelle = estPortrait(aspect) ? 0.72 : 1;
  sortie.opacite = 1;
}

/**
 * 2. SÉRIE — Couloir : les tirages alternent à gauche et à droite et s'enfoncent en profondeur.
 * La progression (0 → 1) fait avancer tout le couloir vers la caméra.
 */
export function formationCouloir(index, total, progression, aspect, sortie) {
  const portrait = estPortrait(aspect);
  const espacement = 3.2;
  const cote = index % 2 ? 1 : -1;
  // Le tirage « courant » (index = progression × (total - 1)) se trouve en z = 0
  const z = (progression * (total - 1) - index) * espacement;

  sortie.x = cote * (portrait ? 0.5 : Math.min(2.1, 0.42 * HAUTEUR_VISIBLE * aspect));
  sortie.y = portrait ? 0.55 : ((index % 3) - 1) * 0.14;
  sortie.z = z;
  sortie.rotX = 0;
  sortie.rotY = -cote * (portrait ? 0.15 : 0.38); // légèrement tourné vers le centre
  sortie.rotZ = 0;
  sortie.echelle = portrait ? 0.78 : 1;
  // Disparaît en douceur une fois dépassé, et au loin dans le couloir
  sortie.opacite = borner(1 - (z - 2.2) / 2.2) * borner((z + 22) / 10);
}

/**
 * 3. INDEX — Planche-contact : grille de face, qui s'incline un peu en suivant la souris.
 * Le nombre de colonnes et la taille s'adaptent pour que la grille tienne à l'écran.
 * @param {{x: number, y: number}} souris position lissée de la souris (-1 → 1)
 */
export function formationPlanche(index, total, aspect, souris, sortie) {
  const colonnes = aspect > 1.2 ? 6 : aspect > 0.8 ? 4 : 3;
  const lignes = Math.ceil(total / colonnes);
  const largeurVisible = HAUTEUR_VISIBLE * aspect;
  const marge = { x: 1.18, y: 1.12 }; // espace entre deux tirages, en proportion
  const echelle = Math.min(
    (largeurVisible * 0.86) / (colonnes * TAILLE_PLAN.largeur * marge.x),
    (HAUTEUR_VISIBLE * 0.5) / (lignes * TAILLE_PLAN.hauteur * marge.y),
  );
  const colonne = index % colonnes;
  const ligne = Math.floor(index / colonnes);

  sortie.x = (colonne - (colonnes - 1) / 2) * TAILLE_PLAN.largeur * echelle * marge.x;
  sortie.y = -(ligne - (lignes - 1) / 2) * TAILLE_PLAN.hauteur * echelle * marge.y - HAUTEUR_VISIBLE * 0.1;
  sortie.z = 0;
  sortie.rotX = -souris.y * 0.12;
  sortie.rotY = souris.x * 0.16;
  sortie.rotZ = 0;
  sortie.echelle = echelle;
  sortie.opacite = 1;
}

/**
 * 4. CONTACT — Dérive : les tirages flottent au loin, semi-transparents, en tournant lentement.
 * @param {{x, y, z, rotX, rotY, vitesse}} derive position de départ propre à chaque tirage
 */
export function formationDerive(index, derive, temps, sortie) {
  sortie.x = derive.x;
  sortie.y = derive.y + Math.sin(temps * derive.vitesse + index) * 0.3;
  sortie.z = derive.z;
  sortie.rotX = derive.rotX + temps * derive.vitesse * 0.3;
  sortie.rotY = derive.rotY + temps * derive.vitesse * 0.4;
  sortie.rotZ = 0;
  sortie.echelle = 0.75;
  sortie.opacite = 0.3;
}

/** Mélange deux formations : t = 0 donne `a`, t = 1 donne `b`. Le résultat va dans `sortie`. */
export function melangerFormations(a, b, t, sortie) {
  for (const cle in a) sortie[cle] = interpoler(a[cle], b[cle], t);
  return sortie;
}

/** Crée un objet vide au bon format, à réutiliser d'une image à l'autre (évite d'allouer). */
export const creerPose = () => ({ x: 0, y: 0, z: 0, rotX: 0, rotY: 0, rotZ: 0, echelle: 1, opacite: 1 });
