// Planning chantier (0.495.0, demande n° 152) : calculs seuls, sans écran.
// Dates 'AAAA-MM-JJ' (jour seul, sans heure). Jours ouvrés = lundi à vendredi, sauf réglage (samedi / dimanche
// travaillés) et sauf les jours fériés de la liste du planning.
// Une tâche : { id, nom, chapitre (vrai = titre de chapitre, pas de durée), duree (jours ouvrés), apres (id de la tâche
// d'avant ou null), debut (« pas avant le », facultatif), pct (0 à 100), reelDebut, reelFin, decalerSuivantes }.
// Les tâches sont rangées dans l'ordre de la liste ; une tâche appartient au dernier chapitre au-dessus d'elle.

const enDate = (iso) => new Date(`${iso}T00:00:00Z`);
const enIso = (d) => d.toISOString().slice(0, 10);
const plusTard = (a, b) => (a > b ? a : b);

/** Date du jour de l'appareil en 'AAAA-MM-JJ' (heure locale, pas UTC). */
export function aujourdhuiIso(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Vrai si le texte est une date 'AAAA-MM-JJ' qui existe. */
export function estDateIso(texte) {
  if (!/^\d{4}-\d\d-\d\d$/.test(String(texte ?? ''))) return false;
  return enIso(enDate(texte)) === texte;
}

/** iso + n jours (n peut être négatif). */
export function ajouterJours(iso, n) {
  const d = enDate(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return enIso(d);
}

/** Jour de la semaine : 0 = dimanche … 6 = samedi. */
export const jourSemaine = (iso) => enDate(iso).getUTCDay();

/**
 * Calendrier du planning : { samedi, dimanche (vrai = travaillé), feries: [{ date, nom }] }.
 * Renvoie la fonction « ce jour est-il ouvré ? ».
 */
export function calendrier(reglages = {}) {
  const feries = new Set((reglages.feries ?? []).map((f) => f.date));
  return (iso) => {
    const j = jourSemaine(iso);
    if (j === 6 && !reglages.samedi) return false;
    if (j === 0 && !reglages.dimanche) return false;
    return !feries.has(iso);
  };
}

/** Le jour lui-même s'il est ouvré, sinon le prochain jour ouvré. */
export function jourOuvre(iso, ouvre = calendrier()) {
  let d = iso;
  for (let i = 0; i < 400 && !ouvre(d); i++) d = ajouterJours(d, 1);
  return d;
}

/** n jours ouvrés après iso (n = 0 : le jour lui-même, ramené à un jour ouvré). */
export function ajouterOuvres(iso, n, ouvre = calendrier()) {
  let d = jourOuvre(iso, ouvre);
  for (let i = 0; i < n; i++) d = jourOuvre(ajouterJours(d, 1), ouvre);
  return d;
}

/** Nombre de jours ouvrés pour aller de a à b (positif si b est après a, 0 si même jour). */
export function ecartOuvres(a, b, ouvre = calendrier()) {
  if (a === b) return 0;
  const signe = b > a ? 1 : -1;
  let d = signe > 0 ? a : b;
  const fin = signe > 0 ? b : a;
  let n = 0;
  while (d < fin) {
    d = ajouterJours(d, 1);
    if (ouvre(d)) n++;
  }
  return signe * n;
}

/** Durée d'une tâche en jours ouvrés, de « debut » à « fin » compris (au moins 1). */
export function dureeOuvres(debut, fin, ouvre = calendrier()) {
  return Math.max(1, ecartOuvres(jourOuvre(debut, ouvre), jourOuvre(fin, ouvre), ouvre) + 1);
}

/**
 * Calcule le planning. taches : voir en tête du fichier ; aujourdhui : 'AAAA-MM-JJ' ; reglages : voir calendrier().
 * Rend une Map id → { ps, pe (début / fin prévus), s, e (début / fin recalculés d'après l'avancement), pct,
 * etat ('fait' | 'encours' | 'retard' | 'avenir'), retard (jours ouvrés, négatif = en avance) }.
 * Règles : une tâche « après » une autre commence le jour ouvré qui suit sa fin prévue ; si la tâche d'avant
 * finit plus tard que prévu, les suivantes non commencées sont décalées, sauf si elle a decalerSuivantes === false.
 * Une tâche pas commencée ne peut plus commencer dans le passé (au plus tôt aujourd'hui).
 * Un chapitre va du début de sa première tâche à la fin de la dernière ; son avancement = moyenne pondérée par les durées.
 */
export function calculerPlanning(taches, { aujourdhui, reglages = {} } = {}) {
  const ouvre = calendrier(reglages);
  const parId = new Map(taches.map((t) => [t.id, t]));
  const resultat = new Map();
  const enCours = new Set();
  const T = jourOuvre(aujourdhui, ouvre);
  function un(t) {
    if (resultat.has(t.id)) return resultat.get(t.id);
    if (enCours.has(t.id)) return null; // boucle « A après B après A » : on coupe
    enCours.add(t.id);
    const tAvant = t.apres != null ? parId.get(t.apres) : null;
    const avant = tAvant && !tAvant.chapitre ? un(tAvant) : null;
    const duree = Math.max(1, Math.round(Number(t.duree) || 1));
    let ps = estDateIso(t.debut) ? jourOuvre(t.debut, ouvre) : null;
    if (avant) {
      const suite = ajouterOuvres(avant.pe, 1, ouvre);
      ps = ps ? plusTard(ps, suite) : suite;
    }
    if (!ps) ps = T;
    const pe = ajouterOuvres(ps, duree - 1, ouvre);
    const pct = Math.max(0, Math.min(100, Number(t.pct) || 0));
    const reelDebut = estDateIso(t.reelDebut) ? t.reelDebut : null;
    const reelFin = estDateIso(t.reelFin) ? t.reelFin : null;
    let s;
    let e;
    let etat;
    if (pct >= 100) {
      s = reelDebut ?? ps;
      e = reelFin ?? plusTard(s, pe);
      if (e < s) e = s;
      etat = 'fait';
    } else if (pct > 0) {
      s = reelDebut ?? ps;
      const reste = Math.max(1, Math.ceil(duree * (1 - pct / 100)));
      e = ajouterOuvres(plusTard(T, s), reste - 1, ouvre);
      etat = e > pe ? 'retard' : 'encours';
    } else {
      s = ps;
      if (avant && tAvant.decalerSuivantes !== false) s = plusTard(s, ajouterOuvres(avant.e, 1, ouvre));
      if (s < T) s = T;
      e = ajouterOuvres(s, duree - 1, ouvre);
      etat = e > pe ? 'retard' : s <= T ? 'encours' : 'avenir';
    }
    const r = { ps, pe, s, e, pct, etat, retard: ecartOuvres(pe, e, ouvre) };
    enCours.delete(t.id);
    resultat.set(t.id, r);
    return r;
  }
  for (const t of taches) if (!t.chapitre) un(t);
  // Chapitres : d'après leurs tâches (celles qui suivent, jusqu'au chapitre suivant).
  let chapitre = null;
  const enfants = new Map();
  for (const t of taches) {
    if (t.chapitre) {
      chapitre = t;
      enfants.set(t.id, []);
    } else if (chapitre) enfants.get(chapitre.id).push(t);
  }
  for (const [id, liste] of enfants) {
    const rs = liste.map((t) => [t, resultat.get(t.id)]).filter(([, r]) => r);
    if (!rs.length) continue;
    const min = (cle) => rs.reduce((m, [, r]) => (r[cle] < m ? r[cle] : m), rs[0][1][cle]);
    const max = (cle) => rs.reduce((m, [, r]) => (r[cle] > m ? r[cle] : m), rs[0][1][cle]);
    const poids = rs.reduce((s, [t]) => s + Math.max(1, Number(t.duree) || 1), 0);
    const pct = rs.reduce((s, [t, r]) => s + r.pct * Math.max(1, Number(t.duree) || 1), 0) / poids;
    const pe = max('pe');
    const e = max('e');
    const etat = pct >= 100 ? 'fait' : rs.some(([, r]) => r.etat === 'retard') ? 'retard' : rs.some(([, r]) => r.etat === 'encours' || r.etat === 'fait') ? 'encours' : 'avenir';
    resultat.set(id, { ps: min('ps'), pe, s: min('s'), e, pct, etat, retard: ecartOuvres(pe, e, ouvre), chapitre: true });
  }
  return resultat;
}

/** Fin prévue et fin recalculée de tout le planning, et l'écart en jours ouvrés (null s'il n'y a pas de tâche). */
export function finDuPlanning(calcul, reglages = {}) {
  let pe = '';
  let e = '';
  for (const r of calcul.values()) {
    if (r.pe > pe) pe = r.pe;
    if (r.e > e) e = r.e;
  }
  return pe ? { pe, e, ecart: ecartOuvres(pe, e, calendrier(reglages)) } : null;
}

/** Tâches qui viennent après "id" (directement ou plus loin). */
export function suivantesDe(taches, id) {
  const resultat = new Set();
  const pile = [id];
  while (pile.length) {
    const courant = pile.pop();
    for (const t of taches) if (t.apres === courant && !resultat.has(t.id)) {
      resultat.add(t.id);
      pile.push(t.id);
    }
  }
  return [...resultat];
}

/** Causes de retard proposées (liste de départ, demande n° 152). */
export const CAUSES_RETARD = ['Météo', 'Livraison', 'Personnel', 'Machine', 'Plans / études', 'Sous-traitant', 'Imprévu du terrain', 'Autre'];

const balise = (bloc, nom) => {
  const m = new RegExp(`<${nom}>([^<]*)</${nom}>`).exec(bloc);
  return m ? m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, '\'').replace(/&amp;/g, '&').trim() : '';
};

/**
 * Lit un planning MS Project enregistré en XML (« Enregistrer sous › XML »). Les tâches récapitulatives deviennent
 * des chapitres ; les durées sont comptées en jours de 8 h ; un seul lien « après » par tâche (le premier).
 * Rend [{ nom, chapitre, debut, duree, apresUid, uid, pct }] (identifiants à donner par l'appelant, voir importerTaches).
 */
export function lireMsProjectXml(texte, reglages = {}) {
  const ouvre = calendrier(reglages);
  const taches = [];
  for (const bloc of String(texte).match(/<Task>[\s\S]*?<\/Task>/g) ?? []) {
    const uid = balise(bloc, 'UID');
    const nom = balise(bloc, 'Name');
    if (uid === '0' || !nom) continue;
    const chapitre = balise(bloc, 'Summary') === '1';
    const debut = balise(bloc, 'Start').slice(0, 10);
    const fin = balise(bloc, 'Finish').slice(0, 10);
    const d = /PT(\d+)H(\d+)M/.exec(balise(bloc, 'Duration'));
    let duree = d ? Math.round((parseInt(d[1], 10) + parseInt(d[2], 10) / 60) / 8) : 0;
    if (!duree && estDateIso(debut) && estDateIso(fin)) duree = dureeOuvres(debut, fin, ouvre);
    const lien = /<PredecessorLink>[\s\S]*?<PredecessorUID>(\d+)<\/PredecessorUID>/.exec(bloc);
    taches.push({ uid, nom, chapitre, debut: estDateIso(debut) ? debut : '', duree: Math.max(1, duree), apresUid: lien ? lien[1] : null, pct: parseInt(balise(bloc, 'PercentComplete'), 10) || 0 });
  }
  return taches;
}

/** Lit une date « 2026-12-09 », « 09.12.2026 », « 9/12/26 » ; '' si illisible. */
export function lireDate(texte) {
  const s = String(texte ?? '').trim();
  let m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s);
  if (m) return estDateIso(`${m[1]}-${m[2]}-${m[3]}`) ? `${m[1]}-${m[2]}-${m[3]}` : '';
  m = /(\d{1,2})[./](\d{1,2})[./](\d{2,4})/.exec(s);
  if (!m) return '';
  const an = m[3].length === 2 ? `20${m[3]}` : m[3];
  const iso = `${an}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return estDateIso(iso) ? iso : '';
}

/**
 * Lit un planning en CSV (Excel « Enregistrer sous › CSV ») : colonnes Nom (ou Tâche), Début, puis Fin ou Durée.
 * Une ligne sans début ni durée = un chapitre. Rend la même forme que lireMsProjectXml.
 */
export function lireCsvPlanning(texte, reglages = {}) {
  const ouvre = calendrier(reglages);
  const lignes = String(texte).replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim());
  if (lignes.length < 2) return [];
  const sep = [';', '\t', ','].sort((a, b) => lignes[0].split(b).length - lignes[0].split(a).length)[0];
  const cellules = (l) => l.split(sep).map((c) => c.replace(/"/g, '').trim());
  const tete = cellules(lignes[0]);
  const col = (re) => tete.findIndex((c) => re.test(c));
  const iNom = col(/nom|t[âa]che|name|d[ée]signation/i);
  const iDebut = col(/d[ée]but|start/i);
  const iFin = col(/^fin|finish|end/i);
  const iDuree = col(/dur/i);
  if (iNom < 0) return [];
  const taches = [];
  for (const l of lignes.slice(1)) {
    const c = cellules(l);
    if (!c[iNom]) continue;
    const debut = iDebut >= 0 ? lireDate(c[iDebut]) : '';
    const fin = iFin >= 0 ? lireDate(c[iFin]) : '';
    let duree = iDuree >= 0 ? Math.round(parseFloat(String(c[iDuree] ?? '').replace(',', '.'))) || 0 : 0;
    if (!duree && debut && fin) duree = dureeOuvres(debut, fin, ouvre);
    const chapitre = !debut && !duree;
    taches.push({ uid: String(taches.length + 1), nom: c[iNom], chapitre, debut, duree: Math.max(1, duree || 1), apresUid: null, pct: 0 });
  }
  return taches;
}

/** Donne des identifiants aux tâches lues (nouvelId()) et relie les « après » ; rend les tâches prêtes pour le projet. */
export function importerTaches(lues, nouvelId) {
  const parUid = new Map();
  const taches = lues.map((l) => {
    const t = { id: nouvelId(), nom: l.nom, chapitre: Boolean(l.chapitre), duree: l.duree, apres: null, debut: l.chapitre ? '' : l.debut, pct: l.pct || 0 };
    parUid.set(l.uid, t.id);
    return t;
  });
  lues.forEach((l, i) => {
    if (l.apresUid != null && parUid.has(l.apresUid)) taches[i].apres = parUid.get(l.apresUid);
  });
  // Une tâche reliée garde sa date seulement si elle est plus tard que la suite de la tâche d'avant (calcul fait par
  // calculerPlanning) : la date lue sert de « pas avant le ».
  return taches;
}
