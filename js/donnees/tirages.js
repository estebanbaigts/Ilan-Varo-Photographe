/**
 * Les douze tirages du portfolio, dans l'ordre où on les découvre dans le couloir.
 *
 * - `dessin` : nom de la fonction qui génère l'image (voir js/generation/dessins.js)
 * - les autres champs alimentent l'affichage : titre, série, lieu et réglages de prise de vue.
 *
 * Pour ajouter un tirage : ajouter une entrée ici et la fonction de dessin correspondante
 * (ou une vraie photo, voir le README).
 */
export const TIRAGES = [
  { dessin: 'sel',       titre: 'Horizon blanc',      serie: 'Sel',       lieu: 'Salins-de-Giraud',         annee: 2025, boitier: 'Moyen format 6×7', objectif: '80 mm',  ouverture: 'f/11',  vitesse: '1/250 s', iso: 100,  support: 'N&B 100' },
  { dessin: 'cretes',    titre: 'Crêtes',             serie: 'Brume',     lieu: 'Massif des Écrins',        annee: 2024, boitier: 'Moyen format 6×7', objectif: '180 mm', ouverture: 'f/8',   vitesse: '1/125 s', iso: 400,  support: 'N&B 400' },
  { dessin: 'beton',     titre: 'Bloc C, midi',       serie: 'Béton',     lieu: 'Firminy',                  annee: 2025, boitier: 'Chambre 4×5',      objectif: '90 mm',  ouverture: 'f/22',  vitesse: '1/30 s',  iso: 100,  support: 'Plan-film 100' },
  { dessin: 'bokeh',     titre: 'Quai, 2 h 10',       serie: 'Nocturnes', lieu: 'Marseille',                annee: 2026, boitier: 'Numérique 45 Mpx', objectif: '50 mm',  ouverture: 'f/1.4', vitesse: '1/60 s',  iso: 3200, support: 'RAW' },
  { dessin: 'dunes',     titre: 'Erg, 17 h',          serie: 'Sel',       lieu: 'Merzouga',                 annee: 2024, boitier: 'Moyen format 6×7', objectif: '105 mm', ouverture: 'f/16',  vitesse: '1/250 s', iso: 160,  support: 'Couleur 160' },
  { dessin: 'sousBois',  titre: 'Sous-bois',          serie: 'Brume',     lieu: 'Sainte-Baume',             annee: 2025, boitier: 'Moyen format 6×7', objectif: '80 mm',  ouverture: 'f/5.6', vitesse: '1/15 s',  iso: 400,  support: 'N&B 400' },
  { dessin: 'escalier',  titre: 'Volute',             serie: 'Béton',     lieu: 'Lisbonne',                 annee: 2023, boitier: 'Numérique 45 Mpx', objectif: '14 mm',  ouverture: 'f/8',   vitesse: '1/8 s',   iso: 800,  support: 'RAW' },
  { dessin: 'lune',      titre: 'Mer de la Sérénité', serie: 'Nocturnes', lieu: 'Plateau de Valensole',     annee: 2026, boitier: 'Numérique 45 Mpx', objectif: '600 mm', ouverture: 'f/8',   vitesse: '1/320 s', iso: 200,  support: 'RAW' },
  { dessin: 'glacier',   titre: 'Glace bleue',        serie: 'Sel',       lieu: 'Jökulsárlón',              annee: 2023, boitier: 'Moyen format 6×7', objectif: '80 mm',  ouverture: 'f/11',  vitesse: '1/125 s', iso: 160,  support: 'Couleur 160' },
  { dessin: 'horizon',   titre: 'Avant l’heure',      serie: 'Brume',     lieu: 'Cap Canaille',             annee: 2026, boitier: 'Moyen format 6×7', objectif: '180 mm', ouverture: 'f/5.6', vitesse: '1/60 s',  iso: 400,  support: 'Couleur 400' },
  { dessin: 'interieur', titre: 'Midi intérieur',     serie: 'Béton',     lieu: 'Cité radieuse, Marseille', annee: 2025, boitier: 'Chambre 4×5',      objectif: '150 mm', ouverture: 'f/32',  vitesse: '2 s',     iso: 100,  support: 'Plan-film 100' },
  { dessin: 'pluie',     titre: 'Vitre',              serie: 'Nocturnes', lieu: 'Tromsø',                   annee: 2024, boitier: 'Numérique 45 Mpx', objectif: '35 mm',  ouverture: 'f/2',   vitesse: '1/30 s',  iso: 1600, support: 'RAW' },
];
