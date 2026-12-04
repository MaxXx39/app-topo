// « Studio photo » des planches de validation (outil de développement) : ciel et soleil, sol de chantier, ombres douces,
// ombres de contact (GTAO). Rend un modèle sous un angle donné dans un canvas. Rien de ceci n'est dans l'appli.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
r.setPixelRatio(1);
r.shadowMap.enabled = true;
r.shadowMap.type = THREE.PCFSoftShadowMap;
r.toneMapping = THREE.NeutralToneMapping;
r.toneMappingExposure = 0.92;
r.outputColorSpace = THREE.SRGBColorSpace;

const SOLEIL = new THREE.Vector3(0.55, 0.72, 0.42).normalize(); // direction vers le soleil

// Reflets : un ciel bleu avec son soleil et un sol clair (ce que « voient » les peintures et les vitres).
const env = (() => {
  const s = new THREE.Scene();
  const ciel = new Sky();
  ciel.scale.setScalar(1000);
  Object.assign(ciel.material.uniforms, {});
  ciel.material.uniforms.turbidity.value = 4;
  ciel.material.uniforms.rayleigh.value = 1.1;
  ciel.material.uniforms.mieCoefficient.value = 0.004;
  ciel.material.uniforms.mieDirectionalG.value = 0.8;
  ciel.material.uniforms.sunPosition.value.copy(SOLEIL);
  s.add(ciel);
  const sol = new THREE.Mesh(new THREE.CircleGeometry(900, 32), new THREE.MeshBasicMaterial({ color: '#8f8778' }));
  sol.rotation.x = -Math.PI / 2; sol.position.y = -3;
  s.add(sol);
  const p = new THREE.PMREMGenerator(r);
  const t = p.fromScene(s, 0.02, 0.1, 2000).texture;
  return t;
})();

// Sol de chantier : grave compactée (texture dessinée une fois).
const texSol = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#a89e8a'; g.fillRect(0, 0, 1024, 1024);
  let x = 7; const rnd = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; };
  for (let i = 0; i < 40000; i++) { const v = 120 + rnd() * 100; g.fillStyle = `rgba(${v},${v - 6},${v - 22},${0.2 + rnd() * 0.45})`; const t = 0.5 + rnd() * 2; g.fillRect(rnd() * 1024, rnd() * 1024, t, t); }
  for (let i = 0; i < 900; i++) { const v = 70 + rnd() * 60; g.fillStyle = `rgba(${v},${v - 5},${v - 16},0.5)`; g.beginPath(); g.ellipse(rnd() * 1024, rnd() * 1024, 1 + rnd() * 2.5, 1 + rnd() * 2, rnd() * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(75, 75); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  return t;
})();

const FOND = '#e9e7e2';

// ---- Style « doux » (essai du 04.12, ?style=doux) : aplats de couleur adoucis, ombrage en 3 tons, trait de contour de la
// couleur de la pièce en plus foncé, fond crème sans sol de chantier. Les modèles sont les mêmes : seules les matières changent.
let STYLE = 'reel';
export const choisirStyle = (s) => { STYLE = s; };
const FOND_DOUX = '#f4f0e6';
const TONS = (() => { const t = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]), 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const douces = new Map(), traits = new Map();
/** Couleur adoucie : moins saturée, jamais très sombre ni très vive. */
function couleurDouce(c) {
  const h = {}; c.getHSL(h);
  return new THREE.Color().setHSL(h.h, h.s * 0.72, 0.2 + h.l * 0.68);
}
function matiereDouce(m) {
  if (!douces.has(m.uuid)) {
    const verre = m.transparent && (m.opacity < 0.9 || m.transmission > 0) && !m.map;
    const d = new THREE.MeshToonMaterial({ color: verre ? new THREE.Color('#bfe1ee') : couleurDouce(m.color ?? new THREE.Color('#999')), gradientMap: TONS, side: m.side });
    if (verre) { d.transparent = true; d.opacity = 0.8; }
    else if (m.map) { d.map = m.map; d.color.set('#ffffff'); d.transparent = m.transparent; d.alphaTest = m.alphaTest; }
    if (m.emissive && m.emissiveIntensity > 0 && m.emissive.getHex()) { d.emissive = couleurDouce(m.emissive); d.emissiveIntensity = 0.6; }
    douces.set(m.uuid, d);
  }
  return douces.get(m.uuid);
}
function matiereTrait(couleur) {
  const h = {}; couleur.getHSL(h);
  const c = new THREE.Color().setHSL(h.h, Math.min(0.5, h.s), Math.min(0.3, h.l * 0.42));
  const cle = c.getHexString();
  if (!traits.has(cle)) traits.set(cle, new LineMaterial({ color: c, linewidth: 4.4 }));
  return traits.get(cle);
}
/** Passe un modèle réaliste au style doux (matières en aplats + traits des arêtes vives). */
export function adoucir(objet) {
  objet.updateMatrixWorld(true);
  const pieces = [];
  objet.traverse((o) => { if (o.isMesh) pieces.push(o); });
  const v = new THREE.Vector3(), mi = new THREE.Matrix4();
  for (const o of pieces) {
    const d0 = Array.isArray(o.material) ? o.material[0] : o.material;
    o.material = Array.isArray(o.material) ? o.material.map(matiereDouce) : matiereDouce(o.material);
    const dm = Array.isArray(o.material) ? o.material[0] : o.material;
    if (dm.transparent && dm.opacity < 1 && !dm.map) o.castShadow = false;
    const ar = new THREE.EdgesGeometry(o.geometry, 32).attributes.position;
    if (!ar.count || (d0.map && d0.transparent)) continue; // un autocollant n'a pas de contour
    let pos = ar.array;
    if (o.isInstancedMesh) { // les copies : toutes les arêtes dans une seule géométrie
      pos = new Float32Array(ar.count * 3 * o.count);
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mi); for (let k = 0; k < ar.count; k++) { v.fromBufferAttribute(ar, k).applyMatrix4(mi); v.toArray(pos, (i * ar.count + k) * 3); } }
    }
    const l = new LineSegments2(new LineSegmentsGeometry().setPositions(pos), matiereTrait(dm.map ? new THREE.Color('#777') : dm.color));
    l.castShadow = false; l.userData.trait = true;
    o.add(l);
  }
  return objet;
}
export const VUES = {
  avant: { dir: [0.78, 0.36, 1], nom: 'trois-quarts avant' },
  cote: { dir: [1, 0.1, 0.04], nom: 'de côté' },
  arriere: { dir: [-0.82, 0.42, -1], nom: 'trois-quarts arrière' },
};

