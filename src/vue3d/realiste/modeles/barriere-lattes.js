// Barrière de chantier suisse à 2 lattes rouge et blanc (bloc « Barrière suisse 2 lattes rouge et blanc », 2,00 × 0,70 m,
// dessiné DE FACE). Modèle réaliste : deux lattes de signalisation en PVC de 2,00 m × 20 cm à champs rouges et blancs
// rétroréfléchissants (25 cm), deux montants en tube galvanisé, colliers de fixation, pieds en caoutchouc recyclé, lampe
// de chantier jaune à feu orange sur un montant. La barrière est debout dans le plan x – y, face vers +z.
// Hauteur du haut des lattes : 1,00 m (courant sur les chantiers). Dimensions indicatives, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture } from '../matieres.js';
import { groupe, boite, cylindre, profil, revolution, sphere, patiner } from '../formes.js';
import { texUsure, texReflechissant } from './commun-lot-f.js';

function creer() {
  const g = new THREE.Group();
  const R = peinture('#cf1420', { rugosite: 0.32, vernis: 0.55, carte: texReflechissant(4, 3) });
  const B = peinture('#f3f3ee', { rugosite: 0.32, vernis: 0.55, carte: texReflechissant(4, 3) });
  const PVC = peinture('#e6e6e0', { rugosite: 0.5, vernis: 0.2, carte: texUsure(21, { griffes: 50 }) });
  const N = peinture('#1d1e20', { rugosite: 0.88, vernis: 0, genre2D: 'caoutchouc', salete: 0.05, carte: texUsure(5, { griffes: 30 }) });
  const JA = peinture('#f2c300', { rugosite: 0.45, vernis: 0.3, carte: texUsure(9, { griffes: 40, taches: 3 }) });
  const XM = 0.8; // montants à ± 0,80 m

  // lattes : profilé PVC creux (dos blanc) et, devant, 8 champs rouges / blancs de 25 cm
  for (const [i, y] of [[0, 0.58], [1, 0.9]]) {
    const l = groupe(g, 0, y, 0.045);
    boite(l, 1.996, 0.2, 0.026, PVC, 0, 0, -0.004, 0.008).userData.plan = false;
    for (let k = 0; k < 8; k++) boite(l, 0.249, 0.192, 0.008, k % 2 ? B : R, -0.875 + k * 0.25, 0, 0.012, 0.002);
    for (const s of [-1, 1]) boite(l, 0.012, 0.204, 0.034, MAT.plastique, s * 0.996, 0, -0.004, 0.004).userData.plan = false; // bouchons
  }
  for (const s of [-1, 1]) {
    // montant : tube galvanisé de 48 mm, bouchon, colliers avec boulon derrière chaque latte
    const m = groupe(g, s * XM, 0, 0);
    cylindre(m, 0.024, 1.0, MAT.galva, 'y', 0, 0.56, 0, { seg: 16 });
    cylindre(m, 0.026, 0.02, MAT.plastique, 'y', 0, 1.068, 0, { seg: 16 }).userData.plan = false;
    for (const y of [0.58, 0.9]) {
      boite(m, 0.075, 0.05, 0.062, MAT.galva, 0, y, 0.004, 0.006).userData.plan = false;
      cylindre(m, 0.008, 0.1, MAT.acier, 'z', 0, y, 0, { seg: 8 }).userData.plan = false;
      cylindre(m, 0.013, 0.012, MAT.acier, 'z', 0, y, -0.04, { seg: 6 }).userData.plan = false;
    }
    // pied : bloc de caoutchouc recyclé de 72 × 22 × 11 cm, dessus arrondi, poignée creusée, manchon du montant
    const p = groupe(g, s * XM, 0, 0, 'pied');
    profil(p, [[-0.36, 0], [0.36, 0], [0.36, 0.045], [0.31, 0.085], [0.12, 0.11], [-0.12, 0.11], [-0.31, 0.085], [-0.36, 0.045]], 0.22, N, { arrondi: 0.012 });
    cylindre(p, 0.04, 0.05, N, 'y', 0, 0.125, 0, { seg: 16 });
    for (const sz of [-1, 1]) boite(p, 0.12, 0.012, 0.05, MAT.ombre, 0, 0.094, sz * 0.22, 0.004).rotation.x = sz * 0.22; // creux de préhension
  }
  // lampe de chantier sur le montant de droite : boîtier jaune (pile), lentille orange des deux côtés, étrier
  const la = groupe(g, XM, 1.08, 0, 'lampe');
  boite(la, 0.05, 0.05, 0.05, MAT.galva, 0, 0.02, 0, 0.006);
  boite(la, 0.16, 0.1, 0.085, JA, 0, 0.09, 0, 0.018);
  cylindre(la, 0.092, 0.07, JA, 'z', 0, 0.225, 0, { seg: 28 });
  for (const sz of [-1, 1]) {
    revolution(la, [[0.082, -0.004], [0.074, 0.004], [0.045, 0.016], [0.0, 0.02]], MAT.clignotant, 'z', 0, 0.225, sz * 0.034, 24).rotation.x = sz > 0 ? Math.PI / 2 : -Math.PI / 2;
  }
  sphere(la, 0.012, MAT.plastique, 0.06, 0.145, 0.044, { seg: 8 }); // interrupteur
  return patiner(g, { hauteur: 0.5, force: 0.5 });
}

export default {
  plan2D: 'bloc', 
  cle: 'base:Barrière suisse 2 lattes rouge et blanc',
  machine: 'Barrière de chantier à 2 lattes PVC rouge / blanc de 2,00 m, montants galvanisés, pieds caoutchouc, lampe orange',
  vue2D: 'face',
  creer,
};
