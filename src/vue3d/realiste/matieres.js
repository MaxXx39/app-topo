// Matières des modèles 3D « réalistes » des blocs de Plans de chantier (0.385.0, demande du 03.12 : refaire les 3D beaucoup
// plus réalistes). Peinture vernie, caoutchouc, aciers, verre, plastiques, bois, béton… et la « patine » : de la poussière de
// chantier sur le bas des machines (tachetée, calculée par la carte graphique d'après la hauteur de chaque point).
// Une matière par réglage, partagée entre les pièces. Les textures sont dessinées ici (pas d'image à charger).
import * as THREE from 'three';

const cache = new Map();
const aDocument = typeof document !== 'undefined';

// Bruit 3D simple (taches de poussière) ajouté au programme des matières patinées.
const BRUIT = `
float hachage3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bruit3(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hachage3(i), hachage3(i + vec3(1,0,0)), f.x), mix(hachage3(i + vec3(0,1,0)), hachage3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hachage3(i + vec3(0,0,1)), hachage3(i + vec3(1,0,1)), f.x), mix(hachage3(i + vec3(0,1,1)), hachage3(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;

/**
 * Ajoute la patine à une matière : la poussière vient de l'attribut « salete » de chaque point (posé par patiner(), voir
 * formes.js) plus un fond (base, 0 à 1) ; elle éclaircit / brunit la couleur, rend mat et enlève le vernis.
 */
function avecPatine(m, base = 0) {
  m.userData.patine = { value: base };
  m.onBeforeCompile = (s) => {
    s.uniforms.uSalete = m.userData.patine;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float salete;\nattribute vec3 posModele;\nvarying float vSalete;\nvarying vec3 vPosModele;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSalete = salete;\n#ifdef USE_INSTANCING\nvPosModele = (instanceMatrix * vec4(position, 1.0)).xyz;\n#else\nvPosModele = posModele;\n#endif');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uSalete;\nvarying float vSalete;\nvarying vec3 vPosModele;\nfloat gSalete = 0.0;${BRUIT}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  { float n = bruit3(vPosModele * 4.0) * 0.55 + bruit3(vPosModele * 17.0) * 0.45;
    gSalete = clamp((vSalete + uSalete) * (0.3 + 1.4 * n), 0.0, 1.0);
    diffuseColor.rgb *= 0.95 + 0.1 * bruit3(vPosModele * 2.1 + 7.0); // peinture un peu inégale (soleil, usure)
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.33, 0.27, 0.2), gSalete * 0.82); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(clamp(roughnessFactor + (bruit3(vPosModele * 31.0) - 0.5) * 0.1, 0.03, 1.0), 0.97, gSalete);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= 1.0 - gSalete;\n#endif');
  };
  m.customProgramCacheKey = () => 'patine';
  return m;
}

/** Matière gardée en mémoire sous une clé (fabriquée une seule fois). */
function matiere(cle, fabrique) {
  if (!cache.has(cle)) {
    const m = fabrique();
    m.name = cle;
    cache.set(cle, m);
  }
  return cache.get(cle);
}

/**
 * Peinture de carrosserie (vernie). rugosite : 0 = miroir, 1 = mat ; vernis : force du vernis ; salete : poussière de fond
 * (0 = seulement celle posée par la hauteur). genre2D : matériau du dessin 2D tiré du modèle ('peinture', 'metal'…).
 */
export function peinture(couleur, { rugosite = 0.36, vernis = 0.6, metal = 0, salete = 0, genre2D = 'peinture', emissif = null, force = 1, carte = null } = {}) {
  return matiere(`p|${couleur}|${rugosite}|${vernis}|${metal}|${salete}|${genre2D}|${emissif}|${force}|${carte?.uuid ?? ''}`, () => {
    const m = avecPatine(new THREE.MeshPhysicalMaterial({
      color: couleur, roughness: rugosite, metalness: metal, clearcoat: vernis, clearcoatRoughness: 0.22,
      ...(emissif ? { emissive: emissif, emissiveIntensity: force } : {}), ...(carte ? { map: carte } : {}),
    }), salete);
    m.userData.genre2D = genre2D;
    m.userData.couleur2D = couleur;
    return m;
  });
}

/** Couleur plus foncée (k < 1) ou plus claire (k > 1), en gardant la teinte. */
export function nuancer(couleur, k) {
  const c = new THREE.Color(couleur);
  if (k <= 1) c.multiplyScalar(k);
  else c.lerp(new THREE.Color('#ffffff'), k - 1);
  return `#${c.getHexString()}`;
}

