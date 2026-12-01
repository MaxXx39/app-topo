// Modèle 3D « provisoire » d'un bloc sans modèle dessiné (0.381.0) : chaque aplat du dessin 2D devient un prisme (même
// contour vu de dessus), de plus en plus haut selon son ordre dans le dessin (les pièces dessinées en dernier sont dessus).
// Sert pour la validation (planches 2D / 3D) et pour la 3D tant qu'un vrai modèle n'est pas fait. hauteur : hauteur totale (m).
import * as THREE from 'three';
import { peinture } from './outils3d.js';

/** Groupe 3D tiré des primitives du bloc (repère des modèles : x = x, z = −y du symbole). */
export function modeleDepuis2D(primitives, hauteur = 1.2) {
  const g = new THREE.Group();
  const aplats = (primitives ?? []).filter((p) => p.g === 'h' && Array.isArray(p.p) && !p.m);
  const n = Math.max(1, aplats.length);
  aplats.forEach((p, i) => {
    const forme = new THREE.Shape();
    const [c0, ...trous] = p.p;
    if (!c0 || c0.length < 6) return;
    for (let j = 0; j + 1 < c0.length; j += 2) (j ? forme.lineTo(c0[j], c0[j + 1]) : forme.moveTo(c0[j], c0[j + 1]));
    for (const t of trous) { if (t.length < 6) continue; const tr = new THREE.Path(); for (let j = 0; j + 1 < t.length; j += 2) (j ? tr.lineTo(t[j], t[j + 1]) : tr.moveTo(t[j], t[j + 1])); forme.holes.push(tr); }
    const h = hauteur * (0.25 + (0.75 * (i + 1)) / n);
    const geo = new THREE.ExtrudeGeometry(forme, { depth: h, bevelEnabled: false, curveSegments: 6 });
    geo.rotateX(-Math.PI / 2); // (x, y) du dessin → (x, −z) ; profondeur d'extrusion → hauteur
    const m = new THREE.Mesh(geo, peinture(p.k || '#9aa0a6', { rugosite: 0.6, vernis: 0.1 }));
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  });
  return g;
}

/**
 * Panneau debout : le dessin 2D du bloc (vu de face, comme les signaux) posé verticalement, face vers −y du symbole (+z).
 * Le dessin est rendu dans une image (fond transparent) collée sur un plan de largeur × hauteur du bloc ; dessiner(ctx, e) :
 * fonction qui dessine le bloc dans un contexte déjà mis à l'échelle (m), avec e = pixels par m.
 */
export function panneauDepuis2D(dessiner, boite, { epaisseur = 0.03 } = {}) {
  const [x0, y0, x1, y1] = boite, l = x1 - x0, h = y1 - y0, e = 256 / Math.max(l, h);
  const c = document.createElement('canvas');
  c.width = Math.ceil(l * e); c.height = Math.ceil(h * e);
  const ctx = c.getContext('2d');
  ctx.translate(0, c.height); ctx.scale(e, -e); ctx.translate(-x0, -y0);
  dessiner(ctx, e);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, roughness: 0.5 });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(l, h), mat);
  p.position.set((x0 + x1) / 2, h / 2, 0);
  p.castShadow = true;
  g.add(p);
  if (epaisseur > 0) { const dos = p.clone(); dos.position.z = -epaisseur; g.add(dos); }
  return g;
}
