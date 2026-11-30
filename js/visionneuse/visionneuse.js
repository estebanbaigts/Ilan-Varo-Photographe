/**
 * Visionneuse : affiche un tirage en grand avec sa fiche technique.
 *
 * Ouverture et fermeture utilisent la technique « FLIP » :
 *  1. on place l'image HTML à sa taille FINALE ;
 *  2. on lui applique un `transform` qui la ramène visuellement sur le tirage 3D ;
 *  3. on retire ce `transform` avec une transition CSS : l'image « s'envole » vers sa place.
 * Seul `transform` est animé, ce que le navigateur confie au GPU : l'animation reste fluide.
 */
import { deuxChiffres } from '../utils.js';
import { TransitionTuiles } from './transition-tuiles.js';

/** Durée des animations d'ouverture et de fermeture, identique à celle du CSS (.lb-img). */
const DUREE_OUVERTURE_MS = 950;

export class Visionneuse {
  /**
   * @param {import('../scene/galerie.js').Galerie} galerie
   * @param {Array<object>} tirages  données de js/donnees/tirages.js
   * @param {{ mouvementReduit: boolean }} options
   */
  constructor(galerie, tirages, { mouvementReduit }) {
    this.galerie = galerie;
    this.tirages = tirages;
    this.mouvementReduit = mouvementReduit;

    /** Index du tirage affiché, -1 quand la visionneuse est fermée. */
    this.index = -1;
    /** Vrai pendant une animation : on ignore alors les nouveaux clics. */
    this.occupee = false;
    /** Vrai quand la visionneuse est grande ouverte et immobile : la scène 3D peut se mettre en pause. */
    this.enPause = false;

    this.el = {
      racine: document.getElementById('lb'),
      fond: document.getElementById('lb-bg'),
      image: document.getElementById('lb-img'),
      infos: document.getElementById('lb-info'),
      compteur: document.getElementById('lb-k'),
      titre: document.getElementById('lb-title'),
      tableau: document.getElementById('lb-table'),
      fermer: document.getElementById('lb-close'),
    };
    this.transition = null; // créée au premier changement de tirage

    this.#ecouterEvenements();
  }

  get ouverte() {
    return this.index >= 0 || !this.el.racine.hidden;
  }

  #ecouterEvenements() {
    this.el.fermer.addEventListener('click', () => this.fermer());
    this.el.fond.addEventListener('click', () => this.fermer());
    document.getElementById('lb-prev').addEventListener('click', () => this.changer(-1));
    document.getElementById('lb-next').addEventListener('click', () => this.changer(1));

    addEventListener('keydown', (e) => {
      if (this.index < 0) return;
      if (e.key === 'Escape') this.fermer();
      if (e.key === 'ArrowRight') this.changer(1);
      if (e.key === 'ArrowLeft') this.changer(-1);
    });

