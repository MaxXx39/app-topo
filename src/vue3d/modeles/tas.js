// Tas de stock en 3D (0.382.0, demande du 01.12 : « modélise les tas de stock suivant la hauteur donnée et le style ») :
// une zone de Plans de chantier avec « Effet de tas » (o.tasH, o.tasTalus, o.materiau) devient un tas : à la hauteur z, la
// section est le contour décalé de z × talus vers l'intérieur (même règle que le volume, volumeDuTas) ; si le tas devient
// pointu avant sa hauteur, il s'arrête là. Couleur et grain du matériau (MATERIAUX_TAS). Points [[x, y]…] en m.
import * as THREE from 'three';
import { decalerPolyligne, materiauTas, TAS_HAUTEUR, TAS_TALUS } from '../../topo/plan-chantier.js';

const aire = (pts) => pts.reduce((s, [x, y], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; return s + x * y2 - x2 * y; }, 0) / 2;

function grain(couleur) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = couleur; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2500; i++) { const v = Math.random(); g.fillStyle = v > 0.5 ? `rgba(255,255,255,${(v - 0.5) * 0.35})` : `rgba(0,0,0,${(0.5 - v) * 0.45})`; g.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 2, 1 + Math.random() * 2); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Groupe 3D du tas (repère des modèles : x = Est, y = hauteur, z = −Nord). couleur : couleur de la zone si pas de matériau. */
export function tas3D(o, couleur = '#8a6d4b') {
  const pts = o.points ?? [], H = Number(o.tasH) || TAS_HAUTEUR, talus = Number(o.tasTalus) || TAS_TALUS;
  const sens = aire(pts) >= 0 ? 1 : -1, n = 12, anneaux = [pts];
  let hReel = H;
  for (let i = 1; i <= n; i++) {
    const z = (H * i) / n, r = decalerPolyligne([...pts, pts[0]], sens * z * talus);
    if (r.length < 4 || r.length - 1 !== pts.length) { hReel = (H * (i - 1)) / n; break; }
    const a = aire(r.slice(0, -1));
    if (a * sens <= 0.05 || Math.abs(a) >= Math.abs(aire(anneaux.at(-1)))) { hReel = (H * (i - 1)) / n; break; }
    anneaux.push(r.slice(0, -1));
  }
  const pos = [], uv = [], k = pts.length;
  anneaux.forEach((anneau, j) => anneau.forEach(([x, y]) => { pos.push(x, (hReel * j) / Math.max(1, anneaux.length - 1), -y); uv.push(x / 3, y / 3); }));
  const index = [];
  for (let j = 0; j + 1 < anneaux.length; j++) for (let i = 0; i < k; i++) { const a = j * k + i, b = j * k + ((i + 1) % k), c = (j + 1) * k + i, d = (j + 1) * k + ((i + 1) % k); if (sens > 0) index.push(a, b, d, a, d, c); else index.push(a, d, b, a, c, d); }
  // dessus plat (ou pointe) : triangles du dernier anneau
  const dernier = anneaux.at(-1), base = (anneaux.length - 1) * k;
  const tri = THREE.ShapeUtils.triangulateShape(dernier.map(([x, y]) => new THREE.Vector2(x, y)), []);
  for (const [a, b, c] of tri) index.push(base + a, base + (sens > 0 ? b : c), base + (sens > 0 ? c : b));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(index); geo.computeVertexNormals();
  const coul = materiauTas(o.materiau)?.couleur ?? couleur;
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#ffffff', map: grain(coul), roughness: 1, side: THREE.DoubleSide }));
  m.castShadow = true; m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m); g.userData.hauteurReelle = hReel;
  return g;
}