/** Texture dessinée dans un canvas (gardée en mémoire). dessiner(ctx, l, h). Sans écran (tests) : null. */
export function texture(cle, l, h, dessiner, { repeter = false, couleur = true } = {}) {
  if (!aDocument) return null;
  if (!cache.has(`t|${cle}`)) {
    const c = document.createElement('canvas');
    c.width = l; c.height = h;
    dessiner(c.getContext('2d'), l, h);
    const t = new THREE.CanvasTexture(c);
    if (couleur) t.colorSpace = THREE.SRGBColorSpace;
    if (repeter) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    cache.set(`t|${cle}`, t);
  }
  return cache.get(`t|${cle}`);
}

/** Suite de nombres entre 0 et 1, toujours la même pour une graine donnée (dessins reproductibles). */
export function suite(graine = 1) {
  let x = graine >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

// ------------------------------------------------------------------ Matières courantes
const simple = (cle, reglages, genre2D, salete = 0) => matiere(cle, () => {
  const m = avecPatine(new THREE.MeshPhysicalMaterial(reglages), salete);
  m.userData.genre2D = genre2D;
  m.userData.couleur2D = typeof reglages.color === 'string' ? reglages.color : '#888888';
  return m;
});

export const MAT = {
  /** Pneus, flexibles, joints. */
  get caoutchouc() { return simple('caoutchouc', { color: '#17181a', roughness: 0.9, metalness: 0 }, 'caoutchouc'); },
  /** Pneu qui a roulé : plus de poussière. */
  get pneu() { return simple('pneu', { color: '#18191b', roughness: 0.88, metalness: 0 }, 'caoutchouc', 0.05); },
  /** Châssis, bâtis : noir satiné. */
  get chassis() { return simple('chassis', { color: '#1e2124', roughness: 0.55, metalness: 0.2, clearcoat: 0.2 }, 'metal'); },
  /** Gris foncé des contrepoids et capots d'engins. */
  get grisEngin() { return simple('grisEngin', { color: '#2c3034', roughness: 0.5, metalness: 0.15, clearcoat: 0.3 }, 'metal'); },
  /** Acier nu, usé (lames, dents, axes). */
  get acier() { return simple('acier', { color: '#9aa1a8', roughness: 0.32, metalness: 0.9 }, 'metal'); },
  /** Acier sombre (chenilles, galets) : un peu rouillé, poussiéreux. */
  get acierSombre() { return simple('acierSombre', { color: '#4b4741', roughness: 0.62, metalness: 0.55 }, 'metal', 0.12); },
  /** Patin de chenille : acier poli par le sol sur les arêtes, poussiéreux. */
  get patin() { return simple('patin', { color: '#5a554e', roughness: 0.5, metalness: 0.7 }, 'metal', 0.22); },
  /** Tige de vérin, tubes chromés. */
  get chrome() { return simple('chrome', { color: '#eef1f3', roughness: 0.06, metalness: 1 }, 'metal'); },
  /** Acier galvanisé (barrières, garde-corps, poteaux). */
  get galva() { return simple('galva', { color: '#b4babf', roughness: 0.42, metalness: 0.75 }, 'metal'); },
  /** Aluminium (ridelles, jantes). */
  get alu() { return simple('alu', { color: '#cfd3d7', roughness: 0.3, metalness: 0.85 }, 'metal'); },
  /** Jante de camion / d'engin peinte en gris clair. */
  get jante() { return simple('jante', { color: '#c4c8cc', roughness: 0.4, metalness: 0.5, clearcoat: 0.3 }, 'metal', 0.08); },
  /** Plastique noir grainé (pare-chocs, ailes, rétroviseurs). */
  get plastique() { return simple('plastique', { color: '#202224', roughness: 0.72, metalness: 0 }, 'caoutchouc'); },
  /** Plastique gris (tableaux de bord, sièges). */
  get plastiqueGris() { return simple('plastiqueGris', { color: '#4a4e53', roughness: 0.8, metalness: 0 }, 'metal'); },
  /** Tissu de siège. */
  get tissu() { return simple('tissu', { color: '#2a2d31', roughness: 1, metalness: 0 }, 'caoutchouc'); },
  /** Vitre teintée (on voit un peu l'intérieur). */
  get verre() {
    return matiere('verre', () => {
      const m = new THREE.MeshPhysicalMaterial({ color: '#27353c', roughness: 0.03, metalness: 0.1, transparent: true, opacity: 0.5, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false });
      m.userData.genre2D = 'vitre';
      m.userData.couleur2D = '#9cc9e6';
      return m;
    });
  },
  /** Verre clair d'un phare. */
  get phare() { return simple('phare', { color: '#fdfdf6', roughness: 0.08, metalness: 0.2, clearcoat: 1, emissive: '#6f6a55', emissiveIntensity: 0.7 }, 'phare'); },
  get clignotant() { return simple('clignotant', { color: '#ff9a1a', roughness: 0.18, metalness: 0, clearcoat: 1, emissive: '#8a4300', emissiveIntensity: 0.8 }, 'feu'); },
  get feuRouge() { return simple('feuRouge', { color: '#c8141b', roughness: 0.18, metalness: 0, clearcoat: 1, emissive: '#5a0000', emissiveIntensity: 0.8 }, 'feu'); },
  /** Bois brut (palettes, bastaings). */
  get bois() { return simple('bois', { color: '#c9a36b', roughness: 0.85, metalness: 0, map: texBois() }, 'gravats'); },
  /** Béton gris. */
  get beton() { return simple('beton', { color: '#b9b7b0', roughness: 0.92, metalness: 0, map: texBeton() }, 'metal'); },
  /** Intérieur sombre (derrière les vitres, dessous). */
  get ombre() { return simple('ombre', { color: '#0e0f10', roughness: 1, metalness: 0 }, 'caoutchouc'); },
};

// ------------------------------------------------------------------ Textures dessinées

function texBois() {
  return texture('bois', 256, 256, (g, l, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, l, h);
    const r = suite(11);
    for (let i = 0; i < 260; i++) {
      g.strokeStyle = `rgba(${90 + r() * 60},${60 + r() * 40},${30 + r() * 20},${0.06 + r() * 0.12})`;
      g.lineWidth = 0.6 + r() * 1.6;
      const y = r() * h;
      g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(l * 0.3, y + (r() - 0.5) * 8, l * 0.7, y + (r() - 0.5) * 8, l, y + (r() - 0.5) * 4); g.stroke();
    }
    for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(80,50,25,0.25)'; g.beginPath(); g.ellipse(r() * l, r() * h, 5 + r() * 5, 2 + r() * 2, 0, 0, 7); g.fill(); }
  }, { repeter: true });
}
function texBeton() {
  return texture('beton', 256, 256, (g, l, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, l, h);
    const r = suite(5);
    for (let i = 0; i < 2600; i++) { const v = 120 + r() * 110; g.fillStyle = `rgba(${v},${v},${v - 6},${0.1 + r() * 0.16})`; g.fillRect(r() * l, r() * h, 1 + r() * 2.5, 1 + r() * 2.5); }
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(60,60,58,${0.05 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * l, r() * h, 8 + r() * 26, 4 + r() * 12, r() * 3, 0, 7); g.fill(); }
  }, { repeter: true });
}

