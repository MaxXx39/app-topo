// Éditeur de chambre (0.519.0, demande n° 186, maquette validée le 11.12, Expert) : la chambre en grand, tournée comme
// la tablette (cap du récepteur, sinon boussole ; au bureau : Nord en haut). On touche une accroche du bord pour y
// poser une arrivée, une sortie ou un départ ; on touche un tuyau déjà posé pour le modifier, le déplacer, le relier,
// le supprimer. « Lever la direction » : mêmes cases, puis le point se lève au récepteur (comme en 0.516.0).
// Les cases changent avec la nature : gravitaire (FE, chute), fourreaux / câbles (nombre, Ø de gaine), tuyau simple.
import { echapper } from '../outils/echapper.js';
import { formaterNombre } from '../topo/format.js';
import { accrochesDeLaChambre, versSchema, porteeDeLaChambre, groupeDeLaNature, texteDesFourreaux, profondeurProposee, profondeurDuTuyau } from '../topo/editeur-chambre.js';
import { capDuHaut } from '../topo/cap-photo.js';
import { htmlPhotosFiche } from '../plan/fiche-point.js';
import { SENS_RACCORD } from '../topo/raccords-chambre.js';
import { GAINES_TEXTE } from '../topo/chantier.js';
import { demanderTexte } from '../outils/choix.js';

/** « Autre… » des listes de Ø et de gaine : on tape la valeur (0.536.0, n° 201 R36 / R37, comme le bandeau de Lever). */
const AUTRE = '__autre';
/** 0.536.0 (n° 201 R44) : Ø et matériau du dernier tuyau saisi (repris pour le suivant, d'une chambre à l'autre). */
const dernierTuyau = { diametre: '', materiau: '' };
const retenirTuyau = (saisie) => {
  if (String(saisie?.diametre ?? '').trim()) dernierTuyau.diametre = String(saisie.diametre).trim();
  if (saisie?.materiau) dernierTuyau.materiau = saisie.materiau;
};

const L = 600, H = 470, CX = 300, CY = 235, RAYON_ECRAN = 125;
const COULEUR_SENS = { arrivee: '#16a34a', sortie: '#dc2626' };
const nombre = (v) => (Number.isFinite(v) ? formaterNombre(v) : '—');

