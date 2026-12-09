// Application Métré (0.376.0, demande du 30.11, Intermédiaire) : page plein écran (comme Plateformes).
//  - Tableau simple des postes (références, désignation, unité, prévu, métré, écart, validé) ; recherche.
//  - Toucher une ligne = sa fiche à droite, rangée par catégories (Poste, Mesures, Totaux, Affichage, Validation, Note).
//  - Mesures : tapées (quantité) ou dessinées sur le plan sous le tableau (longueur, surface ou nombre selon l'unité),
//    accrochées aux points levés et aux sommets des plans ; plusieurs mesures et plusieurs dates par poste.
// Calculs : topo/metre.js. Rangé dans le projet : projet.postesMetre (par affaire, pastilles).
import { epaisseurDxf } from '../reglages/reglages.js';
import { habillerPage } from '../navigation/cadre-page.js';
import { echapper } from '../outils/echapper.js';
import { bulle } from '../aide/bulles.js';
import { dessinerPlansDxf } from '../plan/dxf-canvas.js';
import { cadrerSurPoints, versEcran, versTerrain, deplacer, zoomer } from '../plan/vue.js';
import { sourcesDesPlans } from '../topo/accroche.js';
import { segmentLePlusProche } from '../topo/plan-chantier.js';
import { creerBarreDessin } from '../plan/barre-dessin.js';
import { dessinerFondSwisstopo, PALEUR_ORTHO } from '../plans-chantier/tuiles.js';
import { htmlPastilles, htmlMenuFond, cocherCasesPartielles } from '../plans-chantier/pastilles.js';
import { plansMontresPage, htmlMenuPlanPage, htmlBoutonSeul, changerMenuPlan, glisserTransMenu, creerGelCalques, suivreTypesOuverts, couleurDuClic } from '../plan/menu-plan-page.js';
import { creerOutilsConstruction } from '../plan/outils-construction.js';
import { creerSurvolCalques, htmlBoutonSurvol, survolSourisActif } from '../plan/survol-calques.js';
import {
  UNITES_METRE, texteUnite, sorteDessinee, nouveauPoste, nouvelleMesure, texteReferences, quantiteMesure, totalPoste,
  ecartPoste, trierPostes, csvMetre, couleurLibre, totalValide, situationsCumulees, validationsPoste, traceDepuisMesureRapide, milieuxMesure, poigneeMesureSous,
} from '../topo/metre.js';
import { demanderChoix } from '../outils/choix.js';

const COULEUR_APPLI = '#0e7490';
const f3 = (v) => (v == null || !Number.isFinite(v) ? '' : (Math.abs(v) < 0.0005 ? 0 : v).toFixed(3));
const nombre = (t) => {
  const v = Number(String(t ?? '').replace(',', '.').trim());
  return String(t ?? '').trim() !== '' && Number.isFinite(v) ? v : null;
};
const aujourdhui = () => new Date().toISOString().slice(0, 10);
// 0.377.0 : tailles du tableau et de la fiche choisies en glissant les séparateurs (réglage de l'appareil).
const CLE_TAILLES = 'topo-metre-tailles';
const lireTailles = () => {
  try {
    return JSON.parse(localStorage.getItem(CLE_TAILLES) ?? '{}') ?? {};
  } catch {
    return {};
  }
};
const NOMS_SORTES = { tapee: 'tapée', longueur: 'longueur dessinée', surface: 'surface dessinée', nombre: 'nombre (points)' };

/**
 * Ouvre la page. projet() ; modifie() ; plans() : plans du projet ; points() : points { nom, est, nord, altitude } ;
 * dansAffaire(poste) : vrai si le poste est de l'affaire choisie ; nouvelId() ; lectureSeule() ; quandRetour() ;
 * message(texte, durée, options) ; enregistrer(blob, nom) ; nomFichier(contenu) : nom sans extension.
 */
