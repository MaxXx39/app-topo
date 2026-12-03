// Niveleuse (bloc « Niveleuse », 3,71 × 10,45 m, avant vers +z). D'après une niveleuse de 15 à 17 t courante (type
// Cat 140 / Volvo G930) : long col de cygne vers l'essieu avant, 2 roues avant, lame cintrée de 3,6 m sous le col
// (tenue par le timon, le cercle et 2 vérins de levage), cabine vitrée, capot moteur galbé, 4 roues arrière en tandem,
// scarificateur à 3 dents derrière. Dimensions de ton bloc, hauteur ~3,3 m, À VALIDER.
import * as THREE from 'three';
import { COULEUR_PERRIN } from '../../../topo/couleur-perrin.js';
import { MAT, peinture, nuancer, grilleFentes } from '../matieres.js';
import { groupe, boite, cylindre, barre, profil, coque, sectionZ, patiner } from '../formes.js';
import { roue, verin, cabine, phareTravail, gyrophare, mainCourante, retroviseur, feuArriere } from '../pieces.js';
import { echelle, gardeBoue, toleProfil, arcProfil, phareRoute } from './commun-lot-a.js';

function creer({ couleur = COULEUR_PERRIN } = {}) {
  const g = new THREE.Group();
  const J = peinture(couleur), JF = peinture(nuancer(couleur, 0.86)), N = MAT.chassis, G = MAT.grisEngin;
  const R = 0.66, PL = 1.5, ZAV = 4.52, ZT = [-2.93, -4.12]; // rayon des roues, plancher de cabine, essieu avant, roues du tandem

  // ---------------------------------------------------------------- col de cygne (poutre avant) et essieu avant
  const col = groupe(g, 0, 0, 0, 'col');
  profil(col, [[0.1, 1.2], [0.1, 1.86], [0.7, 2.06], [2.2, 2.0], [3.6, 1.62], [4.6, 1.36], [4.9, 1.36], [4.9, 1.0], [4.3, 1.0], [3.4, 1.26], [2.2, 1.62], [0.9, 1.62], [0.6, 1.2]], 0.34, J, { arrondi: 0.05 });
  boite(col, 0.6, 0.3, 0.5, J, 0, 1.92, 2.0, 0.06); // selle des vérins de levage
  boite(col, 2.1, 0.4, 0.3, J, 0, 0.92, 4.86, 0.08); // contrepoids / pare-chocs avant
  for (const s of [-1, 1]) phareRoute(col, s * 0.8, 1.0, 5.02, s);
  profil(col, [[ZAV - 0.14, 0.52], [ZAV - 0.14, 1.02], [ZAV + 0.14, 1.02], [ZAV + 0.14, 0.52]], 2.0, N, { arrondi: 0.05 }).userData.plan = false; // essieu avant oscillant
  for (const s of [-1, 1]) {
    roue(col, R, 0.56, s * 1.29, ZAV, { cote: s, sculpture: 'chantier', jante: 'creuse', couleurJante: JF });
    verin(col, [s * 0.3, 1.1, ZAV - 0.3], [s * 0.95, 0.8, ZAV - 0.3], 0.035, N, { part: 0.6, oeil: 'z' }); // direction
  }

  // ---------------------------------------------------------------- timon, cercle et lame
  const t = groupe(g, 0, 0, 0, 'lame');
  for (const s of [-1, 1]) barre(t, [0, 0.98, 4.3], [s * 0.72, 0.98, 1.9], 0.14, N, { section: [0.14, 0.16] }); // timon en A
  barre(t, [-0.72, 0.98, 1.9], [0.72, 0.98, 1.9], 0.14, N, { section: [0.16, 0.14] });
  cylindre(t, 0.78, 0.09, MAT.acierSombre, 'y', 0, 0.9, 1.5, { seg: 40 }); // cercle d'orientation
  cylindre(t, 0.62, 0.1, N, 'y', 0, 0.9, 1.5, { seg: 40 }).userData.plan = false;
  const lame = groupe(t, 0, 0, 1.5, 'versoir'); lame.rotation.y = 0.42; // lame tournée, comme sur ton bloc
  profil(lame, toleProfil(arcProfil(0.42, 0.44, 0.44, 148, 228, 12), 0.03), 3.6, J, { arrondi: 0.004 });
  boite(lame, 3.6, 0.14, 0.03, MAT.acierSombre, 0, 0.09, 0.14, 0.004).rotation.x = 0.45; // lame d'usure
  for (const s of [-1, 1]) {
    boite(lame, 0.03, 0.3, 0.16, MAT.acierSombre, s * 1.8, 0.2, 0.1, 0.004); // embout
    profil(lame, [[0.05, 0.3], [0.05, 0.7], [0.2, 0.86], [0.42, 0.86], [0.42, 0.6]], 0.08, N, { x: s * 0.62, arrondi: 0.02 }); // bras du cercle vers la lame
    barre(lame, [s * 0.62, 0.62, 0.12], [s * 1.3, 0.62, 0.12], 0.07, N, { section: [0.07, 0.1] }); // glissière de déport
  }
  verin(lame, [-0.5, 0.56, 0.2], [0.9, 0.56, 0.2], 0.04, N, { part: 0.6, oeil: 'z' }); // vérin de déport latéral
  for (const s of [-1, 1]) verin(t, [s * 0.34, 2.02, 2.0], [s * 0.74, 1.02, 1.82], 0.055, N, { part: 0.56, oeil: 'z' }); // levage
  verin(t, [0.3, 1.84, 2.3], [-0.6, 1.0, 1.4], 0.045, N, { part: 0.56, oeil: 'z' }); // déport du cercle

  // ---------------------------------------------------------------- châssis arrière, tandems, roues
  const ar = groupe(g, 0, 0, 0, 'arriere');
  profil(ar, [[0.3, 0.8], [0.3, PL], [-4.6, PL], [-4.6, 0.9], [-4.3, 0.7], [-0.4, 0.7]], 1.3, N, { arrondi: 0.05 });
  for (const s of [-1, 1]) {
    profil(ar, [[ZT[0] + 0.5, 0.46], [ZT[0] + 0.5, 0.86], [ZT[1] - 0.5, 0.86], [ZT[1] - 0.5, 0.46], [ZT[1] - 0.2, 0.34], [ZT[0] + 0.2, 0.34]], 0.22, J, { x: s * 0.86, arrondi: 0.08 }).userData.piece = 'tandem'; // carter de tandem
    for (const z of ZT) roue(ar, R, 0.6, s * 1.31, z, { cote: s, sculpture: 'chantier', jante: 'creuse', couleurJante: JF });
    gardeBoue(ar, s * 1.31, (ZT[0] + ZT[1]) / 2, 1.42, 62, 118, 0.6, N, { y: 0.08 });
    boite(ar, 0.6, 0.04, 1.3, N, s * 1.31, 1.46, (ZT[0] + ZT[1]) / 2, 0.015); // dessus plat du garde-boue
    feuArriere(ar, s * 0.5, 1.3, -4.61, 0.22, 0.09);
  }
  // scarificateur arrière : poutre, 3 dents, 2 bras, vérin
  const sc = groupe(g, 0, 0, -4.9, 'scarificateur');
  boite(sc, 1.8, 0.22, 0.22, N, 0, 0.72, 0, 0.03);
  for (const x of [-0.6, 0, 0.6]) profil(sc, [[0.08, 0.84], [-0.08, 0.84], [-0.1, 0.4], [-0.3, 0.14], [-0.2, 0.12], [0.06, 0.4]], 0.07, MAT.acierSombre, { x, arrondi: 0.01 });
  for (const s of [-1, 1]) barre(sc, [s * 0.55, 0.8, 0.02], [s * 0.55, 1.1, 0.34], 0.1, N, { section: [0.1, 0.12] });
  verin(sc, [0, 0.82, 0], [0, 1.36, 0.32], 0.05, N, { part: 0.6 });

  // ---------------------------------------------------------------- capot moteur galbé
  const capot = groupe(g, 0, 0, 0, 'capot');
  coque(capot, [sectionZ(-1.96, 0, 2.02, 1.5, 1.06, 0.1), sectionZ(-3.2, 0, 2.0, 1.5, 1.02, 0.12), sectionZ(-4.2, 0, 1.92, 1.44, 0.86, 0.16), sectionZ(-4.58, 0, 1.84, 1.3, 0.68, 0.18)], J);
  for (const s of [-1, 1]) boite(capot, 0.016, 0.5, 1.5, grilleFentes(couleur, 12), s * 0.752, 2.02, -3.0, 0.004);
  boite(capot, 1.0, 0.44, 0.016, grilleFentes('#22262b', 8), 0, 1.86, -4.59, 0.004); // radiateur
  cylindre(capot, 0.06, 0.7, MAT.acierSombre, 'y', 0.4, 2.86, -2.5, { seg: 14 }); cylindre(capot, 0.078, 0.18, MAT.acierSombre, 'y', 0.4, 2.6, -2.5, { seg: 14 }); // échappement
  cylindre(capot, 0.1, 0.24, MAT.plastique, 'y', -0.36, 2.66, -2.6, { seg: 14 }); // préfiltre
  mainCourante(capot, [[-0.66, 2.5, -2.2], [-0.66, 2.66, -2.3], [-0.66, 2.66, -4.0], [-0.66, 2.44, -4.1]]);

  // ---------------------------------------------------------------- cabine ROPS, très vitrée (on voit la lame à travers le bas)
  boite(g, 1.9, 0.1, 2.1, N, 0, PL, -0.9, 0.02);
  cabine(g, { largeur: 1.8, mat: J, allege: 1.9, montant: 0.07,
    cote: [[-1.92, PL + 0.05], [0.02, PL + 0.05], [0.14, 2.3], [-0.12, 3.2], [-0.24, 3.28], [-1.82, 3.28], [-1.92, 3.2]],
    faces: ['tole', 'verre', 'verre', 'toit', 'toit', 'toit', 'verre'], siegeZ: -1.1, siegeY: PL + 0.1 });
  boite(g, 1.94, 0.07, 1.9, N, 0, 3.3, -1.0, 0.03).userData.piece = 'toit';
  for (const s of [-1, 1]) {
    echelle(g, s * 1.0, 0.5, -0.5, PL - 0.5, { l: 0.44, n: 3, axe: 'z' });
    mainCourante(g, [[s * 0.95, PL + 0.1, 0.06], [s * 0.95, 2.5, 0.06]], { mat: N });
    phareTravail(g, s * 0.66, 3.37, -0.16, [0, -0.25, 1], 0.09); phareTravail(g, s * 0.66, 3.37, -1.84, [0, -0.25, -1], 0.09);
    retroviseur(g, s * 0.92, 2.7, 0.0, s, { portee: 0.34, grand: true });
  }
  gyrophare(g, 0.5, 3.34, -1.4);
  return patiner(g, { hauteur: 1.4, force: 0.5 });
}

export default { plan2D: 'bloc', cle: 'base:Niveleuse', machine: 'Niveleuse de 15 à 17 t (type Cat 140 / Volvo G930), lame de 3,60 m, scarificateur arrière, aux dimensions de ton bloc', creer };
