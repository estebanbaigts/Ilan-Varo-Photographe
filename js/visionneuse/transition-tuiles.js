/**
 * Transition 3D entre deux tirages de la visionneuse.
 *
 * Un second moteur three.js, plus petit, dessine dans un canvas posé exactement
 * sur l'image de la visionneuse. Le tirage y est découpé en tuiles qui pivotent
 * une à une (voir VERTEX_TUILES dans scene/shaders.js).
 * Le canvas n'est visible que pendant la transition.
 */
import * as THREE from 'three';
import { creerAleatoire, lisser } from '../utils.js';
import { VERTEX_TUILES, FRAGMENT_TUILES } from '../scene/shaders.js';

const COLONNES = 9;
const LIGNES = 13;
/** Le canvas déborde de l'image (× 1,5) pour que les tuiles ne soient pas coupées en avançant. */
const DEBORD = 1.5;
/** Dimensions du tirage dans cette petite scène (rapport 2:3). */
const LARGEUR = 1;
const HAUTEUR = 1.5;
const DUREE_MS = 1500;

export class TransitionTuiles {
  /**
   * @param {HTMLElement} conteneur  élément dans lequel insérer le canvas
   * @param {HTMLElement} avant      le canvas est inséré juste avant cet élément
   */
  constructor(conteneur, avant) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'lb-gl';
    this.canvas.setAttribute('aria-hidden', 'true');
    conteneur.insertBefore(this.canvas, avant);

    this.rendu = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: window.devicePixelRatio < 1.5,
      alpha: true, // fond transparent : on voit le voile flouté derrière
      stencil: false,
    });
    this.rendu.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.rendu.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();
    // Caméra placée pour que le tirage occupe exactement l'image, marge de débord comprise
    this.camera = new THREE.PerspectiveCamera(30, LARGEUR / HAUTEUR, 0.1, 50);
    this.camera.position.z = (HAUTEUR * DEBORD / 2) / Math.tan((15 * Math.PI) / 180);

    this.materiau = new THREE.ShaderMaterial({
      vertexShader: VERTEX_TUILES,
      fragmentShader: FRAGMENT_TUILES,
      side: THREE.DoubleSide,
      transparent: true,
      uniforms: {
        uDepart: { value: null },
        uArrivee: { value: null },
        uProgression: { value: 0 },
        uDirection: { value: 1 },
      },
    });
    this.maillage = new THREE.Mesh(this.#creerGeometrieTuiles(), this.materiau);
    this.scene.add(this.maillage);
  }

  /**
   * Construit une géométrie composée de COLONNES × LIGNES petits rectangles indépendants.
   * Chaque sommet connaît le centre de sa tuile, ce qui permet au shader de faire
   * tourner chaque tuile sur elle-même.
   */
  #creerGeometrieTuiles() {
    const positions = [], centres = [], uvCentres = [], uvs = [], grille = [], indices = [];
    const largeurTuile = LARGEUR / COLONNES;
    const hauteurTuile = HAUTEUR / LIGNES;
    const alea = creerAleatoire(7);

    for (let ligne = 0; ligne < LIGNES; ligne++) {
      for (let colonne = 0; colonne < COLONNES; colonne++) {
        const centreX = -LARGEUR / 2 + largeurTuile * (colonne + 0.5);
        const centreY = -HAUTEUR / 2 + hauteurTuile * (ligne + 0.5);
        const u0 = colonne / COLONNES;
        const v0 = ligne / LIGNES;
        const hasard = alea();
        const premierSommet = positions.length / 3;

        // Quatre coins, dans le sens inverse des aiguilles d'une montre (face visible vers la caméra)
        for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          positions.push((sx * largeurTuile) / 2, (sy * hauteurTuile) / 2, 0); // relatif au centre
          centres.push(centreX, centreY, 0);
          uvCentres.push(u0 + 0.5 / COLONNES, v0 + 0.5 / LIGNES);
          uvs.push(u0 + (sx + 1) / 2 / COLONNES, v0 + (sy + 1) / 2 / LIGNES);
          grille.push(colonne / (COLONNES - 1), ligne / (LIGNES - 1), hasard);
        }
        indices.push(premierSommet, premierSommet + 1, premierSommet + 2, premierSommet, premierSommet + 2, premierSommet + 3);
      }
    }

    const geometrie = new THREE.BufferGeometry();
    geometrie.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometrie.setAttribute('aCentre', new THREE.Float32BufferAttribute(centres, 3));
    geometrie.setAttribute('aUvCentre', new THREE.Float32BufferAttribute(uvCentres, 2));
    geometrie.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometrie.setAttribute('aGrille', new THREE.Float32BufferAttribute(grille, 3));
    geometrie.setIndex(indices);
    return geometrie;
  }

  /** Cale le canvas sur le rectangle de l'image, débord compris. */
  #placer(rect) {
    const largeur = rect.largeur * DEBORD;
    const hauteur = rect.hauteur * DEBORD;
    Object.assign(this.canvas.style, {
      left: `${rect.gauche - (largeur - rect.largeur) / 2}px`,
      top: `${rect.haut - (hauteur - rect.hauteur) / 2}px`,
      width: `${largeur}px`,
      height: `${hauteur}px`,
    });
    this.rendu.setSize(largeur, hauteur, false);
  }

  /**
   * Joue la transition.
   * @param {object} options
   * @param {THREE.Texture} options.depart   tirage affiché actuellement
   * @param {THREE.Texture} options.arrivee  tirage à afficher
   * @param {1|-1} options.direction          sens de la vague
   * @param {{gauche, haut, largeur, hauteur}} options.rect  position de l'image à l'écran
   * @param {() => void} [options.aMiParcours]  appelée une fois à mi-transition
   * @returns {Promise<void>} résolue quand la dernière tuile a fini de tourner
   */
  jouer({ depart, arrivee, direction, rect, aMiParcours }) {
    const u = this.materiau.uniforms;
    u.uDepart.value = depart;
    u.uArrivee.value = arrivee;
    u.uDirection.value = direction;
    u.uProgression.value = 0;

    this.#placer(rect);
    this.maillage.rotation.set(0, 0, 0);
    this.maillage.position.z = 0;
    this.rendu.render(this.scene, this.camera); // première image identique au tirage affiché
    this.canvas.classList.add('on');

    return new Promise((terminer) => {
      const debut = performance.now();
      let milieuAtteint = false;

      const image = (maintenant) => {
        const avancee = Math.min(1, (maintenant - debut) / DUREE_MS);
        const progression = lisser(avancee);
        const bombe = Math.sin(progression * Math.PI); // 0 → 1 → 0

        u.uProgression.value = progression;
        // Tout le tirage s'incline et recule un peu pendant le passage
        this.maillage.rotation.set(bombe * 0.12, -direction * bombe * 0.32, direction * bombe * 0.03);
        this.maillage.position.z = -bombe * 0.35;
        this.rendu.render(this.scene, this.camera);

        if (!milieuAtteint && avancee > 0.45) {
          milieuAtteint = true;
          aMiParcours?.();
        }
        if (avancee < 1) requestAnimationFrame(image);
        else terminer();
      };
      requestAnimationFrame(image);
    });
  }

  /** Masque le canvas (à appeler une fois l'image finale affichée à sa place). */
  masquer() {
    this.canvas.classList.remove('on');
  }
}
