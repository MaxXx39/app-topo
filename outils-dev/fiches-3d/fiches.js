// Fiches de validation « objet 2D / objet 3D » (outil de développement, pas dans l'appli) : pour chaque bloc, le dessin 2D
// de la bibliothèque (code de Plans de chantier) et le modèle 3D (src/vue3d/modeles) en 3 vues. ?cles=cle1,cle2 (sinon tout).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { dessinerPrimitives } from '../../src/plans-chantier/dessin.js';
import { MODELES_3D } from '../../src/vue3d/modeles/engins.js';
import base from '../../src/plans-chantier/symboles-base.json';
import { primitivesRecolorees } from '../../src/topo/couleur-bloc.js';

const bib = base.symboles;
const params = new URLSearchParams(location.search);
const voulues = params.get('cles')?.split(',') ?? Object.keys(MODELES_3D);
const couleur = params.get('couleur') || undefined; // couleur de base du bloc (sinon jaune Perrin)
const zone = document.getElementById('fiches');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMappingExposure = 0.95;
const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const params0 = new URLSearchParams(location.search);

function dessiner2D(canvas, sym) {
  const W = canvas.width = canvas.clientWidth * 2, Hc = canvas.height = canvas.clientHeight * 2, ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, Hc);
  const [x0, y0, x1, y1] = Array.isArray(sym.boite) ? sym.boite : [-sym.largeur / 2, -sym.hauteur / 2, sym.largeur / 2, sym.hauteur / 2];
  const b = { xMin: x0, yMin: y0, xMax: x1, yMax: y1 };
  const e = Math.min((W * 0.8) / (b.xMax - b.xMin), (Hc * 0.78) / (b.yMax - b.yMin));
  // quadrillage de 1 m
  ctx.save(); ctx.translate(W / 2, Hc / 2 + 20); ctx.strokeStyle = '#e5eaef'; ctx.lineWidth = 1;
  for (let v = -20; v <= 20; v++) { ctx.beginPath(); ctx.moveTo(v * e, -Hc); ctx.lineTo(v * e, Hc); ctx.moveTo(-W, v * e); ctx.lineTo(W, v * e); ctx.stroke(); }
  ctx.scale(e, -e); ctx.translate(-(b.xMin + b.xMax) / 2, -(b.yMin + b.yMax) / 2);
  dessinerPrimitives(ctx, sym.primitives, e, e / 1000 * 200);
  ctx.restore();
  ctx.fillStyle = '#475569'; ctx.font = '22px system-ui'; ctx.fillText(`${sym.largeur} × ${sym.hauteur} m (vu de dessus) · quadrillage 1 m · haut de l'image = +y du symbole`, 20, Hc - 20);
}

function vue3D(canvas, objet, mode) {
  const W = canvas.width = canvas.clientWidth * 2, Hc = canvas.height = canvas.clientHeight * 2;
  renderer.setSize(W, Hc, false);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#eef2f6');
  scene.environment = env;
  scene.environmentIntensity = 0.35;
  const boite = new THREE.Box3().setFromObject(objet), taille = boite.getSize(new THREE.Vector3()), centre = boite.getCenter(new THREE.Vector3());
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: '#d9d5cc', roughness: 1 }));
  sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; scene.add(sol);
  const grille = new THREE.GridHelper(40, 40, '#b9b4aa', '#c8c3b9'); grille.position.y = 0.002; scene.add(grille);
  scene.add(new THREE.HemisphereLight('#ffffff', '#8a8576', 0.55));
  const sol2 = new THREE.DirectionalLight('#fff6e8', 2.4); sol2.position.set(12, 18, 10); sol2.castShadow = true;
  sol2.shadow.mapSize.set(2048, 2048); Object.assign(sol2.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 }); sol2.shadow.bias = -0.0003; scene.add(sol2);
  scene.add(objet);
  const R = Math.max(taille.x, taille.y, taille.z);
  let cam;
  if (mode === 'dessus') {
    const k = Math.max(taille.x, taille.z) * 0.62 * Math.max(1, (Hc / W) * 1.0) + 0.5;
    cam = new THREE.OrthographicCamera(-k * W / Hc, k * W / Hc, k, -k, 0.1, 100); cam.position.set(centre.x, 40, centre.z); cam.up.set(0, 0, -1); cam.lookAt(centre.x, 0, centre.z);
  } else if (mode === 'cote') { // de côté : perpendiculaire au grand côté de l'engin
    const long = Math.max(taille.z, taille.x), k = Math.max(long, taille.y) * 0.62 + 0.4, selonX = taille.x > taille.z;
    cam = new THREE.OrthographicCamera(-k * W / Hc, k * W / Hc, k, -k, 0.1, 100);
    if (selonX) cam.position.set(centre.x, centre.y, 30); else cam.position.set(30, centre.y, centre.z);
    cam.lookAt(centre.x, centre.y, centre.z);
  } else {
    cam = new THREE.PerspectiveCamera(30, W / Hc, 0.1, 200);
    if (params.get('photo')) { cam.fov = 34; cam.updateProjectionMatrix(); cam.position.set(centre.x + R * 0.62, 1.7, centre.z + R * 0.9); cam.lookAt(centre.x + 0.3, 1.55, centre.z + 0.8); } // comme une photo prise à hauteur d'homme, 3/4 avant
    else { cam.position.set(centre.x + R * 0.95, centre.y + R * 0.55, centre.z + R * 1.2); cam.lookAt(centre.x, centre.y * 0.8, centre.z); }
  }
  renderer.render(scene, cam);
  const ctx = canvas.getContext('2d'); ctx.drawImage(renderer.domElement, 0, 0);
  scene.remove(objet);
  return taille;
}

for (const cle of voulues) {
  const def = MODELES_3D[cle];
  const sym = bib.find((s) => s.cle === cle);
  if (!def || !sym) { console.log('manque', cle); continue; }
  const f = document.createElement('section');
  f.className = 'fiche';
  f.innerHTML = `<h1>${sym.nom} <small>${sym.categorie} · fiche à valider</small></h1>
    <div class="case deux-d"><span>2D : bloc de la bibliothèque</span><canvas data-v="2d"></canvas></div>
    <div class="vues"><div class="case grand"><span>3D : vue 3/4 avant</span><canvas data-v="persp"></canvas></div>
    <div class="case"><span>3D : côté</span><canvas data-v="cote"></canvas></div><div class="case"><span>3D : dessus (comparer au 2D)</span><canvas data-v="dessus"></canvas></div></div>`;
  zone.append(f);
  dessiner2D(f.querySelector('[data-v="2d"]'), couleur ? { ...sym, primitives: primitivesRecolorees(sym.primitives, couleur) } : sym);
  let taille;
  for (const v of ['persp', 'cote', 'dessus']) taille = vue3D(f.querySelector(`[data-v="${v}"]`), def.creer({ couleur }), v);
  f.querySelector('h1 small').textContent += ` · 3D : ${taille.x.toFixed(2)} × ${taille.z.toFixed(2)} × h ${taille.y.toFixed(2)} m`;
}
window.pret = true;
