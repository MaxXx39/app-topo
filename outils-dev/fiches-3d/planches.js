// Planches numérotées de validation (outil de développement) : 6 objets par planche, chacun avec son numéro, son nom, le
// dessin 2D (bibliothèque de Plans de chantier) et la 3D (src/vue3d/modeles). Les lignes suivent les blocs (tronçon de 10 m).
// ?depuis=N&jusqua=M : seulement ces numéros. Les modèles « provisoires » (tirés du 2D) sont marqués.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { dessinerPrimitives, dessinerLigne } from '../../src/plans-chantier/dessin.js';
import { entreesBibliotheque } from '../../src/plans-chantier/bibliotheque.js';
import { STYLES_LIGNE } from '../../src/topo/plan-chantier.js';
import { modele3DBloc } from '../../src/vue3d/modeles/blocs.js';
import { modeleLigne3D } from '../../src/vue3d/modeles/lignes.js';
import '../../src/vue3d/modeles/familles.js';
import '../../src/vue3d/modeles/lignes-modeles.js';
import { tas3D } from '../../src/vue3d/modeles/tas.js';
import base from '../../src/plans-chantier/symboles-base.json';

const params = new URLSearchParams(location.search);
const numeros = params.get('nums') ? new Set(params.get('nums').split(',').map(Number)) : null; // seulement ces numéros
const depuis = Number(params.get('depuis') || 1), jusqua = Number(params.get('jusqua') || 9999);
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setPixelRatio(1); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.95; r.outputColorSpace = THREE.SRGBColorSpace;
const env = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;

// --- la liste : blocs (ordre de la bibliothèque, par catégorie) puis lignes
const entrees = entreesBibliotheque(base.symboles).filter((e) => e.symbole);
const ordreCat = ['Engins', 'Véhicules', 'Grues', 'Base-vie', 'Installations', 'Stockage', 'Sécurité', 'Signalisation', 'Arbres'];
entrees.sort((a, b) => (ordreCat.indexOf(a.categorie) - ordreCat.indexOf(b.categorie)) || a.nom.localeCompare(b.nom, 'fr'));
// 0.382.0 : les nouveautés vont à la fin, pour garder les numéros déjà donnés à l'utilisateur
const NOUVEAUX = ['base:Compacteur monocylindre (terrassement)'];
const liste = [...entrees.filter((e) => !NOUVEAUX.includes(e.cle)).map((e) => ({ genre: 'bloc', e })), ...STYLES_LIGNE.map((s) => ({ genre: 'ligne', s })),
  ...entrees.filter((e) => NOUVEAUX.includes(e.cle)).map((e) => ({ genre: 'bloc', e })),
  { genre: 'tas', o: { points: [[-6, -3], [6, -3], [7, 3], [-5, 4]], tasH: 3, tasTalus: 1, materiau: 'sable' }, nom: 'Tas de stock (sable, 3 m, talus 1/1)' }];
liste.forEach((x, i) => { x.n = i + 1; });
window.listeNumerotee = liste.map((x) => `${x.n}\t${x.genre === 'bloc' ? `${x.e.categorie}\t${x.e.nom}\t${x.e.cle}` : x.genre === 'tas' ? `Zones\t${x.nom}` : `Lignes\t${x.s.nom}\t${x.s.cle}`}`).join('\n');

