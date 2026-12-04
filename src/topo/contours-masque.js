// Contours d'une forme donnée par une grille de cases pleines / vides (0.385.0). Sert à tirer le dessin 2D d'un bloc de son
// modèle 3D : la pièce vue de dessus est d'abord « coloriée » dans une grille (1 case = quelques mm), puis on en suit le bord
// pour obtenir des polygones (contour extérieur + trous), que l'on simplifie (les escaliers de cases deviennent des droites).
// Calculs sans écran. Coordonnées en cases : le coin (0, 0) est en bas à gauche, x vers la droite, y vers le haut.

/** Aire signée d'un polygone [[x, y]…] (positive si les points tournent dans le sens inverse des aiguilles). */
export function aireSignee(pts) {
  let a = 0;
  for (let i = 0, n = pts.length; i < n; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % n];
    a += x0 * y1 - x1 * y0;
  }
  return a / 2;
}

/** Vrai si le point (x, y) est dans le polygone pts. */
export function dansPolygone(x, y, pts) {
  let dedans = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dedans = !dedans;
  }
  return dedans;
}

/**
 * Bords d'un masque : masque[y * l + x] ≠ 0 = case pleine (l × h cases). Renvoie des boucles fermées de coins de cases
 * [[x, y]…] : les contours extérieurs tournent en sens inverse des aiguilles (aire > 0), les trous dans l'autre sens.
 * Deux cases qui ne se touchent que par un coin sont séparées.
 */
export function bouclesDuMasque(masque, l, h) {
  const plein = (x, y) => x >= 0 && y >= 0 && x < l && y < h && masque[y * l + x] !== 0;
  const L = l + 1;
  const sorties = new Map(); // coin → liste des directions qui en partent (0 : +x, 1 : +y, 2 : −x, 3 : −y)
  const ajouter = (x, y, d) => {
    const k = y * L + x;
    const s = sorties.get(k);
    if (s) s.push(d);
    else sorties.set(k, [d]);
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < l; x++) {
      if (!masque[y * l + x]) continue;
      if (!plein(x, y - 1)) ajouter(x, y, 0);
      if (!plein(x + 1, y)) ajouter(x + 1, y, 1);
      if (!plein(x, y + 1)) ajouter(x + 1, y + 1, 2);
      if (!plein(x - 1, y)) ajouter(x, y + 1, 3);
    }
  }
  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
  const boucles = [];
  for (const [k0, dirs0] of sorties) {
    while (dirs0.length) {
      let x = k0 % L, y = Math.floor(k0 / L), d = dirs0.pop();
      const pts = [];
      const x0 = x, y0 = y;
      for (let garde = 0; garde < 4 * (l + 1) * (h + 1); garde++) {
        pts.push([x, y]);
        x += DX[d]; y += DY[d];
        if (x === x0 && y === y0) break;
        const s = sorties.get(y * L + x);
        if (!s || !s.length) break; // ne doit pas arriver (bord fermé)
        // au coin : d'abord tourner à gauche (rester autour de la même case), puis tout droit, puis à droite
        let i = s.indexOf((d + 1) % 4);
        if (i < 0) i = s.indexOf(d);
        if (i < 0) i = s.indexOf((d + 3) % 4);
        if (i < 0) break;
        d = s[i];
        s.splice(i, 1);
      }
      if (pts.length >= 4) boucles.push(pts);
    }
  }
  return boucles;
}

/** Distance d'un point p à la droite qui passe par a et b (ou au point a si a = b). */
function ecart(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy);
  if (n < 1e-12) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  return Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / n;
}

/** Simplifie une ligne ouverte (Douglas-Peucker) : garde les points qui s'écartent de plus de tol de la corde. */
function simplifierLigne(pts, tol) {
  const garde = new Uint8Array(pts.length);
  garde[0] = 1; garde[pts.length - 1] = 1;
  const pile = [[0, pts.length - 1]];
  while (pile.length) {
    const [i0, i1] = pile.pop();
    let max = 0, im = -1;
    for (let i = i0 + 1; i < i1; i++) {
      const e = ecart(pts[i], pts[i0], pts[i1]);
      if (e > max) { max = e; im = i; }
    }
    if (im >= 0 && max > tol) { garde[im] = 1; pile.push([i0, im], [im, i1]); }
  }
  return pts.filter((_, i) => garde[i]);
}

