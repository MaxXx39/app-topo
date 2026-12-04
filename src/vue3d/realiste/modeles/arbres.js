// Arbres de la bibliothèque (groupe « Arbres ») : feuillus des autres teintes, conifères, buissons et arbres à protéger
// (clôture de chantier ronde, rouge, à 1,50 m de la couronne comme le bloc 2D). Hauteurs À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, suite } from '../matieres.js';
import { ajouter, groupe, cylindre, boite, barre, patiner } from '../formes.js';
import { creerArbre } from './arbre-feuillu.js';
import { TEINTES_ARBRE, DIAMETRE_ARBRE, CLOTURE_ARBRE } from '../../../topo/arbre-dynamique.js';

const ECORCE = () => peinture('#5b4632', { rugosite: 0.95, vernis: 0, genre2D: 'bois' });
const feuillage = (c) => peinture(c, { rugosite: 0.95, vernis: 0, genre2D: 'feuillage' });
const couleurs = (genre, teinte) => TEINTES_ARBRE[genre].find(([c]) => c === teinte)[2];

/** Conifère (sapin) : tronc droit, étages de branches qui retombent, de plus en plus petits vers la cime. Hauteur = 2,4 × diamètre. */
export function creerConifere({ diametre = 5, hauteur = null, verts = couleurs('conifere', 'vert') } = {}) {
  const g = new THREE.Group();
  const H = hauteur ?? diametre * 2.4, R = diametre / 2, h = suite(11);
  const tronc = groupe(g, 0, 0, 0, 'tronc');
  cylindre(tronc, 0.035 * diametre, H * 0.9, ECORCE(), 'y', 0, H * 0.45, 0, { seg: 10, rayon2: 0.008 * diametre });
  const feu = groupe(g, 0, 0, 0, 'feuillage');
  const mats = verts.map(feuillage);
  const bas = H * 0.14, n = 9;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1); // 0 en bas, 1 à la cime
    const r = R * (1 - 0.88 * t) * (0.94 + 0.12 * h());
    const y = bas + (H - bas) * (t * 0.77);
    const hc = (H - bas) / n * 2.1;
    // Un étage = un cône ouvert dont le bord est découpé en pointes (les bouts des branches) et qui retombe un peu
    const geo = new THREE.ConeGeometry(r, hc, 28, 4, true), p = geo.attributes.position;
    const tour = h() * 6;
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j), yy = p.getY(j), z = p.getZ(j), a = Math.atan2(z, x);
      const basCone = 0.5 - yy / hc; // 0 à la pointe, 1 au bord
      const k = 1 + basCone * (0.16 * Math.cos(7 * a + tour) + 0.07 * Math.sin(13 * a + i));
      p.setXYZ(j, x * k, yy - basCone * basCone * hc * 0.18 * (1 + 0.5 * Math.cos(7 * a + tour)), z * k);
    }
    geo.computeVertexNormals();
    const m = ajouter(feu, geo, mats[i % 3], 0, y + hc / 2, 0);
    m.material.side = THREE.DoubleSide;
  }
  return patiner(g, { hauteur: 0.5, force: 0.08 });
}

/** Buisson : amas de boules de feuillage posées au sol, quelques tiges. Hauteur = 0,8 × diamètre. */
export function creerBuisson({ diametre = 1.5, hauteur = null, verts = couleurs('buisson', 'vert') } = {}) {
  const g = new THREE.Group();
  const H = hauteur ?? diametre * 0.8, R = diametre / 2, h = suite(23);
  const tiges = groupe(g, 0, 0, 0, 'tiges');
  for (let i = 0; i < 5; i++) { const a = i * 1.26; barre(tiges, [Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03], [Math.cos(a) * R * 0.3, H * 0.5, Math.sin(a) * R * 0.3], 0.012 * diametre + 0.006, ECORCE(), { rond: true }); }
  const feu = groupe(g, 0, 0, 0, 'feuillage');
  const mats = verts.map(feuillage);
  // Les 5 boules du bloc 2D, puis des petites autour pour casser le contour
  const boules = [[0, 0, 0.62, 0.62], [0.42, -0.18, 0.5, 0.45], [-0.4, -0.22, 0.5, 0.5], [0.1, 0.42, 0.52, 0.42], [-0.28, 0.3, 0.42, 0.55]];
  for (let i = 0; i < 9; i++) { const a = h() * 6.28, d = 0.35 + 0.3 * h(); boules.push([Math.cos(a) * d, Math.sin(a) * d, 0.24 + 0.1 * h(), 0.3 + 0.5 * h()]); }
  boules.forEach(([x, z, r, k], i) => {
    const rr = Math.min(r * R, R - Math.hypot(x, z) * R + 0.02 * R);
    const geo = new THREE.IcosahedronGeometry(rr, 2), p = geo.attributes.position;
    for (let j = 0; j < p.count; j++) { const nn = 1 + 0.13 * Math.sin(p.getX(j) * 11 / rr + i) * Math.cos(p.getZ(j) * 9 / rr + p.getY(j) * 10 / rr); p.setXYZ(j, p.getX(j) * nn, p.getY(j) * nn * 0.85, p.getZ(j) * nn); }
    geo.computeVertexNormals();
    ajouter(feu, geo, mats[i % 3], x * R, Math.max(rr * 0.75, k * H - rr * 0.2), z * R);
  });
  return patiner(g, { hauteur: 0.3, force: 0.08 });
}