/** Boîte du modèle dans son propre repère. */
export function boiteModele(objet) {
  objet.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(objet);
}

function scenePour(objet, { transparent = false } = {}) {
  if (STYLE === 'doux') return sceneDouce(objet, transparent);
  const scene = new THREE.Scene();
  scene.environment = env;
  scene.environmentIntensity = 0.85;
  const b = boiteModele(objet), c = b.getCenter(new THREE.Vector3()), R = b.getSize(new THREE.Vector3()).length() / 2 + 0.3;
  if (transparent) {
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: 0.26 }));
    sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; scene.add(sol);
  } else {
    scene.background = new THREE.Color(FOND);
    scene.fog = new THREE.Fog(FOND, R * 9 + 20, R * 22 + 70);
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ map: texSol, roughness: 1, metalness: 0 }));
    sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; scene.add(sol);
  }
  const lum = new THREE.DirectionalLight('#fff3e0', 3.1);
  lum.position.copy(c).addScaledVector(transparent ? new THREE.Vector3(0.12, 1, 0.1).normalize() : SOLEIL, R * 3 + 10); lum.target.position.copy(c);
  lum.castShadow = true; lum.shadow.mapSize.set(4096, 4096); lum.shadow.radius = 3; lum.shadow.bias = -0.00025; lum.shadow.normalBias = 0.012;
  Object.assign(lum.shadow.camera, { left: -R * 1.25, right: R * 1.25, top: R * 1.25, bottom: -R * 1.25, near: 0.5, far: R * 6 + 25 });
  scene.add(lum, lum.target);
  scene.add(new THREE.HemisphereLight('#dfeaf7', '#9c9484', 0.35));
  scene.add(objet);
  return { scene, b, c, R };
}

/** Scène du style doux : fond crème, socle rond clair, lumière large et ombre légère. */
function sceneDouce(objet, transparent) {
  const scene = new THREE.Scene();
  const b = boiteModele(objet), c = b.getCenter(new THREE.Vector3()), R = b.getSize(new THREE.Vector3()).length() / 2 + 0.3;
  if (!transparent) {
    scene.background = new THREE.Color(FOND_DOUX);
    const socle = new THREE.Mesh(new THREE.CircleGeometry(Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2 + 1.2, 96), new THREE.MeshBasicMaterial({ color: '#e7e1d0' }));
    socle.rotation.x = -Math.PI / 2; socle.position.set(c.x, 0.002, c.z); scene.add(socle);
  }
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: transparent ? 0 : 0.2, color: '#5b5140' }));
  sol.rotation.x = -Math.PI / 2; sol.position.y = 0.004; sol.receiveShadow = true; scene.add(sol);
  const lum = new THREE.DirectionalLight('#ffffff', 2.3);
  lum.position.copy(c).addScaledVector(transparent ? new THREE.Vector3(0.12, 1, 0.1).normalize() : SOLEIL, R * 3 + 10); lum.target.position.copy(c);
  lum.castShadow = true; lum.shadow.mapSize.set(4096, 4096); lum.shadow.radius = 9; lum.shadow.bias = -0.0003; lum.shadow.normalBias = 0.02;
  Object.assign(lum.shadow.camera, { left: -R * 1.25, right: R * 1.25, top: R * 1.25, bottom: -R * 1.25, near: 0.5, far: R * 6 + 25 });
  scene.add(lum, lum.target, new THREE.HemisphereLight('#ffffff', '#efe6d6', 1.5));
  scene.add(objet);
  return { scene, b, c, R };
}
function reglerTraits(l, h) { for (const m of traits.values()) m.resolution.set(l, h); }

