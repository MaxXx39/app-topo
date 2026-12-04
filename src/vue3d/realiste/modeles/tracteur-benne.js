// Tracteur agricole avec benne (bloc « Tracteur + benne », 3,32 × 11,70 m, tracteur devant vers +z). D'après un tracteur
// de 150 à 200 ch courant (type New Holland T7 / Fendt 700, bleu comme ton bloc) et une benne de chantier à 2 essieux
// de 14 à 18 t (type Krampe / Fliegl, verte comme ton bloc) : grandes roues arrière à barrettes, capot galbé plongeant,
// cabine vitrée, garde-boue, masses avant, relevage ; benne monocoque à flancs inclinés et nervures, porte arrière,
// vérin de bennage, tandem, flèche d'attelage et béquille. Dimensions de ton bloc, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, nuancer, grilleFentes } from '../matieres.js';
import { groupe, boite, cylindre, barre, profil, coque, sectionZ, tube, patiner } from '../formes.js';
import { roue, verin, cabine, phareTravail, gyrophare, mainCourante, retroviseur, feuArriere, marche } from '../pieces.js';
import { gardeBoue, phareRoute, tole3d, echelle } from './commun-lot-a.js';
import { ANGLE_BENNE, pivoter, pointPivote, verinSorti } from './commun-pose.js';