/** Un panneau de clôture de chantier (cadre en tube, fils verticaux, 2 lisses) de longueur l, centré, le long de x. */
function panneauCloture(parent, l, mat) {
  const p = groupe(parent, 0, 0, 0, 'panneau');
  const h0 = 0.18, h1 = 2.0, r = 0.02;
  cylindre(p, r, h1 - h0 + 0.2, mat, 'y', -l / 2 + 0.04, (h0 + h1) / 2 - 0.1, 0, { seg: 8 });
  cylindre(p, r, h1 - h0 + 0.2, mat, 'y', l / 2 - 0.04, (h0 + h1) / 2 - 0.1, 0, { seg: 8 });
  cylindre(p, r, l - 0.08, mat, 'x', 0, h1, 0, { seg: 8 });
  cylindre(p, r, l - 0.08, mat, 'x', 0, h0, 0, { seg: 8 });
  for (const y of [0.75, 1.4]) boite(p, l - 0.1, 0.012, 0.012, mat, 0, y, 0);
  const n = Math.max(8, Math.round(l / 0.1));
  for (let i = 1; i < n; i++) boite(p, 0.006, h1 - h0, 0.006, mat, -l / 2 + 0.04 + (i * (l - 0.08)) / n, (h0 + h1) / 2, 0);
  return p;
}

/** Clôture ronde autour de l'arbre : panneaux de ~3,5 m à `rayon` m du tronc, plot béton à chaque jonction. */
function clotureRonde(parent, rayon, couleur) {
  const g = groupe(parent, 0, 0, 0, 'cloture');
  const mat = peinture(couleur, { rugosite: 0.5, vernis: 0.2, metal: 0.3 });
  const n = Math.max(6, Math.round((2 * Math.PI * rayon) / 3.5));
  const l = 2 * rayon * Math.sin(Math.PI / n), d = rayon * Math.cos(Math.PI / n);
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * (i + 0.5)) / n;
    const pan = panneauCloture(g, l - 0.06, mat);
    pan.position.set(d * Math.cos(a), 0, d * Math.sin(a));
    pan.rotation.y = Math.PI / 2 - a;
    const b = (2 * Math.PI * i) / n;
    const plot = groupe(g, rayon * Math.cos(b), 0, rayon * Math.sin(b), 'plot');
    plot.rotation.y = -b;
    boite(plot, 0.62, 0.13, 0.22, MAT.beton, 0, 0.065, 0, 0.02);
    cylindre(plot, 0.024, 0.07, MAT.galva, 'y', 0, 1.7, 0, { seg: 8 }); // collier de liaison en haut
  }
  return g;
}

/** Arbre à protéger : l'arbre du genre + sa clôture rouge à 1,50 m de la couronne. */
function creerProtege(genre) {
  const g = new THREE.Group();
  const d = DIAMETRE_ARBRE[genre].depart;
  const verts = couleurs(genre, TEINTES_ARBRE[genre][0][0]);
  g.add(genre === 'conifere' ? creerConifere({ diametre: d, verts }) : genre === 'buisson' ? creerBuisson({ diametre: d, verts }) : creerArbre({ diametre: d, verts }));
  clotureRonde(g, d / 2 + CLOTURE_ARBRE.marge.depart, CLOTURE_ARBRE.couleur);
  return g;
}

const NOMS = { vert: 'vert', clair: 'vert clair', fonce: 'vert foncé', automne: 'automne', pourpre: 'pourpre', bleute: 'bleuté' };
const liste = [];
for (const [teinte, , verts] of TEINTES_ARBRE.feuillu) if (teinte !== 'vert') liste.push({ plan2D: 'bloc', cle: `dyn:arbre:feuillu:${teinte}`, machine: `Arbre feuillu (${NOMS[teinte]}), couronne de 8 m, hauteur 8,8 m`, creer: () => creerArbre({ verts }) });
for (const [teinte, , verts] of TEINTES_ARBRE.conifere) liste.push({ plan2D: 'bloc', cle: `dyn:arbre:conifere:${teinte}`, machine: `Conifère (${NOMS[teinte]}), couronne de 5 m, hauteur 12 m`, creer: () => creerConifere({ verts }) });
for (const [teinte, , verts] of TEINTES_ARBRE.buisson) liste.push({ plan2D: 'bloc', cle: `dyn:arbre:buisson:${teinte}`, machine: `Buisson (${NOMS[teinte]}), 1,5 m de large, 1,2 m de haut`, creer: () => creerBuisson({ verts }) });
for (const genre of ['feuillu', 'conifere', 'buisson']) liste.push({ plan2D: 'bloc', cle: `dyn:arbre:protege:${genre}`, machine: `Arbre à protéger (${genre === 'conifere' ? 'conifère' : genre}), clôture de chantier rouge de 2 m à 1,50 m de la couronne`, creer: () => creerProtege(genre) });

export const variantes = liste.slice(1);
export default liste[0];
