// 0.479.0 (n° 149) : survol à la souris des traits des plans (DXF, PDF, cadastre…) dans les applis plein écran
// (Plans de chantier, Métré, Plateformes), comme sur le plan de Topo : la souris reste un court instant sur un trait →
// il s'allume en orange et une petite bulle dit sa nature (« Calque ROUTE · DXF Plan bordures », « · +N » s'il y en a
// d'autres dessous). Clic : un seul calque = fenêtre « Calque touché » ; plusieurs = une petite liste pour choisir.
// Bouton « Survol » à côté d'Ortho pour l'allumer / l'éteindre (retenu sur l'appareil, par appli). Au doigt : rien.
import { echapper } from '../outils/echapper.js';
import { calquesSousLeDoigt } from '../topo/calque-sous-doigt.js';
import { typeDePlan } from './types-plans.js';

export const DELAI_SURVOL = 300; // ms : temps d'arrêt de la souris sur l'élément avant la bulle
const CLE = 'topo-survol-souris';

/** Nature d'un plan pour la bulle : DXF, PDF, IFC, Cadastre, Bâtiments (sinon « Plan »). */
const NATURES_PLAN = { importe: 'DXF', pdf: 'PDF', ifc: 'IFC', cadastre: 'Cadastre', batiment: 'Bâtiments' };
export function natureDuPlan(plan) {
  return NATURES_PLAN[plan ? typeDePlan(plan) : ''] ?? 'Plan';
}
/** Textes d'un calque touché (trouve : voir calqueSousLeDoigt) : nom, détail (liste) et bulle (survol). */
export function textesCalque(trouve, plan) {
  const nom = `Calque ${trouve.calqueNom || 'sans nom'}`;
  const nature = natureDuPlan(plan);
  return { nom, detail: `${nature} · ${trouve.planNom ?? ''}`, bulle: `${nom} · ${nature} ${trouve.planNom ?? ''}`.trim() };
}

/** Survol allumé dans cette appli ? (oui au départ) */
export function survolSourisActif(appli) {
  try { return JSON.parse(localStorage.getItem(CLE) ?? '{}')?.[appli] !== false; } catch { return true; }
}
function retenir(appli, actif) {
  try {
    const r = JSON.parse(localStorage.getItem(CLE) ?? '{}') ?? {};
    r[appli] = actif;
    localStorage.setItem(CLE, JSON.stringify(r));
  } catch { /* pas de stockage : le réglage vaut pour cette fois */ }
}

/** Le bouton « Survol » (à poser à côté d'Ortho), dans son groupe du ruban. */
export const ICONE_SURVOL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3L5 17L9 13L12 20L14.5 19L11.5 12H17Z"/></svg>';
export function htmlBoutonSurvol(actif, { seul = false } = {}) {
  const bouton = `<button type="button" class="outil-ruban${actif ? ' actif' : ''}" data-action="survol-souris" aria-pressed="${actif}" title="Survol à la souris : le trait d'un plan sous la souris s'allume avec une petite bulle (calque, plan) ; clic = Calque touché" aria-label="Survol à la souris">${ICONE_SURVOL}<span>Survol</span></button>`;
  return seul ? bouton : `<div class="groupe-ruban groupe-survol">${bouton}</div>`;
}

/**
 * acces : {
 *   appli : 'chantier' | 'metre' | 'plateformes' (réglage retenu par appli), page : la page de l'appli,
 *   plansMontres() : plans affichés (avec contenu),
 *   redessiner() : redessine la couche du dessus (appelle ensuite api.dessiner),
 *   ouvrir(trouve) : ouvre la fenêtre « Calque touché » sur ce calque,
 *   permis(pos) : le survol est possible maintenant à pos { est, nord } (pas d'outil en cours, rien de l'appli dessous…),
 * }
 */