/** Rend l'objet dans le canvas 2D donné, vue 'avant' | 'cote' | 'arriere'. sur : suréchantillonnage (2 = net). */
export function rendreVue(canvas, objet, vue, { sur = 2, zoom = 1, vise = null } = {}) {
  const W = canvas.width, H = canvas.height;
  const { scene, b, c } = scenePour(objet);
  const cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 1500);
  const dir = new THREE.Vector3(...VUES[vue].dir).normalize();
  const droite = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize(), hautV = new THREE.Vector3().crossVectors(dir, droite).normalize();
  const tv = Math.tan((cam.fov * Math.PI) / 360), th = tv * cam.aspect;
  // cadrage serré : on projette les coins de la boîte de chaque pièce, on recentre, puis on recule juste assez
  const coins = [], bm = new THREE.Box3(), v = new THREE.Vector3();
  objet.traverse((o) => { if (!o.isMesh || o.userData.trait) return; bm.setFromObject(o); for (const x of [bm.min.x, bm.max.x]) for (const y of [bm.min.y, bm.max.y]) for (const z of [bm.min.z, bm.max.z]) coins.push(new THREE.Vector3(x, y, z)); });
  let D = 0;
  for (let tour = 0; tour < 3; tour++) {
    let gx = 0, gy = 0, n = 0; D = 0;
    const oeil = c.clone().addScaledVector(dir, 1e3);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const p of coins) {
      v.copy(p).sub(c);
      const d = v.dot(dir), px = v.dot(droite), py = v.dot(hautV);
      D = Math.max(D, d + Math.abs(px) / th, d + Math.abs(py) / tv);
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); n++;
    }
    void oeil; void gx; void gy; void n;
    if (tour < 2) c.addScaledVector(droite, (x0 + x1) / 2).addScaledVector(hautV, (y0 + y1) / 2);
  }
  if (vise) c.set(...vise); // regarder un détail : point visé et zoom
  cam.position.copy(c).addScaledVector(dir, (D * 1.1) / zoom); cam.lookAt(c);
  r.setSize(W * sur, H * sur, false);
  r.setClearColor(0x000000, 0);
  let fait = false;
  reglerTraits(W * sur, H * sur);
  if (STYLE === 'doux') { r.toneMapping = THREE.NoToneMapping; r.render(scene, cam); r.toneMapping = THREE.NeutralToneMapping; fait = true; }
  else try {
    const comp = new EffectComposer(r, new THREE.WebGLRenderTarget(W * sur, H * sur, { type: THREE.HalfFloatType, samples: 4 }));
    comp.addPass(new RenderPass(scene, cam));
    const ao = new GTAOPass(scene, cam, W * sur, H * sur);
    ao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.4, thickness: 1.2, scale: 1.15, samples: 16 });
    ao.blendIntensity = 1;
    comp.addPass(ao);
    comp.addPass(new OutputPass());
    comp.render();
    comp.dispose?.();
    fait = true;
  } catch (e) { console.log('GTAO indisponible :', e.message); }
  if (!fait) r.render(scene, cam);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(r.domElement, 0, 0, W, H);
  scene.remove(objet);
}

/**
 * Image du modèle vu de dessus (ou de face), fond transparent, avec son ombre : dessinée dans le contexte 2D à l'échelle
 * pxParM, le point (cx, cy) du repère du symbole au centre du canvas. vue : 'dessus' | 'face'.
 */
export function rendreDessus(canvas, objet, pxParM, cx, cy, { vue = 'dessus', sur = 2 } = {}) {
  const W = canvas.width, H = canvas.height;
  const { scene, b } = scenePour(objet, { transparent: true });
  const dw = W / pxParM / 2, dh = H / pxParM / 2;
  const cam = new THREE.OrthographicCamera(-dw, dw, dh, -dh, 0.1, 2000);
  if (vue === 'dessus') { cam.position.set(cx, b.max.y + 50, -cy); cam.up.set(0, 0, -1); cam.lookAt(cx, 0, -cy); }
  else { cam.position.set(cx, cy, b.max.z + 50); cam.lookAt(cx, cy, 0); }
  r.setSize(W * sur, H * sur, false);
  r.setClearColor(0x000000, 0);
  reglerTraits(W * sur, H * sur);
  if (STYLE === 'doux') r.toneMapping = THREE.NoToneMapping;
  r.render(scene, cam);
  r.toneMapping = THREE.NeutralToneMapping;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(r.domElement, 0, 0, W, H);
  scene.remove(objet);
}
