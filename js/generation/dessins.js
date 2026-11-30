/**
 * Les douze « photographies » du portfolio, dessinées entièrement au Canvas 2D.
 *
 * Chaque fonction reçoit :
 *  - ctx  : le contexte 2D d'un canvas de LARGEUR_TIRAGE × HAUTEUR_TIRAGE pixels ;
 *  - alea : un générateur aléatoire déterministe (même image à chaque chargement).
 *
 * Le grain, le vignettage et le numéro de vue sont ajoutés ensuite par developpement.js.
 */
import { LARGEUR_TIRAGE as L, HAUTEUR_TIRAGE as H } from '../config.js';
import {
  melangerCouleurs, rgba, degradeVertical, halo,
  ligneDeCrete, remplirSousLaCrete, tracerCrete, disque,
} from './outils-dessin.js';

const TOUR = Math.PI * 2;

export const DESSINS = {
  /** Salin à perte de vue : ciel et sol se reflètent, une silhouette minuscule sur l'horizon. */
  sel(ctx, alea) {
    const horizon = H * 0.5;
    ctx.fillStyle = degradeVertical(ctx, 0, horizon, [[0, '#9fb0bd'], [1, '#eef1f2']]);
    ctx.fillRect(0, 0, L, horizon);
    ctx.fillStyle = degradeVertical(ctx, horizon, H, [[0, '#e8ecee'], [1, '#a8b7c2']]);
    ctx.fillRect(0, horizon, L, H - horizon);

    // Nuages flous et leur reflet symétrique dans l'eau
    ctx.filter = 'blur(18px)';
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    for (let i = 0; i < 9; i++) {
      const x = alea() * L, y = H * (0.12 + alea() * 0.28);
      const rx = 80 + alea() * 160, ry = 18 + alea() * 30;
      ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TOUR); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x, H - y, rx, ry, 0, 0, TOUR); ctx.fill();
    }
    ctx.filter = 'none';

    ctx.fillStyle = 'rgba(120,135,145,.35)';
    ctx.fillRect(0, horizon - 1, L, 2);

    // Silhouette et son reflet
    const x = L * 0.42;
    ctx.fillStyle = '#1d2126';
    ctx.fillRect(x - 3, horizon - 30, 7, 30);
    disque(ctx, x + 0.5, horizon - 35, 5);
    ctx.globalAlpha = 0.35;
    ctx.fillRect(x - 3, horizon, 7, 30);
    disque(ctx, x + 0.5, horizon + 35, 5);
    ctx.globalAlpha = 1;
  },

  /** Dunes en fin d'après-midi : couches successives, de plus en plus sombres au premier plan. */
  dunes(ctx, alea) {
    ctx.fillStyle = degradeVertical(ctx, 0, H * 0.55, [[0, '#cf9f6e'], [1, '#f3dfbf']]);
    ctx.fillRect(0, 0, L, H);
    halo(ctx, L * 0.72, H * 0.2, 160, [255, 240, 215], 0.7);
    ctx.fillStyle = '#fff4e0';
    disque(ctx, L * 0.72, H * 0.2, 34);

    for (let couche = 0; couche < 7; couche++) {
      const base = H * (0.4 + couche * 0.085);
      const crete = ligneDeCrete(alea, base, 26 + couche * 14, 0.003 + alea() * 0.004);
      const teinte = melangerCouleurs([222, 170, 120], [60, 32, 20], couche / 6);
      ctx.fillStyle = degradeVertical(ctx, base - H * 0.1, H, [
        [0, rgba(melangerCouleurs(teinte, [255, 235, 205], 0.25))],
        [0.25, rgba(teinte)],
        [1, rgba(melangerCouleurs(teinte, [20, 10, 5], 0.5))],
      ]);
      remplirSousLaCrete(ctx, crete);
      // Liseré de lumière rasante sur l'arête de la dune
      ctx.strokeStyle = 'rgba(255,232,200,.35)';
      ctx.lineWidth = 1.5;
      tracerCrete(ctx, crete);
    }
  },

  /** Chaînes de montagnes dans la brume : la perspective atmosphérique éclaircit le lointain. */
  cretes(ctx, alea) {
    ctx.fillStyle = degradeVertical(ctx, 0, H, [[0, '#bcc6cc'], [0.5, '#eceeea'], [1, '#d6dad8']]);
    ctx.fillRect(0, 0, L, H);
    halo(ctx, L * 0.3, H * 0.22, 140, [255, 255, 250], 0.8);

    for (let couche = 0; couche < 8; couche++) {
      const base = H * (0.33 + couche * 0.075);
      ctx.fillStyle = rgba(melangerCouleurs([196, 204, 210], [18, 24, 32], Math.pow(couche / 7, 1.4)));
      remplirSousLaCrete(ctx, ligneDeCrete(alea, base, 30 + couche * 10, 0.004 + alea() * 0.006));
      // Bande de brume posée au pied de chaque chaîne
      ctx.fillStyle = degradeVertical(ctx, base, base + 120, [[0, 'rgba(236,238,234,.32)'], [1, 'rgba(236,238,234,0)']]);
      ctx.fillRect(0, base - 10, L, 140);
    }
  },

  /** Façade brutaliste en plein midi : volumes en béton et ombres portées franches. */
  beton(ctx) {
    ctx.fillStyle = degradeVertical(ctx, 0, H, [[0, '#6f879b'], [1, '#cfd8dd']]);
    ctx.fillRect(0, 0, L, H);

    // Tour principale, son flanc à l'ombre et le balcon en porte-à-faux
    ctx.fillStyle = '#b8b4ab'; ctx.fillRect(110, 170, 330, H);
    ctx.fillStyle = '#8d8981'; ctx.fillRect(440, 230, 90, H);
    ctx.fillStyle = '#c9c5bc'; ctx.fillRect(60, 420, 420, 120);
    ctx.fillStyle = '#77736c'; ctx.fillRect(60, 540, 420, 16);

    // Grille de fenêtres en creux, avec leur appui éclairé
    for (let y = 200; y < H; y += 58) {
      for (let x = 136; x < 420; x += 46) {
        if (y > 400 && y < 560) continue; // le balcon masque cette bande
        ctx.fillStyle = '#3a3936'; ctx.fillRect(x, y, 26, 34);
        ctx.fillStyle = '#d8d4cb'; ctx.fillRect(x - 2, y + 34, 30, 4);
      }
    }

    // Ombres portées diagonales
    ctx.fillStyle = 'rgba(18,20,24,.5)';
    ctx.beginPath(); ctx.moveTo(110, 556); ctx.lineTo(480, 556); ctx.lineTo(440, H); ctx.lineTo(110, H); ctx.fill();
    ctx.beginPath(); ctx.moveTo(110, 170); ctx.lineTo(220, 170); ctx.lineTo(110, 330); ctx.fill();

    ctx.fillStyle = '#1a1b1d';
    ctx.fillRect(0, H * 0.9, L, H * 0.1);
  },

  /** Port la nuit : disques de flou d'arrière-plan (bokeh) et silhouette d'un lampadaire. */
  bokeh(ctx, alea) {
    ctx.fillStyle = degradeVertical(ctx, 0, H, [[0, '#05060a'], [1, '#111527']]);
    ctx.fillRect(0, 0, L, H);

    const palette = [[255, 168, 80], [80, 196, 210], [255, 96, 90], [250, 228, 180]];
    ctx.globalCompositeOperation = 'lighter'; // les lumières s'additionnent
    ctx.filter = 'blur(2px)';
    for (let i = 0; i < 110; i++) {
      const couleur = palette[(alea() * palette.length) | 0];
      const x = alea() * L, y = H * 0.25 + alea() * H * 0.7;
      const rayon = 8 + Math.pow(alea(), 2) * 80;
      ctx.fillStyle = rgba(couleur, 0.14 + alea() * 0.12);
      disque(ctx, x, y, rayon);
      ctx.strokeStyle = rgba(couleur, 0.3); // bord plus lumineux, typique du bokeh
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-over';

    ctx.fillStyle = '#030305';
    ctx.fillRect(0, H * 0.9, L, H * 0.1);
    ctx.fillRect(L * 0.62, H * 0.55, 6, H * 0.4);
    ctx.fillRect(L * 0.6, H * 0.55, 44, 4);
  },

  /** Sous-bois dans le brouillard : troncs étagés en profondeur et rais de lumière. */
  sousBois(ctx, alea) {
    ctx.fillStyle = degradeVertical(ctx, 0, H, [[0, '#e7e9e4'], [1, '#c2c6bf']]);
    ctx.fillRect(0, 0, L, H);

    // Six plans de profondeur : les troncs du fond sont fins et pâles
    for (let plan = 0; plan < 6; plan++) {
      const profondeur = plan / 5;
      const teinte = rgba(melangerCouleurs([206, 209, 203], [22, 24, 21], profondeur));
      for (let i = 0; i < 14; i++) {
        const x = alea() * L;
        const epaisseur = 3 + profondeur * profondeur * 34 + alea() * 4;
        ctx.fillStyle = teinte;
        ctx.fillRect(x, 0, epaisseur, H);
        if (alea() < 0.4) { // une branche de temps en temps
          ctx.strokeStyle = teinte;
          ctx.lineWidth = epaisseur * 0.25;
          const y = H * (0.1 + alea() * 0.4);
          ctx.beginPath();
          ctx.moveTo(x + epaisseur / 2, y);
          ctx.lineTo(x + epaisseur / 2 + (alea() - 0.5) * 160, y - 60 - alea() * 80);
          ctx.stroke();
        }
      }
      ctx.fillStyle = 'rgba(228,230,225,.34)'; // voile de brume entre deux plans
      ctx.fillRect(0, 0, L, H);
    }

    // Rais de lumière obliques
    ctx.globalCompositeOperation = 'lighter';
    ctx.filter = 'blur(10px)';
    ctx.fillStyle = 'rgba(255,250,235,.06)';
    for (let i = 0; i < 5; i++) {
      const x = L * (0.5 + alea() * 0.6);
      ctx.beginPath();
      ctx.moveTo(x, -20); ctx.lineTo(x + 60, -20);
      ctx.lineTo(x - 260 + alea() * 80, H); ctx.lineTo(x - 340, H);
      ctx.fill();
    }
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-over';

    ctx.fillStyle = degradeVertical(ctx, H * 0.75, H, [[0, 'rgba(20,22,18,0)'], [1, 'rgba(20,22,18,.55)']]);
    ctx.fillRect(0, H * 0.75, L, H * 0.25);
  },

  /** Cage d'escalier en colimaçon vue d'en haut : marches en spirale qui rétrécissent. */
  escalier(ctx) {
    ctx.fillStyle = '#141517';
    ctx.fillRect(0, 0, L, H);
    const cx = L * 0.5, cy = H * 0.5;
    const rayonExterieur = (marche) => 470 * Math.pow(0.982, marche);

    for (let marche = 0; marche < 170; marche++) {
      const angle = marche * 0.3;
      const r = rayonExterieur(marche);
      const lumiere = 0.25 + 0.6 * (0.5 + 0.5 * Math.sin(angle + 0.8)); // éclairage latéral
      ctx.fillStyle = rgba([lumiere * 235 | 0, lumiere * 230 | 0, lumiere * 222 | 0]);
      ctx.beginPath();
      ctx.arc(cx, cy, r, angle, angle + 0.31);
      ctx.arc(cx, cy, r * 0.8, angle + 0.31, angle, true);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Main courante
    ctx.strokeStyle = '#0c0c0d';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let marche = 0; marche < 170; marche += 0.5) {
      const angle = marche * 0.3, r = rayonExterieur(marche);
      const x = cx + Math.cos(angle) * r, y = cy + Math.sin(angle) * r;
      marche ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
    halo(ctx, cx, cy, 90, [0, 0, 0], 0.9); // le puits central plonge dans le noir
  },

  /** Lune gibbeuse au téléobjectif : mers, cratères et terminateur dans l'ombre. */
  lune(ctx, alea) {
    ctx.fillStyle = degradeVertical(ctx, 0, H, [[0, '#020306'], [1, '#0e1522']]);
    ctx.fillRect(0, 0, L, H);
    for (let i = 0; i < 320; i++) {
      ctx.fillStyle = `rgba(255,255,255,${alea() * 0.8})`;
      ctx.fillRect(alea() * L, alea() * H, alea() < 0.95 ? 1 : 2, 1);
    }

    const mx = L * 0.55, my = H * 0.42, R = 200;
    halo(ctx, mx, my, R * 1.9, [200, 210, 230], 0.18);

    ctx.save();
    ctx.beginPath(); ctx.arc(mx, my, R, 0, TOUR); ctx.clip(); // tout ce qui suit reste dans le disque

    const relief = ctx.createRadialGradient(mx + 40, my - 40, 10, mx, my, R);
    relief.addColorStop(0, '#efece4');
    relief.addColorStop(1, '#9b9992');
    ctx.fillStyle = relief;
    ctx.fillRect(mx - R, my - R, R * 2, R * 2);

    // « Mers » lunaires : grandes taches sombres floues
    ctx.filter = 'blur(8px)';
    ctx.fillStyle = 'rgba(80,82,88,.3)';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.ellipse(mx + (alea() - 0.5) * R * 1.3, my + (alea() - 0.5) * R * 1.3,
        30 + alea() * 60, 20 + alea() * 45, alea() * 3, 0, TOUR);
      ctx.fill();
    }
    ctx.filter = 'none';

    // Cratères avec un bord éclairé
    for (let i = 0; i < 70; i++) {
      const x = mx + (alea() - 0.5) * R * 2, y = my + (alea() - 0.5) * R * 2;
      const rayon = 2 + Math.pow(alea(), 3) * 22;
      ctx.fillStyle = 'rgba(60,60,62,.28)';
      disque(ctx, x, y, rayon);
      ctx.strokeStyle = 'rgba(255,255,250,.18)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x + 1, y + 1, rayon, 2.5, 5.5); ctx.stroke();
    }

    // Terminateur : la partie gauche bascule dans l'ombre
    const ombre = ctx.createRadialGradient(mx - R * 0.9, my, R * 0.4, mx - R * 0.9, my, R * 1.3);
    ombre.addColorStop(0, 'rgba(2,3,6,.95)');
    ombre.addColorStop(1, 'rgba(2,3,6,0)');
    ctx.fillStyle = ombre;
    ctx.fillRect(mx - R, my - R, R * 2, R * 2);
    ctx.restore();
  },

  /** Iceberg : facettes de glace triangulées au-dessus d'une eau sombre. */
  glacier(ctx, alea) {
    ctx.fillStyle = degradeVertical(ctx, 0, H, [[0, '#dbe9ee'], [1, '#b3cfd8']]);
    ctx.fillRect(0, 0, L, H);

    // Grille de points légèrement déplacés, puis deux triangles par case
    const pas = 64, colonnes = L / pas + 2, lignes = 12;
    const points = [];
    for (let j = 0; j <= lignes; j++) {
      points[j] = [];
      for (let i = 0; i <= colonnes; i++) {
        points[j][i] = [(i - 1) * pas + (alea() - 0.5) * pas * 0.8, H * 0.18 + j * pas * 0.9 + (alea() - 0.5) * pas * 0.6];
      }
    }
    for (let j = 0; j < lignes; j++) {
      for (let i = 0; i < colonnes; i++) {
        const triangles = [
          [points[j][i], points[j][i + 1], points[j + 1][i]],
          [points[j][i + 1], points[j + 1][i + 1], points[j + 1][i]],
        ];
        for (const [a, b, c] of triangles) {
          const hasard = alea();
          ctx.fillStyle = hasard < 0.15
            ? rgba([36, 88, 110]) // facette dans l'ombre, bleu profond
            : rgba(melangerCouleurs([238, 247, 249], [96, 150, 170], Math.min(1, (j / lignes) * 0.6 + hasard * 0.5)));
          ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.closePath(); ctx.fill();
        }
      }
    }

    ctx.fillStyle = degradeVertical(ctx, 0, H * 0.25, [[0, '#d7e6eb'], [1, 'rgba(215,230,235,0)']]);
    ctx.fillRect(0, 0, L, H * 0.25);
    ctx.fillStyle = degradeVertical(ctx, H * 0.8, H, [[0, '#123040'], [1, '#071419']]);
    ctx.fillRect(0, H * 0.8, L, H * 0.2);
    for (let i = 0; i < 120; i++) { // reflets à la surface de l'eau
      ctx.fillStyle = `rgba(200,230,240,${alea() * 0.25})`;
      ctx.fillRect(alea() * L, H * 0.8 + alea() * H * 0.2, 20 + alea() * 80, 1);
    }
  },

  /** Soleil posé sur la mer : traînée de reflets qui s'élargit vers le premier plan. */
  horizon(ctx, alea) {
    const ligne = H * 0.6;
    ctx.fillStyle = degradeVertical(ctx, 0, ligne, [[0, '#121a26'], [0.55, '#5a4856'], [1, '#e69a58']]);
    ctx.fillRect(0, 0, L, ligne);
    halo(ctx, L * 0.5, ligne - 14, 260, [255, 180, 110], 0.55);
    ctx.fillStyle = '#ffdcaa';
    ctx.beginPath(); ctx.arc(L * 0.5, ligne - 8, 34, Math.PI, 0); ctx.fill();

    ctx.fillStyle = degradeVertical(ctx, ligne, H, [[0, '#3a2f35'], [1, '#07090d']]);
    ctx.fillRect(0, ligne, L, H - ligne);

    for (let i = 0; i < 520; i++) {
      const y = ligne + Math.pow(alea(), 1.6) * (H - ligne);
      const distance = y - ligne;
      const etalement = 20 + distance * 0.6;
      const x = L * 0.5 + (alea() - 0.5) * 2 * etalement;
      const largeur = 6 + alea() * 40 * (1 + distance / 200);
      const intensite = 0.55 * (1 - Math.abs(x - L / 2) / (etalement + 1)) * (1 - distance / (H - ligne)) + 0.03;
      ctx.fillStyle = `rgba(255,${(190 + alea() * 40) | 0},140,${intensite})`;
      ctx.fillRect(x - largeur / 2, y, largeur, 1 + alea() * 1.5);
    }
  },

  /** Intérieur à midi : la lumière d'une fenêtre se découpe sur le mur et le sol. */
  interieur(ctx, alea) {
    ctx.fillStyle = degradeVertical(ctx, 0, H, [[0, '#2b2520'], [0.72, '#221d19'], [0.72, '#17120f'], [1, '#0d0a08']]);
    ctx.fillRect(0, 0, L, H);

    // Tache de soleil : on limite le dessin à sa forme (clip)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(250, 90); ctx.lineTo(560, 150); ctx.lineTo(600, 640);
    ctx.lineTo(470, H); ctx.lineTo(160, H); ctx.lineTo(290, 640);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = degradeVertical(ctx, 90, H, [[0, 'rgba(255,218,165,.95)'], [1, 'rgba(255,190,120,.55)']]);
    ctx.fillRect(0, 0, L, H);
    // Ombre des montants de la fenêtre
    ctx.fillStyle = 'rgba(30,22,16,.85)';
    ctx.fillRect(395, 60, 18, 620);
    ctx.beginPath(); ctx.moveTo(250, 370); ctx.lineTo(600, 400); ctx.lineTo(600, 416); ctx.lineTo(250, 386); ctx.fill();
    ctx.beginPath(); ctx.moveTo(330, 700); ctx.lineTo(352, 700); ctx.lineTo(300, H); ctx.lineTo(274, H); ctx.fill();
    ctx.restore();

    // Plante en contre-jour
    ctx.fillStyle = '#0c0907';
    for (let i = 0; i < 9; i++) {
      ctx.save();
      ctx.translate(110, 720);
      ctx.rotate(-1.2 + i * 0.3);
      ctx.beginPath(); ctx.ellipse(0, -90, 18, 90, 0, 0, TOUR); ctx.fill();
      ctx.restore();
    }
    ctx.fillRect(80, 700, 60, H - 700);

    // Poussière dans le faisceau
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = `rgba(255,230,190,${alea() * 0.5})`;
      disque(ctx, 260 + alea() * 300, 120 + alea() * 560, alea() * 1.6);
    }
  },

  /** Vitre sous la pluie : lumières de la ville très floues, gouttes et coulures. */
  pluie(ctx, alea) {
    ctx.fillStyle = '#08090e';
    ctx.fillRect(0, 0, L, H);

    const palette = [[230, 60, 70], [60, 110, 230], [240, 170, 70], [80, 210, 200]];
    ctx.filter = 'blur(34px)';
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = rgba(palette[(alea() * palette.length) | 0], 0.55);
      disque(ctx, alea() * L, alea() * H, 40 + alea() * 110);
    }
    ctx.filter = 'none';

    // Coulures légèrement ondulées
    ctx.strokeStyle = 'rgba(255,255,255,.12)';
    for (let i = 0; i < 30; i++) {
      const x = alea() * L;
      ctx.lineWidth = 1 + alea() * 2;
      ctx.beginPath();
      let y = alea() * H * 0.5;
      ctx.moveTo(x, y);
      for (; y < H; y += 12) ctx.lineTo(x + Math.sin(y * 0.05) * 3, y);
      ctx.stroke();
    }

    // Gouttes : reflet clair en haut à gauche, bord sombre
    for (let i = 0; i < 520; i++) {
      const x = alea() * L, y = alea() * H, rayon = 1 + Math.pow(alea(), 3) * 9;
      const goutte = ctx.createRadialGradient(x - rayon * 0.3, y - rayon * 0.3, 0, x, y, rayon);
      goutte.addColorStop(0, 'rgba(255,255,255,.55)');
      goutte.addColorStop(0.6, 'rgba(200,210,230,.12)');
      goutte.addColorStop(1, 'rgba(0,0,0,.25)');
      ctx.fillStyle = goutte;
      disque(ctx, x, y, rayon);
    }
  },
};
