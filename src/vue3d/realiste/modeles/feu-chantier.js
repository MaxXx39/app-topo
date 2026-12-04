// Feu de chantier mobile (bloc « Feu de chantier », 0,90 × 2,10 m, dessiné DE FACE). Modèle réaliste d'un feu tricolore
// de chantier sur batterie : chariot-caisson jaune sur deux roues avec couvercle, fermetures et poignée de transport,
// mât télescopique, tête à 3 feux LED de 200 mm (rouge allumé, orange et vert éteints) avec visières et plaque de
// contraste noire à liseré blanc, détecteur radar au sommet, antenne radio. Debout, face vers +z.
// Dimensions courantes de ce matériel de location, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, texture, plaqueTexte, grilleFentes } from '../matieres.js';
import { ajouter, groupe, boite, cylindre, tube, face, plaque, sphere, patiner } from '../formes.js';
import { roue, flexible } from '../pieces.js';
import { texUsure } from './commun-lot-f.js';

/** Lentille à LED : petits points en couronnes sur un fond (la couleur de la matière teinte le tout). */
function texLed() {
  return texture('led', 256, 256, (g, l, h) => {
    g.fillStyle = '#5c5c5c'; g.fillRect(0, 0, l, h);
    g.fillStyle = '#ffffff';
    for (let c = 0; c < 9; c++) { const n = c === 0 ? 1 : c * 7, r = c * 13.2; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + c; g.beginPath(); g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 4.2, 0, 7); g.fill(); } }
  });
}