    // Si la fenêtre change de taille pendant l'affichage, on recale tout sans animation
    addEventListener('resize', () => {
      if (this.index < 0) return;
      const image = this.el.image;
      image.style.transition = 'none';
      image.style.transform = 'none';
      this.#placer(image, this.#rectangleFinal());
      this.#placerInfos();
      requestAnimationFrame(() => (image.style.transition = ''));
    });
  }

  /* ---------------------------------------------------------------------------
     Ouverture / fermeture
     ------------------------------------------------------------------------ */

  /** Ouvre le tirage `index` en partant de sa position dans la scène 3D. */
  ouvrir(index) {
    if (this.occupee || this.index >= 0 || !this.galerie.tirages[index].source) return;
    this.occupee = true;
    this.index = index;
    this.#remplirFiche(index);

    const image = this.el.image;
    const final = this.#rectangleFinal();
    image.src = this.galerie.urlTirage(index);
    image.style.transition = 'none';
    image.style.opacity = 1;
    this.#placer(image, final);
    this.#partirDe(this.galerie.rectangleEcran(index), final);
    this.el.racine.hidden = false;
    this.#placerInfos();
    document.documentElement.style.overflow = 'hidden'; // bloque le défilement de la page

    image.getBoundingClientRect(); // force le navigateur à appliquer la position de départ
    image.style.transition = '';
    requestAnimationFrame(() => {
      this.el.racine.classList.add('open');
      image.style.transform = 'none'; // l'image rejoint sa place finale
      setTimeout(() => {
        this.occupee = false;
        this.enPause = true;
        this.el.fermer.focus({ preventScroll: true });
      }, DUREE_OUVERTURE_MS);
    });
  }

  /** Referme la visionneuse : l'image retourne se poser sur son tirage dans la scène. */
  fermer() {
    if (this.occupee || this.index < 0) return;
    this.occupee = true;
    this.enPause = false; // la scène 3D doit redevenir visible et animée
    this.el.racine.classList.remove('open');
    this.#partirDe(this.galerie.rectangleEcran(this.index), this.#rectangleFinal());

    setTimeout(() => {
      this.el.racine.hidden = true;
      this.index = -1;
      this.occupee = false;
      document.documentElement.style.overflow = '';
    }, DUREE_OUVERTURE_MS + 10);
  }

  /* ---------------------------------------------------------------------------
     Changement de tirage
     ------------------------------------------------------------------------ */

  /** Passe au tirage suivant (1) ou précédent (-1). */
  changer(direction) {
    if (this.occupee || this.index < 0) return;
    const total = this.tirages.length;
    const suivant = (this.index + direction + total) % total;
    this.occupee = true;

    if (this.mouvementReduit) {
      this.#changerEnFondu(suivant);
    } else {
      this.#changerEnTuiles(suivant, direction);
    }
  }

  /** Version sobre : simple fondu enchaîné. */
  #changerEnFondu(suivant) {
    const { image, infos } = this.el;
    image.style.opacity = 0;
    infos.style.opacity = 0;
    setTimeout(() => {
      this.index = suivant;
      image.src = this.galerie.urlTirage(suivant);
      this.#remplirFiche(suivant);
      image.style.opacity = 1;
      infos.style.opacity = '';
      this.occupee = false;
    }, 380);
  }

  /** Version 3D : les tuiles pivotent ; la fiche glisse dans le sens du mouvement. */
  async #changerEnTuiles(suivant, direction) {
    const { image, infos } = this.el;
    this.transition ??= new TransitionTuiles(this.el.racine, infos);
    const precedent = this.index;
    this.index = suivant;

    // Le canvas 3D prend la place de l'image le temps de la transition
    const lecture = this.transition.jouer({
      depart: this.galerie.texture(precedent),
      arrivee: this.galerie.texture(suivant),
      direction,
      rect: this.#rectangleFinal(),
      aMiParcours: () => {
        this.#remplirFiche(suivant);
        infos.style.transform = `translateX(${direction * 24}px)`;
        requestAnimationFrame(() => {
          infos.style.opacity = '';
          infos.style.transform = '';
        });
      },
    });
    image.style.transition = 'none';
    image.style.opacity = 0;
    infos.style.transition = 'opacity .35s, transform .35s';
    infos.style.opacity = 0;
    infos.style.transform = `translateX(${-direction * 24}px)`;

    await lecture;

    // On remet l'image HTML (nouveau tirage) avant de cacher le canvas, pour éviter tout clignotement
    image.src = this.galerie.urlTirage(suivant);
    try { await image.decode(); } catch { /* image déjà prête ou décodage non pris en charge */ }
    image.style.opacity = 1;
    requestAnimationFrame(() => {
      this.transition.masquer();
      image.style.transition = '';
      infos.style.transition = '';
      this.occupee = false;
    });
  }

  /* ---------------------------------------------------------------------------
     Mise en page
     ------------------------------------------------------------------------ */

  /** Écrit le titre et le tableau des réglages de prise de vue. */
  #remplirFiche(index) {
    const t = this.tirages[index];
    this.el.compteur.textContent = `Tirage ${deuxChiffres(index + 1)} / ${deuxChiffres(this.tirages.length)} · Série ${t.serie}`;
    this.el.titre.textContent = t.titre;
    const lignes = [
      ['Lieu', t.lieu],
      ['Année', t.annee],
      ['Boîtier', t.boitier],
      ['Focale', t.objectif],
      ['Ouverture', t.ouverture],
      ['Vitesse', t.vitesse],
      ['Sensibilité', `ISO ${t.iso}`],
      ['Support', t.support],
    ];
    this.el.tableau.replaceChildren(...lignes.map(([libelle, valeur]) => {
      const tr = document.createElement('tr');
      const td1 = document.createElement('td');
      const td2 = document.createElement('td');
      td1.textContent = libelle;
      td2.textContent = valeur;
      tr.append(td1, td2);
      return tr;
    }));
    this.el.image.alt = `${t.titre}, ${t.lieu}, ${t.annee}`;
  }

  /** Position finale de l'image : à gauche sur ordinateur, centrée en haut sur téléphone. */
  #rectangleFinal() {
    const L = window.innerWidth, H = window.innerHeight;
    if (L < 760) {
      const largeur = Math.min(L - 32, (H * 0.52) / 1.5);
      return { gauche: (L - largeur) / 2, haut: Math.max(70, H * 0.08), largeur, hauteur: largeur * 1.5 };
    }
    const hauteur = Math.min(H * 0.8, L * 0.4 * 1.5);
    return { gauche: L * 0.1, haut: (H - hauteur) / 2, largeur: hauteur / 1.5, hauteur };
  }

  /** Place la fiche technique à côté de l'image (ou en dessous sur téléphone). */
  #placerInfos() {
    const r = this.#rectangleFinal();
    const infos = this.el.infos.style;
    if (window.innerWidth < 760) {
      Object.assign(infos, { left: '16px', right: '16px', width: 'auto', top: `${r.haut + r.hauteur + 18}px` });
    } else {
      const gauche = r.gauche + r.largeur + window.innerWidth * 0.06;
      Object.assign(infos, {
        left: `${gauche}px`,
        right: 'auto',
        top: `${r.haut + r.hauteur * 0.18}px`,
        width: `${Math.min(420, window.innerWidth - gauche - 40)}px`,
      });
    }
  }

  #placer(element, r) {
    Object.assign(element.style, {
      left: `${r.gauche}px`, top: `${r.haut}px`, width: `${r.largeur}px`, height: `${r.hauteur}px`,
    });
  }

  /** Applique le `transform` qui fait coïncider l'image (placée en `final`) avec le rectangle `depart`. */
  #partirDe(depart, final) {
    const dx = depart.gauche - final.gauche;
    const dy = depart.haut - final.haut;
    const sx = depart.largeur / final.largeur;
    const sy = depart.hauteur / final.hauteur;
    this.el.image.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`;
  }
}
