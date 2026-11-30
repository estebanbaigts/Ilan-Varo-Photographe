/**
 * La scène three.js : moteur de rendu, caméra, tirages, poussière en suspension.
 *
 * La classe `Galerie` ne sait rien de la page HTML : on lui donne à chaque image
 * l'état de l'animation (défilement, souris, tirage survolé…) et elle place les
 * tirages en conséquence, puis dessine la scène.
 */
import * as THREE from 'three';
import { CAMERA, COULEUR_FOND, TAILLE_PLAN, RESOLUTION_MAX } from '../config.js';
import { borner, interpoler, ralentir, creerAleatoire } from '../utils.js';
import { VERTEX_TIRAGE, FRAGMENT_TIRAGE } from './shaders.js';
import {
  formationAnneau, formationCouloir, formationPlanche, formationDerive,
  melangerFormations, creerPose,
} from './formations.js';

/** Résolution minimale acceptée par l'ajustement automatique (60 % de la résolution CSS). */
const RESOLUTION_MIN = 0.6;

export class Galerie {
  /**
   * @param {HTMLCanvasElement} canvas  canvas plein écran dans lequel dessiner
   * @param {number} nombreTirages
   */
  constructor(canvas, nombreTirages) {
    this.nombre = nombreTirages;

    // Moteur de rendu. L'anticrénelage est inutile (et coûteux) sur les écrans haute densité.
    this.rendu = new THREE.WebGLRenderer({
      canvas,
      antialias: window.devicePixelRatio < 1.5,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.resolution = RESOLUTION_MAX;
    this.rendu.setPixelRatio(this.resolution);
    this.rendu.setClearColor(COULEUR_FOND, 1);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(CAMERA.champ, window.innerWidth / window.innerHeight, 0.1, 100);
    this.camera.position.set(0, 0, CAMERA.recul);

    this.#creerTirages();
    this.#creerPoussiere();

    this.rayon = new THREE.Raycaster();
    this.pointeurNDC = new THREE.Vector2();
    this.listeSurvolables = []; // réutilisée à chaque image pour éviter les allocations

    // Poses réutilisées d'une image à l'autre (une par formation + le résultat)
    this.poses = { anneau: creerPose(), couloir: creerPose(), planche: creerPose(), derive: creerPose(), finale: creerPose() };

    // Mesure de fluidité pour la résolution adaptative
    this.mesure = { cumul: 0, images: 0, bonnesMesures: 0 };
  }

  /* ---------------------------------------------------------------------------
     Construction
     ------------------------------------------------------------------------ */

  #creerTirages() {
    // Maillage finement découpé : nécessaire pour que les ondulations du vertex shader soient douces
    const geometrie = new THREE.PlaneGeometry(TAILLE_PLAN.largeur, TAILLE_PLAN.hauteur, 32, 32);
    // Version à 2 triangles, utilisée uniquement pour détecter le survol : beaucoup plus rapide
    const geometrieSurvol = new THREE.PlaneGeometry(TAILLE_PLAN.largeur, TAILLE_PLAN.hauteur, 1, 1);
    const alea = creerAleatoire(42);

    this.tirages = [];
    for (let i = 0; i < this.nombre; i++) {
      const materiau = new THREE.ShaderMaterial({
        vertexShader: VERTEX_TIRAGE,
        fragmentShader: FRAGMENT_TIRAGE,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uTexture: { value: null },
          uTemps: { value: 0 },
          uVitesse: { value: 0 },
          uSurvol: { value: 0 },
          uSouris: { value: new THREE.Vector2(0.5, 0.5) },
          uSaturation: { value: 0 },
          uOpacite: { value: 1 },
          uRevelation: { value: 0 },
        },
      });

      const maillage = new THREE.Mesh(geometrie, materiau);
      maillage.visible = false; // affiché une fois sa texture prête
      this.scene.add(maillage);

      const zoneSurvol = new THREE.Mesh(geometrieSurvol);
      zoneSurvol.matrixAutoUpdate = false; // sa matrice est copiée depuis le tirage
      zoneSurvol.userData.index = i;

      this.tirages.push({
        maillage,
        zoneSurvol,
        materiau,
        source: null,  // canvas ou image d'origine
        url: null,     // version JPEG pour la visionneuse, créée à la demande
        survol: 0,     // valeurs lissées 0 → 1
        saturation: 0,
        opacite: 1,
        // Position de départ propre à chaque tirage pour la formation « dérive »
        derive: {
          x: (alea() - 0.5) * 11,
          y: (alea() - 0.5) * 6,
          z: -4 - alea() * 8,
          rotX: alea() * 6,
          rotY: alea() * 6,
          vitesse: 0.1 + alea() * 0.25,
        },
      });
    }
  }