export function creerSurvolCalques(acces) {
  let actif = survolSourisActif(acces.appli);
  let montre = null; // { liste, x, y } : bulle affichée
  let attente = {}; // { cle, liste, x, y, minuteur }
  let marque = null; // forme surlignée depuis la petite liste
  let bulle = null;

  const racine = () => acces.page ?? document.body; // la page de l'appli (fenêtre modale) : bulle et liste dedans
  const plans = () => acces.plansMontres() ?? [];
  const planDe = (trouve) => plans().find((p) => p.id === trouve.planId);
  const cleDe = (liste) => liste.map((t) => `${t.planId}|${t.calque}`).join(',');
  const permis = (pos) => actif && (acces.permis?.(pos) ?? true);

  function afficherBulle() {
    if (!montre) { bulle?.remove(); bulle = null; return; }
    if (!bulle) {
      bulle = document.createElement('div');
      bulle.className = 'bulle-survol-plan bulle-survol-fixe';
      racine().append(bulle);
    }
    const t = textesCalque(montre.liste[0], planDe(montre.liste[0]));
    bulle.textContent = `${t.bulle}${montre.liste.length > 1 ? ` · +${montre.liste.length - 1}` : ''}`;
    bulle.style.left = `${Math.min(montre.x + 14, window.innerWidth - bulle.offsetWidth - 8)}px`;
    bulle.style.top = `${montre.y + 16}px`;
  }
  function cacher() {
    clearTimeout(attente.minuteur);
    attente = {};
    if (!montre) return;
    montre = null;
    afficherBulle();
    acces.redessiner();
  }

  function fermerListe() {
    document.querySelector('#choix-sous-doigt')?.remove();
    if (marque) { marque = null; acces.redessiner(); }
  }

  function listeDeChoix(liste, x, y) {
    fermerListe();
    const boite = document.createElement('div');
    boite.id = 'choix-sous-doigt';
    boite.className = 'choix-sous-doigt';
    boite.setAttribute('role', 'dialog');
    boite.setAttribute('aria-label', `${liste.length} éléments ici`);
    boite.innerHTML = `<div class="entete-choix-sous-doigt"><strong>${liste.length} éléments ici</strong>
        <button type="button" class="fermer-encadre-annotation" data-action="fermer-choix" aria-label="Fermer">×</button></div>
      ${liste.map((t, i) => {
        const tx = textesCalque(t, planDe(t));
        return `<button type="button" class="ligne-choix-sous-doigt" data-choix="${i}">
        <i class="ico-choix-sous-doigt" style="background:#16a34a">C</i>
        <span class="texte-choix-sous-doigt"><b>${echapper(tx.nom)}</b><small>${echapper(tx.detail)}</small></span><span class="fleche-choix-sous-doigt">›</span></button>`;
      }).join('')}`;
    boite.style.left = '0px';
    boite.style.top = '0px';
    racine().append(boite);
    const l = boite.offsetWidth;
    const h = boite.offsetHeight;
    boite.style.left = `${Math.max(8, Math.min(x + 14, window.innerWidth - l - 8))}px`;
    boite.style.top = `${Math.max(8, Math.min(y + 14 + h > window.innerHeight - 8 ? y - 14 - h : y + 14, window.innerHeight - h - 8))}px`;
    boite.addEventListener('pointerover', (ev) => {
      const ligne = ev.target.closest('[data-choix]');
      if (!ligne) return;
      marque = liste[Number(ligne.dataset.choix)]?.forme ?? null;
      acces.redessiner();
    });
    boite.addEventListener('click', (ev) => {
      if (ev.target.closest('[data-action="fermer-choix"]')) return fermerListe();
      const ligne = ev.target.closest('[data-choix]');
      if (!ligne) return;
      const t = liste[Number(ligne.dataset.choix)];
      fermerListe();
      if (t) acces.ouvrir(t);
    });
  }
  // Toucher ailleurs que dans la liste la ferme.
  racine().addEventListener('pointerdown', (ev) => {
    const boite = racine().querySelector('#choix-sous-doigt');
    if (boite && !boite.contains(ev.target)) fermerListe();
  }, true);

  return {
    actif: () => actif,
    basculer() {
      actif = !actif;
      retenir(acces.appli, actif);
      if (!actif) cacher();
      return actif;
    },
    cacher,
    /** Mouvement du pointeur (ev : PointerEvent) à pos { est, nord }, tolérance en m. */
    bouger(ev, pos, tolerance) {
      if (ev.pointerType !== 'mouse' || ev.buttons || !pos || !permis(pos)) return cacher();
      const liste = calquesSousLeDoigt(plans(), pos, tolerance).slice(0, 8);
      const cle = liste.length ? cleDe(liste) : null;
      const [x, y] = [ev.clientX, ev.clientY];
      if (cle && montre && cleDe(montre.liste) === cle) { montre = { liste, x, y }; afficherBulle(); return; }
      if (montre) { montre = null; afficherBulle(); acces.redessiner(); }
      if (!cle) { clearTimeout(attente.minuteur); attente = {}; return; }
      Object.assign(attente, { liste, x, y, pos });
      if (attente.cle === cle) return; // même élément : l'attente continue
      clearTimeout(attente.minuteur);
      attente = { cle, liste, x, y, pos, minuteur: setTimeout(() => {
        const a = attente;
        attente = {};
        if (!permis(a.pos)) return;
        montre = { liste: a.liste, x: a.x, y: a.y };
        afficherBulle();
        acces.redessiner();
      }, DELAI_SURVOL) };
    },
    /** Clic de souris à pos : vrai si le clic est pris (Calque touché ou petite liste). */
    clic(ev, pos, tolerance) {
      if (ev?.pointerType !== 'mouse' || !pos || !permis(pos)) return false;
      const liste = calquesSousLeDoigt(plans(), pos, tolerance).slice(0, 8);
      cacher();
      if (!liste.length) return false;
      if (liste.length === 1) acces.ouvrir(liste[0]);
      else listeDeChoix(liste, ev.clientX, ev.clientY);
      return true;
    },
    /** Surbrillance (ecran(pt) → { x, y } ; echelle = px par m). */
    dessiner(ctx, ecran, echelle) {
      const forme = marque ?? montre?.liste[0]?.forme;
      if (!forme) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.45)';
      ctx.fillStyle = 'rgba(249, 115, 22, 0.45)';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      if (forme.type === 'trait') {
        forme.pts.forEach((pt, i) => { const q = ecran(pt); if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); });
        if (forme.ferme) ctx.closePath();
        ctx.stroke();
      } else if (forme.type === 'cercle') {
        const q = ecran(forme);
        ctx.arc(q.x, q.y, Math.max(3, forme.r * echelle), 0, 2 * Math.PI);
        ctx.stroke();
      } else {
        const q = ecran(forme);
        ctx.arc(q.x, q.y, 8, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.restore();
    },
  };
}
