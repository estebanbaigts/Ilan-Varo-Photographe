/**
 * Éléments d'interface fixes (HUD) :
 *  - le compteur de vue en haut (« FR 05 / 12 ») ;
 *  - les réglages du tirage en bas à gauche ;
 *  - la bande de film en bas à droite ;
 *  - la « plaque » du couloir (numéro, titre, lieu) et la légende de la planche-contact.
 *
 * Chaque méthode ne touche au DOM que si le contenu change : modifier le texte
 * à chaque image, même à l'identique, coûterait des recalculs inutiles.
 */
import { deuxChiffres } from '../utils.js';

export class Hud {
  /** @param {Array<object>} tirages données de js/donnees/tirages.js */
  constructor(tirages) {
    this.tirages = tirages;
    this.total = deuxChiffres(tirages.length);

    this.el = {
      compteur: document.getElementById('frame'),
      reglages: document.getElementById('exif'),
      bande: document.getElementById('strip'),
      plaque: document.getElementById('plate'),
      numero: document.getElementById('p-num'),
      titre: document.getElementById('p-title'),
      lieu: document.getElementById('p-where'),
      serie: document.getElementById('p-tag'),
      legende: document.getElementById('caption'),
    };

    // Une case de film par tirage
    this.cases = tirages.map(() => {
      const caseFilm = document.createElement('i');
      this.el.bande.appendChild(caseFilm);
      return caseFilm;
    });

    this.dernier = { compteur: '', reglages: '', caseActive: -1, plaque: -1, legende: '' };
  }

  /** Affiche le numéro et les réglages d'un tirage, et allume sa case dans la bande de film. */
  afficherTirage(index) {
    const t = this.tirages[index];
    this.#ecrireCompteur(`FR ${deuxChiffres(index + 1)} / ${this.total}`);

    const reglages = `<b>${t.boitier} · ${t.objectif}</b><br>${t.ouverture} · ${t.vitesse} · ISO ${t.iso} · ${t.support}`;
    if (reglages !== this.dernier.reglages) {
      this.el.reglages.innerHTML = reglages; // contenu issu de nos propres données, pas d'une saisie
      this.dernier.reglages = reglages;
    }

    if (index !== this.dernier.caseActive) {
      this.cases[this.dernier.caseActive]?.classList.remove('on');
      this.cases[index].classList.add('on');
      this.dernier.caseActive = index;
    }
  }

  /** Compteur remis à zéro (on est sur l'accueil). */
  afficherAccueil() {
    this.#ecrireCompteur(`FR 00 / ${this.total}`);
  }

  /** Met à jour la plaque centrale du couloir, avec une petite animation d'entrée. */
  afficherPlaque(index) {
    if (index === this.dernier.plaque) return;
    this.dernier.plaque = index;
    const t = this.tirages[index];
    this.el.numero.textContent = deuxChiffres(index + 1);
    this.el.titre.textContent = t.titre;
    this.el.lieu.textContent = `${t.lieu} · ${t.annee}`;
    this.el.serie.textContent = `Série ${t.serie}`;

    // Relance l'animation CSS .swap (la retirer, forcer un recalcul, la remettre)
    const plaque = this.el.plaque;
    plaque.classList.remove('swap');
    void plaque.offsetWidth;
    plaque.classList.add('swap');
  }

  /** Légende sous la planche-contact : le tirage survolé, ou une invitation à survoler. */
  afficherLegende(index) {
    const t = this.tirages[index];
    const texte = t ? `${deuxChiffres(index + 1)} — ${t.titre} · ${t.lieu}, ${t.annee}` : 'Survolez un tirage';
    if (texte !== this.dernier.legende) {
      this.el.legende.textContent = texte;
      this.dernier.legende = texte;
    }
  }

  #ecrireCompteur(texte) {
    if (texte !== this.dernier.compteur) {
      this.el.compteur.textContent = texte;
      this.dernier.compteur = texte;
    }
  }
}