function boiteDe(sym) {
  if (Array.isArray(sym.boite)) return sym.boite;
  if (sym.boite && 'xMin' in sym.boite) return [sym.boite.xMin, sym.boite.yMin, sym.boite.xMax, sym.boite.yMax];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of sym.primitives ?? []) { const cs = p.g === 'h' ? p.p : [p.p ?? []]; for (const c of cs) for (let i = 0; i + 1 < c.length; i += 2) { x0 = Math.min(x0, c[i]); x1 = Math.max(x1, c[i]); y0 = Math.min(y0, c[i + 1]); y1 = Math.max(y1, c[i + 1]); } }
  return Number.isFinite(x0) ? [x0, y0, x1, y1] : [-1, -1, 1, 1];
}
function deuxD(canvas, x) {
  const W = (canvas.width = canvas.clientWidth * 2), Hc = (canvas.height = canvas.clientHeight * 2), ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, Hc);
  if (x.genre === 'tas') { const e = W / 16; ctx.fillStyle = '#d4b878'; ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 3; ctx.beginPath(); x.o.points.forEach(([a, b], i) => (i ? ctx.lineTo(W / 2 + a * e, Hc / 2 - b * e) : ctx.moveTo(W / 2 + a * e, Hc / 2 - b * e))); ctx.closePath(); ctx.fill(); ctx.stroke(); return; }
  if (x.genre === 'ligne') {
    const pxM = W / 12, pts = [[W * 0.08, Hc / 2], [W * 0.92, Hc / 2]];
    dessinerLigne(ctx, pts, x.s, x.s.couleur, pxM * 0.2, {}, pxM);
    ctx.fillStyle = '#64748b'; ctx.font = '22px system-ui'; ctx.fillText('10 m', W * 0.08, Hc - 18);
    return;
  }
  const sym = x.e.symbole, [x0, y0, x1, y1] = boiteDe(sym), e = Math.min((W * 0.86) / (x1 - x0 || 1), (Hc * 0.86) / (y1 - y0 || 1));
  ctx.save(); ctx.translate(W / 2, Hc / 2); ctx.scale(e, -e); ctx.translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
  dessinerPrimitives(ctx, sym.primitives, e, e * 0.2);
  ctx.restore();
  ctx.fillStyle = '#64748b'; ctx.font = '20px system-ui'; ctx.fillText(`${(x1 - x0).toFixed(2)} × ${(y1 - y0).toFixed(2)} m`, 10, Hc - 12);
}
function troisD(canvas, objet) {
  const W = (canvas.width = canvas.clientWidth * 2), Hc = (canvas.height = canvas.clientHeight * 2);
  r.setSize(W, Hc, false);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#eef2f6'); scene.environment = env; scene.environmentIntensity = 0.35;
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#d9d5cc', roughness: 1 })); sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; scene.add(sol);
  scene.add(new THREE.HemisphereLight('#ffffff', '#8a8576', 0.55));
  scene.add(objet);
  const b = new THREE.Box3().setFromObject(objet), t = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), R = Math.max(t.x, t.y, t.z, 0.5);
  const lum = new THREE.DirectionalLight('#fff6e8', 2.4); lum.position.set(c.x + R * 1.2, R * 2 + 4, c.z + R); lum.target.position.copy(c); lum.castShadow = true;
  lum.shadow.mapSize.set(2048, 2048); Object.assign(lum.shadow.camera, { left: -R * 1.5, right: R * 1.5, top: R * 1.5, bottom: -R * 1.5, near: 0.1, far: R * 8 + 20 }); lum.shadow.bias = -0.0003; scene.add(lum, lum.target);
  const cam = new THREE.PerspectiveCamera(30, W / Hc, 0.05, 500);
  const rs = b.getBoundingSphere(new THREE.Sphere()).radius, dist = (rs / Math.sin((15 * Math.PI) / 180)) * 1.02;
  const dir = new THREE.Vector3(0.62, 0.45, 0.85).normalize();
  cam.position.copy(c).addScaledVector(dir, dist); cam.lookAt(c);
  r.render(scene, cam);
  canvas.getContext('2d').drawImage(r.domElement, 0, 0);
  scene.remove(objet);
}

const zone = document.getElementById('planches');
const choisis = liste.filter((x) => (numeros ? numeros.has(x.n) : x.n >= depuis && x.n <= jusqua));
for (let p = 0; p < choisis.length; p += 6) {
  const pl = document.createElement('section'); pl.className = 'planche';
  const lot = choisis.slice(p, p + 6);
  pl.innerHTML = `<h1>${numeros ? 'Corrections' : `Planche ${Math.floor((lot[0].n - 1) / 6) + 1}`} · n° ${numeros ? lot.map((x) => x.n).join(', ') : `${lot[0].n} à ${lot.at(-1).n}`} <small>Plans de chantier : blocs et lignes 2D / 3D à valider</small></h1><div class="grille"></div>`;
  zone.append(pl);
  for (const x of lot) {
    const d = document.createElement('div'); d.className = 'objet';
    let objet, provisoire = false;
    try {
      if (x.genre === 'bloc') ({ objet, provisoire } = modele3DBloc(x.e));
      else if (x.genre === 'tas') objet = tas3D(x.o);
      else ({ objet, provisoire } = modeleLigne3D(x.s));
    } catch (err) { console.log('ERREUR 3D', x.n, err.message); objet = new THREE.Group(); provisoire = true; }
    const nom = x.genre === 'bloc' ? x.e.nom : x.genre === 'tas' ? x.nom : `Ligne : ${x.s.nom}`, cat = x.genre === 'bloc' ? x.e.categorie : x.genre === 'tas' ? 'Zones' : 'Lignes';
    d.innerHTML = `<header><b>${x.n}</b><span>${nom}</span><small>${cat}</small>${provisoire ? '<i>provisoire</i>' : ''}</header><div class="vues"><canvas data-v="2d"></canvas><canvas data-v="3d"></canvas></div>`;
    pl.querySelector('.grille').append(d);
    deuxD(d.querySelector('[data-v="2d"]'), x);
    troisD(d.querySelector('[data-v="3d"]'), objet);
  }
}
window.pret = true;
