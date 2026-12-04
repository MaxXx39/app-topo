// Scène de la vue 3D (0.371.0, bibliothèque three.js 0.170.0, accord du 30.11) : chargée seulement à la 1re ouverture
// de la vue 3D (import dynamique), puis gardée sur l'appareil (cache « lecture-3d », vite.config.js).
// Navigation (OrbitControls) : glisser = tourner autour ; clic droit / 2 doigts = déplacer ; molette / pincer = zoomer.
// Repère : voir preparation.js (x = Est, y = altitude, z = −Nord, ramenés près du centre).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { versScene, pasDeGrille } from './preparation.js';
import { uvDe } from './ortho.js';
import { couleurRVB } from '../plan/couleurs.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { groupeChantier } from './chantier-scene.js';

const FONDS = {
  ciel: null, // dégradé (texture faite à la demande)
  blanc: '#ffffff',
  gris: '#e5e7eb',
  sombre: '#1f2630',
  noir: '#000000',
};

/** Texture du ciel : dégradé bleu (haut) → blanc bleuté (bas). */
function textureCiel() {
  const toile = document.createElement('canvas');
  [toile.width, toile.height] = [4, 256];
  const ctx = toile.getContext('2d');
  const degrade = ctx.createLinearGradient(0, 0, 0, 256);
  degrade.addColorStop(0, '#4b7fb5');
  degrade.addColorStop(1, '#dbe7f1');
  ctx.fillStyle = degrade;
  ctx.fillRect(0, 0, 4, 256);
  const texture = new THREE.CanvasTexture(toile);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Crée la scène dans le canvas "toile". quandVueChange() : appelé quand la caméra bouge (boussole…).
 * Renvoie les commandes de la scène (voir la fin du fichier).
 */
export function creerScene3d(toile, { quandVueChange = () => {} } = {}) {
  // 0.376.0 : la fenêtre de la toile (la 3D peut être sortie dans une autre fenêtre du navigateur, sur un 2e écran).
  const fen = toile.ownerDocument?.defaultView ?? window;
  const rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, preserveDrawingBuffer: true });
  rendu.setPixelRatio(Math.min(2, fen.devicePixelRatio || 1));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 10000);
  const controles = new OrbitControls(camera, toile);
  controles.screenSpacePanning = true;
  controles.enableDamping = false;
  controles.maxPolarAngle = Math.PI * 0.499; // on ne passe pas sous le terrain
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f99, 1.6));
  const soleil = new THREE.DirectionalLight(0xffffff, 1.4);
  soleil.position.set(-1, 2, 1.5);
  scene.add(soleil);
  // 0.383.0 : reflets doux pour les modèles des plans de chantier (peintures, vitres) ; sans effet sur les surfaces.
  try {
    const pmrem = new THREE.PMREMGenerator(rendu);
    const piece = new RoomEnvironment();
    scene.environment = pmrem.fromScene(piece, 0.04).texture;
    piece.dispose?.();
    scene.environmentIntensity = 0.35;
    pmrem.dispose();
  } catch {
    // pas de reflets : les modèles restent éclairés par le soleil
  }
  // Tout ce qui vient du projet est dans "monde" (son échelle verticale = l'exagération des hauteurs).
  const monde = new THREE.Group();
  scene.add(monde);
  const objets = new Map(); // id de l'élément → objet three.js
  let decor = new THREE.Group(); // grille, axes
  scene.add(decor);
  let cadre = null;
  let ciel = null;
  let prevu = false;

  const dessiner = () => {
    if (prevu) return;
    prevu = true;
    fen.requestAnimationFrame(() => {
      prevu = false;
      rendu.render(scene, camera);
    });
  };
  controles.addEventListener('change', () => {
    dessiner();
    quandVueChange();
  });
  const taille = new fen.ResizeObserver(() => {
    const { width, height } = toile.getBoundingClientRect();
    if (width < 2 || height < 2) return;
    rendu.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (etiquettesDonnees?.length) refaireEtiquettes(); // taille fixe à l'écran
    dessiner();
  });
  taille.observe(toile);

  const vider = (objet) => {
    objet.traverse((o) => {
      o.geometry?.dispose();
      for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) {
        m.map?.dispose();
        m.dispose();
      }
    });
  };

  /**
   * Triangles [[p, q, r]] → maillage ; couleurs par sommet (altitude) ou couleur unie. toits (maquettes, 0.372.0) : les
   * faces tournées vers le ciel d'abord (groupe 1 : peut recevoir la photo aérienne), les murs ensuite (groupe 0).
   */
  function maillage(trianglesDonnes, { couleur, plage, parAltitude, toits = false }) {
    let triangles = trianglesDonnes;
    let nToits = 0;
    if (toits) {
      const versLeCiel = (t) => {
        const [a, b, c] = t;
        const [ux, uy, uz] = [b.est - a.est, b.nord - a.nord, b.altitude - a.altitude];
        const [vx, vy, vz] = [c.est - a.est, c.nord - a.nord, c.altitude - a.altitude];
        const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
        return Math.abs(nz) / (Math.hypot(nx, ny, nz) || 1) > 0.3; // pente du toit < ~72°
      };
      const dessus = triangles.filter(versLeCiel);
      nToits = dessus.length;
      triangles = [...dessus, ...triangles.filter((t) => !versLeCiel(t))];
    }
    const positions = new Float32Array(triangles.length * 9);
    const couleurs = parAltitude ? new Float32Array(triangles.length * 9) : null;
    let k = 0;
    for (const t of triangles) {
      for (const p of t) {
        const [x, y, z] = versScene(p, cadre.centre);
        positions.set([x, y, z], k);
        if (couleurs) {
          const [r, v, b] = couleurRVB(p.altitude, plage);
          couleurs.set([r / 255, v / 255, b / 255], k);
        }
        k += 3;
      }
    }
    const geometrie = new THREE.BufferGeometry();
    geometrie.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    if (couleurs) geometrie.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
    geometrie.computeVertexNormals();
    const matiere = () => new THREE.MeshLambertMaterial({ color: couleurs ? 0xffffff : couleur, vertexColors: Boolean(couleurs), side: THREE.DoubleSide, flatShading: true, transparent: true });
    if (!toits) return new THREE.Mesh(geometrie, matiere());
    geometrie.addGroup(0, nToits * 3, 1);
    geometrie.addGroup(nToits * 3, (triangles.length - nToits) * 3, 0);
    return new THREE.Mesh(geometrie, [matiere(), matiere()]);
  }

  /**
   * Photo aérienne sur un élément (0.372.0) : image = { toile, emprise } (voir ortho.js) ou null pour l'enlever.
   * Surfaces : toute la surface ; maquettes : les toits seulement (les murs restent gris).
   */
  function habiller(id, image) {
    const objet = objets.get(id);
    if (!objet?.isMesh) return;
    const matieres = Array.isArray(objet.material) ? objet.material : [objet.material];
    const cible = matieres.length > 1 ? matieres[1] : matieres[0];
    cible.userData.base ??= { couleur: cible.color.getHex(), vertexColors: cible.vertexColors };
    cible.map?.dispose();
    cible.map = null;
    if (image) {
      const pos = objet.geometry.getAttribute('position');
      const uv = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) {
        const [u, v] = uvDe({ est: pos.getX(i) + cadre.centre.est, nord: -pos.getZ(i) + cadre.centre.nord }, image.emprise);
        uv[2 * i] = u;
        uv[2 * i + 1] = v;
      }
      objet.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      const texture = new THREE.CanvasTexture(image.toile);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = rendu.capabilities.getMaxAnisotropy();
      cible.map = texture;
      cible.color.setHex(0xffffff);
      cible.vertexColors = false;
    } else {
      cible.color.setHex(cible.userData.base.couleur);
      cible.vertexColors = cible.userData.base.vertexColors;
    }
    cible.needsUpdate = true;
    dessiner();
  }

  /** Lignes [{ points, couleur }] → segments. */
  function traits(lignes, couleurDefaut) {
    const groupe = new THREE.Group();
    const parCouleur = new Map();
    for (const l of lignes) {
      const c = l.couleur || couleurDefaut;
      if (!parCouleur.has(c)) parCouleur.set(c, []);
      const liste = parCouleur.get(c);
      for (let i = 0; i + 1 < l.points.length; i++) liste.push(...versScene(l.points[i], cadre.centre), ...versScene(l.points[i + 1], cadre.centre));
    }
    for (const [c, sommets] of parCouleur) {
      const geometrie = new THREE.BufferGeometry();
      geometrie.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sommets), 3));
      groupe.add(new THREE.LineSegments(geometrie, new THREE.LineBasicMaterial({ color: c, transparent: true })));
    }
    return groupe;
  }

  /** Points (ronds de 7 pixels, toujours de la même taille à l'écran) ; posés sur la surface = plus clairs. */
  function nuage(points, couleur) {
    const groupe = new THREE.Group();
    for (const [poses, teinte] of [[false, couleur], [true, '#ffffff']]) {
      const liste = points.filter((p) => Boolean(p.posee) === poses);
      if (liste.length === 0) continue;
      const geometrie = new THREE.BufferGeometry();
      geometrie.setAttribute('position', new THREE.BufferAttribute(new Float32Array(liste.flatMap((p) => versScene(p, cadre.centre))), 3));
      groupe.add(new THREE.Points(geometrie, new THREE.PointsMaterial({ color: teinte, size: 7, sizeAttenuation: false, transparent: true })));
    }
    return groupe;
  }

  /** Tuyaux : tubes le long de leur axe (FE + rayon), rayon = Ø / 2. */
  function tuyaux(tubes) {
    const groupe = new THREE.Group();
    for (const t of tubes) {
      if (t.points.length < 2) continue;
      const courbe = new THREE.CurvePath();
      for (let i = 0; i + 1 < t.points.length; i++) {
        courbe.add(new THREE.LineCurve3(new THREE.Vector3(...versScene(t.points[i], cadre.centre)), new THREE.Vector3(...versScene(t.points[i + 1], cadre.centre))));
      }
      const geometrie = new THREE.TubeGeometry(courbe, Math.max(8, t.points.length * 4), Math.max(0.02, t.rayon), 10, false);
      groupe.add(new THREE.Mesh(geometrie, new THREE.MeshLambertMaterial({ color: t.couleur, transparent: true })));
    }
    return groupe;
  }

  /** Coupes du projet : plans verticaux translucides de leur couleur, du bas au haut de la scène. */
  function plansDeCoupe(coupes) {
    const groupe = new THREE.Group();
    for (const c of coupes) {
      const bas = cadre.altMin - 1;
      const haut = cadre.altMax + 1;
      const coins = [{ ...c.debut, altitude: bas }, { ...c.fin, altitude: bas }, { ...c.fin, altitude: haut }, { ...c.debut, altitude: haut }].map((p) => versScene(p, cadre.centre));
      const geometrie = new THREE.BufferGeometry();
      geometrie.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...coins[0], ...coins[1], ...coins[2], ...coins[0], ...coins[2], ...coins[3]]), 3));
      groupe.add(new THREE.Mesh(geometrie, new THREE.MeshBasicMaterial({ color: c.couleur, side: THREE.DoubleSide, transparent: true, opacity: 0.25, depthWrite: false })));
      const bord = new THREE.BufferGeometry();
      bord.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...coins[0], ...coins[1], ...coins[1], ...coins[2], ...coins[2], ...coins[3], ...coins[3], ...coins[0]]), 3));
      groupe.add(new THREE.LineSegments(bord, new THREE.LineBasicMaterial({ color: c.couleur })));
    }
    return groupe;
  }

  /**
   * Met les éléments dans la scène (remplace ceux d'avant). elements : [{ id, sorte ('surface', 'maquette', 'points', 'lignes',
   * 'reseaux', 'coupes'), couleur, triangles | points | lignes | tubes | coupes }] (MN95). cadreScene : cadreDesSommets de tout.
   * couleurs : 'altitude' (surfaces) ou 'element'.
   */
  function mettre(elements, cadreScene, { couleurs = 'altitude', realiste = null } = {}) {
    for (const o of objets.values()) {
      monde.remove(o);
      vider(o);
    }
    objets.clear();
    // 0.383.0 : un petit changement du cadre (un engin déplacé au bord) ne fait plus sauter la vue : on garde le centre.
    const nouveauCadre = !cadre || Math.hypot(cadre.centre.est - cadreScene.centre.est, cadre.centre.nord - cadreScene.centre.nord) > cadreScene.taille * 0.05 || Math.abs(cadre.taille - cadreScene.taille) > cadreScene.taille * 0.1;
    cadre = nouveauCadre ? cadreScene : { ...cadreScene, centre: cadre.centre };
    const plage = { min: cadre.altMin, max: cadre.altMax };
    for (const e of elements) {
      let objet = null;
      if (e.sorte === 'surface') objet = maillage(e.triangles, { couleur: e.couleur, plage, parAltitude: couleurs === 'altitude' });
      else if (e.sorte === 'maquette') objet = maillage(e.triangles, { couleur: e.couleur, plage, parAltitude: false, toits: true });
      else if (e.sorte === 'points') objet = nuage(e.points, e.couleur);
      else if (e.sorte === 'lignes') objet = traits(e.lignes, e.couleur);
      else if (e.sorte === 'reseaux') objet = tuyaux(e.tubes);
      else if (e.sorte === 'coupes') objet = plansDeCoupe(e.coupes);
      else if (e.sorte === 'chantier') objet = groupeChantier(e, cadre.centre, realiste); // 0.383.0 : plans de chantier
      if (!objet) continue;
      objet.userData.id = e.id;
      objets.set(e.id, objet);
      monde.add(objet);
    }
    refaireDecor();
    refaireEtiquettes();
    if (nouveauCadre) recentrer();
    dessiner();
  }

  let reglagesDecor = { grille: true, axes: true };
  function refaireDecor() {
    scene.remove(decor);
    vider(decor);
    decor = new THREE.Group();
    scene.add(decor);
    if (!cadre) return;
    const y = (cadre.altMin - cadre.centre.altitude) * monde.scale.y - 0.01;
    if (reglagesDecor.grille) {
      const pas = pasDeGrille(cadre.taille);
      const n = Math.ceil((cadre.taille * 1.2) / pas);
      const grille = new THREE.GridHelper(n * pas, n, 0x6b7280, 0x9ca3af);
      grille.material.transparent = true;
      grille.material.opacity = 0.45;
      grille.position.y = y;
      decor.add(grille);
    }
    if (reglagesDecor.axes) {
      // Axes : rouge = Est, vert = altitude, bleu = Nord (vers le fond, d'où le signe −).
      const l = pasDeGrille(cadre.taille) * 2;
      const coin = new THREE.Vector3(-cadre.taille * 0.5, y, cadre.taille * 0.5);
      for (const [direction, couleur] of [[[1, 0, 0], 0xdc2626], [[0, 1, 0], 0x16a34a], [[0, 0, -1], 0x2563eb]]) {
        decor.add(new THREE.ArrowHelper(new THREE.Vector3(...direction), coin, l, couleur, l * 0.2, l * 0.1));
      }
    }
  }

  /**
   * Réglages : { cachees (Set des id cachés), opacites ({ id: 0 à 1 }), fond (voir CHOIX_FONDS de preparation.js), grille, axes, exageration }.
   */
  function regler({ cachees = new Set(), opacites = {}, fond = 'ciel', grille = true, axes = true, exageration = 1 } = {}) {
    for (const [id, objet] of objets) {
      objet.visible = !cachees.has(id);
      const opacite = opacites[id] ?? 1;
      objet.traverse((o) => {
        for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) {
          if (m.userData.opaciteDeBase === undefined) m.userData.opaciteDeBase = m.opacity;
          m.opacity = m.userData.opaciteDeBase * opacite;
          m.depthWrite = opacite > 0.98 && m.userData.opaciteDeBase === 1;
        }
      });
    }
    if (fond === 'ciel') scene.background = (ciel ??= textureCiel());
    else scene.background = new THREE.Color(FONDS[fond] ?? '#ffffff');
    monde.scale.y = exageration;
    reglagesDecor = { grille, axes };
    refaireDecor();
    refaireEtiquettes(); // leur altitude suit l'exagération
    dessiner();
  }

  /** Vue de départ : de biais depuis le sud-ouest, tout le projet dans l'image. */
  function recentrer() {
    if (!cadre) return;
    const d = cadre.taille * 1.4;
    controles.target.set(0, 0, 0);
    camera.near = Math.max(0.05, cadre.taille / 2000);
    camera.far = cadre.taille * 40;
    camera.updateProjectionMatrix();
    camera.position.set(-d * 0.55, d * 0.6, d * 0.7);
    controles.update();
    dessiner();
  }

  /** Vu de dessus (nord en haut). */
  function dessus() {
    if (!cadre) return;
    const cible = controles.target.clone();
    camera.position.set(cible.x, cible.y + cadre.taille * 1.8, cible.z + 0.001);
    controles.update();
    dessiner();
  }

  /** Zoom par bouton : facteur < 1 = s'approcher. */
  function zoomer(facteur) {
    const v = camera.position.clone().sub(controles.target).multiplyScalar(facteur);
    camera.position.copy(controles.target.clone().add(v));
    controles.update();
    dessiner();
  }

  /** Cap de la caméra (°, 0 = on regarde vers le nord) : pour la boussole. */
  function cap() {
    const v = controles.target.clone().sub(camera.position);
    return ((Math.atan2(v.x, -v.z) * 180) / Math.PI + 360) % 360;
  }

  /** Position de la caméra et du point visé (MN95, m) : pour les vues enregistrées. */
  function lireCamera() {
    if (!cadre) return null;
    const enMn95 = (v) => ({ est: v.x + cadre.centre.est, nord: -v.z + cadre.centre.nord, altitude: v.y / (monde.scale.y || 1) + cadre.centre.altitude });
    return { position: enMn95(camera.position), cible: enMn95(controles.target) };
  }

  /** Remet la caméra (voir lireCamera). */
  function ecrireCamera({ position, cible }) {
    if (!cadre || !position || !cible) return;
    const versV = (p) => new THREE.Vector3(p.est - cadre.centre.est, (p.altitude - cadre.centre.altitude) * (monde.scale.y || 1), -(p.nord - cadre.centre.nord));
    controles.target.copy(versV(cible));
    camera.position.copy(versV(position));
    controles.update();
    dessiner();
  }

  // --- Étiquettes libres (0.384.0) : un texte dans une bulle avec une pointe vers le point, toujours tourné vers l'écran,
  // de taille fixe à l'écran, jamais caché par un objet. Dans la scène (pas dans « monde » : l'exagération des hauteurs
  // déformerait le texte), leur altitude suit l'exagération.
  let groupeEtiquettes = new THREE.Group();
  scene.add(groupeEtiquettes);
  let etiquettesDonnees = [];
  let etiquettesVisibles = true;
  const PX_ETIQUETTE = 30; // hauteur de la bulle à l'écran (px)

  function textureEtiquette(texte) {
    const t = fen.document.createElement('canvas');
    const ctx = t.getContext('2d');
    const k = 2; // finesse
    const police = `600 ${18 * k}px system-ui, sans-serif`;
    ctx.font = police;
    const largeur = Math.ceil(ctx.measureText(texte).width) + 20 * k;
    const [hBulle, hPointe] = [30 * k, 10 * k];
    [t.width, t.height] = [largeur, hBulle + hPointe];
    ctx.font = police;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1b2b36';
    ctx.lineWidth = 2 * k;
    const r = 7 * k;
    ctx.beginPath();
    ctx.moveTo(r, 1 * k);
    ctx.arcTo(largeur - 1 * k, 1 * k, largeur - 1 * k, hBulle, r);
    ctx.arcTo(largeur - 1 * k, hBulle, 0, hBulle, r);
    ctx.lineTo(largeur / 2 + 7 * k, hBulle);
    ctx.lineTo(largeur / 2, hBulle + hPointe - 1 * k);
    ctx.lineTo(largeur / 2 - 7 * k, hBulle);
    ctx.arcTo(1 * k, hBulle, 1 * k, 1 * k, r);
    ctx.arcTo(1 * k, 1 * k, largeur, 1 * k, r);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1b2b36';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(texte, largeur / 2, hBulle / 2 + 1 * k);
    const texture = new THREE.CanvasTexture(t);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { texture, rapport: largeur / (hBulle + hPointe) };
  }

  function refaireEtiquettes() {
    scene.remove(groupeEtiquettes);
    vider(groupeEtiquettes);
    groupeEtiquettes = new THREE.Group();
    groupeEtiquettes.visible = etiquettesVisibles;
    scene.add(groupeEtiquettes);
    if (!cadre) return;
    const hEcran = toile.getBoundingClientRect().height || 600;
    // Sprite sans réduction avec la distance : sa taille est une part de la hauteur vue (2 tan(fov / 2)).
    const h = ((PX_ETIQUETTE * 1.33) / hEcran) * 2 * Math.tan((camera.fov * Math.PI) / 360);
    for (const e of etiquettesDonnees) {
      const { texture, rapport } = textureEtiquette(e.texte);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, sizeAttenuation: false, depthTest: false, transparent: true }));
      sprite.center.set(0.5, 0); // la pointe (bas de l'image) sur le point
      sprite.scale.set(h * rapport, h, 1);
      sprite.renderOrder = 1000;
      const [x, , z] = versScene(e, cadre.centre);
      sprite.position.set(x, (e.altitude - cadre.centre.altitude) * monde.scale.y, z);
      sprite.userData.etiquette = e.id;
      groupeEtiquettes.add(sprite);
    }
  }

  /** Étiquettes à montrer : [{ id, texte, est, nord, altitude }] ; visibles : case « Montrer les étiquettes ». */
  function etiquettes(liste, visibles = true) {
    etiquettesDonnees = liste ?? [];
    etiquettesVisibles = visibles;
    refaireEtiquettes();
    dessiner();
  }

  /** Point de la scène sous (clientX, clientY) de la toile, en MN95 ({ est, nord, altitude }), ou null (rien dessous). */
  function pointSous(clientX, clientY) {
    if (!cadre) return null;
    const r = toile.getBoundingClientRect();
    const souris = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    const rayon = new THREE.Raycaster();
    rayon.params.Points = { threshold: cadre.taille / 400 };
    rayon.params.Line = { threshold: cadre.taille / 400 };
    rayon.setFromCamera(souris, camera);
    const visibles = [...objets.values()].filter((o) => o.visible);
    const touche = rayon.intersectObjects(visibles, true).find((i) => {
      for (let o = i.object; o; o = o.parent) if (o.visible === false) return false;
      return true;
    });
    if (!touche) return null;
    const v = touche.point;
    return { est: v.x + cadre.centre.est, nord: -v.z + cadre.centre.nord, altitude: v.y / (monde.scale.y || 1) + cadre.centre.altitude };
  }

  /** Image PNG de ce que l'on voit. */
  function imagePng() {
    rendu.render(scene, camera);
    return new Promise((resoudre) => toile.toBlob(resoudre, 'image/png'));
  }

  function detruire() {
    taille.disconnect();
    controles.dispose();
    for (const o of objets.values()) vider(o);
    vider(decor);
    vider(groupeEtiquettes);
    ciel?.dispose();
    scene.environment?.dispose();
    rendu.dispose();
  }

  return { mettre, regler, habiller, recentrer, dessus, zoomer, cap, lireCamera, ecrireCamera, imagePng, detruire, etiquettes, pointSous };
}