/**
 * Simplifie une boucle fermée : les marches d'escalier plus petites que tol (en cases) disparaissent. Renvoie la boucle
 * simplifiée (au moins 3 points), ou null si elle s'écrase.
 */
export function simplifierBoucle(pts, tol = 1.5) {
  if (pts.length < 4) return pts.length === 3 ? pts : null;
  // coupe la boucle en deux aux points les plus éloignés l'un de l'autre (à peu près), puis simplifie chaque moitié
  let a = 0, b = 0, max = -1;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]); if (d > max) { max = d; b = i; } }
  max = -1;
  for (let i = 0; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[b][0], pts[i][1] - pts[b][1]); if (d > max) { max = d; a = i; } }
  if (a > b) [a, b] = [b, a];
  if (a === b) return null;
  const m1 = simplifierLigne(pts.slice(a, b + 1), tol);
  const m2 = simplifierLigne([...pts.slice(b), ...pts.slice(0, a + 1)], tol);
  const res = [...m1.slice(0, -1), ...m2.slice(0, -1)];
  return res.length >= 3 ? res : null;
}

/**
 * Polygones d'un masque : [{ ext: [[x, y]…], trous: [[[x, y]…]…] }], simplifiés (tol en cases) ; les morceaux et les trous
 * plus petits que aireMin (en cases²) sont oubliés.
 */
export function polygonesDuMasque(masque, l, h, { tol = 1.5, aireMin = 6 } = {}) {
  const ext = [], trous = [];
  for (const b of bouclesDuMasque(masque, l, h)) {
    const a = aireSignee(b);
    if (Math.abs(a) < aireMin) continue;
    const s = simplifierBoucle(b, tol);
    if (!s) continue;
    (a > 0 ? ext : trous).push(s);
  }
  const res = ext.map((e) => ({ ext: e, trous: [], aire: aireSignee(e) }));
  for (const t of trous) {
    // le plus petit contour extérieur qui contient le trou
    let mieux = null;
    for (const r of res) if (dansPolygone(t[0][0] + 1e-6, t[0][1] + 1e-6, r.ext) && (!mieux || r.aire < mieux.aire)) mieux = r;
    if (mieux) mieux.trous.push(t);
  }
  return res.map(({ ext: e, trous: t }) => ({ ext: e, trous: t }));
}

/**
 * Colorie un triangle (coordonnées en cases, réelles) dans le masque : toute case dont le centre est dans le triangle, plus
 * les cases traversées par ses côtés (pour ne pas perdre les pièces fines).
 */
export function remplirTriangle(masque, l, h, ax, ay, bx, by, cx, cy) {
  const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy)));
  for (let y = y0; y <= y1; y++) {
    const yc = y + 0.5;
    let xa = Infinity, xb = -Infinity;
    const cote = (x0, yy0, x1, yy1) => {
      if ((yy0 <= yc && yy1 > yc) || (yy1 <= yc && yy0 > yc)) {
        const x = x0 + ((yc - yy0) * (x1 - x0)) / (yy1 - yy0);
        if (x < xa) xa = x;
        if (x > xb) xb = x;
      }
    };
    cote(ax, ay, bx, by); cote(bx, by, cx, cy); cote(cx, cy, ax, ay);
    if (xa > xb) continue;
    const i0 = Math.max(0, Math.floor(xa)), i1 = Math.min(l - 1, Math.floor(xb));
    for (let x = i0; x <= i1; x++) masque[y * l + x] = 1;
  }
  // côtés (pièces plus fines qu'une case)
  const trait = (x0, yy0, x1, yy1) => {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(yy1 - yy0)) * 1.5));
    for (let i = 0; i <= n; i++) {
      const x = Math.floor(x0 + ((x1 - x0) * i) / n), y = Math.floor(yy0 + ((yy1 - yy0) * i) / n);
      if (x >= 0 && y >= 0 && x < l && y < h) masque[y * l + x] = 1;
    }
  };
  trait(ax, ay, bx, by); trait(bx, by, cx, cy); trait(cx, cy, ax, ay);
}
