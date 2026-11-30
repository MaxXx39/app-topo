// Application Métré (0.376.0, demande du 30.11, Intermédiaire) : page plein écran (comme Plateformes).
//  - Tableau simple des postes (références, désignation, unité, prévu, métré, écart, validé) ; recherche.
//  - Toucher une ligne = sa fiche à droite, rangée par catégories (Poste, Mesures, Totaux, Affichage, Validation, Note).
//  - Mesures : tapées (quantité) ou dessinées sur le plan sous le tableau (longueur, surface ou nombre selon l'unité),
//    accrochées aux points levés et aux sommets des plans ; plusieurs mesures et plusieurs dates par poste.
// Calculs : topo/metre.js. Rangé dans le projet : projet.postesMetre (par affaire, pastilles).
import { habillerPage } from '../navigation/cadre-page.js';
import { echapper } from '../outils/echapper.js';
import { bulle } from '../aide/bulles.js';
import { dessinerPlansDxf } from '../plan/dxf-canvas.js';
import { cadrerSurPoints, versEcran, versTerrain, deplacer, zoomer } from '../plan/vue.js';
import { accrocher, sourcesDesPlans } from '../topo/accroche.js';
import {
  UNITES_METRE, texteUnite, sorteDessinee, nouveauPoste, nouvelleMesure, texteReferences, quantiteMesure, totalPoste,
  ecartPoste, trierPostes, csvMetre,
} from '../topo/metre.js';

const COULEUR_APPLI = '#0e7490';
const f3 = (v) => (v == null || !Number.isFinite(v) ? '' : (Math.abs(v) < 0.0005 ? 0 : v).toFixed(3));
const nombre = (t) => {
  const v = Number(String(t ?? '').replace(',', '.').trim());
  return String(t ?? '').trim() !== '' && Number.isFinite(v) ? v : null;
};
const aujourdhui = () => new Date().toISOString().slice(0, 10);
const NOMS_SORTES = { tapee: 'tapée', longueur: 'longueur dessinée', surface: 'surface dessinée', nombre: 'nombre (points)' };

/**
 * Ouvre la page. projet() ; modifie() ; plans() : plans du projet ; points() : points { nom, est, nord, altitude } ;
 * dansAffaire(poste) : vrai si le poste est de l'affaire choisie ; nouvelId() ; lectureSeule() ; quandRetour() ;
 * message(texte, durée, options) ; enregistrer(blob, nom) ; nomFichier(contenu) : nom sans extension.
 */
