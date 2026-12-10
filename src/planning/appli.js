// Application Planning chantier (0.495.0, demande n° 152, Intermédiaire, les 4 applis) : page plein écran (comme Métré).
//  - À gauche : le Gantt (chapitres et tâches, une colonne par jour ou par semaine, week-ends et fériés grisés,
//    ligne d'aujourd'hui, barre fine = prévu, barre épaisse = recalculé d'après l'avancement, « +n j » de retard).
//  - À droite : la fiche de la tâche touchée (durée, après quelle tâche, avancement, vraies dates, cause du retard,
//    remarque) ; sans tâche touchée : les réglages du calendrier (samedi / dimanche, jours fériés, échelle).
//  - Importer : MS Project en XML, Excel en CSV.
// Calculs : topo/planning.js. Rangé dans le projet : projet.planning (part sur Drive avec le projet).
import { habillerPage } from '../navigation/cadre-page.js';
import { echapper } from '../outils/echapper.js';
import { bulle } from '../aide/bulles.js';
import { demanderChoix } from '../outils/choix.js';
import {
  calculerPlanning, finDuPlanning, suivantesDe, ajouterJours, jourSemaine, calendrier, aujourdhuiIso, estDateIso,
  lireMsProjectXml, lireCsvPlanning, importerTaches, CAUSES_RETARD,
} from '../topo/planning.js';
import { CANTONS_FERIES, ajouterFeries } from '../topo/jours-feries.js';

const COULEUR_APPLI = '#b45309';
const COULEURS_ETAT = { fait: '#16a34a', encours: '#2563eb', retard: '#dc2626', avenir: '#94a3b8' };
const NOMS_ETAT = { fait: 'Fait', encours: 'En cours', retard: 'En retard', avenir: 'À venir' };
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const H = 30; // hauteur d'une ligne (px)
const HAUT = 40; // hauteur de l'en-tête des dates
const LARGEUR_JOUR = { jour: 24, semaine: 7 };
const texteDate = (iso) => (estDateIso(iso) ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : '—');
const nbJours = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
const texteRetard = (n) => (n > 0 ? `+${n} j` : n < 0 ? `${n} j` : '');

/**
 * Ouvre la page. projet() ; modifie() ; nouvelId() ; lectureSeule() ; quandRetour() ; message(texte, durée, options) ;
 * aujourdhui() : date du jour 'AAAA-MM-JJ' (pour les essais).
 */