  /** Nuage de particules fines qui flottent dans la scène. */
  #creerPoussiere(nombre = 700) {
    const positions = new Float32Array(nombre * 3);
    for (let i = 0; i < nombre; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 16;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 10;
      positions[i * 3 + 2] = -16 + Math.random() * 21;
    }
    const geometrie = new THREE.BufferGeometry();
    geometrie.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.poussiere = new THREE.Points(geometrie, new THREE.PointsMaterial({
      color: 0xd8d2c4, size: 0.018, transparent: true, opacity: 0.55, depthWrite: false,
    }));
    this.scene.add(this.poussiere);
  }

  /**
   * Associe une image à un tirage et l'affiche.
   * @param {number} index
   * @param {HTMLCanvasElement|HTMLImageElement} source
   */
  definirTirage(index, source) {
    const tirage = this.tirages[index];
    const texture = new THREE.Texture(source);
    // Les « mipmaps » (versions réduites de l'image) rendent les petites vignettes
    // plus nettes et plus rapides à afficher
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    tirage.source = source;
    tirage.url = null;
    tirage.materiau.uniforms.uTexture.value = texture;
    tirage.maillage.visible = true;
  }

  /* ---------------------------------------------------------------------------
     Accès utilisés par la visionneuse
     ------------------------------------------------------------------------ */

  /** Texture three.js d'un tirage. */
  texture(index) {
    return this.tirages[index].materiau.uniforms.uTexture.value;
  }

  /** Image du tirage en JPEG (data URL), mise en cache. */
  urlTirage(index) {
    const tirage = this.tirages[index];
    if (!tirage.url) {
      tirage.url = tirage.source instanceof HTMLCanvasElement ? tirage.source.toDataURL('image/jpeg', 0.9) : tirage.source.src;
    }
    return tirage.url;
  }

  /**
   * Rectangle occupé à l'écran par un tirage (en pixels CSS).
   * Utilisé pour faire partir la visionneuse exactement de la position du tirage.
   */
  rectangleEcran(index) {
    const maillage = this.tirages[index].maillage;
    maillage.updateMatrixWorld();
    const { largeur, hauteur } = TAILLE_PLAN;
    const coins = [[-largeur / 2, -hauteur / 2], [largeur / 2, -hauteur / 2], [largeur / 2, hauteur / 2], [-largeur / 2, hauteur / 2]];
    const point = new THREE.Vector3();
    let gauche = Infinity, haut = Infinity, droite = -Infinity, bas = -Infinity;
    for (const [x, y] of coins) {
      point.set(x, y, 0);
      maillage.localToWorld(point);
      point.project(this.camera); // coordonnées normalisées -1 → 1
      const ecranX = ((point.x + 1) / 2) * window.innerWidth;
      const ecranY = ((1 - point.y) / 2) * window.innerHeight;
      gauche = Math.min(gauche, ecranX); droite = Math.max(droite, ecranX);
      haut = Math.min(haut, ecranY); bas = Math.max(bas, ecranY);
    }
    return { gauche, haut, largeur: droite - gauche, hauteur: bas - haut };
  }

  /* ---------------------------------------------------------------------------
     Interaction
     ------------------------------------------------------------------------ */

  /**
   * Renvoie l'index du tirage sous le pointeur, ou -1.
   * Met aussi à jour la position de la souris sur ce tirage (point de départ de l'onde).
   * @param {number} x position horizontale normalisée (-1 à gauche, 1 à droite)
   * @param {number} y position verticale normalisée (-1 en bas, 1 en haut)
   */
  tirageSous(x, y) {
    this.pointeurNDC.set(x, y);
    this.rayon.setFromCamera(this.pointeurNDC, this.camera);

    const liste = this.listeSurvolables;
    liste.length = 0;
    for (const tirage of this.tirages) {
      if (tirage.maillage.visible && tirage.opacite > 0.5) {
        tirage.zoneSurvol.matrixWorld.copy(tirage.maillage.matrixWorld);
        liste.push(tirage.zoneSurvol);
      }
    }

    const impact = this.rayon.intersectObjects(liste, false)[0];
    if (!impact) return -1;
    const index = impact.object.userData.index;
    this.tirages[index].materiau.uniforms.uSouris.value.copy(impact.uv);
    return index;
  }

  /* ---------------------------------------------------------------------------
     Animation
     ------------------------------------------------------------------------ */

  /**
   * Place tous les tirages pour l'image en cours, puis dessine la scène.
   *
   * @param {object} etat
   * @param {number} etat.temps            temps écoulé (s)
   * @param {number} etat.vitesse          vitesse de défilement lissée
   * @param {number} etat.defilement       position de défilement lissée (px)
   * @param {number} etat.rotationAnneau   angle de l'anneau d'accueil
   * @param {object} etat.transitions      { versCouloir, couloir, versPlanche, versDerive }, chacune 0 → 1
   * @param {{x:number,y:number}} etat.souris  position lissée de la souris (-1 → 1)
   * @param {number} etat.survole          index du tirage survolé ou -1
   * @param {number} etat.ouvert           index du tirage ouvert dans la visionneuse ou -1
   * @param {number} etat.debutIntro       instant où l'intro a commencé (s), -1 avant
   */
  mettreAJour(etat) {
    const { temps, vitesse, transitions: t, souris, survole, ouvert, debutIntro } = etat;
    const aspect = this.camera.aspect;
    const p = this.poses;
    const positionCouloir = t.couloir * (this.nombre - 1); // index « courant » dans le couloir

    this.tirages.forEach((tirage, i) => {
      // 1. Calcul des quatre formations, puis mélange selon l'avancée du défilement
      formationAnneau(i, this.nombre, etat.rotationAnneau, temps, aspect, p.anneau);
      formationCouloir(i, this.nombre, t.couloir, aspect, p.couloir);
      formationPlanche(i, this.nombre, aspect, souris, p.planche);
      formationDerive(i, tirage.derive, temps, p.derive);

      const pose = melangerFormations(p.anneau, p.couloir, t.versCouloir, p.finale);
      melangerFormations(pose, p.planche, t.versPlanche, pose);
      melangerFormations(pose, p.derive, t.versDerive, pose);

      const m = tirage.maillage;
      m.position.set(pose.x, pose.y, pose.z);
      // Petit roulis proportionnel à la vitesse, dans un sens différent à gauche et à droite
      m.rotation.set(pose.rotX, pose.rotY, pose.rotZ + vitesse * 0.06 * (i % 2 ? 1 : -1));
      m.scale.setScalar(pose.echelle);
      // Les tirages les plus proches sont dessinés en dernier (transparences correctes)
      m.renderOrder = Math.round(pose.z * 10);

      // 2. Effets lissés : survol, couleur, opacité
      const estSurvole = i === survole;
      tirage.survol = interpoler(tirage.survol, estSurvole ? 1 : 0, 0.08);

      // Dans le couloir, le tirage au centre reprend ses couleurs
      const auCentreDuCouloir = (1 - t.versPlanche) * t.versCouloir * borner(1 - Math.abs(i - positionCouloir));
      const saturationCible = Math.max(estSurvole ? 1 : 0, auCentreDuCouloir, 0.12 * (1 - t.versDerive));
      tirage.saturation = interpoler(tirage.saturation, saturationCible, 0.06);

      // Le tirage ouvert dans la visionneuse est masqué : c'est l'image HTML qui le remplace
      tirage.opacite = i === ouvert ? 0 : interpoler(tirage.opacite, pose.opacite, 0.2);

      // 3. Envoi des valeurs au shader
      const u = tirage.materiau.uniforms;
      u.uTemps.value = temps;
      u.uVitesse.value = vitesse;
      u.uSurvol.value = tirage.survol;
      u.uSaturation.value = tirage.saturation;
      u.uOpacite.value = tirage.opacite;
      // Apparition échelonnée au démarrage : un tirage toutes les 70 ms
      u.uRevelation.value = debutIntro < 0 ? 0 : ralentir(borner((temps - debutIntro - 0.15 - i * 0.07) / 1.3));
    });

    // Poussière : rotation lente, et elle « monte » quand on descend dans la page
    this.poussiere.rotation.y = temps * 0.015 + souris.x * 0.05;
    this.poussiere.position.y = -etat.defilement * 0.0009;

    // Parallaxe : la caméra suit légèrement la souris
    this.camera.position.x = interpoler(this.camera.position.x, souris.x * 0.35, 0.05);
    this.camera.position.y = interpoler(this.camera.position.y, souris.y * 0.22, 0.05);
    this.camera.lookAt(0, 0, -1);

    this.rendu.render(this.scene, this.camera);
  }

  /** Adapte la taille du rendu à celle de la fenêtre. */
  redimensionner(largeur, hauteur) {
    this.rendu.setSize(largeur, hauteur, false);
    this.camera.aspect = largeur / hauteur;
    this.camera.updateProjectionMatrix();
  }

  /**
   * Résolution adaptative : vise 60 images par seconde.
   * À appeler à chaque image avec sa durée réelle. Toutes les 0,75 s environ :
   *  - sous 54 i/s, la résolution baisse (fortement sous 40 i/s) ;
   *  - au-dessus de 58,5 i/s pendant 3 s, elle remonte d'un cran.
   *
   * @param {number} duree durée de l'image en secondes
   * @returns {number|null} images par seconde mesurées, quand une mesure vient de se terminer
   */
  ajusterResolution(duree) {
    if (duree <= 0 || duree > 0.25) return null; // ignore les pauses (onglet masqué, etc.)
    const m = this.mesure;
    m.cumul += duree;
    m.images++;
    if (m.cumul < 0.75) return null;

    const ips = m.images / m.cumul;
    m.cumul = 0;
    m.images = 0;

    if (ips < 54 && this.resolution > RESOLUTION_MIN) {
      this.#changerResolution(this.resolution - (ips < 40 ? 0.35 : 0.15));
      m.bonnesMesures = 0;
    } else if (ips > 58.5 && this.resolution < RESOLUTION_MAX) {
      if (++m.bonnesMesures >= 4) {
        this.#changerResolution(this.resolution + 0.1);
        m.bonnesMesures = 0;
      }
    } else {
      m.bonnesMesures = 0;
    }
    return ips;
  }

  #changerResolution(valeur) {
    this.resolution = borner(valeur, RESOLUTION_MIN, RESOLUTION_MAX);
    this.rendu.setPixelRatio(this.resolution);
    this.rendu.setSize(window.innerWidth, window.innerHeight, false);
  }
}
