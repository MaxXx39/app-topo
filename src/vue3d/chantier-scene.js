// Scène 3D d'un groupe d'éléments de plan de chantier (0.383.0) : chaque pose (voir chantier-3d.js) devient son modèle 3D
// (modeles/ : engins, familles, lignes, tas), placé en MN95 dans le repère de la scène (x = Est, y = altitude, z = −Nord,
// ramenés au centre). Les matériaux sont copiés pour chaque élément : la transparence d'un groupe ne touche pas les autres.
import * as THREE from 'three';
import { modele3DBloc } from './modeles/blocs.js';
import { modeleLigne3D } from './modeles/lignes.js';
import './modeles/familles.js';
import './modeles/lignes-modeles.js';
import { tas3D } from './modeles/tas.js';
import { versScene } from './preparation.js';

/** Modèle d'un bloc ou d'une grue (gardé pendant la construction d'une scène : les copies partagent les formes). */
function modeleDePose(p, memoire) {
  const entree = p.genre === 'grue' ? { cle: p.cle, nom: '', categorie: 'Grues', symbole: null, pose: p.pose } : p.entree;
  const cle = JSON.stringify([entree.cle, p.couleur, p.genre === 'grue' ? [p.pose.fleche, p.pose.hauteur, p.pose.tonnes, p.pose.tourelle, p.pose.crochet] : entree.pose]);
  if (!memoire.has(cle)) {
    let objet;
    try {
      objet = modele3DBloc(entree, { couleur: p.couleur || undefined }).objet;
    } catch {
      objet = null; // modèle en panne : le bloc est sauté (le reste de la scène s'affiche)
    }
    memoire.set(cle, objet);
  }
  return memoire.get(cle)?.clone() ?? null;
}

/** Nappe d'une zone (au sol, 5 cm au-dessus) ou volume d'une zone « Bâtiment » (Z bas → Z haut). */
function zone3d(p, centre) {
  const groupe = new THREE.Group();
  const forme = new THREE.Shape(p.points.map((q) => new THREE.Vector2(q.est - centre.est, q.nord - centre.nord)));
  const mat = new THREE.MeshLambertMaterial({ color: p.couleur, transparent: true, opacity: p.opacite, side: THREE.DoubleSide, depthWrite: false });
  if (p.zHaut !== undefined) {
    const geo = new THREE.ExtrudeGeometry(forme, { depth: p.zHaut - p.zBas, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2); // l'extrusion monte (y) ; le nord va vers −z
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: p.couleur, transparent: true, opacity: 0.85 }));
    m.position.y = p.zBas - centre.altitude;
    groupe.add(m);
    return groupe;
  }
  // Nappe : chaque sommet à l'altitude du sol sous lui (la nappe suit la pente).
  const geo = new THREE.ShapeGeometry(forme);
  const pos = geo.getAttribute('position');
  const alt = p.points.reduce((s, q) => s + q.altitude, 0) / p.points.length;
  for (let i = 0; i < pos.count; i++) {
    const [x, y] = [pos.getX(i), pos.getY(i)];
    // altitude du sommet le plus proche (les sommets de la forme sont ceux de la zone)
    let meilleur = alt;
    let d = Infinity;
    for (const q of p.points) {
      const dq = (q.est - centre.est - x) ** 2 + (q.nord - centre.nord - y) ** 2;
      if (dq < d) [d, meilleur] = [dq, q.altitude];
    }
    pos.setXYZ(i, x, meilleur - centre.altitude + 0.05, -y);
  }
  geo.computeVertexNormals();
  groupe.add(new THREE.Mesh(geo, mat));
  return groupe;
}

/** Groupe 3D d'un élément « chantier » (poses : voir chantier-3d.js) ; centre : centre de la scène (MN95). */
export function groupeChantier(element, centre) {
  const groupe = new THREE.Group();
  const memoire = new Map();
  for (const p of element.poses ?? []) {
    let objet = null;
    if (p.genre === 'bloc' || p.genre === 'grue') {
      objet = modeleDePose(p, memoire);
      if (!objet) continue;
      const k = p.echelle ?? 1;
      if (k !== 1) objet.scale.multiplyScalar(k);
      const conteneur = new THREE.Group();
      conteneur.add(objet);
      conteneur.position.set(...versScene(p, centre));
      conteneur.rotation.y = ((p.rotation ?? 0) * Math.PI) / 180; // rotation du plan : ° depuis l'Est, sens trigo
      objet = conteneur;
    } else if (p.genre === 'tas') {
      try {
        objet = tas3D(p.objet, p.couleur);
      } catch {
        continue;
      }
      objet.position.set(...versScene(p, centre));
    } else if (p.genre === 'ligne') {
      objet = new THREE.Group();
      for (const [a, b] of p.segments) {
        const l = Math.hypot(b.est - a.est, b.nord - a.nord);
        let modele;
        try {
          modele = modeleLigne3D(p.style, [[0, 0], [l, 0]], p.objet).objet;
        } catch {
          continue;
        }
        // Tronçon : le long de +x, tourné vers b, penché comme le sol entre a et b.
        const pente = new THREE.Group();
        pente.rotation.z = Math.atan2(b.altitude - a.altitude, l);
        pente.add(modele);
        const cap = new THREE.Group();
        cap.position.set(...versScene(a, centre));
        cap.rotation.y = Math.atan2(b.nord - a.nord, b.est - a.est);
        cap.add(pente);
        objet.add(cap);
      }
    } else if (p.genre === 'zone') {
      objet = zone3d(p, centre);
    }
    if (objet) groupe.add(objet);
  }
  // Matériaux propres à l'élément (transparence réglable sans toucher les matériaux communs des modèles).
  const copies = new Map();
  const copier = (m) => {
    if (!copies.has(m)) {
      const c = m.clone();
      c.transparent = true;
      copies.set(m, c);
    }
    return copies.get(m);
  };
  groupe.traverse((o) => {
    if (!o.material) return;
    o.material = Array.isArray(o.material) ? o.material.map(copier) : copier(o.material);
  });
  return groupe;
}
