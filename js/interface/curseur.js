/**
 * Curseur personnalisé : un point qui suit exactement la souris et un cercle qui le
 * rattrape avec un léger retard. Le cercle grossit et affiche une étiquette
 * (« Voir », « Fermer ») sur les zones cliquables.
 *
 * Il n'est actif qu'avec une souris ; sur écran tactile, le CSS le masque.
 */
import { interpoler } from '../utils.js';

export class Curseur {
  constructor() {
    this.point = document.getElementById('cur');
    this.cercle = document.getElementById('ring');
    this.etiquette = document.getElementById('ring-t');

    this.souris = { x: innerWidth / 2, y: innerHeight / 2 };
    this.cercleXY = { x: innerWidth / 2, y: innerHeight / 2 };
    this.actif = false;   // devient vrai au premier mouvement de souris
    this.surLeFond = false; // la souris est sur le fond de la visionneuse

    // Mémorise l'état affiché pour ne modifier le DOM que s'il change
    this.agrandi = false;
    this.texte = this.etiquette.textContent;

    document.body.classList.add('has-cursor'); // masque le curseur système (voir CSS)
    addEventListener('pointermove', (e) => {
      this.souris.x = e.clientX;
      this.souris.y = e.clientY;
      this.surLeFond = e.target?.id === 'lb-bg';
      this.actif = true;
    }, { passive: true });
  }

  /**
   * À appeler à chaque image.
   * @param {object} etat
   * @param {boolean} etat.surUnTirage         la souris survole un tirage de la scène
   * @param {boolean} etat.visionneuseOuverte
   */
  mettreAJour({ surUnTirage, visionneuseOuverte }) {
    if (!this.actif) return;

    this.cercleXY.x = interpoler(this.cercleXY.x, this.souris.x, 0.2);
    this.cercleXY.y = interpoler(this.cercleXY.y, this.souris.y, 0.2);
    this.point.style.transform = `translate(${this.souris.x}px, ${this.souris.y}px)`;
    this.cercle.style.transform = `translate(${this.cercleXY.x}px, ${this.cercleXY.y}px)`;

    const agrandi = visionneuseOuverte ? this.surLeFond : surUnTirage;
    const texte = visionneuseOuverte ? 'Fermer' : 'Voir';

    if (texte !== this.texte) {
      this.etiquette.textContent = texte;
      this.texte = texte;
    }
    if (agrandi !== this.agrandi) {
      this.cercle.classList.toggle('big', agrandi);
      this.point.style.opacity = agrandi ? 0 : 1; // le point gênerait la lecture de l'étiquette
      this.agrandi = agrandi;
    }
  }
}