function creer({ couleur = '#f2c300' } = {}) {
  const g = new THREE.Group();
  const J = peinture(couleur, { rugosite: 0.45, vernis: 0.35, carte: texUsure(13, { griffes: 50, taches: 1 }) });
  const GR = peinture('#3d4247', { rugosite: 0.55, vernis: 0.2, genre2D: 'metal' });
  const NO = peinture('#141517', { rugosite: 0.6, vernis: 0.15, genre2D: 'caoutchouc' });
  const BL = peinture('#f0f0ec', { rugosite: 0.4, vernis: 0.4 });
  const coque = new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.7, side: THREE.DoubleSide });
  coque.userData = { genre2D: 'caoutchouc', couleur2D: '#17181a' };
  const led = (k, allume, k2D) => { const m = peinture(k, { rugosite: 0.2, vernis: 0.9, carte: texLed(), genre2D: 'feu', ...(allume ? { emissif: k, force: 0.75 } : {}) }); m.userData.couleur2D = k2D; return m; };

  // ---------------------------------------------------------------- chariot : caisson de batterie sur 2 roues
  const ch = groupe(g, 0, 0, -0.02, 'chariot');
  boite(ch, 0.74, 0.46, 0.42, J, 0, 0.4, 0, 0.03); // caisson
  boite(ch, 0.77, 0.06, 0.45, GR, 0, 0.655, 0, 0.02); // couvercle
  for (const s of [-1, 1]) { // fermetures à levier et charnières
    boite(ch, 0.05, 0.11, 0.02, MAT.galva, s * 0.24, 0.6, 0.218, 0.006).userData.plan = false;
    boite(ch, 0.035, 0.03, 0.014, MAT.acier, s * 0.24, 0.565, 0.226, 0.004).userData.plan = false;
    cylindre(ch, 0.012, 0.09, MAT.galva, 'x', s * 0.22, 0.63, -0.222, { seg: 8 }).userData.plan = false;
  }
  boite(ch, 0.05, 0.07, 0.03, MAT.acier, 0, 0.6, 0.222, 0.008).userData.plan = false; // moraillon du cadenas
  // façade : trappe du chargeur, étiquette, ouïes d'aération
  boite(ch, 0.3, 0.2, 0.008, J, -0.17, 0.37, 0.211, 0.01).userData.plan = false;
  boite(ch, 0.06, 0.02, 0.012, NO, -0.17, 0.44, 0.218, 0.004).userData.plan = false;
  plaque(ch, 0.24, 0.1, plaqueTexte('FEU 1', { fond: '#f4f4f0', encre: '#15171a', l: 256, h: 108, taille: 0.6 }), 0.17, 0.43, 0.2115).userData.plan = false;
  plaque(ch, 0.2, 0.09, grilleFentes(couleur, 5), 0.17, 0.3, 0.2115).userData.plan = false;
  // essieu et roues à l'arrière, deux béquilles à l'avant
  cylindre(ch, 0.014, 0.84, MAT.acier, 'x', 0, 0.13, -0.13, { seg: 10 });
  for (const s of [-1, 1]) {
    roue(ch, 0.13, 0.065, s * 0.415, -0.13, { cote: s, sculpture: 'route', jante: 'tole', rayonJante: 0.075, couleurJante: BL });
    boite(ch, 0.04, 0.17, 0.04, GR, s * 0.3, 0.09, 0.16, 0.006);
    boite(ch, 0.07, 0.016, 0.07, NO, s * 0.3, 0.008, 0.16, 0.004);
  }
  // poignée de transport (tube cintré derrière)
  tube(ch, [[-0.3, 0.6, -0.215], [-0.3, 0.86, -0.3], [-0.26, 0.92, -0.32], [0.26, 0.92, -0.32], [0.3, 0.86, -0.3], [0.3, 0.6, -0.215]], 0.014, GR, { lisse: 0.25, seg: 8 });
  tube(ch, [[-0.2, 0.922, -0.32], [0.2, 0.922, -0.32]], 0.018, MAT.caoutchouc, { seg: 8 }).userData.plan = false; // manchon
  // antenne radio
  cylindre(ch, 0.012, 0.03, NO, 'y', 0.32, 0.7, 0.16, { seg: 8 }).userData.plan = false;
  cylindre(ch, 0.004, 0.42, NO, 'y', 0.32, 0.92, 0.16, { seg: 6 });

  // ---------------------------------------------------------------- mât télescopique
  const mat = groupe(g, 0, 0, -0.1, 'mat');
  boite(mat, 0.07, 0.62, 0.07, MAT.galva, 0, 0.99, 0, 0.006); // fourreau
  boite(mat, 0.1, 0.04, 0.1, GR, 0, 0.69, 0, 0.008);
  boite(mat, 0.052, 0.8, 0.052, MAT.galva, 0, 1.55, 0, 0.004); // tube intérieur
  boite(mat, 0.085, 0.05, 0.085, GR, 0, 1.3, 0, 0.008); // collier de serrage
  cylindre(mat, 0.008, 0.07, MAT.acier, 'x', 0.07, 1.3, 0, { seg: 8 }).userData.plan = false;
  sphere(mat, 0.022, NO, 0.11, 1.3, 0, { seg: 10 }).userData.plan = false; // bouton de serrage
  flexible(g, [[0.05, 0.69, -0.1], [0.09, 0.85, -0.16], [0.06, 1.15, -0.15], [0.04, 1.5, -0.14], [0.03, 1.62, -0.11]], 0.008);

  // ---------------------------------------------------------------- tête : plaque de contraste, boîtier, 3 feux, visières
  const Y = [1.87, 1.6, 1.33]; // rouge, orange, vert
  face(g, [[-0.25, 1.1], [0.25, 1.1], [0.25, 2.03], [-0.25, 2.03]].map(([x, y]) => [x, y]), 0.004, BL, { z: -0.012, arrondi: 0 });
  face(g, [[-0.222, 1.128], [0.222, 1.128], [0.222, 2.002], [-0.222, 2.002]], 0.006, NO, { z: -0.01, arrondi: 0 });
  const tete = groupe(g, 0, 0, 0, 'tete');
  boite(tete, 0.27, 0.86, 0.15, NO, 0, 1.6, 0.03, 0.03);
  boite(tete, 0.1, 0.3, 0.06, GR, 0, 1.6, -0.07, 0.01).userData.plan = false; // bride sur le mât
  const lent = [led('#ff2a1c', true, '#e8242b'), led('#5a3d10', false, '#f0a030'), led('#164a2a', false, '#3aa35a')];
  Y.forEach((y, i) => {
    const f = groupe(g, 0, y, 0.105);
    cylindre(f, 0.112, 0.02, NO, 'z', 0, 0, 0.0, { seg: 28 }).userData.plan = false; // enjoliveur
    const l = ajouter(f, new THREE.CircleGeometry(0.1, 28), lent[i], 0, 0, 0.0115); l.castShadow = false;
    // visière : demi-tube ouvert vers le bas, plus longue en haut
    const v = ajouter(f, new THREE.CylinderGeometry(0.114, 0.114, 0.17, 24, 1, true, -Math.PI * 0.56, Math.PI * 1.12), coque, 0, 0, 0.085);
    v.rotation.x = -Math.PI / 2; v.userData.plan = false;
  });
  // détecteur radar au sommet
  const rd = groupe(g, 0, 2.03, 0.02, 'radar');
  boite(rd, 0.1, 0.07, 0.11, GR, 0, 0.035, 0, 0.015);
  boite(rd, 0.07, 0.045, 0.01, NO, 0, 0.035, 0.056, 0.004).userData.plan = false;
  return patiner(g, { hauteur: 0.7, force: 0.45 });
}

export default {
  plan2D: 'bloc', 
  cle: 'base:Feu de chantier',
  machine: 'Feu tricolore de chantier mobile à LED sur chariot-batterie (matériel de location courant)',
  vue2D: 'face',
  creer,
};