export function ouvrirMetre({
  projet: leProjet, modifie, plans = () => [], points = () => [], dansAffaire = () => true, nouvelId,
  lectureSeule = () => false, quandRetour = null, message = () => {}, enregistrer = null, nomFichier = (c) => c, ouvrirExporter = null,
}) {
  const page = document.createElement('dialog');
  page.className = 'page-metre';
  // 0.377.0 : lignes de construction (comme Plans de chantier), outils dans la bande du bas à côté du bouton Métré.
  const constructions = creerOutilsConstruction({
    lignes: () => (leProjet().constructionsMetre ??= []),
    nouvelId: () => nouvelId(),
    enregistrer: () => {
      modifie();
      dessinerPlan();
    },
    message: (t, d) => message(t, d),
    peutModifier: () => peutModifier(),
    orthoHote: () => barre.orthoActif(),
  });
  // 0.482.0 (n° 153) : accroches et Ortho de la bande du bas, les mêmes que Plans de chantier (plan/barre-dessin.js).
  const barre = creerBarreDessin({
    message: (t, d) => message(t, d),
    apres: () => { page.majBandePage?.(); dessinerPlan(); },
    extra: () => htmlBoutonSurvol(survolSourisActif('metre')),
  });
  habillerPage(page, { couleur: COULEUR_APPLI, titre: 'Métré', contenuBande: () => barre.html() + constructions.htmlBoutons() });
  document.body.append(page);
  page.showModal();

  const tous = () => (leProjet().postesMetre ??= []);
  // 0.377.0 : pastilles Fond / Plan / Points comme les autres applis (rangé dans le projet, part sur Drive avec lui).
  const fondM = () => (leProjet().fondMetre ??= { plansCaches: [], ortho: false, carte: false, cadastre: false, paleur: PALEUR_ORTHO, points: true, noms: false, autres: true });
  // 0.453.0 (n° 124) : réglages des plans propres à Métré (couleur, Trans., calques), « Seul » cache plans et points.
  const plansMontres = () => (etat.seul ? [] : plansMontresPage(plans(), fondM()));
  const postes = () => trierPostes(tous().filter((p) => dansAffaire(p)));
  const etat = { choisiId: null, recherche: '', dessin: null, vue: null, glisse: null, curseur: null, seul: false, planDeplie: null, typesOuverts: null };
  const choisi = () => tous().find((p) => p.id === etat.choisiId) ?? null;

  function peutModifier() {
    if (!lectureSeule()) return true;
    message('Projet ouvert en lecture seule ici : rien n\'est modifié.', 4000);
    return false;
  }
  function enregistrerTout({ fiche = true } = {}) {
    modifie();
    majTableau();
    if (fiche) majFiche();
    dessinerPlan();
  }

  // --- Page ---

  page.innerHTML = `
    <header class="entete-calage entete-metre">
      <button type="button" class="retour-reglages" data-action="retour" aria-label="Retour aux applications"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7" /></svg></button>
      <h2>Métré ${bulle('metre')}</h2>
      <button type="button" class="bouton" data-action="ajouter">＋ Poste</button>
      <input type="search" class="recherche-metre" data-champ="recherche" placeholder="Chercher (réf., désignation)" aria-label="Chercher un poste">
      <button type="button" class="bouton-secondaire" data-action="csv">⇩ CSV</button>
    </header>
    <div class="travail-metre" data-zone="travail">
      <div class="gauche-metre">
        <div class="tableau-metre" data-zone="tableau"></div>
        <div class="separateur-metre separateur-h" data-separateur="tableau" role="separator" aria-orientation="horizontal" title="Glisser : hauteur du tableau"></div>
        <div class="plan-metre">
          <canvas class="photo-metre" data-canvas="photo"></canvas><canvas class="fond-metre" data-canvas="fond"></canvas><canvas class="dessus-metre" data-canvas="dessus"></canvas>
          <div class="plan-calques pastilles-chantier" data-zone="pastilles"></div>
          <div class="barre-calques-chantier" data-zone="barre-calques" hidden></div>
          <div class="consigne-metre" data-zone="consigne"></div>
          <div class="boutons-plan-metre"><button type="button" class="bouton-secondaire petit" data-action="zoom-plus" aria-label="Zoomer">＋</button><button type="button" class="bouton-secondaire petit" data-action="zoom-moins" aria-label="Dézoomer">−</button><button type="button" class="bouton-secondaire petit" data-action="tout-voir" title="Tout voir">⛶</button></div>
        </div>
      </div>
      <div class="separateur-metre separateur-v" data-separateur="fiche" role="separator" aria-orientation="vertical" title="Glisser : largeur de la fiche"></div>
      <aside class="fiche-metre carte-calage" data-zone="fiche"></aside>
    </div>`;
  const zonePlan = page.querySelector('.plan-metre');
  const fond = page.querySelector('[data-canvas="fond"]');
  const photo = page.querySelector('[data-canvas="photo"]');
  const travail = page.querySelector('[data-zone="travail"]');

  // --- Séparateurs à glisser (0.377.0) : largeur de la fiche (px) et hauteur du tableau (% de la colonne) ---
  function poserTailles() {
    const t = lireTailles();
    if (Number(t.fiche) > 0) travail.style.setProperty('--largeur-fiche-metre', `${t.fiche}px`);
    if (Number(t.tableau) > 0) travail.style.setProperty('--part-tableau-metre', `${t.tableau}%`);
  }
  poserTailles();
  page.querySelectorAll('[data-separateur]').forEach((sep) => {
    sep.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      sep.setPointerCapture(ev.pointerId);
      const sorte = sep.dataset.separateur;
      const bouger = (e) => {
        const t = lireTailles();
        if (sorte === 'fiche') {
          const r = travail.getBoundingClientRect();
          t.fiche = Math.round(Math.min(r.width - 320, Math.max(260, r.right - e.clientX)));
        } else {
          const r = page.querySelector('.gauche-metre').getBoundingClientRect();
          t.tableau = Math.round(Math.min(85, Math.max(12, ((e.clientY - r.top) / r.height) * 100)));
        }
        try {
          localStorage.setItem(CLE_TAILLES, JSON.stringify(t));
        } catch {
          // stockage refusé : la taille reste seulement pour cette fois
        }
        poserTailles();
      };
      const finir = () => {
        sep.removeEventListener('pointermove', bouger);
        sep.removeEventListener('pointerup', finir);
        sep.removeEventListener('pointercancel', finir);
        dessinerPlan();
      };
      sep.addEventListener('pointermove', bouger);
      sep.addEventListener('pointerup', finir);
      sep.addEventListener('pointercancel', finir);
    });
  });
  const dessus = page.querySelector('[data-canvas="dessus"]');

  // --- Tableau ---

  function majTableau() {
    const z = page.querySelector('[data-zone="tableau"]');
    const mot = etat.recherche.trim().toLowerCase();
    const liste = postes().filter((p) => !mot || `${texteReferences(p)} ${p.designation}`.toLowerCase().includes(mot));
    if (!liste.length) {
      z.innerHTML = `<p class="vide">${tous().length ? 'Aucun poste ne correspond.' : 'Aucun poste : « ＋ Poste ».'}</p>`;
      return;
    }
    z.innerHTML = `<table class="table-metre"><thead><tr><th>Réf.</th><th>Désignation</th><th>Unité</th><th class="nb">Prévu</th><th class="nb">Métré</th><th class="nb">Écart</th><th class="nb" title="Quantité validée par le client (toutes les situations)">Validé</th></tr></thead><tbody>
      ${liste.map((p) => {
        const e = ecartPoste(p);
        const classe = !e ? '' : Math.abs(e.pourcent ?? 0) <= 5 ? 'ecart-ok' : e.valeur > 0 ? 'ecart-plus' : 'ecart-moins';
        return `<tr data-poste="${echapper(p.id)}" class="${p.id === etat.choisiId ? 'choisi' : ''}">
          <td><i class="pastille-metre" style="background:${echapper(p.couleur ?? '#dc2626')}"></i>${echapper(texteReferences(p) || '—')}</td>
          <td>${echapper(p.designation || 'Sans désignation')}</td><td>${echapper(texteUnite(p.unite))}</td>
          <td class="nb">${f3(p.prevu)}</td><td class="nb">${f3(totalPoste(p))}</td>
          <td class="nb ${classe}">${e ? `${e.valeur > 0 ? '+' : ''}${f3(e.valeur)}${e.pourcent != null ? ` (${e.pourcent.toFixed(1)} %)` : ''}` : ''}</td>
          <td class="nb">${validationsPoste(p).length ? f3(totalValide(p)) : ''}</td></tr>`;
      }).join('')}</tbody></table>`;
  }

  // --- Fiche du poste choisi, rangée par catégories ---

  const ouvertes = new Set(['poste', 'mesures', 'totaux']);
  function categorie(cle, titre, contenu) {
    return `<details class="categorie-metre" data-categorie="${cle}" ${ouvertes.has(cle) ? 'open' : ''}><summary>${titre}</summary><div class="corps-categorie-metre">${contenu}</div></details>`;
  }

  function majFiche() {
    const z = page.querySelector('[data-zone="fiche"]');
    const p = choisi();
    if (!p) {
      z.innerHTML = '<p class="aide-calage">Touchez un poste du tableau pour voir sa fiche.</p>';
      return;
    }
    const sorte = sorteDessinee(p.unite);
    const e = ecartPoste(p);
    const champ = (titre, html) => `<label class="champ-calage"><span>${titre}</span>${html}</label>`;
    const valide = totalValide(p);
    const total = totalPoste(p);
    z.innerHTML = `<h3><input type="color" class="couleur-poste-metre" data-poste-champ="couleur" value="${echapper(p.couleur ?? '#dc2626')}" title="Couleur du poste sur le plan" aria-label="Couleur du poste">${echapper(texteReferences(p) || 'Poste')} ${echapper(p.designation)}</h3>
      ${categorie('poste', 'Poste', `
        <div class="refs-metre">${[0, 1, 2].map((i) => `<input type="text" data-poste-champ="ref" data-i="${i}" value="${echapper(p.refs?.[i] ?? '')}" placeholder="Réf. ${i + 1}" aria-label="Référence ${i + 1}" maxlength="20">`).join('')}</div>
        ${champ('Désignation', `<input type="text" data-poste-champ="designation" value="${echapper(p.designation)}" maxlength="120">`)}
        ${champ('Description', `<textarea data-poste-champ="description" rows="3">${echapper(p.description)}</textarea>`)}
        ${champ('Unité', `<select data-poste-champ="unite">${UNITES_METRE.map(([c, t]) => `<option value="${c}" ${c === p.unite ? 'selected' : ''}>${echapper(t)}</option>`).join('')}</select>`)}
        ${champ(`Quantité prévue (${echapper(texteUnite(p.unite))})`, `<input type="text" inputmode="decimal" data-poste-champ="prevu" value="${f3(p.prevu)}">`)}`)}
      ${categorie('mesures', `Mesures (${p.mesures.length})`, `
        ${p.mesures.length ? `<table class="mesures-metre"><thead><tr><th>Date</th><th>Mesure</th><th class="nb">Quantité</th><th>Note</th><th></th></tr></thead><tbody>
          ${p.mesures.map((m) => `<tr data-mesure="${echapper(m.id)}">
            <td><input type="date" data-mesure-champ="date" value="${echapper(m.date ?? '')}" aria-label="Date"></td>
            <td>${NOMS_SORTES[m.sorte] ?? m.sorte}</td>
            <td class="nb">${m.sorte === 'tapee' ? `<input type="text" inputmode="decimal" class="hv-large" data-mesure-champ="quantite" value="${f3(m.quantite)}" aria-label="Quantité">` : f3(quantiteMesure(m))}</td>
            <td><input type="text" data-mesure-champ="note" value="${echapper(m.note ?? '')}" maxlength="120" aria-label="Note"></td>
            <td><button type="button" class="bouton-lien" data-action="retirer-mesure" data-id="${echapper(m.id)}" aria-label="Retirer la mesure">✕</button></td></tr>`).join('')}</tbody></table>` : '<p class="aide-calage">Aucune mesure.</p>'}
        <div class="boutons-metre"><button type="button" class="bouton-secondaire" data-action="mesure-tapee">＋ Quantité tapée</button>
          ${sorte ? `<button type="button" class="bouton" data-action="dessiner">✎ Dessiner sur le plan (${NOMS_SORTES[sorte]})</button>
          <button type="button" class="bouton-secondaire" data-action="depuis-mesure-rapide">＋ Depuis une Mesure rapide</button>` : '<span class="aide-calage">Unité sans dessin : quantité tapée.</span>'}</div>`)}
      ${categorie('totaux', 'Totaux', `<p class="resume-volume"><span class="chiffre">Métré ${f3(totalPoste(p))} ${echapper(texteUnite(p.unite))}</span>
        ${Number.isFinite(p.prevu) ? `<br>Prévu ${f3(p.prevu)} · écart ${e.valeur > 0 ? '+' : ''}${f3(e.valeur)}${e.pourcent != null ? ` (${e.pourcent.toFixed(1)} %)` : ''}` : '<br><span class="aide-calage">Pas de quantité prévue.</span>'}</p>`)}
      ${categorie('affichage', 'Affichage sur le plan', `${champ('Épaisseur du trait (px)', `<input type="number" min="1" max="12" step="1" data-poste-champ="epaisseur" value="${Number(p.epaisseur) || 3}">`)}`)}
      ${categorie('validation', `Validation du client (${situationsCumulees(p).length})`, `
        ${situationsCumulees(p).length ? `<table class="mesures-metre"><thead><tr><th>Situation au</th><th class="nb">Validé</th><th class="nb">Cumul</th><th>Note</th><th></th></tr></thead><tbody>
          ${situationsCumulees(p).map((v) => `<tr data-validation="${echapper(v.id)}">
            <td><input type="date" data-validation-champ="date" value="${echapper(v.date ?? '')}" aria-label="Date de la situation"></td>
            <td class="nb"><input type="text" inputmode="decimal" class="hv-large" data-validation-champ="quantite" value="${f3(v.quantite)}" aria-label="Quantité validée"></td>
            <td class="nb">${f3(v.cumul)}</td>
            <td><input type="text" data-validation-champ="note" value="${echapper(v.note ?? '')}" maxlength="120" aria-label="Note"></td>
            <td><button type="button" class="bouton-lien" data-action="retirer-validation" data-id="${echapper(v.id)}" aria-label="Retirer la situation">✕</button></td></tr>`).join('')}</tbody></table>` : '<p class="aide-calage">Rien de validé.</p>'}
        <p class="resume-volume">Validé ${f3(valide)} / métré ${f3(total)} ${echapper(texteUnite(p.unite))}${total ? ` (${((valide / total) * 100).toFixed(0)} %)` : ''} · reste ${f3(total - valide)}</p>
        <div class="boutons-metre"><button type="button" class="bouton-secondaire" data-action="ajouter-validation">＋ Situation validée</button></div>`)}
      ${categorie('note', 'Note', `<textarea data-poste-champ="note" rows="4">${echapper(p.note ?? '')}</textarea>`)}
      <div class="boutons-metre"><button type="button" class="bouton-lien" data-action="supprimer-poste">Supprimer ce poste</button></div>`;
  }

  // --- Plan : plans du projet, points levés, mesures dessinées ---

  function taille() {
    const r = zonePlan.getBoundingClientRect();
    return { largeur: Math.max(1, Math.round(r.width)), hauteur: Math.max(1, Math.round(r.height)) };
  }
  function toutVoir() {
    const { largeur, hauteur } = taille();
    const pts = [...points().map((p) => ({ est: p.est, nord: p.nord })), ...tous().flatMap((p) => p.mesures.flatMap((m) => (m.points ?? []).map(([est, nord]) => ({ est, nord }))))];
    // Sans point ni mesure : les plans du projet (leurs bornes en MN95).
    if (!pts.length) for (const pl of plans()) if (pl.visible !== false && pl.bornes) pts.push({ est: pl.bornes.estMin, nord: pl.bornes.nordMin }, { est: pl.bornes.estMax, nord: pl.bornes.nordMax });
    etat.vue = pts.length ? { ...cadrerSurPoints(pts, largeur, hauteur, 30), rotation: 0 } : { echelle: 1, estCentre: 2500000, nordCentre: 1118000, largeur, hauteur, rotation: 0 };
    dessinerPlan();
  }

  function dessinerPlan() {
    if (!etat.vue) return;
    const { largeur, hauteur } = taille();
    etat.vue = { ...etat.vue, largeur, hauteur };
    const densite = Math.min(window.devicePixelRatio || 1, 2);
    dessinerPhoto(densite);
    dessinerPlansDxf(fond, plansMontres(), etat.vue, densite, { epaisseur: epaisseurDxf() }); // 0.424.0 (n° 89)
    dessus.width = Math.round(largeur * densite);
    dessus.height = Math.round(hauteur * densite);
    const ctx = dessus.getContext('2d');
    ctx.setTransform(densite, 0, 0, densite, 0, 0);
    const ecran = (est, nord) => versEcran(est, nord, etat.vue);
    // Points levés (petits ronds gris), et leurs noms si demandé (pastille Points)
    const f = fondM();
    ctx.fillStyle = '#475569';
    ctx.font = '10px sans-serif';
    for (const p of f.points === false || etat.seul ? [] : points()) {
      const q = ecran(p.est, p.nord);
      if (q.x < -5 || q.y < -5 || q.x > largeur + 5 || q.y > hauteur + 5) continue;
      ctx.beginPath();
      ctx.arc(q.x, q.y, 2.5, 0, 2 * Math.PI);
      ctx.fill();
      if (f.noms && p.nom) ctx.fillText(p.nom, q.x + 4, q.y - 4);
    }
    constructions.dessiner(ctx, ecran);
    gel.dessiner(ctx, (pt) => ecran(pt.est, pt.nord), etat.vue.echelle);
    survolCalques.dessiner(ctx, (pt) => ecran(pt.est, pt.nord), etat.vue.echelle);
    // Mesures dessinées : 0.377.0 : le poste choisi en gras, les autres atténués (ou cachés : pastille Points).
    const choisiId = etat.choisiId;
    for (const p of postes()) {
      const estChoisi = p.id === choisiId;
      if (!estChoisi && choisiId && f.autres === false) continue;
      const ep = Number(p.epaisseur) || 3;
      for (const m of p.mesures) {
        if (m.sorte === 'tapee' || !(m.points ?? []).length) continue;
        tracerMesure(ctx, m.sorte, m.points, p.couleur ?? '#dc2626', estChoisi ? ep + 2 : ep, !choisiId ? 0.85 : estChoisi ? 1 : 0.28);
      }
    }
    // Mesure en cours
    const d = etat.dessin;
    if (d) {
      const p = choisi();
      const pts = etat.curseur ? [...d.points, [etat.curseur.est, etat.curseur.nord]] : d.points;
      tracerMesure(ctx, d.sorte, pts, p?.couleur ?? '#dc2626', Number(p?.epaisseur) || 3, 1, true);
    }
    dessinerPoignees(ctx, ecran);
    if (etat.marque && (etat.dessin || constructions.actif() || etat.poignee)) barre.dessinerMarque(ctx, ecran(etat.marque.est, etat.marque.nord));
    majConsigne();
  }

  // 0.483.0 (n° 153) : poignées des mesures du poste choisi, comme Plans de chantier : carré blanc = glisser le sommet,
  // « + » au milieu d'un côté = y ajouter un sommet (en le glissant).
  const poigneesPermises = () => !etat.dessin && !constructions.actif() && !gel.actif() && !barre.attendRepere() && !lectureSeule();
  const mesuresDessinees = () => (choisi()?.mesures ?? []).filter((m) => m.sorte !== 'tapee' && (m.points ?? []).length);
  function dessinerPoignees(ctx, ecran) {
    if (!poigneesPermises()) return;
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#ea580c';
    ctx.fillStyle = '#ffffff';
    for (const m of mesuresDessinees()) {
      for (const c of milieuxMesure(m)) {
        const a = ecran(...m.points[c.index]);
        const b = ecran(...m.points[(c.index + 1) % m.points.length]);
        if (Math.hypot(b.x - a.x, b.y - a.y) < 36) continue;
        const q = ecran(...c.milieu);
        ctx.beginPath();
        ctx.arc(q.x, q.y, 5, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(q.x - 2.8, q.y);
        ctx.lineTo(q.x + 2.8, q.y);
        ctx.moveTo(q.x, q.y - 2.8);
        ctx.lineTo(q.x, q.y + 2.8);
        ctx.stroke();
      }
      for (const p of m.points) {
        const q = ecran(...p);
        ctx.fillRect(q.x - 4, q.y - 4, 8, 8);
        ctx.strokeRect(q.x - 4, q.y - 4, 8, 8);
      }
    }
    ctx.restore();
  }
  /** Poignée sous le doigt (x, y écran) : { mesure, index, plus } ou null. */
  function poigneeSous(x, y) {
    if (!poigneesPermises() || !etat.vue) return null;
    const pos = versTerrain(x, y, etat.vue);
    const liste = mesuresDessinees();
    const h = poigneeMesureSous(liste, [pos.est, pos.nord], 8 / etat.vue.echelle);
    if (!h) return null;
    // Un « + » trop petit à l'écran n'est pas dessiné : pas touchable non plus.
    const m = liste.find((x2) => x2.id === h.id);
    if (h.plus) {
      const a = versEcran(...m.points[h.index], etat.vue);
      const b = versEcran(...m.points[(h.index + 1) % m.points.length], etat.vue);
      if (Math.hypot(b.x - a.x, b.y - a.y) < 36) return null;
    }
    return { mesure: m, index: h.index, plus: h.plus };
  }

  /** Fond swisstopo (photo pâlie, carte, cadastre), redessiné quand une tuile arrive. */
  let imagePhoto = 0;
  function dessinerPhoto(densite) {
    const { largeur, hauteur } = taille();
    photo.width = Math.round(largeur * densite);
    photo.height = Math.round(hauteur * densite);
    const ctx = photo.getContext('2d');
    ctx.setTransform(densite, 0, 0, densite, 0, 0);
    const f = fondM();
    if (!f.ortho && !f.carte && !f.cadastre) return;
    dessinerFondSwisstopo(ctx, etat.vue, f, densite, () => {
      cancelAnimationFrame(imagePhoto);
      imagePhoto = requestAnimationFrame(() => etat.vue && page.isConnected && dessinerPhoto(densite));
    });
  }

  // --- Pastilles Fond / Plan / Points (0.377.0) ---
  let pastilleOuverte = null;
  function majPastilles() {
    const z = page.querySelector('[data-zone="pastilles"]');
    const f = fondM();
    const tousPlans = plans().filter((p) => p.visible !== false);
    const caches = new Set(f.plansCaches ?? []);
    const caseP = (attr, v, texte, coche) => `<label class="case ligne-menu-plan"><input type="checkbox" ${attr}="${echapper(v)}" ${coche ? 'checked' : ''}> ${texte}</label>`;
    const menus = {
      fond: htmlMenuFond({ ortho: f.ortho, carte: f.carte, cadastre: f.cadastre, surfaces: true }, { paleur: f.paleur, paleurCarte: f.paleurCarte }).replace(/<label[^>]*>\s*<input[^>]*data-pastille-fond="surfaces"[\s\S]*?<\/label>/, ''),
      plan: htmlMenuPlanPage({ plans: plans(), fond: f, projet: leProjet(), etat }), // 0.453.0 (n° 124) : le menu de Lever
      points: `${caseP('data-pastille-points', 'points', 'Points levés', f.points !== false)}${caseP('data-pastille-points', 'noms', 'Noms des points', Boolean(f.noms))}${caseP('data-pastille-points', 'autres', 'Mesures des autres postes', f.autres !== false)}`,
    };
    const pales = { fond: !f.ortho && !f.carte && !f.cadastre, plan: tousPlans.length > 0 && tousPlans.every((p) => caches.has(p.id)), points: f.points === false };
    z.innerHTML = htmlPastilles({ ouvert: pastilleOuverte, pales, menus, extra: htmlBoutonSeul(etat.seul) });
    cocherCasesPartielles(z);
  }
  // 0.453.0 (n° 124) : Geler / Isoler / Tout réafficher, comme Lever
  const gel = creerGelCalques({
    page, fond: fondM, plansMontres, modifie: () => modifie(), message: (t, d) => message(t, d),
    apres: () => { pastilleOuverte = null; majPastilles(); dessinerPlan(); }, dessus: () => dessinerPlan(),
  });
  // 0.479.0 (n° 149) : survol à la souris des traits des plans (bulle, clic = Calque touché), bouton « Survol » de la bande.
  const survolCalques = creerSurvolCalques({
    appli: 'metre', page, plansMontres: () => (etat.seul ? [] : plansMontres()), redessiner: () => dessinerPlan(),
    ouvrir: (trouve) => gel.ouvrirTouche(trouve),
    permis: () => !etat.dessin && !constructions.actif() && !gel.actif() && !etat.glisse?.bouge,
  });
  // 0.476.0 (n° 124) : pastille de couleur d'un plan, comme Lever.
  page.addEventListener('click', (ev) => {
    const c = couleurDuClic(ev.target);
    if (!c) return;
    ev.stopImmediatePropagation();
    if (changerMenuPlan(c, fondM(), plans())) {
      modifie();
      majPastilles();
      dessinerPlan();
    }
  }, true);
  suivreTypesOuverts(page, etat);

  function tracerMesure(ctx, sorte, pts, couleur, epaisseur, alpha, enCours = false) {
    const ecran = pts.map(([e, n]) => versEcran(e, n, etat.vue));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = couleur;
    ctx.fillStyle = couleur;
    ctx.lineWidth = epaisseur;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (enCours) ctx.setLineDash([8, 5]);
    if (sorte === 'nombre') {
      for (const q of ecran) {
        ctx.beginPath();
        ctx.arc(q.x, q.y, 4 + epaisseur, 0, 2 * Math.PI);
        ctx.stroke();
      }
    } else if (ecran.length) {
      ctx.beginPath();
      ecran.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
      if (sorte === 'surface' && ecran.length >= 3) {
        ctx.closePath();
        ctx.globalAlpha = alpha * 0.18;
        ctx.fill();
        ctx.globalAlpha = alpha;
      }
      ctx.stroke();
      for (const q of ecran) {
        ctx.beginPath();
        ctx.arc(q.x, q.y, 3, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function majConsigne() {
    const z = page.querySelector('[data-zone="consigne"]');
    const d = etat.dessin;
    const texteConstruction = constructions.consigne();
    if (texteConstruction) {
      z.hidden = false;
      z.innerHTML = `<b>${echapper(texteConstruction)}</b><button type="button" class="bouton-lien" data-action="arreter-construction">Arrêter (Échap)</button>`;
      return;
    }
    if (!d) {
      z.innerHTML = '';
      z.hidden = true;
      return;
    }
    z.hidden = false;
    const q = quantiteMesure({ sorte: d.sorte, points: d.points });
    z.innerHTML = `<b>${NOMS_SORTES[d.sorte]}</b> : cliquez les points (accroches et Ortho : bande du bas)${q != null ? ` · <span class="chiffre">${f3(q)} ${echapper(texteUnite(choisi()?.unite))}</span>` : ''}
      <button type="button" class="bouton petit" data-action="finir-dessin">✓ Terminer</button>
      <button type="button" class="bouton-secondaire petit" data-action="retirer-point">↶ Retirer</button>
      <button type="button" class="bouton-lien" data-action="abandonner-dessin">Abandonner</button>`;
  }

  /**
   * 0.482.0 (n° 153) : point touché (x, y écran) avec les accroches allumées et l'Ortho (comme Plans de chantier) ;
   * dernier = point d'avant [e, n] (perpendiculaire, Ortho) ou null. Renvoie [e, n] ; etat.marque = point accroché (carré orange).
   */
  function pointAccroche(x, y, dernier = null) {
    const pos = versTerrain(x, y, etat.vue);
    const tol = 12 / etat.vue.echelle;
    const src = sourcesDesPlans(plansMontres(), pos, tol);
    src.lignes = [...(src.lignes ?? []), ...constructions.sources()];
    const a = barre.point({ position: pos, tolerance: tol, points: points(), sources: src, dernier: dernier ? { est: dernier[0], nord: dernier[1] } : null });
    etat.marque = a && a.mode !== 'ortho' ? { est: a.est, nord: a.nord } : null;
    return a ? [a.est, a.nord] : [pos.est, pos.nord];
  }

  /** Pendant « Repère » de l'Ortho : la ligne cliquée (plans ou constructions) donne l'angle. */
  function choisirRepere(x, y) {
    const pos = versTerrain(x, y, etat.vue);
    const tol = 12 / etat.vue.echelle;
    const src = sourcesDesPlans(plansMontres(), pos, tol);
    barre.choisirRepere(segmentLePlusProche([...(src.lignes ?? []), ...constructions.sources()], [pos.est, pos.nord], tol));
  }

  /** 0.482.0 (n° 153) : une Mesure rapide enregistrée du projet devient une mesure du poste (son tracé et sa quantité). */
  async function reprendreMesureRapide(p) {
    const liste = (leProjet().mesuresRapides ?? []).filter((m) => (m.points ?? []).length);
    if (!liste.length) return message('Aucune mesure rapide enregistrée dans ce projet (application Mesure rapide › Enreg.).', 4000);
    const sorte = sorteDessinee(p.unite);
    const cle = await demanderChoix({
      titre: 'Depuis une Mesure rapide',
      boutons: [...liste.map((m) => {
        const t = traceDepuisMesureRapide(m, sorte);
        const q = t.points ? quantiteMesure({ sorte, points: t.points }) : null;
        return { cle: m.id, texte: m.nom || 'Mesure', detail: t.erreur ?? `${f3(q)} ${texteUnite(p.unite)} · ${m.fermee ? 'fermée' : 'ligne'} · ${m.points.length} points` };
      }), { cle: '', texte: 'Fermer' }],
    });
    const mr = liste.find((m) => m.id === cle);
    if (!mr || !peutModifier()) return;
    const t = traceDepuisMesureRapide(mr, sorte);
    if (t.erreur) return message(t.erreur, 3500);
    const m = nouvelleMesure(nouvelId(), aujourdhui(), { sorte, points: t.points });
    m.note = t.note;
    p.mesures.push(m);
    ouvertes.add('mesures');
    message(`Mesure ajoutée : ${f3(quantiteMesure(m))} ${texteUnite(p.unite)} (${t.note})`, 3500, { ok: true });
    enregistrerTout();
  }

  function finirDessin() {
    const d = etat.dessin;
    const p = choisi();
    if (!d || !p) return;
    const q = quantiteMesure({ sorte: d.sorte, points: d.points });
    if (q == null) return message(d.sorte === 'surface' ? 'Une surface a au moins 3 points.' : d.sorte === 'longueur' ? 'Une longueur a au moins 2 points.' : 'Cliquez au moins un point.', 3000);
    if (!peutModifier()) return;
    const r3 = (v) => Math.round(v * 1000) / 1000;
    p.mesures.push(nouvelleMesure(nouvelId(), aujourdhui(), { sorte: d.sorte, points: d.points.map(([e, n]) => [r3(e), r3(n)]) }));
    etat.dessin = null;
    ouvertes.add('mesures');
    message(`Mesure ajoutée : ${f3(q)} ${texteUnite(p.unite)}`, 3000, { ok: true });
    enregistrerTout();
  }

  // Gestes du plan : glisser = déplacer, molette = zoomer, clic = un point (pendant un dessin)
  dessus.addEventListener('pointerdown', (ev) => {
    dessus.setPointerCapture(ev.pointerId);
    const h = poigneeSous(ev.offsetX, ev.offsetY);
    if (h) {
      // 0.483.0 (n° 153) : on prend une poignée : le sommet suit le doigt (accroches de la bande), lâcher = enregistré.
      const avant = h.mesure.points.map((p) => [...p]);
      if (h.plus) h.mesure.points.splice(h.index + 1, 0, [...milieuxMesure(h.mesure)[h.index].milieu]);
      etat.poignee = { mesure: h.mesure, index: h.plus ? h.index + 1 : h.index, avant, bouge: Boolean(h.plus) };
      return dessinerPlan();
    }
    etat.glisse = { x: ev.offsetX, y: ev.offsetY, depart: etat.vue, bouge: false };
  });
  dessus.addEventListener('pointermove', (ev) => {
    const ph = etat.poignee;
    if (ph) {
      const pts = ph.mesure.points;
      const voisin = pts[ph.index - 1] ?? null;
      pts[ph.index] = pointAccroche(ev.offsetX, ev.offsetY, voisin);
      ph.bouge = true;
      return dessinerPlan();
    }
    dessus.style.cursor = poigneeSous(ev.offsetX, ev.offsetY) ? 'move' : '';
    if (constructions.actif()) {
      constructions.apercu(pointAccroche(ev.offsetX, ev.offsetY));
      if (!etat.glisse?.bouge) dessinerPlan();
    }
    if (etat.dessin) etat.curseur = (() => { const [est, nord] = pointAccroche(ev.offsetX, ev.offsetY, etat.dessin.points.at(-1)); return { est, nord }; })();
    else if (!constructions.actif()) etat.marque = null;
    const g = etat.glisse;
    if (g) {
      const [dx, dy] = [ev.offsetX - g.x, ev.offsetY - g.y];
      if (Math.hypot(dx, dy) > 4) g.bouge = true;
      if (g.bouge) etat.vue = deplacer(g.depart, dx, dy);
    }
    if (g?.bouge || etat.dessin) dessinerPlan();
    survolCalques.bouger(ev, versTerrain(ev.offsetX, ev.offsetY, etat.vue), 10 / etat.vue.echelle);
  });
  dessus.addEventListener('pointerleave', () => survolCalques.cacher());
  dessus.addEventListener('pointerup', (ev) => {
    const ph = etat.poignee;
    if (ph) {
      etat.poignee = null;
      etat.marque = null;
      if (!ph.bouge) return dessinerPlan();
      const r3 = (v) => Math.round(v * 1000) / 1000;
      ph.mesure.points = ph.mesure.points.map(([e, n]) => [r3(e), r3(n)]);
      const p = choisi();
      message(`Mesure modifiée : ${f3(quantiteMesure(ph.mesure))} ${texteUnite(p?.unite)}`, 2500, { ok: true });
      return enregistrerTout();
    }
    const g = etat.glisse;
    etat.glisse = null;
    if (!g || g.bouge) return;
    if (gel.actif()) return gel.toucher(versTerrain(ev.offsetX, ev.offsetY, etat.vue), 10 / etat.vue.echelle);
    if (barre.attendRepere()) return choisirRepere(ev.offsetX, ev.offsetY);
    if (constructions.actif()) {
      const brut = versTerrain(ev.offsetX, ev.offsetY, etat.vue);
      constructions.clic(pointAccroche(ev.offsetX, ev.offsetY), [brut.est, brut.nord], 10 / etat.vue.echelle);
      page.majBandePage?.();
      return dessinerPlan();
    }
    if (!etat.dessin) { survolCalques.clic(ev, versTerrain(ev.offsetX, ev.offsetY, etat.vue), 10 / etat.vue.echelle); return; }
    const dernier = etat.dessin.points.at(-1);
    // 0.482.0 (n° 153) : accroches choisies puis Ortho (F8 : N S E O ou repère), comme Plans de chantier.
    const pt = pointAccroche(ev.offsetX, ev.offsetY, dernier);
    if (dernier && Math.hypot(pt[0] - dernier[0], pt[1] - dernier[1]) < 1e-6 && etat.dessin.sorte !== 'nombre') return finirDessin(); // 2e clic au même endroit = finir
    etat.dessin.points.push(pt);
    dessinerPlan();
  });
  dessus.addEventListener('dblclick', () => { if (etat.dessin && etat.dessin.sorte !== 'nombre') finirDessin(); });
  dessus.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    etat.vue = zoomer(etat.vue, ev.deltaY < 0 ? 1.25 : 0.8, ev.offsetX, ev.offsetY);
    dessinerPlan();
  }, { passive: false });
  const observateur = new ResizeObserver(() => dessinerPlan());
  observateur.observe(zonePlan);

  // --- Événements ---

  page.addEventListener('click', (ev) => {
    const ligne = ev.target.closest('tr[data-poste]');
    if (ligne) {
      etat.choisiId = ligne.dataset.poste;
      etat.dessin = null;
      majTableau();
      majFiche();
      return dessinerPlan();
    }
    if (ev.target.closest('[data-action="survol-souris"]')) { // 0.479.0 (n° 149)
      const actif = survolCalques.basculer();
      page.majBandePage?.();
      message(actif ? 'Survol à la souris allumé' : 'Survol à la souris éteint', 2000);
      return dessinerPlan();
    }
    if (barre.clic(ev.target.closest('button[data-accroche], button[data-action="ortho"], button[data-action="ortho-zero"], button[data-action="ortho-repere"]'))) return;
    const bc = ev.target.closest('button[data-construction]');
    if (bc) {
      constructions.basculer(bc.dataset.construction);
      if (constructions.actif()) etat.dessin = null;
      page.majBandePage?.();
      return dessinerPlan();
    }
    // 0.453.0 (n° 124) : menu « Plan » commun et « Seul »
    const bm = ev.target.closest('button[data-pastille-deplier], button[data-pastille-plan-origine], button[data-gel-calques], button[data-action="seul-page"]');
    if (bm) {
      const d = bm.dataset;
      if (d.gelCalques) return gel.choisir(d.gelCalques);
      if (d.pastilleDeplier) etat.planDeplie = etat.planDeplie === d.pastilleDeplier ? null : d.pastilleDeplier;
      else if (d.pastillePlanOrigine) {
        const r = fondM().reglagesPlans?.[d.pastillePlanOrigine];
        if (!r?.couleur) return;
        delete r.couleur;
        modifie();
      } else {
        etat.seul = !etat.seul;
        message(etat.seul ? 'Seul : plans et points cachés' : 'Plans et points de nouveau montrés', 2500);
      }
      majPastilles();
      return dessinerPlan();
    }
    const bp = ev.target.closest('button[data-pastille]');
    if (bp) {
      pastilleOuverte = pastilleOuverte === bp.dataset.pastille ? null : bp.dataset.pastille;
      return majPastilles();
    }
    const b = ev.target.closest('button[data-action]');
    if (!b) return;
    const a = b.dataset.action;
    if (a === 'arreter-construction') {
      constructions.arreter();
      page.majBandePage?.();
      return dessinerPlan();
    }
    const p = choisi();
    if (a === 'retour') return fermer();
    if (a === 'zoom-plus' || a === 'zoom-moins') {
      const { largeur, hauteur } = taille();
      etat.vue = zoomer(etat.vue, a === 'zoom-plus' ? 1.5 : 1 / 1.5, largeur / 2, hauteur / 2);
      return dessinerPlan();
    }
    if (a === 'tout-voir') return toutVoir();
    if (a === 'csv') {
      if (!postes().length) return message('Aucun poste à exporter.', 3000);
      // 0.405.0 (demande n° 39, étape 3) : la fenêtre Exporter commune, réglée sur le métré (CSV).
      if (ouvrirExporter) return ouvrirExporter({ format: 'csv', ids: ['metre'] });
      const blob = new Blob(['﻿', csvMetre(postes())], { type: 'text/csv;charset=utf-8' });
      return enregistrer?.(blob, `${nomFichier('metre')}.csv`);
    }
    if (a === 'ajouter') {
      if (!peutModifier()) return;
      const poste = nouveauPoste(nouvelId(), couleurLibre(tous()));
      tous().push(poste);
      etat.choisiId = poste.id;
      ouvertes.add('poste');
      enregistrerTout();
      return page.querySelector('[data-poste-champ="ref"]')?.focus();
    }
    if (a === 'finir-dessin') return finirDessin();
    if (a === 'retirer-point') {
      etat.dessin?.points.pop();
      return dessinerPlan();
    }
    if (a === 'abandonner-dessin') {
      etat.dessin = null;
      return dessinerPlan();
    }
    if (!p) return;
    if (a === 'dessiner') {
      constructions.arreter();
      page.majBandePage?.();
      etat.dessin = { sorte: sorteDessinee(p.unite), points: [] };
      if (!etat.vue) toutVoir();
      return dessinerPlan();
    }
    if (a === 'depuis-mesure-rapide') return reprendreMesureRapide(p);
    if (a === 'mesure-tapee') {
      if (!peutModifier()) return;
      p.mesures.push(nouvelleMesure(nouvelId(), aujourdhui(), { quantite: null }));
      ouvertes.add('mesures');
      enregistrerTout();
      return page.querySelector('[data-mesure-champ="quantite"]:last-of-type')?.focus();
    }
    if (a === 'ajouter-validation') {
      if (!peutModifier()) return;
      p.validations = validationsPoste(p).map((v) => ({ ...v }));
      delete p.valide;
      const reste = Math.round((totalPoste(p) - totalValide(p)) * 1000) / 1000;
      p.validations.push({ id: nouvelId(), date: aujourdhui(), quantite: reste > 0 ? reste : 0, note: '' });
      ouvertes.add('validation');
      return enregistrerTout();
    }
    if (a === 'retirer-validation') {
      if (b.dataset.confirmer !== 'oui') {
        b.dataset.confirmer = 'oui';
        b.textContent = 'Retirer ?';
        return;
      }
      if (!peutModifier()) return;
      p.validations = validationsPoste(p).filter((v) => v.id !== b.dataset.id);
      delete p.valide;
      return enregistrerTout();
    }
    if (a === 'retirer-mesure' || a === 'supprimer-poste') {
      // Un 2e toucher confirme (pas de fenêtre).
      if (b.dataset.confirmer !== 'oui') {
        b.dataset.confirmer = 'oui';
        b.textContent = a === 'retirer-mesure' ? 'Retirer ?' : 'Supprimer ? Toucher encore';
        return;
      }
      if (!peutModifier()) return;
      if (a === 'retirer-mesure') p.mesures = p.mesures.filter((m) => m.id !== b.dataset.id);
      else {
        leProjet().postesMetre = tous().filter((x) => x.id !== p.id);
        etat.choisiId = null;
      }
      return enregistrerTout();
    }
  });

  page.addEventListener('toggle', (ev) => {
    const cle = ev.target.dataset?.categorie;
    if (cle) (ev.target.open ? ouvertes.add(cle) : ouvertes.delete(cle));
  }, true);

  page.addEventListener('input', (ev) => {
    if (ev.target.dataset.champ === 'recherche') {
      etat.recherche = ev.target.value;
      majTableau();
    }
  });

  page.addEventListener('input', (ev) => {
    const t = ev.target;
    if (glisserTransMenu(t, fondM(), page)) dessinerPlan();
  });
  page.addEventListener('change', (ev) => {
    const c = ev.target;
    if (barre.changer(c)) return;
    if (c.dataset.constructionChamp) return constructions.changer(c.dataset.constructionChamp, c.value);
    if (c.dataset.pastilleTrans) return modifie();
    if (c.dataset.pastilleFond) {
      const f = fondM();
      f[c.dataset.pastilleFond] = c.checked;
      if (c.dataset.pastilleFond === 'carte' && f.carte) f.ortho = false;
      if (c.dataset.pastilleFond === 'ortho' && f.ortho) f.carte = false;
      modifie();
      majPastilles();
      return dessinerPlan();
    }
    if (changerMenuPlan(c, fondM(), plans())) {
      modifie();
      majPastilles();
      return dessinerPlan();
    }
    if (c.dataset.pastillePoints) {
      fondM()[c.dataset.pastillePoints] = c.checked;
      modifie();
      majPastilles();
      return dessinerPlan();
    }
    const p = choisi();
    if (!p) return;
    if (c.dataset.validationChamp) {
      if (!peutModifier()) return majFiche();
      p.validations = validationsPoste(p).map((v) => ({ ...v }));
      delete p.valide;
      const v = p.validations.find((x) => x.id === c.closest('[data-validation]')?.dataset.validation);
      if (!v) return majFiche();
      if (c.dataset.validationChamp === 'quantite') {
        const q = nombre(c.value);
        if (q === null && c.value.trim()) return message('Quantité illisible (exemple : 100).', 3000);
        v.quantite = q;
      } else v[c.dataset.validationChamp] = c.value;
      return enregistrerTout({ fiche: c.dataset.validationChamp !== 'note' });
    }
    if (c.dataset.posteChamp) {
      if (!peutModifier()) return majFiche();
      const cle = c.dataset.posteChamp;
      if (cle === 'ref') {
        p.refs ??= ['', '', ''];
        p.refs[Number(c.dataset.i)] = c.value.trim();
      } else if (cle === 'prevu') {
        const v = nombre(c.value);
        if (v === null && c.value.trim()) return message('Quantité illisible (exemple : 125.5).', 3000);
        p.prevu = v;
      } else if (cle === 'epaisseur') p.epaisseur = Math.min(12, Math.max(1, Number(c.value) || 3));
      else if (cle === 'unite') {
        if (p.mesures.some((m) => m.sorte !== 'tapee') && sorteDessinee(c.value) !== sorteDessinee(p.unite)) message('Attention : des mesures dessinées ne sont plus dans la même sorte que l\'unité.', 5000);
        p.unite = c.value;
      } else p[cle] = cle === 'couleur' ? c.value : c.value.trim();
      return enregistrerTout({ fiche: ['unite', 'valide', 'couleur', 'prevu'].includes(cle) });
    }
    if (c.dataset.mesureChamp) {
      const m = p.mesures.find((x) => x.id === c.closest('[data-mesure]')?.dataset.mesure);
      if (!m || !peutModifier()) return majFiche();
      if (c.dataset.mesureChamp === 'quantite') {
        const v = nombre(c.value);
        if (v === null && c.value.trim()) return message('Quantité illisible (exemple : 12.5).', 3000);
        m.quantite = v;
      } else m[c.dataset.mesureChamp] = c.value;
      return enregistrerTout({ fiche: c.dataset.mesureChamp === 'quantite' });
    }
  });

  page.addEventListener('keydown', (ev) => {
    if (ev.target.matches?.('input, textarea, select')) return;
    if (ev.key === 'F8') {
      ev.preventDefault();
      return barre.cycler();
    }
    if (ev.key === 'Escape' && etat.poignee) { // 0.483.0 : Échap pendant une poignée = le sommet revient
      ev.preventDefault();
      ev.stopPropagation();
      etat.poignee.mesure.points = etat.poignee.avant;
      etat.poignee = null;
      return dessinerPlan();
    }
    if (ev.key === 'Escape' && constructions.actif()) {
      ev.preventDefault();
      ev.stopPropagation();
      constructions.arreter();
      page.majBandePage?.();
      return dessinerPlan();
    }
    if (!etat.dessin) return;
    if (ev.key === 'Enter') {
      ev.preventDefault();
      finirDessin();
    } else if (ev.key === 'Escape') {
      ev.preventDefault();
      ev.stopPropagation();
      etat.dessin = null;
      dessinerPlan();
    }
  });
  page.addEventListener('cancel', (ev) => {
    ev.preventDefault();
    if (constructions.actif()) {
      constructions.arreter();
      page.majBandePage?.();
      return dessinerPlan();
    }
    if (etat.dessin) {
      etat.dessin = null;
      return dessinerPlan();
    }
    fermer();
  });

  // 0.453.0 (n° 124) : le dossier changé (📁 du bandeau ou en-tête) coche / décoche les plans : on redessine.
  const surDossier = () => {
    if (!page.isConnected) return;
    majPastilles();
    dessinerPlan();
  };
  document.addEventListener('topo-dossier-change', surDossier);

  function fermer() {
    document.removeEventListener('topo-dossier-change', surDossier);
    observateur.disconnect();
    page.close();
    page.remove();
    quandRetour?.();
  }

  majTableau();
  majFiche();
  majPastilles();
  requestAnimationFrame(() => toutVoir());
  return { fermer };
}