export function ouvrirPlanning({
  projet: leProjet, modifie, nouvelId, lectureSeule = () => false, quandRetour = null, message = () => {}, aujourdhui = () => aujourdhuiIso(),
}) {
  const page = document.createElement('dialog');
  page.className = 'page-planning';
  habillerPage(page, { couleur: COULEUR_APPLI, titre: 'Planning chantier' });
  document.body.append(page);
  page.showModal();

  const planning = () => {
    const p = (leProjet().planning ??= {});
    p.taches ??= [];
    p.reglages ??= { samedi: false, dimanche: false, feries: [] };
    p.reglages.feries ??= [];
    p.echelle ??= 'jour';
    return p;
  };
  const taches = () => planning().taches;
  const etat = { choisiId: null };
  const choisie = () => taches().find((t) => t.id === etat.choisiId) ?? null;
  const calcul = () => calculerPlanning(taches(), { aujourdhui: aujourdhui(), reglages: planning().reglages });

  function peutModifier() {
    if (!lectureSeule()) return true;
    message('Projet ouvert en lecture seule ici : rien n\'est modifié.', 4000);
    return false;
  }
  function enregistrerTout({ fiche = true } = {}) {
    modifie();
    majGantt();
    majResume();
    if (fiche) majFiche();
  }

  page.innerHTML = `
    <header class="entete-calage entete-planning">
      <button type="button" class="retour-reglages" data-action="retour" aria-label="Retour aux applications"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7" /></svg></button>
      <h2>Planning chantier ${bulle('planningChantier')}</h2>
      <button type="button" class="bouton" data-action="ajouter-tache">＋ Tâche</button>
      <button type="button" class="bouton-secondaire" data-action="ajouter-chapitre">＋ Chapitre</button>
      <button type="button" class="bouton-secondaire" data-action="importer">⇧ Importer</button>
      <button type="button" class="bouton-secondaire" data-action="reglages">⚙ Calendrier</button>
      <span class="resume-planning" data-zone="resume"></span>
      <input type="file" accept=".xml,.csv,.txt,.mpp,.xlsx,.xls,.pdf" data-champ="fichier" hidden>
    </header>
    <div class="travail-planning">
      <div class="gantt-planning" data-zone="gantt"></div>
      <aside class="fiche-metre fiche-planning carte-calage" data-zone="fiche"></aside>
    </div>`;

  // --- Gantt ---

  function bornes(r) {
    const T = aujourdhui();
    let debut = T;
    let fin = ajouterJours(T, 21);
    for (const x of r.values()) {
      for (const d of [x.ps, x.s]) if (d < debut) debut = d;
      for (const d of [x.pe, x.e]) if (d > fin) fin = d;
    }
    debut = ajouterJours(debut, -3);
    // Commencer un lundi : les semaines se lisent mieux.
    debut = ajouterJours(debut, -((jourSemaine(debut) + 6) % 7));
    return { debut, fin: ajouterJours(fin, 10) };
  }

  function majGantt() {
    const z = page.querySelector('[data-zone="gantt"]');
    const liste = taches();
    if (!liste.length) {
      z.innerHTML = '<p class="vide">Aucune tâche : « ＋ Tâche » ou « ⇧ Importer ».</p>';
      return;
    }
    const r = calcul();
    const { debut, fin } = bornes(r);
    const L = LARGEUR_JOUR[planning().echelle] ?? LARGEUR_JOUR.jour;
    const n = nbJours(debut, fin) + 1;
    const W = n * L;
    const hauteur = liste.length * H;
    const x = (iso) => nbJours(debut, iso) * L;
    const ouvre = calendrier(planning().reglages);
    const T = aujourdhui();
    // En-tête : mois en haut, jours (ou numéros de semaine) en bas.
    let tete = '';
    let fond = '';
    for (let i = 0; i < n; i++) {
      const d = ajouterJours(debut, i);
      const xi = i * L;
      if (d.slice(8, 10) === '01' || i === 0) tete += `<text x="${xi + 3}" y="14" class="mois-planning">${MOIS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}</text>`;
      if (planning().echelle === 'jour') {
        tete += `<text x="${xi + L / 2}" y="${HAUT - 6}" text-anchor="middle" class="${ouvre(d) ? '' : 'jour-ferme-planning'}">${Number(d.slice(8, 10))}</text>`;
      } else if (jourSemaine(d) === 1) {
        tete += `<line x1="${xi}" y1="20" x2="${xi}" y2="${HAUT}" class="trait-planning"/><text x="${xi + 3}" y="${HAUT - 6}" class="petit-planning">${texteDate(d).slice(0, 5)}</text>`;
      }
      if (!ouvre(d)) fond += `<rect x="${xi}" y="0" width="${L}" height="${hauteur}" class="ferme-planning"/>`;
      if (jourSemaine(d) === 1) fond += `<line x1="${xi}" y1="0" x2="${xi}" y2="${hauteur}" class="trait-planning"/>`;
    }
    const xT = x(T) + L / 2;
    let corps = '';
    let fleches = '';
    let noms = '';
    liste.forEach((t, i) => {
      const y = i * H;
      const res = r.get(t.id);
      const choisi = t.id === etat.choisiId;
      corps += `<rect x="0" y="${y}" width="${W}" height="${H}" class="ligne-planning${t.chapitre ? ' chapitre' : ''}${choisi ? ' choisie' : ''}" data-tache="${echapper(t.id)}"/>`;
      noms += `<div class="nom-planning${t.chapitre ? ' chapitre' : ''}${choisi ? ' choisie' : ''}" data-tache="${echapper(t.id)}" style="height:${H}px">${t.chapitre ? '' : `<i style="background:${COULEURS_ETAT[res?.etat] ?? '#94a3b8'}"></i>`}<span>${echapper(t.nom || (t.chapitre ? 'Chapitre' : 'Tâche'))}</span>${res && !t.chapitre ? `<small>${Math.round(res.pct)} %</small>` : ''}</div>`;
      if (!res) return;
      if (t.chapitre) {
        const x1 = x(res.s);
        const x2 = x(res.e) + L;
        corps += `<path d="M${x1} ${y + 10}h${x2 - x1}v9l-4 -4h${-(x2 - x1 - 8)}l-4 4z" class="barre-chapitre-planning" pointer-events="none"/>`;
        corps += `<text x="${x2 + 6}" y="${y + 19}" class="texte-barre-planning" pointer-events="none">${Math.round(res.pct)} %${res.retard > 0 ? ` · ${texteRetard(res.retard)}` : ''}</text>`;
        return;
      }
      const couleur = COULEURS_ETAT[res.etat];
      const px1 = x(res.ps);
      const px2 = x(res.pe) + L;
      corps += `<rect x="${px1}" y="${y + 4}" width="${px2 - px1}" height="5" rx="2" class="barre-prevue-planning" pointer-events="none"/>`;
      const sx1 = x(res.s);
      const sx2 = x(res.e) + L;
      corps += `<rect x="${sx1 + 1}" y="${y + 11}" width="${Math.max(2, sx2 - sx1 - 2)}" height="14" rx="3" fill="${couleur}" fill-opacity="0.35" stroke="${couleur}" pointer-events="none"/>`;
      if (res.pct > 0) corps += `<rect x="${sx1 + 1}" y="${y + 11}" width="${Math.max(2, (sx2 - sx1 - 2) * (res.pct / 100))}" height="14" rx="3" fill="${couleur}" pointer-events="none"/>`;
      if (res.retard > 0) corps += `<text x="${sx2 + 4}" y="${y + 22}" class="retard-planning" pointer-events="none">${texteRetard(res.retard)}${t.cause ? ` · ${echapper(t.cause)}` : ''}</text>`;
      // Lien « après » : de la fin de la tâche d'avant au début de celle-ci.
      const iAvant = t.apres != null ? liste.findIndex((a) => a.id === t.apres) : -1;
      const rAvant = iAvant >= 0 ? r.get(t.apres) : null;
      if (rAvant && !liste[iAvant].chapitre) {
        const ax = x(rAvant.e) + L;
        const ay = iAvant * H + 18;
        const by = y + 18;
        fleches += `<path d="M${ax} ${ay}h4V${by}H${sx1 + 1}" class="lien-planning" pointer-events="none"/>`;
      }
    });
    const ligneT = `<line x1="${xT}" y1="0" x2="${xT}" y2="${hauteur}" class="aujourdhui-planning" pointer-events="none"/>`;
    z.innerHTML = `<div class="grille-planning" style="grid-template-columns: var(--noms-planning, 200px) ${W}px">
      <div class="coin-planning" style="height:${HAUT}px">Tâches</div>
      <svg class="tete-planning" width="${W}" height="${HAUT}" viewBox="0 0 ${W} ${HAUT}">${tete}<line x1="${xT}" y1="${HAUT - 4}" x2="${xT}" y2="${HAUT}" class="aujourdhui-planning"/></svg>
      <div class="noms-planning">${noms}</div>
      <svg class="corps-planning" width="${W}" height="${hauteur}" viewBox="0 0 ${W} ${hauteur}">${fond}${corps}${fleches}${ligneT}</svg>
    </div>`;
    // Le jour vu à gauche reste le même d'une mise à jour à l'autre ; au départ : quelques jours avant aujourd'hui.
    etat.dateGauche ??= ajouterJours(T, planning().echelle === 'jour' ? -5 : -14);
    etat.debutGantt = debut;
    etat.largeurJour = L;
    z.scrollLeft = Math.max(0, x(etat.dateGauche));
  }

  function majResume() {
    const z = page.querySelector('[data-zone="resume"]');
    const f = finDuPlanning(calcul(), planning().reglages);
    z.innerHTML = f ? `Fin prévue ${texteDate(f.pe)} · fin recalculée <strong class="${f.ecart > 0 ? 'en-retard-planning' : ''}">${texteDate(f.e)}${f.ecart ? ` (${texteRetard(f.ecart)})` : ''}</strong>` : '';
  }

  // --- Fiche ---

  const ouvertes = new Set(['tache', 'avancement', 'retard', 'calendrier', 'feries']);
  const categorie = (cle, titre, contenu) => `<details class="categorie-metre" data-categorie="${cle}" ${ouvertes.has(cle) ? 'open' : ''}><summary>${titre}</summary><div class="corps-categorie-metre">${contenu}</div></details>`;
  const champ = (titre, html) => `<label class="champ-calage"><span>${titre}</span>${html}</label>`;
  const boutonsOrdre = (t) => `<div class="boutons-metre">
      <button type="button" class="bouton-secondaire petit" data-action="monter" aria-label="Monter">↑ Monter</button>
      <button type="button" class="bouton-secondaire petit" data-action="descendre" aria-label="Descendre">↓ Descendre</button>
      <button type="button" class="bouton-lien" data-action="supprimer">Supprimer ${t.chapitre ? 'ce chapitre' : 'cette tâche'}</button></div>`;

  function chapitreDe(t) {
    let c = null;
    for (const x of taches()) {
      if (x.id === t.id) return c;
      if (x.chapitre) c = x;
    }
    return c;
  }

  function majFiche() {
    const z = page.querySelector('[data-zone="fiche"]');
    const t = choisie();
    if (!t) return ficheReglages(z);
    const res = calcul().get(t.id);
    if (t.chapitre) {
      z.innerHTML = `<h3>Chapitre</h3>
        ${champ('Nom', `<input type="text" data-tache-champ="nom" value="${echapper(t.nom ?? '')}" maxlength="120">`)}
        ${res ? `<p class="resume-volume">Du ${texteDate(res.s)} au ${texteDate(res.e)} · ${Math.round(res.pct)} %${res.retard > 0 ? ` · <span class="en-retard-planning">${texteRetard(res.retard)}</span>` : ''}</p>` : '<p class="aide-calage">Aucune tâche dans ce chapitre.</p>'}
        ${boutonsOrdre(t)}`;
      return;
    }
    const c = chapitreDe(t);
    const autres = taches().filter((x) => !x.chapitre && x.id !== t.id);
    const pct = Math.round(Number(t.pct) || 0);
    z.innerHTML = `<h3><i class="pastille-metre" style="background:${COULEURS_ETAT[res?.etat] ?? '#94a3b8'}"></i>${echapper(t.nom || 'Tâche')}</h3>
      ${categorie('tache', 'Tâche', `
        ${champ('Nom', `<input type="text" data-tache-champ="nom" value="${echapper(t.nom ?? '')}" maxlength="120">`)}
        <p class="aide-calage">Chapitre : ${c ? echapper(c.nom || 'Chapitre') : '—'}</p>
        ${champ('Durée (jours ouvrés)', `<input type="number" min="1" max="999" step="1" data-tache-champ="duree" value="${Math.max(1, Math.round(Number(t.duree) || 1))}">`)}
        ${champ('Après la tâche', `<select data-tache-champ="apres"><option value="">— aucune —</option>${autres.map((a) => `<option value="${echapper(a.id)}" ${a.id === t.apres ? 'selected' : ''}>${echapper(a.nom || 'Tâche')}</option>`).join('')}</select>`)}
        ${champ(t.apres ? 'Pas avant le' : 'Début', `<input type="date" data-tache-champ="debut" value="${echapper(t.debut ?? '')}">`)}
        ${res ? `<p class="resume-volume">Prévu : ${texteDate(res.ps)} → ${texteDate(res.pe)}<br>Recalculé : ${texteDate(res.s)} → <strong class="${res.retard > 0 ? 'en-retard-planning' : ''}">${texteDate(res.e)}</strong> ${texteRetard(res.retard)} · ${NOMS_ETAT[res.etat]}</p>` : ''}`)}
      ${categorie('avancement', `Avancement (${pct} %)`, `
        <div class="boutons-metre pct-planning">${[0, 25, 50, 75, 100].map((v) => `<button type="button" class="${v === pct ? 'bouton' : 'bouton-secondaire'} petit" data-action="pct" data-pct="${v}">${v === 100 ? '✓ Fait' : `${v} %`}</button>`).join('')}
          <input type="number" min="0" max="100" step="5" data-tache-champ="pct" value="${pct}" aria-label="Avancement en %" class="hv-large"></div>
        ${champ('Commencé le', `<input type="date" data-tache-champ="reelDebut" value="${echapper(t.reelDebut ?? '')}">`)}
        ${champ('Fini le', `<input type="date" data-tache-champ="reelFin" value="${echapper(t.reelFin ?? '')}">`)}`)}
      ${res?.retard > 0 || t.cause ? categorie('retard', 'Retard', `
        ${champ('Cause', `<select data-tache-champ="cause"><option value="">—</option>${CAUSES_RETARD.map((k) => `<option ${k === t.cause ? 'selected' : ''}>${echapper(k)}</option>`).join('')}</select>`)}
        <label class="case-planning"><input type="checkbox" data-tache-champ="decalerSuivantes" ${t.decalerSuivantes !== false ? 'checked' : ''}> Décaler les tâches suivantes</label>`) : ''}
      ${categorie('remarque', 'Remarque', `<textarea data-tache-champ="remarque" rows="3">${echapper(t.remarque ?? '')}</textarea>`)}
      ${boutonsOrdre(t)}`;
  }

  function ficheReglages(z) {
    const p = planning();
    const g = p.reglages;
    const feries = [...g.feries].sort((a, b) => (a.date < b.date ? -1 : 1));
    z.innerHTML = `<h3>Calendrier du planning</h3>
      ${categorie('calendrier', 'Jours travaillés', `
        ${champ('Échelle', `<select data-reglage="echelle"><option value="jour" ${p.echelle === 'jour' ? 'selected' : ''}>Jours</option><option value="semaine" ${p.echelle === 'semaine' ? 'selected' : ''}>Semaines</option></select>`)}
        <label class="case-planning"><input type="checkbox" data-reglage="samedi" ${g.samedi ? 'checked' : ''}> Samedi travaillé</label>
        <label class="case-planning"><input type="checkbox" data-reglage="dimanche" ${g.dimanche ? 'checked' : ''}> Dimanche travaillé</label>`)}
      ${categorie('feries', `Jours fériés et vacances (${feries.length})`, `
        ${feries.length ? `<table class="mesures-metre"><tbody>${feries.map((f) => `<tr><td>${texteDate(f.date)}</td><td>${echapper(f.nom ?? '')}</td><td><button type="button" class="bouton-lien" data-action="retirer-ferie" data-date="${echapper(f.date)}" aria-label="Retirer ce jour">✕</button></td></tr>`).join('')}</tbody></table>` : '<p class="aide-calage">Aucun jour férié.</p>'}
        <div class="ajout-ferie-planning">
          <input type="date" data-ferie="du" aria-label="Du"><input type="date" data-ferie="au" aria-label="Au (facultatif)">
          <input type="text" data-ferie="nom" placeholder="Nom (ex. Noël)" maxlength="60" aria-label="Nom du jour">
          <button type="button" class="bouton-secondaire petit" data-action="ajouter-ferie">＋ Ajouter</button></div>
        <div class="feries-canton-planning">${Object.entries(CANTONS_FERIES).map(([cle, nom]) => `<button type="button" class="bouton-secondaire petit" data-action="feries-canton" data-canton="${cle}">＋ Fériés ${nom}</button>`).join('')}</div>`)}`;
  }

  // --- Actions ---

  function ajouter(chapitre) {
    if (!peutModifier()) return;
    const liste = taches();
    const t = choisie();
    // Une nouvelle tâche se met sous la tâche touchée et la suit ; sans tâche touchée : à la fin, après la dernière.
    const index = t ? liste.indexOf(t) + 1 : liste.length;
    const avant = [...liste.slice(0, index)].reverse().find((x) => !x.chapitre);
    const nouvelle = chapitre
      ? { id: nouvelId(), nom: `Chapitre ${liste.filter((x) => x.chapitre).length + 1}`, chapitre: true }
      : { id: nouvelId(), nom: `Tâche ${liste.filter((x) => !x.chapitre).length + 1}`, chapitre: false, duree: 1, apres: avant?.id ?? null, debut: avant ? '' : aujourdhui(), pct: 0 };
    liste.splice(index, 0, nouvelle);
    etat.choisiId = nouvelle.id;
    enregistrerTout();
    page.querySelector('[data-tache-champ="nom"]')?.select();
  }

  function deplacer(sens) {
    if (!peutModifier()) return;
    const liste = taches();
    const i = liste.findIndex((x) => x.id === etat.choisiId);
    const j = i + sens;
    if (i < 0 || j < 0 || j >= liste.length) return;
    [liste[i], liste[j]] = [liste[j], liste[i]];
    enregistrerTout();
  }

  async function supprimer() {
    const t = choisie();
    if (!t || !peutModifier()) return;
    const suivantes = taches().filter((x) => x.apres === t.id);
    const choix = await demanderChoix({
      titre: t.chapitre ? 'Supprimer ce chapitre ?' : 'Supprimer cette tâche ?',
      texte: t.chapitre ? 'Ses tâches restent dans le planning.' : `« ${t.nom || 'Tâche'} »${suivantes.length ? ` : ${suivantes.length} tâche(s) la suivaient, elles suivront la tâche d'avant.` : ''}`,
      boutons: [{ cle: 'oui', texte: 'Supprimer', principal: true, classe: 'bouton-danger' }, { cle: 'non', texte: 'Garder' }],
    });
    if (choix !== 'oui') return;
    for (const x of suivantes) x.apres = t.apres ?? null;
    const liste = taches();
    liste.splice(liste.indexOf(t), 1);
    etat.choisiId = null;
    enregistrerTout();
  }

  // Changement d'une tâche : si sa fin recule (retard) et que d'autres tâches la suivent, on demande chaque fois
  // s'il faut décaler les suivantes (décision du 09.12, n° 152).
  async function changerTache(t, changer) {
    if (!peutModifier()) return majFiche();
    const avant = calcul().get(t.id);
    changer();
    const apres = calcul().get(t.id);
    const suivantes = suivantesDe(taches(), t.id);
    if (avant && apres && apres.e > avant.e && apres.retard > 0 && suivantes.length) {
      enregistrerTout();
      const choix = await demanderChoix({
        titre: 'Décaler les tâches suivantes ?',
        texte: `« ${t.nom || 'Tâche'} » finit le ${texteDate(apres.e)} (${texteRetard(apres.retard)}).`,
        boutons: [
          { cle: 'oui', texte: `Décaler (${suivantes.length} tâche${suivantes.length > 1 ? 's' : ''})`, principal: true },
          { cle: 'non', texte: 'Garder leurs dates' },
        ],
      });
      if (choix === 'oui' || choix === 'non') t.decalerSuivantes = choix === 'oui';
    }
    enregistrerTout();
  }

  async function importer(fichier) {
    const nom = fichier.name.toLowerCase();
    if (nom.endsWith('.mpp')) return message('Fichier .mpp : dans MS Project, « Enregistrer sous » › XML, puis importer le .xml.', 7000);
    if (/\.xlsx?$/.test(nom)) return message('Fichier Excel : « Enregistrer sous » › CSV (point-virgule), puis importer le .csv.', 7000);
    if (nom.endsWith('.pdf')) return message('Un planning en PDF ne se lit pas encore : demandez le .xml (MS Project) ou un fichier Excel.', 7000);
    let texte;
    try {
      texte = await fichier.text();
    } catch {
      return message('Fichier illisible.', 5000);
    }
    const reglages = planning().reglages;
    const lues = /<Project[\s>]/.test(texte) ? lireMsProjectXml(texte, reglages) : lireCsvPlanning(texte, reglages);
    if (!lues.length) return message('Aucune tâche trouvée dans ce fichier (colonnes attendues : Nom, Début, Fin ou Durée).', 7000);
    let remplacer = true;
    if (taches().length) {
      const choix = await demanderChoix({
        titre: `${lues.length} ligne${lues.length > 1 ? 's' : ''} lue${lues.length > 1 ? 's' : ''}`,
        boutons: [{ cle: 'remplacer', texte: 'Remplacer le planning', principal: true }, { cle: 'ajouter', texte: 'Ajouter à la suite' }, { cle: 'non', texte: 'Ne rien importer' }],
      });
      if (choix !== 'remplacer' && choix !== 'ajouter') return;
      remplacer = choix === 'remplacer';
    }
    const nouvelles = importerTaches(lues, () => nouvelId());
    if (remplacer) planning().taches = nouvelles;
    else planning().taches.push(...nouvelles);
    etat.choisiId = null;
    enregistrerTout();
    message(`${nouvelles.filter((t) => !t.chapitre).length} tâche(s) importée(s).`, 3000, { ok: true });
  }

  page.addEventListener('click', (ev) => {
    const ligne = ev.target.closest('[data-tache]');
    if (ligne && page.querySelector('[data-zone="gantt"]').contains(ligne)) {
      etat.choisiId = ligne.dataset.tache === etat.choisiId ? null : ligne.dataset.tache;
      majGantt();
      majFiche();
      return;
    }
    const b = ev.target.closest('[data-action]');
    if (!b) return;
    const a = b.dataset.action;
    const t = choisie();
    if (a === 'retour') return fermer();
    if (a === 'ajouter-tache') return ajouter(false);
    if (a === 'ajouter-chapitre') return ajouter(true);
    if (a === 'importer') {
      if (!peutModifier()) return;
      return page.querySelector('[data-champ="fichier"]').click();
    }
    if (a === 'reglages') {
      etat.choisiId = null;
      majGantt();
      return majFiche();
    }
    if (a === 'monter') return deplacer(-1);
    if (a === 'descendre') return deplacer(1);
    if (a === 'supprimer') return supprimer();
    if (a === 'pct' && t) return changerTache(t, () => {
      t.pct = Number(b.dataset.pct);
      if (t.pct > 0 && !t.reelDebut) t.reelDebut = aujourdhui() < calcul().get(t.id).ps ? aujourdhui() : calcul().get(t.id).ps;
      if (t.pct >= 100 && !t.reelFin) t.reelFin = aujourdhui();
      if (t.pct < 100) delete t.reelFin;
      if (t.pct === 0) delete t.reelDebut;
    });
    if (a === 'retirer-ferie') {
      if (!peutModifier()) return;
      const g = planning().reglages;
      g.feries = g.feries.filter((f) => f.date !== b.dataset.date);
      return enregistrerTout();
    }
    if (a === 'feries-canton') {
      // 0.496.0 (n° 170) : les jours fériés du canton, de l'année du début du planning à l'année qui suit sa fin.
      if (!peutModifier()) return;
      const p = planning();
      let de = Number(aujourdhui().slice(0, 4));
      let fin = de;
      for (const r of calcul().values()) {
        for (const d of [r.ps, r.pe, r.s, r.e]) {
          if (!estDateIso(d)) continue;
          de = Math.min(de, Number(d.slice(0, 4)));
          fin = Math.max(fin, Number(d.slice(0, 4)));
        }
      }
      const n = ajouterFeries(p.reglages.feries, b.dataset.canton, de, fin + 1);
      message(n ? `${n} jour${n > 1 ? 's' : ''} férié${n > 1 ? 's' : ''} ajouté${n > 1 ? 's' : ''} (${CANTONS_FERIES[b.dataset.canton]}, ${de} à ${fin + 1})` : `Les jours fériés de ${CANTONS_FERIES[b.dataset.canton]} y sont déjà`, 4000);
      return n ? enregistrerTout() : undefined;
    }
    if (a === 'ajouter-ferie') {
      if (!peutModifier()) return;
      const du = page.querySelector('[data-ferie="du"]').value;
      const au = page.querySelector('[data-ferie="au"]').value || du;
      const nom = page.querySelector('[data-ferie="nom"]').value.trim();
      if (!estDateIso(du) || !estDateIso(au) || au < du) return message('Choisissez la date (et la date de fin pour des vacances).', 4000);
      if (nbJours(du, au) > 90) return message('90 jours au plus à la fois.', 4000);
      const g = planning().reglages;
      for (let d = du; d <= au; d = ajouterJours(d, 1)) if (!g.feries.some((f) => f.date === d)) g.feries.push({ date: d, nom });
      return enregistrerTout();
    }
  });

  page.querySelector('[data-zone="gantt"]').addEventListener('scroll', (ev) => {
    if (etat.debutGantt) etat.dateGauche = ajouterJours(etat.debutGantt, Math.round(ev.target.scrollLeft / etat.largeurJour));
  });

  page.addEventListener('change', (ev) => {
    const el = ev.target;
    if (el.dataset.champ === 'fichier') {
      const fichier = el.files?.[0];
      el.value = '';
      if (fichier) importer(fichier);
      return;
    }
    if (el.dataset.reglage) {
      if (!peutModifier()) return majFiche();
      const p = planning();
      if (el.dataset.reglage === 'echelle') {
        p.echelle = el.value;
        etat.dateGauche = null;
      }
      else p.reglages[el.dataset.reglage] = el.checked;
      return enregistrerTout();
    }
    const cle = el.dataset.tacheChamp;
    const t = choisie();
    if (!cle || !t) return;
    if (cle === 'nom' || cle === 'remarque') {
      if (!peutModifier()) return majFiche();
      t[cle] = el.value.trim();
      return enregistrerTout({ fiche: cle === 'nom' });
    }
    if (cle === 'cause') {
      if (!peutModifier()) return majFiche();
      if (el.value) t.cause = el.value;
      else delete t.cause;
      return enregistrerTout();
    }
    if (cle === 'decalerSuivantes') {
      if (!peutModifier()) return majFiche();
      t.decalerSuivantes = el.checked;
      return enregistrerTout();
    }
    changerTache(t, () => {
      if (cle === 'duree') t.duree = Math.max(1, Math.min(999, Math.round(Number(el.value) || 1)));
      else if (cle === 'pct') t.pct = Math.max(0, Math.min(100, Math.round(Number(el.value) || 0)));
      else if (cle === 'apres') t.apres = el.value || null;
      else if (estDateIso(el.value)) t[cle] = el.value;
      else delete t[cle];
    });
  });

  page.addEventListener('cancel', (ev) => {
    ev.preventDefault();
    fermer();
  });

  function fermer() {
    page.close();
    page.remove();
    quandRetour?.();
  }

  majGantt();
  majResume();
  majFiche();
  return { fermer };
}
