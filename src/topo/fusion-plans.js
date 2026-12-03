// Fusion de deux plans du projet (demande n° 59, 0.411.0) : une nouvelle zone de cadastre ou de bâtiments
// s'ajoute au plan « Cadastre » ou « Bâtiments » déjà là, au lieu de créer « Cadastre 2 », « Cadastre 3 »…
// Ce qui est déjà dans le plan (même position au millimètre) n'est pas ajouté une 2e fois (zones qui se chevauchent).
// Coordonnées en mètres, MN95 ; dans un plan, x / y sont comptés depuis son origine (voir topo/dxf-plan.js).

const mm = (v) => Math.round(v * 1000);

/**
 * Plan 2D (lu par lirePlanDxf) = ancien + nouveau. Garde l'origine de l'ancien ; les calques du nouveau
 * sont retrouvés par leur nom (ajoutés s'ils manquent). Renvoie un nouveau plan (l'ancien n'est pas modifié)
 * et le nombre d'objets ajoutés.
 */
export function fusionnerPlans2d(ancien, nouveau) {
  const o = ancien.origine;
  const dx = nouveau.origine.est - o.est;
  const dy = nouveau.origine.nord - o.nord;
  const calques = ancien.calques.map((c) => ({ ...c }));
  const numero = nouveau.calques.map((c) => {
    const i = calques.findIndex((a) => a.nom === c.nom);
    return i >= 0 ? i : calques.push({ ...c }) - 1;
  });
  const decaler = (p) => p.map((v, i) => Math.round((v + (i % 2 === 0 ? dx : dy)) * 1000) / 1000);
  // Clés de position absolue (mm) : un trait parcouru dans l'autre sens est le même trait.
  const cleTrait = (c, p) => {
    const a = [];
    for (let i = 0; i < p.length; i += 2) a.push(`${mm(p[i])},${mm(p[i + 1])}`);
    const b = [...a].reverse();
    return `${calques[c]?.nom}|${a.join(';') < b.join(';') ? a.join(';') : b.join(';')}`;
  };
  const clePoint = (c, x, y, extra = '') => `${calques[c]?.nom}|${mm(x)},${mm(y)}|${extra}`;
  const contenu = {};
  let ajoutes = 0;
  const genres = {
    traits: (t) => cleTrait(t.c, t.p),
    pleins: (t) => cleTrait(t.c, t.p),
    cercles: (t) => clePoint(t.c, t.x, t.y, mm(t.r)),
    textes: (t) => clePoint(t.c, t.x, t.y),
    points: (t) => clePoint(t.c, t.x, t.y),
  };
  for (const [genre, cle] of Object.entries(genres)) {
    const liste = [...(ancien.contenu?.[genre] ?? [])];
    const vus = new Set(liste.map(cle));
    for (const objet of nouveau.contenu?.[genre] ?? []) {
      const copie = { ...objet, c: numero[objet.c] ?? objet.c };
      if (copie.p) copie.p = decaler(copie.p);
      if (copie.x !== undefined) {
        copie.x = Math.round((copie.x + dx) * 1000) / 1000;
        copie.y = Math.round((copie.y + dy) * 1000) / 1000;
      }
      const k = cle(copie);
      if (vus.has(k)) continue;
      vus.add(k);
      liste.push(copie);
      ajoutes++;
    }
    contenu[genre] = liste;
  }
  const a = ancien.bornes;
  const b = nouveau.bornes;
  const bornes = !a ? b : !b ? a : { estMin: Math.min(a.estMin, b.estMin), nordMin: Math.min(a.nordMin, b.nordMin), estMax: Math.max(a.estMax, b.estMax), nordMax: Math.max(a.nordMax, b.nordMax) };
  const objets = Object.values(contenu).reduce((s, l) => s + l.length, 0);
  return { plan: { ...ancien, calques, contenu, bornes, compte: { ...(ancien.compte ?? {}), objets } }, ajoutes };
}

/**
 * Maquette 3D (topo/ifc.js : sommets v en mm depuis l'origine, z absolu) = ancienne + nouvelle.
 * Un objet aux mêmes sommets qu'un objet déjà là n'est pas ajouté. Renvoie { maquette, ajoutes }.
 */