/** Le dessin de la chambre. d : données (lire) ; cap : azimut montré en haut ; sel : la sélection en cours. */
function svgSchema(d, cap, sel, devant) {
  const ch = d.chambre;
  const ouvrage = ch.coins ? { centre: ch.centre, coins: ch.coins } : { centre: ch.centre, rayon: ch.rayon };
  const echelle = RAYON_ECRAN / porteeDeLaChambre(ouvrage);
  const place = (p) => {
    const s = versSchema(p, ch.centre, cap, echelle);
    return { x: CX + s.x, y: CY + s.y };
  };
  const f = (n) => n.toFixed(1);
  const bord = ch.coins
    ? `<polygon class="bord-schema" points="${ch.coins.map((p) => { const s = place(p); return `${f(s.x)},${f(s.y)}`; }).join(' ')}" style="stroke: ${ch.couleur}" />`
    : `<circle class="bord-schema" cx="${CX}" cy="${CY}" r="${f(ch.rayon * echelle)}" style="stroke: ${ch.couleur}" />`;
  // Du centre vers un point du schéma : direction (vers le haut s'il est sur le centre).
  const dehors = (s) => {
    const dx = s.x - CX, dy = s.y - CY, n = Math.hypot(dx, dy);
    return n < 0.5 ? { x: 0, y: -1 } : { x: dx / n, y: dy / n };
  };
  const accroches = accrochesDeLaChambre(ouvrage);
  const traits = accroches.map((a, i) => {
    const s = place(a), u = dehors(s), long = a.forte ? 16 : 9;
    const choisie = sel && sel.accroche === i;
    return `<line class="trait-accroche ${a.forte ? 'forte' : ''}" x1="${f(s.x)}" y1="${f(s.y)}" x2="${f(s.x - u.x * long)}" y2="${f(s.y - u.y * long)}" />
      ${choisie ? `<line class="amorce-nouvelle" x1="${f(s.x)}" y1="${f(s.y)}" x2="${f(s.x + u.x * 70)}" y2="${f(s.y + u.y * 70)}" /><circle class="accroche-choisie" cx="${f(s.x)}" cy="${f(s.y)}" r="13" />` : ''}
      ${d.lectureSeule ? '' : `<circle class="accroche" data-accroche="${i}" cx="${f(s.x)}" cy="${f(s.y)}" r="17" role="button" aria-label="Accroche ${Math.round(a.azimut)}°" />`}`;
  }).join('');
  const tuyaux = d.raccords.map((r) => {
    const s = place(r), u = dehors(s);
    const couleur = COULEUR_SENS[r.sens] ?? r.couleur;
    const lignes = [`${r.court}${r.principale ? ' ★' : ''}${r.diametre != null ? ` Ø${r.diametre}${r.materiau ? ` ${r.materiau}` : ''}` : r.materiau ? ` ${r.materiau}` : ''}`];
    if (r.fourreaux?.length) lignes.push(`${texteDesFourreaux(r.fourreaux)}${r.disposition ? ` (${r.disposition})` : ''}`);
    // 0.539.0 (n° 203) : profondeur du tuyau = tampon − FE (la même que la colonne « Prof. FE » de la fenêtre Chambres).
    const prof = profondeurDuTuyau(d.chambre?.tampon, r);
    if (r.sens !== 'depart' && r.fe != null) lignes.push(`FE ${nombre(r.fe)}${prof != null ? ` · prof. ${prof.toFixed(2)}` : ''}${r.chute ? ' · chute' : ''}`);
    if (r.vers) lignes.push(`${r.sens === 'arrivee' ? '←' : '→'} ${r.vers.chambre} ${r.vers.court}`);
    const ancre = u.x > 0.35 ? 'start' : u.x < -0.35 ? 'end' : 'middle';
    // Le texte reste dans le dessin : sa largeur est estimée (7.3 px par lettre), sa place ramenée vers l'intérieur.
    const large = Math.max(...lignes.map((t) => t.length)) * 7.3;
    const [mini, maxi] = ancre === 'start' ? [6, L - 6 - large] : ancre === 'end' ? [6 + large, L - 6] : [6 + large / 2, L - 6 - large / 2];
    const cote = Math.abs(u.y) < 0.35; // tuyau vers la droite ou la gauche : le texte passe au-dessus du trait
    const tx = Math.min(maxi, Math.max(mini, s.x + u.x * (cote ? 20 : 84)));
    const ty = cote ? s.y - 14 - (lignes.length - 1) * 16 : s.y + u.y * 84 - (u.y < -0.35 ? (lignes.length - 1) * 16 : 0);
    const choisi = sel && sel.nom === r.nom;
    return `<g class="tuyau-schema ${choisi ? 'choisi' : ''}">
      <line class="amorce-schema" x1="${f(s.x)}" y1="${f(s.y)}" x2="${f(s.x + u.x * 70)}" y2="${f(s.y + u.y * 70)}" style="stroke: ${r.couleur}" />
      <circle class="point-schema" cx="${f(s.x)}" cy="${f(s.y)}" r="11" style="fill: ${couleur}" />
      <text class="texte-schema" x="${f(tx)}" y="${f(Math.min(H - 8 - (lignes.length - 1) * 16, Math.max(14, ty)))}" text-anchor="${ancre}">${lignes.map((t, i) => `<tspan x="${f(tx)}" dy="${i ? 16 : 0}" class="${i === 0 ? 'titre' : ''}">${echapper(t)}</tspan>`).join('')}</text>
      <circle class="touche-tuyau" data-raccord="${echapper(r.nom)}" cx="${f(s.x)}" cy="${f(s.y)}" r="20" role="button" aria-label="${echapper(r.court)}" />
    </g>`;
  }).join('');
  const centre = [`<tspan x="${CX}" class="nom">${echapper(ch.nom)}</tspan>`, `<tspan x="${CX}" dy="20">T ${nombre(ch.tampon)}${ch.profondeur != null ? ` · prof. ${Number(ch.profondeur).toFixed(2)}` : ''}</tspan>`,
    ch.fe != null ? `<tspan x="${CX}" dy="18" class="fe">FE ${nombre(ch.fe)}</tspan>` : ''].join('');
  return `<svg viewBox="0 0 ${L} ${H}" role="img" aria-label="Schéma de la chambre ${echapper(ch.nom)}">
      ${devant ? '<text class="devant-schema" x="8" y="18" text-anchor="start">▲ devant la tablette</text>' : ''}
      <g class="nord-schema" transform="rotate(${f(-cap)} ${CX} ${CY})"><path d="M${CX} ${CY - 178}v-24" /><path class="pointe" d="M${CX - 8} ${CY - 198}l8 -14 8 14z" /><text x="${CX}" y="${CY - 216}" text-anchor="middle">N</text></g>
      ${bord}${traits}${tuyaux}
      <text class="centre-schema" x="${CX}" y="${CY - 12}" text-anchor="middle">${centre}</text>
    </svg>`;
}