/**
 * Matière « autocollant » : un dessin (canvas) collé sur une plaque. dessiner(ctx, l, h) ; couleur2D : couleur du dessin 2D.
 * Sert aux bandes de danger, plaques, inscriptions.
 */
export function autocollant(cle, l, h, dessiner, { couleur2D = '#ffffff', rugosite = 0.5, transparent = false, emissif = false } = {}) {
  return matiere(`a|${cle}`, () => {
    const t = texture(`a|${cle}`, l, h, dessiner);
    const m = new THREE.MeshStandardMaterial({ map: t, color: t ? '#ffffff' : couleur2D, roughness: rugosite, metalness: 0, transparent, alphaTest: transparent ? 0.3 : 0, ...(emissif && t ? { emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.35 } : {}) });
    m.userData.genre2D = 'peinture';
    m.userData.couleur2D = couleur2D;
    return m;
  });
}

/** Bandes de danger en biais (jaune / noir par défaut ; rouge / blanc pour l'arrière des camions). */
export function bandesDanger(c1 = '#f4c20d', c2 = '#15171a') {
  return autocollant(`danger|${c1}|${c2}`, 256, 64, (g, l, h) => {
    g.fillStyle = c1; g.fillRect(0, 0, l, h);
    g.fillStyle = c2;
    for (let x = -h; x < l + h; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 32, h); g.lineTo(x + 32 + h, 0); g.lineTo(x + h, 0); g.closePath(); g.fill(); }
  }, { couleur2D: c1 });
}

