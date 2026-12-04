// Petits outils communs aux modèles du lot « stockage, signalisation, arbres » (0.385.0) : textures d'usure, de film
// rétroréfléchissant, d'écorce… et une branche qui s'affine. Voir matieres.js et formes.js pour les outils généraux.
import * as THREE from 'three';
import { texture, suite } from '../matieres.js';
import { ajouter } from '../formes.js';

/** Usure d'un plastique : fond blanc (la couleur de la matière passe), griffures claires et traces sombres. */
export function texUsure(graine = 3, { griffes = 70, taches = 14 } = {}) {
  return texture(`usure|${graine}|${griffes}|${taches}`, 256, 256, (g, l, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, l, h);
    const r = suite(graine);
    for (let i = 0; i < taches; i++) { g.fillStyle = `rgba(40,34,28,${0.05 + r() * 0.1})`; g.beginPath(); g.ellipse(r() * l, r() * h, 6 + r() * 30, 4 + r() * 14, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < griffes; i++) {
      g.strokeStyle = r() > 0.4 ? `rgba(30,26,22,${0.12 + r() * 0.2})` : `rgba(255,255,255,${0.25 + r() * 0.3})`;
      g.lineWidth = 0.5 + r() * 1.4;
      const x = r() * l, y = r() * h, a = r() * 6.28, d = 4 + r() * 26;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); g.stroke();
    }
  }, { repeter: true });
}

/** Copie d'une texture répétée rx × ry fois (gardée en mémoire). */
const repetees = new Map();
export function repeter(tex, rx, ry) {
  if (!tex) return null;
  const cle = `${tex.uuid}|${rx}|${ry}`;
  if (!repetees.has(cle)) { const t = tex.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; repetees.set(cle, t); }
  return repetees.get(cle);
}

/** Film rétroréfléchissant : fond blanc, fin nid d'abeille gris clair (la couleur de la matière le teinte). rx, ry : répétitions. */
export function texReflechissant(rx = 1, ry = 1) {
  return repeter(texReflechissantBase(), rx, ry);
}
function texReflechissantBase() {
  return texture('reflechissant', 128, 128, (g, l, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, l, h);
    g.strokeStyle = 'rgba(120,125,130,0.35)'; g.lineWidth = 1;
    const p = 16;
    for (let y = -1; y < h / (p * 0.87) + 1; y++) for (let x = -1; x < l / p + 1; x++) {
      const cx = x * p + (y % 2 ? p / 2 : 0), cy = y * p * 0.87;
      g.beginPath();
      for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; (i ? g.lineTo : g.moveTo).call(g, cx + Math.cos(a) * p * 0.56, cy + Math.sin(a) * p * 0.56); }
      g.stroke();
    }
  }, { repeter: true });
}

/** Branche (ou tronc) qui s'affine de a (rayon r0) à b (rayon r1). */
export function branche(parent, a, b, r0, r1, mat, seg = 8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = new THREE.Vector3().subVectors(B, A), L = d.length();
  const m = ajouter(parent, new THREE.CylinderGeometry(r1, r0, L, seg, 1, false), mat);
  m.position.copy(A).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}

/** Bois brut de sciage (planches de touret, de palette) : fil le long de u, nœuds, taches grises. tourne : fil le long de v. */
export function texBoisBrut(graine = 1, tourne = false) {
  const t = texture(`boisBrut|${graine}`, 256, 256, (g, l, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, l, h);
    const r = suite(graine * 7 + 1);
    for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(90,86,80,${0.05 + r() * 0.08})`; g.fillRect(0, r() * h, l, 10 + r() * 40); }
    for (let i = 0; i < 320; i++) {
      g.strokeStyle = `rgba(${80 + r() * 60},${52 + r() * 40},${26 + r() * 20},${0.07 + r() * 0.16})`;
      g.lineWidth = 0.5 + r() * 1.5;
      const y = r() * h;
      g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(l * 0.3, y + (r() - 0.5) * 7, l * 0.7, y + (r() - 0.5) * 7, l, y); g.stroke();
    }
    for (let i = 0; i < 4; i++) { const x = r() * l, y = r() * h; g.fillStyle = 'rgba(70,44,22,0.4)'; g.beginPath(); g.ellipse(x, y, 5 + r() * 5, 2.5 + r() * 2, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(70,44,22,0.25)'; g.beginPath(); g.ellipse(x, y, 11, 5, 0, 0, 7); g.stroke(); }
  }, { repeter: true });
  if (!t || !tourne) return t;
  const cle = `${t.uuid}|tourne`;
  if (!repetees.has(cle)) { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.rotation = Math.PI / 2; c.needsUpdate = true; repetees.set(cle, c); }
  return repetees.get(cle);
}