function creer({ couleur = '#2a5db0', couleurBenne = '#2f9e55', benneLevee = false } = {}) {
  const g = new THREE.Group();
  const B = peinture(couleur), BF = peinture(nuancer(couleur, 0.8)), N = MAT.chassis, G = MAT.grisEngin;
  const V = peinture(couleurBenne, { rugosite: 0.5, vernis: 0.25 }), VF = peinture(nuancer(couleurBenne, 0.82), { rugosite: 0.55, vernis: 0.2 }), VI = peinture(nuancer(couleurBenne, 0.75), { rugosite: 0.75, vernis: 0, salete: 0.3 });
  const JA = peinture('#e9e6dc', { rugosite: 0.5, vernis: 0.2 }); // jantes claires

  // ================================================================ TRACTEUR
  const t = groupe(g, 0, 0, 0, 'tracteur');
  const RA = 0.95, ZA2 = 2.47, RV = 0.56, ZV = 4.62, PL = 1.25;
  for (const s of [-1, 1]) {
    roue(t, RA, 0.6, s * 1.31, ZA2, { cote: s, sculpture: 'tracteur', jante: 'creuse', couleurJante: JA, y: RA + 0.02 });
    roue(t, RV, 0.38, s * 1.11, ZV, { cote: s, sculpture: 'tracteur', jante: 'creuse', couleurJante: JA, y: RV + 0.02 });
    gardeBoue(t, s * 1.31, ZA2, RA + 0.12, 35, 175, 0.62, B, { y: RA });
    gardeBoue(t, s * 1.11, ZV, RV + 0.1, 20, 150, 0.4, N, { y: RV });
    feuArriere(t, s * 1.3, 1.6, ZA2 - 1.02, 0.2, 0.08);
  }
  profil(t, [[1.5, 0.6], [1.5, 1.2], [3.5, 1.2], [5.3, 1.0], [5.3, 0.62], [3.4, 0.5]], 0.6, N, { arrondi: 0.06 }).userData.plan = false; // pont, boîte, moteur
  cylindre(t, 0.12, 2.0, N, 'x', 0, RA, ZA2, { seg: 14 }).userData.plan = false; cylindre(t, 0.09, 1.9, N, 'x', 0, RV, ZV, { seg: 12 }).userData.plan = false;
  // capot galbé plongeant, calandre, phares, échappement, masses avant
  coque(t, [sectionZ(5.82, 0, 1.3, 0.7, 0.62, 0.14), sectionZ(5.6, 0, 1.42, 0.92, 0.9, 0.16), sectionZ(4.6, 0, 1.52, 1.0, 1.02, 0.16), sectionZ(3.42, 0, 1.6, 1.04, 1.1, 0.12)], B);
  boite(t, 0.56, 0.5, 0.016, grilleFentes('#22262b', 8), 0, 1.36, 5.835, 0.004);
  for (const s of [-1, 1]) { phareRoute(t, s * 0.3, 1.74, 5.66, s); boite(t, 0.014, 0.5, 1.2, grilleFentes(couleur, 9), s * 0.512, 1.42, 4.5, 0.004); }
  cylindre(t, 0.045, 1.5, MAT.acierSombre, 'y', 0.62, 2.3, 3.5, { seg: 12 }); cylindre(t, 0.07, 0.4, MAT.acierSombre, 'y', 0.62, 1.9, 3.5, { seg: 12 }); // échappement le long du montant
  for (let i = 0; i < 8; i++) boite(t, 0.09, 0.42, 0.3, N, -0.37 + i * 0.105, 0.8, 5.7, 0.03); // masses avant
  // cabine vitrée, toit, rétroviseurs, marchepieds
  cabine(t, { largeur: 1.5, mat: B, allege: PL + 0.5, montant: 0.06,
    cote: [[1.55, PL], [3.3, PL], [3.42, PL + 0.75], [3.1, 2.96], [2.98, 3.04], [1.66, 3.04], [1.55, 2.96]],
    faces: ['tole', 'verre', 'verre', 'toit', 'toit', 'toit', 'verre'], siegeZ: 2.3, siegeY: PL + 0.1 });
  coque(t, [sectionZ(3.3, 0, 3.1, 1.6, 0.12, 0.06), sectionZ(2.4, 0, 3.14, 1.66, 0.2, 0.08), sectionZ(1.5, 0, 3.1, 1.6, 0.12, 0.06)], peinture('#e9e6dc', { rugosite: 0.5, vernis: 0.2 }));
  for (const s of [-1, 1]) {
    phareTravail(t, s * 0.6, 3.05, 3.3, [0, -0.25, 1], 0.08); phareTravail(t, s * 0.6, 3.05, 1.5, [0, -0.3, -1], 0.08);
    retroviseur(t, s * 0.78, 2.5, 3.3, s, { portee: 0.5, grand: true });
    echelle(t, s * 0.95, 0.5, 3.0, PL - 0.5, { l: 0.36, n: 3, axe: 'z' });
    mainCourante(t, [[s * 0.78, PL + 0.2, 3.36], [s * 0.78, 2.4, 3.3]], { mat: N });
  }
  gyrophare(t, 0.6, 3.22, 1.8);
  // relevage arrière et barre d'attelage
  for (const s of [-1, 1]) { barre(t, [s * 0.4, 0.75, 1.55], [s * 0.45, 0.6, 0.95], 0.07, N, { section: [0.06, 0.08] }); verin(t, [s * 0.4, 1.3, 1.5], [s * 0.44, 0.68, 1.1], 0.03, N, { part: 0.6 }); }
  barre(t, [0, 0.5, 1.6], [0, 0.5, 1.0], 0.1, N, { section: [0.14, 0.06] }); cylindre(t, 0.025, 0.14, MAT.acier, 'y', 0, 0.55, 1.04, { seg: 8 });

  // ================================================================ BENNE
  const r = groupe(g, 0, 0, 0, 'benne');
  const R = 0.5, ZT = [-3.75, -4.95], H = 1.2, zb0 = -0.78, zb1 = -5.82; // roues, tandem, dessus du châssis, bouts de la caisse
  barre(r, [0, 0.52, 1.0], [0, 0.7, -0.2], 0.12, N, { section: [0.12, 0.14] }); // flèche d'attelage
  tube(r, [[0, 0.52, 1.0], [0.06, 0.52, 1.07], [0, 0.52, 1.12], [-0.06, 0.52, 1.07], [0, 0.52, 1.0]], 0.02, MAT.acier, { lisse: 0.3, ferme: true }); // anneau
  for (const s of [-1, 1]) barre(r, [0, 0.7, -0.2], [s * 0.42, H - 0.1, -1.2], 0.1, N, { section: [0.1, 0.12] });
  cylindre(r, 0.035, 0.5, MAT.galva, 'y', 0.2, 0.42, 0.2, { seg: 8 }); boite(r, 0.16, 0.02, 0.16, MAT.galva, 0.2, 0.17, 0.2, 0.004); // béquille relevée
  for (const s of [-1, 1]) {
    boite(r, 0.1, 0.24, zb0 - zb1 - 0.8, N, s * 0.42, H - 0.12, (zb0 + zb1) / 2 - 0.2, 0.02); // longerons
    for (const z of ZT) roue(r, R, 0.44, s * 1.07, z, { cote: s, sculpture: 'chantier', jante: 'creuse', couleurJante: JA });
    boite(r, 0.5, 0.05, 2.5, VF, s * 1.07, 2 * R + 0.12, (ZT[0] + ZT[1]) / 2, 0.02); // garde-boue plat
    boite(r, 0.1, 0.2, 1.3, N, s * 0.8, R + 0.1, (ZT[0] + ZT[1]) / 2, 0.03).userData.plan = false; // balancier du tandem
    feuArriere(r, s * 0.9, 0.9, zb1 - 0.02, 0.24, 0.1);
  }
  for (const z of ZT) cylindre(r, 0.07, 1.8, N, 'x', 0, R, z, { seg: 12 }).userData.plan = false;
  boite(r, 2.2, 0.1, 0.08, N, 0, 0.6, zb1 + 0.04, 0.02); // barre anti-encastrement
  // caisse monocoque : fond, flancs inclinés, face avant, porte arrière, nervures, rehausse
  const c = groupe(r, 0, 0, 0, 'caisse');
  const yF = H + 0.08, yH = 2.55, lb = 0.95, lh = 1.15;
  const F = (z) => [lb, yF, z], Hh = (z) => [lh, yH, z], mir = ([x, y, z]) => [-x, y, z];
  tole3d(c, [mir(F(zb1)), F(zb1), F(zb0), mir(F(zb0))], 0.04, VI); // fond
  tole3d(c, [mir(F(zb0)), F(zb0), Hh(zb0 + 0.12), mir(Hh(zb0 + 0.12))], 0.04, V); // face avant inclinée
  const porte = groupe(c, 0, 0, 0, 'porte');
  tole3d(porte, [F(zb1), mir(F(zb1)), mir(Hh(zb1)), Hh(zb1)], 0.04, V); // porte arrière
  for (const s of [-1, 1]) {
    const k = (p) => (s > 0 ? p : mir(p));
    tole3d(c, s > 0 ? [F(zb0), F(zb1), Hh(zb1), Hh(zb0 + 0.12)] : [k(Hh(zb0 + 0.12)), k(Hh(zb1)), k(F(zb1)), k(F(zb0))], 0.04, V);
    barre(c, k(Hh(zb0 + 0.12)), k(Hh(zb1)), 0.09, V, { section: [0.1, 0.09] }); // rive haute
    for (let z = zb0 - 0.5; z > zb1 + 0.3; z -= 0.78) barre(c, [s * (lb + 0.03), yF, z], [s * (lh + 0.03), yH - 0.05, z], 0.06, VF, { section: [0.09, 0.05] }); // nervures
    if (!benneLevee) verin(c, [s * (lh + 0.06), yH - 0.2, zb1 + 0.9], [s * (lb + 0.1), yF + 0.2, zb1 + 0.1], 0.03, N, { part: 0.6 }); // vérins de la porte
  }
  barre(c, Hh(zb0 + 0.12), mir(Hh(zb0 + 0.12)), 0.09, V, { section: [0.09, 0.1] }); barre(c, Hh(zb1), mir(Hh(zb1)), 0.09, V, { section: [0.09, 0.1] });
  for (const x of [-0.5, 0.5]) barre(porte, [x, yF + 0.05, zb1 - 0.03], [x, yH - 0.05, zb1 - 0.03], 0.05, VF, { section: [0.08, 0.05] });
  // vérin de bennage frontal ; benne levée : la caisse tourne autour de l'axe arrière, la porte pend
  const charniere = [0, H - 0.05, zb1 + 0.6], aB = benneLevee ? (-ANGLE_BENNE * Math.PI) / 180 : 0;
  if (benneLevee) {
    pivoter(c, charniere, 'x', aB); pivoter(porte, [0, yH, zb1], 'x', -aB);
    verinSorti(r, [0, H - 0.1, zb0 - 0.9], pointPivote([0, yF + 0.9, zb0 + 0.02], charniere, 'x', aB), 0.07, N, 1.2);
  } else verin(c, [0, H - 0.1, zb0 - 0.9], [0, yF + 0.9, zb0 + 0.02], 0.07, N, { part: 0.62 });
  echelle(c, lb + 0.1, yF, zb0 - 0.4, 1.0, { l: 0.34, n: 3, axe: 'z' });
  return patiner(g, { hauteur: 1.4, force: 0.5 });
}

export default { plan2D: 'bloc', cle: 'base:Tracteur + benne', machine: 'Tracteur agricole de 150 à 200 ch (type New Holland T7 / Fendt 700) et benne de chantier à 2 essieux (type Krampe / Fliegl)', creer };