/** Plaque avec un texte (fond et encre au choix), l / h : proportions de la plaque. */
export function plaqueTexte(texte, { fond = '#ffffff', encre = '#111111', l = 512, h = 128, gras = true, taille = 0.62, bord = null, police = 'Arial, Helvetica, sans-serif' } = {}) {
  return autocollant(`txt|${texte}|${fond}|${encre}|${l}|${h}|${taille}|${bord}`, l, h, (g) => {
    if (fond !== 'transparent') { g.fillStyle = fond; g.fillRect(0, 0, l, h); }
    if (bord) { g.strokeStyle = bord; g.lineWidth = h * 0.06; g.strokeRect(h * 0.05, h * 0.05, l - h * 0.1, h * 0.9); }
    g.fillStyle = encre;
    g.font = `${gras ? 'bold ' : ''}${Math.round(h * taille)}px ${police}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(texte, l / 2, h * 0.53, l * 0.94);
  }, { couleur2D: fond === 'transparent' ? encre : fond, transparent: fond === 'transparent' });
}

/** Grille d'aération (fentes horizontales sombres sur la couleur donnée). */
export function grilleFentes(couleur, n = 10) {
  return autocollant(`fentes|${couleur}|${n}`, 128, 128, (g, l, h) => {
    g.fillStyle = couleur; g.fillRect(0, 0, l, h);
    for (let i = 0; i < n; i++) {
      const y = ((i + 0.25) * h) / n, e = (h / n) * 0.5;
      g.fillStyle = '#0b0c0d'; g.fillRect(l * 0.05, y, l * 0.9, e);
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(l * 0.05, y + e, l * 0.9, 1.5);
    }
  }, { couleur2D: couleur, rugosite: 0.45 });
}

/** Tôle perforée / nid d'abeille (calandres, grilles de radiateur). */
export function grilleTrous(couleur = '#1b1d1f') {
  return autocollant(`trous|${couleur}`, 128, 128, (g, l, h) => {
    g.fillStyle = couleur; g.fillRect(0, 0, l, h);
    g.fillStyle = '#050505';
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.beginPath(); g.arc(x * 8 + (y % 2 ? 6 : 2), y * 8 + 4, 2.6, 0, 7); g.fill(); }
  }, { couleur2D: couleur, rugosite: 0.6 });
}

/** Tôle larmée antidérapante (marchepieds, passerelles). */
export function toleLarmee(couleur = '#3a3e42') {
  return autocollant(`larmee|${couleur}`, 128, 128, (g, l, h) => {
    g.fillStyle = couleur; g.fillRect(0, 0, l, h);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      g.save(); g.translate(x * 16 + 8, y * 16 + 8); g.rotate(((x + y) % 2 ? 1 : -1) * 0.78);
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(-5, -1.2, 10, 2.4);
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-5, 1.2, 10, 1); g.restore();
    }
  }, { couleur2D: couleur, rugosite: 0.55 });
}

/** Tout oublier (libère les matières et les textures : utile si le moteur 3D est fermé). */
export function viderMatieres() {
  for (const v of cache.values()) v.dispose?.();
  cache.clear();
}