/**
 * 0.534.0 (n° 199) : le schéma seul, Nord en haut, sans accroches à toucher, pour la fiche d'une chambre touchée sur le
 * plan et pour le choix d'une arrivée / sortie (Relier). d : données de l'éditeur ; choisi : nom du tuyau entouré.
 */
export function svgSchemaChambre(d, choisi = null) {
  return svgSchema({ ...d, lectureSeule: true }, 0, choisi ? { nom: choisi } : null, false);
}

/** Cases du tuyau en cours (sel.saisie). existant : sens et groupe de nature figés. */
function htmlFormulaire(d, sel) {
  const s = sel.saisie;
  const groupe = groupeDeLaNature(s.nature);
  const existant = sel.type === 'existant';
  const natures = existant ? d.natures.filter((n) => groupeDeLaNature(n) === groupe) : d.natures;
  const bascule = (champ, options, valeur, titre) => `<span class="case-editeur"><small>${titre}</small><span class="bascule-editeur">${options.map(([v, t]) => `<button type="button" class="${v === valeur ? 'actif' : ''}" data-bascule="${champ}" data-valeur="${v}" aria-pressed="${v === valeur}">${t}</button>`).join('')}</span></span>`;
  const liste = (champ, titre, options, valeur, vide = true) => `<label class="case-editeur"><small>${titre}</small><select data-champ="${champ}" aria-label="${titre}">${vide ? '<option value="">—</option>' : ''}${[...options, ...(valeur !== '' && valeur != null && !options.some((o) => String(o) === String(valeur)) ? [valeur] : [])].map((o) => `<option value="${echapper(o)}" ${String(o) === String(valeur) ? 'selected' : ''}>${echapper(o)}</option>`).join('')}</select></label>`;
  const texte = (champ, titre, valeur, indice, mode = 'decimal', classe = '') => `<label class="case-editeur ${classe}"><small>${titre}</small><input type="text" inputmode="${mode}" data-champ="${champ}" value="${echapper(valeur ?? '')}" placeholder="${echapper(indice)}" autocomplete="off" /></label>`;
  // 0.536.0 (n° 201 R36) : Ø en liste (la même que le bandeau de Lever) + « Autre… » pour taper.
  const listeAutre = (champ, titre, options, valeur, attributs = '') => `<label class="case-editeur"><small>${titre}</small><select data-champ="${champ}" ${attributs} aria-label="${titre}"><option value="">—</option>${[...options, ...(valeur !== '' && valeur != null && !options.some((o) => String(o) === String(valeur)) ? [valeur] : [])].map((o) => `<option value="${echapper(o)}" ${String(o) === String(valeur) ? 'selected' : ''}>${echapper(o)}</option>`).join('')}<option value="${AUTRE}">Autre…</option></select></label>`;
  const cases = [`<label class="case-editeur case-nature" style="--couleur-nature: ${d.couleurs[s.nature] ?? '#6b7280'}"><small>Nature</small><select data-champ="nature" data-redessiner="1" aria-label="Nature">${natures.map((n) => `<option value="${echapper(n)}" ${n === s.nature ? 'selected' : ''}>${echapper(n)}</option>`).join('')}</select></label>`];
  if (groupe === 'gravitaire') {
    cases.push(existant ? `<span class="case-editeur"><small>Sens</small><b>${SENS_RACCORD[s.sens]?.[1] ?? ''}</b></span>` : bascule('sens', [['arrivee', 'Entrée'], ['sortie', 'Sortie']], s.sens, 'Sens'));
    cases.push(bascule('principale', [['1', 'Oui'], ['', 'Non']], s.principale ? '1' : '', 'Principale'));
    cases.push(listeAutre('diametre', 'Ø (mm)', d.listes.diametre, s.diametre));
    cases.push(liste('materiau', 'Matériau', d.listes.materiau, s.materiau));
    cases.push(texte('profondeur', 'Prof. FE sous tampon', s.profondeur, 'ex. 1,62', 'decimal', String(s.profondeur ?? '').trim() ? '' : 'manque'));
    cases.push(bascule('chute', [['1', 'Oui'], ['', 'Non']], s.chute ? '1' : '', 'Chute'));
  } else if (groupe === 'fourreaux') {
    s.fourreaux.forEach((ligne, i) => {
      cases.push(`<span class="case-editeur case-fourreaux"><small>${i === 0 ? 'Fourreaux : nombre × Ø gaine' : 'Autre taille'}</small><span class="ligne-fourreaux">
        <input type="text" inputmode="numeric" data-fourreau="${i}" data-champ="nombre" value="${echapper(ligne.nombre ?? '')}" placeholder="nb" aria-label="Nombre de fourreaux" autocomplete="off" /><i>×</i>
        <select data-fourreau="${i}" data-champ="gaine" aria-label="Ø de gaine"><option value="">Ø gaine</option>${[...GAINES_TEXTE, ...(ligne.gaine && !GAINES_TEXTE.includes(ligne.gaine) ? [ligne.gaine] : [])].map((g) => `<option value="${echapper(g)}" ${g === ligne.gaine ? 'selected' : ''}>${echapper(g)}</option>`).join('')}<option value="${AUTRE}">Autre…</option></select></span></span>`);
    });
    cases.push('<button type="button" class="bouton-secondaire plus-fourreaux" data-action="plus-fourreaux">＋ autre taille</button>');
    cases.push(texte('disposition', 'Disposition', s.disposition, 'ex. 2 × 3', 'text'));
  } else {
    cases.push(listeAutre('diametre', 'Ø (mm)', d.listes.diametre, s.diametre));
    cases.push(liste('materiau', 'Matériau', d.listes.materiau, s.materiau));
  }
  cases.push(texte('remarque', 'Remarque', s.remarque, 'facultatif', 'text', 'case-remarque'));
  const lettre = groupe === 'gravitaire' ? SENS_RACCORD[s.sens]?.[1] ?? 'Entrée' : 'Départ';
  const titre = existant ? `${sel.court} · modifier` : sel.type === 'lever' ? `${lettre} : lever la direction` : `${lettre} sur le schéma`;
  const lien = existant ? (sel.vers
    ? `<span class="lien-editeur">Relié à <b>${echapper(`${sel.vers.chambre} ${sel.vers.court}`)}</b></span><button type="button" class="bouton-secondaire" data-action="detacher">Détacher</button>`
    : '<button type="button" class="bouton-secondaire" data-action="relier-tuyau">Relier…</button>') : '';
  return `<div class="tete-formulaire"><b>${echapper(titre)}</b><button type="button" class="bouton-secondaire" data-action="retour">Retour</button></div>
    <div class="cases-editeur">${cases.join('')}</div>
    <p class="erreur-editeur" role="alert" hidden></p>
    <div class="boutons-editeur">
      ${existant ? `<button type="button" class="bouton-secondaire ${sel.deplacer ? 'actif' : ''}" data-action="deplacer" aria-pressed="${Boolean(sel.deplacer)}">${sel.deplacer ? 'Touche une graduation…' : 'Déplacer'}</button>${lien}
        <button type="button" class="bouton-secondaire bouton-supprimer-editeur" data-action="supprimer">${sel.confirmer ? 'Confirmer : supprimer' : 'Supprimer'}</button>` : ''}
      <button type="button" class="bouton bouton-enreg-editeur" data-action="enreg">${sel.type === 'lever' ? 'Lever au récepteur' : 'Enregistrer'}</button>
    </div>`;
}

