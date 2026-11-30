/**
 * Point d'entrée du site.
 *
 * Rôle de ce fichier :
 *  1. créer la scène 3D, la visionneuse, le HUD et le curseur ;
 *  2. « développer » les tirages un par un pendant l'écran de chargement ;
 *  3. faire tourner la boucle d'animation : lire le défilement et la souris,
 *     en déduire l'état de la chorégraphie, puis mettre à jour la scène et l'interface.
 */
import { PREFERENCES } from './config.js';
import { borner, interpoler, lisser, ralentir, deuxChiffres, coefficientDeSuivi } from './utils.js';
import { TIRAGES } from './donnees/tirages.js';
import { developperTirage, creerTextureGrain } from './generation/developpement.js';
import { Galerie } from './scene/galerie.js';
import { Visionneuse } from './visionneuse/visionneuse.js';
import { Curseur } from './interface/curseur.js';
import { Hud } from './interface/hud.js';
import { activerCopieAdresse } from './interface/contact.js';

const TOTAL = TIRAGES.length;
const { mouvementReduit, pointeurPrecis } = PREFERENCES;
const $ = (id) => document.getElementById(id);

/* -----------------------------------------------------------------------------
   Éléments qui ne dépendent pas de WebGL
   -------------------------------------------------------------------------- */

// La hauteur de la section « Série » dépend du nombre de tirages (voir .series dans le CSS)
document.querySelector('.series').style.setProperty('--n', TOTAL);
$('grain').style.backgroundImage = `url(${creerTextureGrain()})`;
activerCopieAdresse();

/* -----------------------------------------------------------------------------
   Création de la scène 3D (ou repli si WebGL n'est pas disponible)
   -------------------------------------------------------------------------- */

let galerie;
try {
  galerie = new Galerie($('gl'), TOTAL);
} catch (erreur) {
  console.warn('WebGL indisponible, affichage simplifié.', erreur);
  afficherRepliSansWebGL();
}

if (galerie) demarrer();