export function fusionnerMaquettes(ancienne, nouvelle) {
  const o = ancienne.origine;
  const dx = Math.round((nouvelle.origine.est - o.est) * 1000);
  const dy = Math.round((nouvelle.origine.nord - o.nord) * 1000);
  const types = [...ancienne.types];
  const numero = nouvelle.types.map((t) => (types.includes(t) ? types.indexOf(t) : types.push(t) - 1));
  const cle = (v) => {
    const s = [];
    for (let i = 0; i < v.length; i += 3) s.push(`${v[i]},${v[i + 1]},${v[i + 2]}`);
    return s.sort().join(';');
  };
  const objets = [...ancienne.objets];
  const vus = new Set(objets.map((ob) => cle(ob.v)));
  let ajoutes = 0;
  for (const ob of nouvelle.objets) {
    const v = ob.v.map((x, i) => (i % 3 === 0 ? x + dx : i % 3 === 1 ? x + dy : x));
    const k = cle(v);
    if (vus.has(k)) continue;
    vus.add(k);
    objets.push({ ...ob, t: numero[ob.t], v });
    ajoutes++;
  }
  return { maquette: { ...ancienne, types, objets }, ajoutes };
}

/**
 * Points limites du cadastre : ceux du nouveau téléchargement qui ne sont pas déjà dans la liste
 * (même Est / Nord au mm), renommés à la suite (« CAD-12 » après « CAD-11 »).
 */
export function pointsCadastreEnPlus(existants, nouveaux, prefixe) {
  const vus = new Set(existants.map((p) => `${mm(p.est)},${mm(p.nord)}`));
  const numeroDe = (nom) => (String(nom).startsWith(prefixe) ? Number(String(nom).slice(prefixe.length)) : NaN);
  let dernier = existants.reduce((m, p) => (Number.isFinite(numeroDe(p.nom)) ? Math.max(m, numeroDe(p.nom)) : m), 0);
  let ligne = existants.reduce((m, p) => Math.max(m, Number(p.ligne) || 0), 0);
  const ajout = [];
  for (const p of nouveaux) {
    const k = `${mm(p.est)},${mm(p.nord)}`;
    if (vus.has(k)) continue;
    vus.add(k);
    ajout.push({ ...p, nom: `${prefixe}${++dernier}`, ligne: ++ligne });
  }
  return ajout;
}

/**
 * Anciens noms numérotés (avant la 0.411.0) → noms sans numéro (demande n° 59, essai du 03.12 : « enlever le 1 ») :
 * le plan des bâtiments utilisé pour les ajouts « Bâtiment Swisstopo 1 » → « Bâtiments », sa 3D « … (3D) » →
 * « Bâtiments (3D) » ; la liste du cadastre « Cadastre 1 » et son plan → « Cadastre ». Seulement si le nouveau nom est
 * libre. Modifie le projet ; renvoie vrai si un nom a changé.
 */
export function nomsSansNumero(projet) {
  const plans = projet.plansDxf ?? [];
  const pris = new Set([...(projet.leves ?? []).map((l) => l.nom), ...plans.map((p) => p.nom)]);
  let change = false;
  const renommer = (objet, nouveau) => {
    if (!objet || objet.nom === nouveau || pris.has(nouveau)) return;
    pris.add(nouveau);
    objet.nom = nouveau;
    change = true;
  };
  const batiments = plans.filter((p) => p.batiments);
  const plan2d = batiments.find((p) => !p.contenu?.maquette);
  const plan3d = batiments.find((p) => p.contenu?.maquette);
  if (/^Bâtiment Swisstopo \d+$/.test(plan2d?.nom ?? '')) renommer(plan2d, 'Bâtiments');
  const m3d = /^Bâtiment Swisstopo \d+ (\(3D.*\))$/.exec(plan3d?.nom ?? '');
  if (m3d) renommer(plan3d, `Bâtiments ${m3d[1]}`);
  const cadastre = (projet.leves ?? []).find((l) => l.cadastre);
  if (/^Cadastre \d+$/.test(cadastre?.nom ?? '')) {
    const planCadastre = plans.find((p) => p.cadastre === cadastre.id);
    renommer(cadastre, 'Cadastre');
    if (cadastre.nom === 'Cadastre' && planCadastre && /^Cadastre \d+$/.test(planCadastre.nom ?? '')) {
      planCadastre.nom = 'Cadastre';
    }
  }
  return change;
}