/**
 * Ouvre l'éditeur. lire() → { chambre: { nom, centre, rayon | coins, tampon, profondeur, fe, nature, couleur },
 *   raccords: [{ nom, court, sens, est, nord, principale, chute, nature, couleur, diametre, materiau, profondeur, fe,
 *   fourreaux, disposition, remarque, vers, tuyau }], natures, couleurs, listes: { diametre, materiau }, lectureSeule,
 *   tourne (vrai : tablette, le schéma tourne) } ou null (chambre disparue : la fenêtre se ferme).
 * capRecepteur() → cap du récepteur (°) ou null. actions : poser(point, saisie), modifier(nom, saisie), deplacer(nom,
 *   point), supprimer(nom), lever(saisie), relier(nom ou null), detacher(idTuyau), fiche() : chacune renvoie '' ou le refus.
 * Renvoie { fermer }.
 */
export function ouvrirEditeurChambre({ lire, capRecepteur = () => null, actions }) {
  document.querySelector('dialog.fenetre-editeur-chambre')?.remove();
  let d = lire();
  if (!d) return { fermer: () => {} };
  const fenetre = document.createElement('dialog');
  fenetre.className = 'fenetre-editeur-chambre';
  fenetre.innerHTML = `<header class="titre-editeur"><b></b><button type="button" data-action="fermer" aria-label="Fermer">✕</button></header>
    <div class="schema-chambre"></div><div class="panneau-editeur"></div>`;
  const zoneSchema = fenetre.querySelector('.schema-chambre');
  const panneau = fenetre.querySelector('.panneau-editeur');
  let sel = null;
  let boussole = null; // cap lu par la boussole de la tablette
  let fige = null; // cap gardé par « Figer »
  let capDessine = null;
  const capActuel = () => {
    if (!d.tourne) return { cap: 0, source: '' };
    if (fige != null) return { cap: fige, source: 'figé' };
    const r = capRecepteur();
    if (r != null) return { cap: r, source: 'cap du récepteur' };
    if (boussole != null) return { cap: boussole, source: 'boussole' };
    return { cap: 0, source: 'pas de cap : Nord en haut' };
  };
  const dessinerSchema = () => {
    const { cap, source } = capActuel();
    capDessine = cap;
    zoneSchema.innerHTML = svgSchema(d, cap, sel, d.tourne && fige == null && (source === 'boussole' || source === 'cap du récepteur'));
    const etat = panneau.querySelector('.source-cap');
    if (etat) etat.textContent = source ? `Orientation : ${source}` : '';
  };
  const dessinerPanneau = () => {
    if (sel) panneau.innerHTML = htmlFormulaire(d, sel);
    else {
      panneau.innerHTML = `<div class="boutons-editeur">
          ${d.lectureSeule ? '' : '<button type="button" class="bouton-secondaire" data-action="lever">＋ Lever la direction</button><button type="button" class="bouton-secondaire" data-action="relier">Relier…</button>'}
          ${d.tourne ? `<button type="button" class="bouton-secondaire ${fige != null ? 'actif' : ''}" data-action="figer" aria-pressed="${fige != null}">Figer</button>` : ''}
          <button type="button" class="bouton-secondaire" data-action="fiche">Fiche</button>
        </div>${htmlPhotosFiche(d.photos)}<p class="source-cap" role="status"></p>`;
    }
  };
  const dessiner = () => {
    d = lire();
    if (!d) { fenetre.close(); return; }
    fenetre.querySelector('.titre-editeur b').textContent = `Éditer la chambre · ${d.chambre.nom}${d.chambre.nature ? ` · ${d.chambre.nature}` : ''}`;
    dessinerPanneau();
    dessinerSchema();
  };
  const refus = (message) => {
    const p = panneau.querySelector('.erreur-editeur');
    if (p) { p.textContent = message; p.hidden = !message; }
  };
  const saisieNeuve = (sens = 'arrivee') => {
    const nature = d.natures.includes(d.chambre.nature) ? d.chambre.nature : d.natures[0] ?? '';
    // 0.536.0 (n° 201 R41 / R44) : Ø et matériau repris du tuyau d'avant de la chambre ; sinon le Ø du bandeau (Ø du réseau
    // principal) et le dernier tuyau saisi ; sinon PVC pour un réseau gravitaire.
    const avant = [...d.raccords].reverse().find((r) => groupeDeLaNature(r.nature) === groupeDeLaNature(nature) && (r.diametre != null || r.materiau));
    const diametre = avant?.diametre ?? d.chambre.diametre ?? (dernierTuyau.diametre || '');
    const materiau = avant?.materiau || dernierTuyau.materiau || (d.listes.materiau.includes('PVC') && groupeDeLaNature(nature) === 'gravitaire' ? 'PVC' : '');
    const p = diametre !== '' ? profondeurProposee(d.raccords, diametre) : null;
    return { nature, sens, principale: false, chute: false, diametre: diametre ?? '', materiau, profondeur: p != null ? String(p).replace('.', ',') : '', proposee: p != null, fourreaux: [{ nombre: '', gaine: '' }], disposition: '', remarque: '' };
  };
  const saisieDe = (r) => ({ nature: r.nature, sens: r.sens, principale: r.principale, chute: r.chute, diametre: r.diametre ?? '', materiau: r.materiau ?? '', profondeur: r.profondeur != null ? String(r.profondeur).replace('.', ',') : '',
    fourreaux: r.fourreaux?.length ? r.fourreaux.map((f) => ({ nombre: String(f.nombre), gaine: f.gaine ?? '' })) : [{ nombre: '', gaine: '' }], disposition: r.disposition ?? '', remarque: r.remarque ?? '' });
  /** 0.530.0 (n° 199) : profondeur proposée d'après la principale du même Ø (tant que la case est vide ou proposée). */
  const proposerProfondeur = (diametre) => {
    if (sel?.saisie?.proposee) { sel.propose = true; sel.saisie.proposee = false; }
    if (!sel || sel.type === 'existant' || !(sel.propose || !String(sel.saisie.profondeur ?? '').trim())) return;
    const p = profondeurProposee(d.raccords, diametre);
    const caseProfondeur = panneau.querySelector('[data-champ="profondeur"]');
    if (caseProfondeur && (p != null || sel.propose)) {
      sel.saisie.profondeur = p != null ? String(p).replace('.', ',') : '';
      sel.propose = p != null;
      caseProfondeur.value = sel.saisie.profondeur;
      caseProfondeur.closest('.case-editeur')?.classList.toggle('manque', !sel.saisie.profondeur);
    }
  };
  const accroche = (i) => {
    const ch = d.chambre;
    return accrochesDeLaChambre(ch.coins ? { centre: ch.centre, coins: ch.coins } : { centre: ch.centre, rayon: ch.rayon })[i];
  };

  // Ce qui est tapé est gardé tout de suite (le schéma peut être redessiné pendant qu'on tape).
  panneau.addEventListener('input', (evenement) => {
    const champ = evenement.target.closest('[data-champ]');
    if (!champ || !sel) return;
    if (champ.value === AUTRE) {
      // « Autre… » : on tape la valeur ; rien de tapé = la valeur d'avant revient.
      const i = champ.dataset.fourreau;
      const avant = i != null ? sel.saisie.fourreaux[Number(i)].gaine : sel.saisie[champ.dataset.champ];
      demanderTexte({ titre: champ.dataset.champ === 'gaine' ? 'Ø gaine (mm, ex. 80/92)' : 'Ø (mm)', valeur: '', clavier: champ.dataset.champ === 'gaine' ? 'numero' : 'chiffres' }).then((v) => {
        const tape = String(v ?? '').trim().replace(',', '.') || avant || '';
        if (i != null) sel.saisie.fourreaux[Number(i)].gaine = tape;
        else sel.saisie[champ.dataset.champ] = tape;
        if (champ.dataset.champ === 'diametre') proposerProfondeur(tape);
        dessinerPanneau();
      });
      return;
    }
    if (champ.dataset.fourreau != null) sel.saisie.fourreaux[Number(champ.dataset.fourreau)][champ.dataset.champ] = champ.value;
    else sel.saisie[champ.dataset.champ] = champ.value;
    // 0.530.0 (n° 199) : nouveau tuyau du même Ø que la principale déjà saisie : sa profondeur est proposée d'office
    // (tant que la case est vide ou porte encore la proposition ; elle se corrige à la main).
    if (champ.dataset.champ === 'profondeur') { sel.propose = false; sel.saisie.proposee = false; }
    if (champ.dataset.champ === 'diametre') proposerProfondeur(champ.value);
    if (champ.dataset.redessiner) { dessinerPanneau(); dessinerSchema(); }
    else if (champ.dataset.champ === 'profondeur') champ.closest('.case-editeur')?.classList.toggle('manque', !champ.value.trim());
  });
  fenetre.addEventListener('click', (evenement) => {
    const cible = evenement.target;
    const bascule = cible.closest('[data-bascule]');
    if (bascule && sel) {
      const champ = bascule.dataset.bascule;
      sel.saisie[champ] = champ === 'sens' ? bascule.dataset.valeur : bascule.dataset.valeur === '1';
      dessinerPanneau();
      return;
    }
    const surAccroche = cible.closest('[data-accroche]');
    if (surAccroche && !d.lectureSeule) {
      const i = Number(surAccroche.dataset.accroche);
      if (sel?.type === 'existant' && sel.deplacer) {
        const message = actions.deplacer(sel.nom, accroche(i));
        if (message) refus(message);
        else { sel = null; dessiner(); }
        return;
      }
      if (sel?.type === 'existant') return; // un tuyau est ouvert : « Déplacer » d'abord
      sel = { type: 'nouveau', accroche: i, saisie: sel?.type === 'nouveau' ? sel.saisie : saisieNeuve() };
      dessinerPanneau();
      dessinerSchema();
      return;
    }
    const surTuyau = cible.closest('[data-raccord]');
    if (surTuyau) {
      const r = d.raccords.find((x) => x.nom === surTuyau.dataset.raccord);
      if (!r || d.lectureSeule) return;
      sel = { type: 'existant', nom: r.nom, court: r.court, vers: r.vers, tuyau: r.tuyau, saisie: saisieDe(r) };
      dessinerPanneau();
      dessinerSchema();
      return;
    }
    const bouton = cible.closest('button[data-action]');
    if (!bouton) return;
    const action = bouton.dataset.action;
    if (action === 'fermer') fenetre.close();
    else if (action === 'retour') { sel = null; dessinerPanneau(); dessinerSchema(); }
    else if (action === 'figer') { fige = fige != null ? null : capActuel().cap; dessinerPanneau(); dessinerSchema(); }
    else if (action === 'fiche') { fenetre.close(); actions.fiche(); }
    else if (action === 'voir-photo-fiche') actions.voirPhoto(bouton.dataset.id);
    else if (action === 'relier') { fenetre.close(); actions.relier(null); }
    else if (action === 'lever') { sel = { type: 'lever', saisie: saisieNeuve() }; dessinerPanneau(); dessinerSchema(); }
    else if (action === 'plus-fourreaux' && sel) { sel.saisie.fourreaux.push({ nombre: '', gaine: '' }); dessinerPanneau(); }
    else if (action === 'deplacer' && sel) { sel.deplacer = !sel.deplacer; dessinerPanneau(); }
    else if (action === 'relier-tuyau' && sel) { const nom = sel.nom; fenetre.close(); actions.relier(nom); }
    else if (action === 'detacher' && sel) {
      const message = actions.detacher(sel.tuyau);
      if (message) refus(message);
      else { sel = null; dessiner(); }
    } else if (action === 'supprimer' && sel) {
      if (!sel.confirmer) { sel.confirmer = true; dessinerPanneau(); return; }
      const message = actions.supprimer(sel.nom);
      if (message) refus(message);
      else { sel = null; dessiner(); }
    } else if (action === 'enreg' && sel) {
      if (sel.type === 'lever') {
        const message = actions.lever(sel.saisie);
        if (message) refus(message);
        else { retenirTuyau(sel.saisie); fenetre.close(); }
        return;
      }
      const saisie = sel.saisie;
      const message = sel.type === 'nouveau' ? actions.poser(accroche(sel.accroche), saisie) : actions.modifier(sel.nom, saisie);
      if (message) refus(message);
      else { retenirTuyau(saisie); sel = null; dessiner(); }
    }
  });

  // 0.523.0 (n° 190) : le même bouton « Photo » que la fiche du point ; la photo prend le nom de la chambre.
  fenetre.addEventListener('change', async (evenement) => {
    if (evenement.target.dataset?.champ !== 'photo-fiche') return;
    const fichiers = [...(evenement.target.files ?? [])];
    if (!fichiers.length) return;
    await actions.photo(fichiers);
    if (fenetre.isConnected) dessiner();
  });

  // Orientation : la boussole de la tablette (cap absolu seulement), et le cap du récepteur relu régulièrement.
  const recevoir = (evenement) => {
    let lu = null;
    if (typeof evenement.webkitCompassHeading === 'number') lu = evenement.webkitCompassHeading;
    else if (evenement.absolute || evenement.type === 'deviceorientationabsolute') lu = capDuHaut(evenement);
    if (lu != null) boussole = lu;
  };
  const nomEvenement = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
  let minuterie = null;
  if (d.tourne) {
    window.addEventListener(nomEvenement, recevoir);
    minuterie = setInterval(() => {
      const { cap } = capActuel();
      const ecart = Math.abs((((cap - (capDessine ?? 0)) % 360) + 540) % 360 - 180);
      if (ecart >= 2) dessinerSchema();
    }, 200);
  }
  fenetre.addEventListener('close', () => {
    window.removeEventListener(nomEvenement, recevoir);
    if (minuterie) clearInterval(minuterie);
    fenetre.remove();
  });
  document.body.append(fenetre);
  dessiner();
  fenetre.showModal();
  return { fermer: () => fenetre.close() };
}