export function ouvrirMetre({
  projet: leProjet, modifie, plans = () => [], points = () => [], dansAffaire = () => true, nouvelId,
  lectureSeule = () => false, quandRetour = null, message = () => {}, enregistrer = null, nomFichier = (c) => c,
}) {
  const page = document.createElement('dialog');
  page.className = 'page-metre';
  habillerPage(page, { couleur: COULEUR_APPLI, titre: 'Métré' });
  document.body.append(page);
  page.showModal();

  const tous = () => (leProjet().postesMetre ??= []);
  const postes = () => trierPostes(tous().filter((p) => dansAffaire(p)));
  const etat = { choisiId: null, recherche: '', dessin: null, vue: null, glisse: null, curseur: null };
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
    <div class="travail-metre">
      <div class="gauche-metre">
        <div class="tableau-metre" data-zone="tableau"></div>
        <div class="plan-metre">
          <canvas class="fond-metre" data-canvas="fond"></canvas><canvas class="dessus-metre" data-canvas="dessus"></canvas>
          <div class="consigne-metre" data-zone="consigne"></div>
          <div class="boutons-plan-metre"><button type="button" class="bouton-secondaire petit" data-action="zoom-plus" aria-label="Zoomer">＋</button><button type="button" class="bouton-secondaire petit" data-action="zoom-moins" aria-label="Dézoomer">−</button><button type="button" class="bouton-secondaire petit" data-action="tout-voir" title="Tout voir">⛶</button></div>
        </div>
      </div>
      <aside class="fiche-metre carte-calage" data-zone="fiche"></aside>
    </div>`;
  const zonePlan = page.querySelector('.plan-metre');
  const fond = page.querySelector('[data-canvas="fond"]');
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
    z.innerHTML = `<table class="table-metre"><thead><tr><th>Réf.</th><th>Désignation</th><th>Unité</th><th class="nb">Prévu</th><th class="nb">Métré</th><th class="nb">Écart</th><th title="Validé par le client">✓</th></tr></thead><tbody>
      ${liste.map((p) => {
        const e = ecartPoste(p);
        const classe = !e ? '' : Math.abs(e.pourcent ?? 0) <= 5 ? 'ecart-ok' : e.valeur > 0 ? 'ecart-plus' : 'ecart-moins';
        return `<tr data-poste="${echapper(p.id)}" class="${p.id === etat.choisiId ? 'choisi' : ''}">
          <td><i class="pastille-metre" style="background:${echapper(p.couleur ?? '#dc2626')}"></i>${echapper(texteReferences(p) || '—')}</td>
          <td>${echapper(p.designation || 'Sans désignation')}</td><td>${echapper(texteUnite(p.unite))}</td>
          <td class="nb">${f3(p.prevu)}</td><td class="nb">${f3(totalPoste(p))}</td>
          <td class="nb ${classe}">${e ? `${e.valeur > 0 ? '+' : ''}${f3(e.valeur)}${e.pourcent != null ? ` (${e.pourcent.toFixed(1)} %)` : ''}` : ''}</td>
          <td>${p.valide?.oui ? '✓' : ''}</td></tr>`;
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
    z.innerHTML = `<h3><i class="pastille-metre" style="background:${echapper(p.couleur)}"></i>${echapper(texteReferences(p) || 'Poste')} ${echapper(p.designation)}</h3>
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
          ${sorte ? `<button type="button" class="bouton" data-action="dessiner">✎ Dessiner sur le plan (${NOMS_SORTES[sorte]})</button>` : '<span class="aide-calage">Unité sans dessin : quantité tapée.</span>'}</div>`)}
      ${categorie('totaux', 'Totaux', `<p class="resume-volume"><span class="chiffre">Métré ${f3(totalPoste(p))} ${echapper(texteUnite(p.unite))}</span>
        ${Number.isFinite(p.prevu) ? `<br>Prévu ${f3(p.prevu)} · écart ${e.valeur > 0 ? '+' : ''}${f3(e.valeur)}${e.pourcent != null ? ` (${e.pourcent.toFixed(1)} %)` : ''}` : '<br><span class="aide-calage">Pas de quantité prévue.</span>'}</p>`)}
      ${categorie('affichage', 'Affichage sur le plan', `${champ('Couleur', `<input type="color" data-poste-champ="couleur" value="${echapper(p.couleur ?? '#dc2626')}">`)}
        ${champ('Épaisseur du trait (px)', `<input type="number" min="1" max="12" step="1" data-poste-champ="epaisseur" value="${Number(p.epaisseur) || 3}">`)}`)}
      ${categorie('validation', 'Validation du client', `<label class="case"><input type="checkbox" data-poste-champ="valide" ${p.valide?.oui ? 'checked' : ''}> Validé par le client</label>
        ${p.valide?.oui ? champ('Le', `<input type="date" data-poste-champ="valideLe" value="${echapper(p.valide.le ?? '')}">`) : ''}`)}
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
    dessinerPlansDxf(fond, plans().filter((p) => p.visible !== false), etat.vue, densite);
    dessus.width = Math.round(largeur * densite);
    dessus.height = Math.round(hauteur * densite);
    const ctx = dessus.getContext('2d');
    ctx.setTransform(densite, 0, 0, densite, 0, 0);
    const ecran = (est, nord) => versEcran(est, nord, etat.vue);
    // Points levés (petits ronds gris)
    ctx.fillStyle = '#475569';
    for (const p of points()) {
      const q = ecran(p.est, p.nord);
      if (q.x < -5 || q.y < -5 || q.x > largeur + 5 || q.y > hauteur + 5) continue;
      ctx.beginPath();
      ctx.arc(q.x, q.y, 2.5, 0, 2 * Math.PI);
      ctx.fill();
    }
    // Mesures dessinées de tous les postes (celles du poste choisi plus fortes)
    for (const p of postes()) {
      for (const m of p.mesures) {
        if (m.sorte === 'tapee' || !(m.points ?? []).length) continue;
        tracerMesure(ctx, m.sorte, m.points, p.couleur ?? '#dc2626', Number(p.epaisseur) || 3, p.id === etat.choisiId ? 1 : 0.45);
      }
    }
    // Mesure en cours
    const d = etat.dessin;
    if (d) {
      const p = choisi();
      const pts = etat.curseur ? [...d.points, [etat.curseur.est, etat.curseur.nord]] : d.points;
      tracerMesure(ctx, d.sorte, pts, p?.couleur ?? '#dc2626', Number(p?.epaisseur) || 3, 1, true);
    }
    majConsigne();
  }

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
    if (!d) {
      z.innerHTML = '';
      z.hidden = true;
      return;
    }
    z.hidden = false;
    const q = quantiteMesure({ sorte: d.sorte, points: d.points });
    z.innerHTML = `<b>${NOMS_SORTES[d.sorte]}</b> : cliquez les points (accroche sur les points levés et les sommets des plans)${q != null ? ` · <span class="chiffre">${f3(q)} ${echapper(texteUnite(choisi()?.unite))}</span>` : ''}
      <button type="button" class="bouton petit" data-action="finir-dessin">✓ Terminer</button>
      <button type="button" class="bouton-secondaire petit" data-action="retirer-point">↶ Retirer</button>
      <button type="button" class="bouton-lien" data-action="abandonner-dessin">Abandonner</button>`;
  }

  /** Point touché, accroché à un point levé ou à un sommet de plan s'il y en a un à moins de 12 px. */
  function pointAccroche(x, y) {
    const pos = versTerrain(x, y, etat.vue);
    const tol = 12 / etat.vue.echelle;
    let meilleur = null;
    for (const p of points()) {
      const dd = Math.hypot(p.est - pos.est, p.nord - pos.nord);
      if (dd <= tol && (!meilleur || dd < meilleur.d)) meilleur = { d: dd, est: p.est, nord: p.nord };
    }
    if (meilleur) return [meilleur.est, meilleur.nord];
    const src = sourcesDesPlans(plans().filter((p) => p.visible !== false), pos, tol);
    for (const mode of ['sommet', 'croisement', 'milieu', 'ligne']) {
      const a = accrocher(mode, pos, tol, src);
      if (a) return [a.est, a.nord];
    }
    return [pos.est, pos.nord];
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
    etat.glisse = { x: ev.offsetX, y: ev.offsetY, depart: etat.vue, bouge: false };
  });
  dessus.addEventListener('pointermove', (ev) => {
    if (etat.dessin) etat.curseur = (() => { const [est, nord] = pointAccroche(ev.offsetX, ev.offsetY); return { est, nord }; })();
    const g = etat.glisse;
    if (g) {
      const [dx, dy] = [ev.offsetX - g.x, ev.offsetY - g.y];
      if (Math.hypot(dx, dy) > 4) g.bouge = true;
      if (g.bouge) etat.vue = deplacer(g.depart, dx, dy);
    }
    if (g?.bouge || etat.dessin) dessinerPlan();
  });
  dessus.addEventListener('pointerup', (ev) => {
    const g = etat.glisse;
    etat.glisse = null;
    if (!g || g.bouge || !etat.dessin) return;
    const pt = pointAccroche(ev.offsetX, ev.offsetY);
    const dernier = etat.dessin.points.at(-1);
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
    const b = ev.target.closest('button[data-action]');
    if (!b) return;
    const a = b.dataset.action;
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
      const blob = new Blob(['﻿', csvMetre(postes())], { type: 'text/csv;charset=utf-8' });
      return enregistrer?.(blob, `${nomFichier('metre')}.csv`);
    }
    if (a === 'ajouter') {
      if (!peutModifier()) return;
      const poste = nouveauPoste(nouvelId());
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
      etat.dessin = { sorte: sorteDessinee(p.unite), points: [] };
      if (!etat.vue) toutVoir();
      return dessinerPlan();
    }
    if (a === 'mesure-tapee') {
      if (!peutModifier()) return;
      p.mesures.push(nouvelleMesure(nouvelId(), aujourdhui(), { quantite: null }));
      ouvertes.add('mesures');
      enregistrerTout();
      return page.querySelector('[data-mesure-champ="quantite"]:last-of-type')?.focus();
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

  page.addEventListener('change', (ev) => {
    const c = ev.target;
    const p = choisi();
    if (!p) return;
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
      else if (cle === 'valide') p.valide = c.checked ? { oui: true, le: aujourdhui() } : null;
      else if (cle === 'valideLe') p.valide = { ...(p.valide ?? { oui: true }), le: c.value };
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
    if (!etat.dessin || ev.target.matches?.('input, textarea, select')) return;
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
    if (etat.dessin) {
      etat.dessin = null;
      return dessinerPlan();
    }
    fermer();
  });

  function fermer() {
    observateur.disconnect();
    page.close();
    page.remove();
    quandRetour?.();
  }

  majTableau();
  majFiche();
  requestAnimationFrame(() => toutVoir());
  return { fermer };
}