function demarrer() {
  const hud = new Hud(TIRAGES);
  const visionneuse = new Visionneuse(galerie, TIRAGES, { mouvementReduit });
  const curseur = pointeurPrecis ? new Curseur() : null;

  /* ---------------------------------------------------------------------------
     Chargement : un tirage développé par image d'animation, pour que le compteur
     progresse visiblement au lieu de figer la page.
     ------------------------------------------------------------------------ */

  let developpes = 0;
  let debutIntro = -1; // instant (en secondes d'animation) où l'intro a commencé

  function developperSuivant() {
    if (developpes >= TOTAL) {
      $('count').textContent = '100';
      setTimeout(lancerIntro, 350);
      return;
    }
    galerie.definirTirage(developpes, developperTirage(developpes));
    developpes++;
    $('count').textContent = deuxChiffres(Math.round((developpes / TOTAL) * 100));
    $('loadmsg').textContent = `Développement des négatifs · ${deuxChiffres(developpes)}/${deuxChiffres(TOTAL)}`;
    requestAnimationFrame(developperSuivant);
  }

  function lancerIntro() {
    $('loader').classList.add('done');                 // le rideau se lève
    document.documentElement.classList.add('is-ready'); // le titre glisse en place
    debutIntro = horloge;
    setTimeout(() => ($('loader').hidden = true), 1200);
  }

  // On attend les polices (le numéro de vue est écrit dans les tirages), 1,5 s au plus
  const policesPretes = document.fonts?.ready ?? Promise.resolve();
  Promise.race([policesPretes, new Promise((ok) => setTimeout(ok, 1500))])
    .then(() => requestAnimationFrame(developperSuivant));

  /* ---------------------------------------------------------------------------
     Mesure des sections : positions de défilement où commencent les transitions
     ------------------------------------------------------------------------ */

  let reperes = {};
  function mesurer() {
    const largeur = innerWidth, hauteur = innerHeight;
    galerie.redimensionner(largeur, hauteur);
    const serie = $('series');
    reperes = {
      hauteurEcran: hauteur,
      finAccueil: serie.offsetTop,
      debutSerie: serie.offsetTop,
      finSerie: serie.offsetTop + serie.offsetHeight - hauteur,
      debutContact: $('contact').offsetTop,
    };
  }
  addEventListener('resize', mesurer);
  mesurer();
  setTimeout(mesurer, 800); // les polices chargées peuvent changer la hauteur des sections

  /* ---------------------------------------------------------------------------
     Souris et clics
     ------------------------------------------------------------------------ */

  const souris = { x: 0, y: 0, lisseeX: 0, lisseeY: 0, presente: false };
  const HORS_ECRAN = -9; // coordonnée normalisée qui ne touche aucun tirage

  addEventListener('pointermove', (e) => {
    souris.x = (e.clientX / innerWidth) * 2 - 1;
    souris.y = -(e.clientY / innerHeight) * 2 + 1;
    souris.presente = true;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { souris.x = souris.y = HORS_ECRAN; souris.presente = false; });

  // Un clic n'ouvre un tirage que s'il ne s'agit pas d'un glissement (défilement tactile)
  let pointDeDepart = null;
  addEventListener('pointerdown', (e) => (pointDeDepart = [e.clientX, e.clientY]), { passive: true });
  addEventListener('click', (e) => {
    if (visionneuse.ouverte || e.target.closest('a, button, .lb') || interactionsCoupees) return;
    if (pointDeDepart && Math.hypot(e.clientX - pointDeDepart[0], e.clientY - pointDeDepart[1]) > 8) return;
    const index = galerie.tirageSous((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    if (index >= 0) visionneuse.ouvrir(index);
  });

  /* ---------------------------------------------------------------------------
     Compteur d'images par seconde (touche F)
     ------------------------------------------------------------------------ */

  let afficheurIps = null;
  addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'f' || e.target.closest('input, textarea')) return;
    if (afficheurIps) {
      afficheurIps.remove();
      afficheurIps = null;
    } else {
      afficheurIps = document.createElement('div');
      afficheurIps.className = 'fps';
      afficheurIps.textContent = 'mesure…';
      document.body.appendChild(afficheurIps);
    }
  });

  /* ---------------------------------------------------------------------------
     Boucle d'animation
     ------------------------------------------------------------------------ */

  let horloge = 0;                 // temps d'animation cumulé (s), arrêté pendant les pauses
  let derniereImage = performance.now();
  let defilementLisse = scrollY;   // défilement amorti, pour des mouvements souples
  let defilementPrecedent = scrollY;
  let vitesse = 0;                 // vitesse de défilement lissée
  let rotationAnneau = 0;
  let interactionsCoupees = false; // vrai quand les tirages dérivent (section Contact)
  const transitions = { versCouloir: 0, couloir: 0, versPlanche: 0, versDerive: 0 };

  function image(maintenant) {
    requestAnimationFrame(image);
    const dureeReelle = (maintenant - derniereImage) / 1000;
    const duree = Math.min(0.05, dureeReelle); // limite les sauts après un ralentissement
    derniereImage = maintenant;

    // Visionneuse ouverte et immobile (ou onglet masqué) : la scène ne bouge pas,
    // inutile de la redessiner. Seul le curseur reste animé.
    if (visionneuse.enPause || document.hidden) {
      curseur?.mettreAJour({ surUnTirage: false, visionneuseOuverte: true });
      return;
    }

    horloge += duree;
    // La résolution adaptative ne démarre qu'une seconde après l'intro (le chargement fausserait la mesure)
    if (debutIntro >= 0 && horloge - debutIntro > 1) {
      const ips = galerie.ajusterResolution(dureeReelle);
      if (ips && afficheurIps) {
        afficheurIps.textContent = `${Math.round(ips)} i/s · rés. ×${galerie.resolution.toFixed(2)}`;
      }
    }

    // 1. Défilement : position amortie et vitesse
    defilementLisse = mouvementReduit ? scrollY : interpoler(defilementLisse, scrollY, coefficientDeSuivi(0.0009, duree));
    const deplacement = (defilementLisse - defilementPrecedent) / Math.max(duree, 0.001);
    defilementPrecedent = defilementLisse;
    vitesse = interpoler(vitesse, mouvementReduit ? 0 : borner(deplacement * 0.0011, -1.2, 1.2), 0.12);

    souris.lisseeX = interpoler(souris.lisseeX, souris.presente ? souris.x : 0, 0.06);
    souris.lisseeY = interpoler(souris.lisseeY, souris.presente ? souris.y : 0, 0.06);

    // 2. Avancée de chaque transition (0 → 1) selon la position dans la page
    const y = defilementLisse, r = reperes;
    transitions.versCouloir = lisser(borner(y / Math.max(1, r.finAccueil)));
    transitions.couloir = borner((y - r.debutSerie) / Math.max(1, r.finSerie - r.debutSerie));
    transitions.versPlanche = lisser(borner((y - r.finSerie) / (r.hauteurEcran * 0.85)));
    transitions.versDerive = lisser(borner((y - (r.debutContact - r.hauteurEcran)) / (r.hauteurEcran * 0.9)));
    interactionsCoupees = transitions.versDerive > 0.4;

    // 3. Rotation de l'anneau : vitesse de base, accélérée par le défilement,
    //    plus un tour d'élan pendant l'intro et une influence de la souris
    const intro = debutIntro < 0 ? 0 : borner((horloge - debutIntro) / 2.6);
    rotationAnneau += duree * (mouvementReduit ? 0.02 : 0.09) * (1 + Math.abs(vitesse) * 4);
    const angleAnneau = rotationAnneau + souris.lisseeX * 0.35 + (1 - ralentir(intro)) * -2.4 + y * 0.0012;

    // 4. Tirage sous la souris
    const survole = visionneuse.ouverte || interactionsCoupees || !souris.presente
      ? -1
      : galerie.tirageSous(souris.x, souris.y);

    // 5. Scène 3D
    galerie.mettreAJour({
      temps: horloge,
      vitesse,
      defilement: y,
      rotationAnneau: angleAnneau,
      transitions,
      souris: { x: souris.lisseeX, y: souris.lisseeY },
      survole,
      ouvert: visionneuse.index,
      debutIntro,
    });

    // 6. Interface
    const dansLeCouloir = transitions.versCouloir > 0.5 && transitions.versPlanche < 0.5;
    if (dansLeCouloir) {
      const courant = Math.round(transitions.couloir * (TOTAL - 1));
      hud.afficherPlaque(courant);
      hud.afficherTirage(courant);
    } else if (survole >= 0) {
      hud.afficherTirage(survole);
    } else if (transitions.versCouloir <= 0.5) {
      hud.afficherAccueil();
    }
    if (transitions.versPlanche > 0.5 && transitions.versDerive < 0.5) hud.afficherLegende(survole);

    curseur?.mettreAJour({ surUnTirage: survole >= 0, visionneuseOuverte: visionneuse.ouverte });
  }
  requestAnimationFrame(image);
}

/* -----------------------------------------------------------------------------
   Repli sans WebGL : les tirages s'affichent dans une simple grille
   -------------------------------------------------------------------------- */

function afficherRepliSansWebGL() {
  const grille = document.createElement('div');
  grille.className = 'fallback';
  TIRAGES.forEach((tirage, i) => {
    const img = document.createElement('img');
    img.src = developperTirage(i).toDataURL('image/jpeg', 0.85);
    img.alt = `${tirage.titre}, ${tirage.lieu}, ${tirage.annee}`;
    grille.appendChild(img);
  });
  $('caption').replaceWith(grille);
  $('loader').classList.add('done');
  document.documentElement.classList.add('is-ready');
}
