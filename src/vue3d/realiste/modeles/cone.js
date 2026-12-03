// Cône de chantier (bloc « Cône », 0,50 × 0,50 m). Modèle réaliste d'un cône de signalisation de 75 cm : socle carré en
// caoutchouc recyclé noir aux coins coupés, corps orange d'une pièce, deux bandes blanches rétroréfléchissantes, sommet
// tronqué et percé (pour l'empiler et le saisir). Un peu d'usure et de poussière. Dimensions courantes, À VALIDER.
import * as THREE from 'three';
import { peinture, MAT } from '../matieres.js';
import { groupe, dessus, revolution, cylindre, patiner } from '../formes.js';
import { texUsure, texReflechissant } from './commun-lot-f.js';

function creer({ couleur = '#f2590c' } = {}) {
  const g = new THREE.Group();
  const O = peinture(couleur, { rugosite: 0.42, vernis: 0.3, carte: texUsure(3) });
  const B = peinture('#f1f1ec', { rugosite: 0.3, vernis: 0.6, carte: texReflechissant(5, 1) });
  const N = peinture('#1c1d1f', { rugosite: 0.86, vernis: 0, genre2D: 'caoutchouc', salete: 0.03, carte: texUsure(8, { griffes: 40 }) });
  // socle : carré de 47 cm aux coins coupés, bord arrondi, bourrelet autour du cône
  const c = 0.235, k = 0.065;
  dessus(g, [[-c + k, -c], [c - k, -c], [c, -c + k], [c, c - k], [c - k, c], [-c + k, c], [-c, c - k], [-c, -c + k]], 0.034, N, { y: 0, arrondi: 0.008 });
  revolution(g, [[0.2, 0.03], [0.197, 0.046], [0.172, 0.052], [0.168, 0.034]], N, 'y', 0, 0, 0, 32);
  // corps : rayon 15 cm en bas, 3,6 cm en haut (h = 75 cm), en 5 tranches orange / blanc
  const H0 = 0.036, H1 = 0.75, r = (h) => 0.15 - ((0.15 - 0.036) * (h - 0.05)) / (H1 - 0.05);
  const corps = groupe(g);
  revolution(corps, [[0.172, H0], [0.166, 0.05], [r(0.05), 0.05]], O, 'y', 0, 0, 0, 32); // collerette du pied
  const tranches = [[0.05, 0.31, O], [0.31, 0.45, B], [0.45, 0.535, O], [0.535, 0.635, B], [0.635, H1, O]];
  for (const [a, b, m] of tranches) revolution(corps, [[r(a), a], [r((a + b) / 2), (a + b) / 2], [r(b), b]], m, 'y', 0, 0, 0, 32);
  for (const h of [0.31, 0.45, 0.535, 0.635]) revolution(corps, [[r(h) + 0.0015, h - 0.004], [r(h) + 0.0015, h + 0.004]], O, 'y', 0, 0, 0, 32).userData.plan = false; // liserés des bandes (pas dans le dessin 2D)
  // sommet : bord arrondi et trou
  revolution(corps, [[r(H1), H1], [r(H1) - 0.004, H1 + 0.006], [0.027, H1 + 0.006], [0.025, H1 - 0.03]], O, 'y', 0, 0, 0, 24);
  cylindre(corps, 0.026, 0.004, MAT.ombre, 'y', 0, H1 - 0.03, 0, { seg: 16 });
  return patiner(g, { hauteur: 0.55, force: 0.55 });
}

export default {
  plan2D: 'bloc', 
  cle: 'base:Cône',
  machine: 'Cône de signalisation de 75 cm, socle en caoutchouc recyclé, 2 bandes rétroréfléchissantes',
  creer,
};
