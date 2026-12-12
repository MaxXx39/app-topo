// Fenêtre 3D (0.371.0, Intermédiaire, bouton « 3D » du plan ; refonte du 30.11, three.js) : vraie 3D du projet.
//  - Éléments à cocher, chacun avec sa transparence : surfaces, maquettes IFC, bâtiments swisstopo 3D, points, plans DXF
//    et cadastre (posés sur la surface : règle du Z), réseaux (tubes), coupes de la fenêtre Coupe (plans verticaux).
//  - Fond (ciel, blanc, gris, noir), grille au sol, axes, exagération des hauteurs, couleurs selon l'altitude ou par élément.
//  - Naviguer : glisser = tourner ; clic droit / 2 doigts = déplacer ; molette / pincer = zoomer ; ⌖ recentrer, ⤓ dessus.
//  - Même allure que la fenêtre Coupe (outils/fenetre-flottante.js) : flottante sur PC, plein écran + tiroir sur tablette.
// La partie three.js (moteur-3d.js) n'est chargée qu'à la 1re ouverture. Sans WebGL : message, et l'ancienne vue 3D.
import { echapper } from '../outils/echapper.js';
import { bulle } from '../aide/bulles.js';
import { fenetreEnPleinEcran, installerFenetreFlottante } from '../outils/fenetre-flottante.js';
import { cadreDesSommets, pointsPoses, lignesPosees, CHOIX_FONDS, EXAGERATIONS_3D } from './preparation.js';
import { mosaiqueOrtho, zoneDesSommets, imageDeLElement } from './ortho.js';
import { trianglesMaquette } from '../topo/ifc.js';
import { couleurDuReseau, diametreDuSegment } from '../topo/reseau.js';
import { couleurCoupe } from '../coupes/dessin.js';
import { demanderTexte } from '../outils/choix.js';
import { genererDxf3d } from './dxf-3d.js';
import { nouvelleVue3d, reglagesDeLaVue } from './vues.js';
import { rangerParCategorie, parEtape, REPLIEE_AU_DELA } from './categories.js';
import { trianglesHorsEmprise } from '../topo/emprise-3d.js';
import { elementsChantier } from './chantier-3d.js';
import { nouvelleEtiquette3d, etiquettesValables } from './etiquettes.js';

const CLE_POSITION = 'topo-fenetre-3d'; // place et taille de la fenêtre flottante (par appareil)
const CLE_REGLAGES = 'topo-vue3d'; // fond, grille, axes, exagération, couleurs, éléments cachés, transparences (par appareil)
const COULEUR_IFC = '#d6d3d1';
const COULEUR_BATIMENTS = '#b8c0cc';
const COULEUR_POINTS = '#1b2b36';
const RVB_EN_HEX = (rvb) => `#${rvb.map((c) => c.toString(16).padStart(2, '0')).join('')}`;

/** Vrai si l'appareil sait dessiner en WebGL. */
export function webglDisponible() {
  try {
    const toile = document.createElement('canvas');
    return Boolean(toile.getContext('webgl2') || toile.getContext('webgl'));
  } catch {
    return false;
  }
}

function lireReglages() {
  const defaut = { fond: 'ciel', grille: true, axes: true, exageration: 1, couleurs: 'altitude', cachees: [], opacites: {}, images: {} };
  try {
    return { ...defaut, ...JSON.parse(localStorage.getItem(CLE_REGLAGES) ?? '{}') };
  } catch {
    return defaut;
  }
}

function ecrireReglages(reglages) {
  try {
    localStorage.setItem(CLE_REGLAGES, JSON.stringify(reglages));
  } catch {
    // rien : réglages de départ à la prochaine ouverture
  }
}

/** Résumé de ce qui est montré (pour savoir s'il faut refaire la scène). */
function signatureDe(d) {
  return JSON.stringify([
    (d.surfaces ?? []).map((s) => [s.id, s.triangles.length, s.etape ?? null]),
    (d.maquettes ?? []).map((m) => [m.id, m.cache?.size ?? 0]),
    (d.points ?? []).length,
    (d.plans ?? []).map((p) => [p.id, p.lignes?.length ?? 0]),
    (d.reseaux ?? []).map((r) => [r.id, r.sommets?.length ?? 0, r.diametre, r.couleur, (r.sommets ?? []).map((s) => `${s.diametre ?? ''}:${s.fe}`).join()]),
    (d.chambres ?? []).map((c) => [c.nom, c.est, c.nord, c.tampon, c.fond, c.rayon]),
    (d.coupes ?? []).map((c) => [c.id, c.debut, c.fin, c.couleur]),
    (d.chantiers ?? []).map((c) => [c.id, JSON.stringify(c.objets ?? [])]),
    (d.bib ?? []).length,
  ]);
}

/**
 * Crée la fenêtre 3D. Options :
 * - obtenirDonnees() : { surfaces [{ id, nom, nature, triangles }], maquettes [{ id, nom, batiments, maquette, cache }],
 *   points [{ nom, est, nord, altitude }], plans [{ id, nom, lignes [{ points, couleur }] }], reseaux (projet.canalisations),
 *   coupes (coupes tracées de la fenêtre Coupe) }
 * - altitudeReference(est, nord) : altitude de la surface de référence (m) ou null (règle du Z)
 * - obtenirCartouche() : nom des fichiers ; message(texte)
 * - obtenirProjet() : projet ouvert (projet.vues3d : vues enregistrées, partagées par Drive avec le projet, 0.373.0) ;
 *   lectureSeule() : vrai si le projet ne peut pas être modifié (dit pourquoi) ; quandChange() : après une modification ;
 *   auteur() : nom de l'appareil ou de l'utilisateur (noté dans la vue)
 * Renvoie { ouvrir(), fermer(), rafraichir(), imageSeulement(), estOuverte() }.
 */
export function creerFenetre3d({ obtenirParent = () => document.body, obtenirDonnees, altitudeReference, obtenirCartouche = () => ({}), message = () => {}, obtenirProjet = () => null, lectureSeule = () => false, quandChange = () => {}, auteur = () => '', ouvrirExporter = null }) {
  let fenetre = null;
  let moteur = null; // scène three.js (moteur-3d.js)
  let elements = [];
  let reglages = lireReglages();
  let onglet = 'elements';
  const categoriesOuvertes = new Map(); // `${onglet}:${catégorie}` → dépliée ?
  const calquesOuverts = new Set(); // 0.440.0 : listes « Calques » dépliées (id des éléments)
  let tiroirOuvert = false;
  let panneauReplie = false;
  let prevu = false;
  let signature = '';
  let poseEtiquette = false; // 0.384.0 : le prochain toucher sur la 3D pose une étiquette
  // 0.421.0 (demande n° 85) : « 3D du stock » : seulement ces surfaces ({ ids: Set, titre }), rien d'autre ; null = tout.
  let seulement = null;

  /** Données à montrer : tout, ou seulement les surfaces choisies (« 3D du stock »). */
  function donnees() {
    if (!seulement) return obtenirDonnees();
    const d = obtenirDonnees({ surfacesIds: seulement.ids });
    return { surfaces: (d.surfaces ?? []).filter((s) => seulement.ids.has(s.id)) };
  }

  /** Bandeau « Seulement … · Tout afficher » en haut de la 3D (0.421.0). */
  function montrerBandeauSeulement() {
    const zone = fenetre?.querySelector('.zone-3d');
    if (!zone) return;
    zone.querySelector('.bandeau-seulement-3d')?.remove();
    if (!seulement) return;
    const bandeau = document.createElement('div');
    bandeau.className = 'bandeau-seulement-3d';
    bandeau.innerHTML = `<span>${echapper(seulement.titre)}</span><button type="button" class="bouton-secondaire" data-action="tout-afficher">Tout afficher</button>`;
    zone.append(bandeau);
  }

  function creer() {
    fenetre = document.createElement('dialog');
    fenetre.className = `fenetre-coupe fenetre-vue3d ${fenetreEnPleinEcran() ? 'plein-ecran' : 'flottante'}`;
    fenetre.setAttribute('aria-label', 'Vue 3D');
    fenetre.innerHTML = `
      <div class="barre-coupe">
        <strong>▣ 3D</strong> ${bulle('fenetre3d')}
        <span class="espace"></span>
        <button type="button" class="bouton-secondaire bouton-tiroir-3d" data-action="tiroir" aria-expanded="false">⚙ Réglages</button>
        ${fenetreEnPleinEcran() ? '' : '<button type="button" class="bouton-barre" data-action="autre-fenetre" title="Ouvrir la 3D dans une fenêtre à part (à glisser sur un 2e écran)" aria-label="Fenêtre à part">⧉</button>'}
        <button type="button" class="bouton-barre" data-action="fermer" aria-label="Fermer la vue 3D" title="Fermer">✕</button>
      </div>
      <div class="corps-coupe">
        <div class="zone-3d">
          <canvas class="toile-vue3d" aria-label="Vue 3D du projet"></canvas>
          <div class="boussole-3d" aria-hidden="true"><span>N</span></div>
          <div class="outils-vue3d">
            <button type="button" class="bouton-barre" data-action="recentrer" title="Recentrer (vue de départ)" aria-label="Recentrer">⌖</button>
            <button type="button" class="bouton-barre" data-action="dessus" title="Vu de dessus" aria-label="Vu de dessus">⤓</button>
            <button type="button" class="bouton-barre" data-action="zoom-plus" aria-label="Zoomer">＋</button>
            <button type="button" class="bouton-barre" data-action="zoom-moins" aria-label="Dézoomer">−</button>
            <button type="button" class="bouton-barre" data-action="image" title="Exporter (image, PDF, DXF 3D)" aria-label="Exporter">⇩</button>
          </div>
          <p class="vide-3d" hidden></p>
        </div>
        <button type="button" class="bouton-replier-panneau" data-action="replier" aria-expanded="true" title="Replier ou déplier les réglages">▸</button>
        <aside class="panneau-coupe panneau-3d"></aside>
      </div>`;
    document.body.append(fenetre);
    fenetre.addEventListener('cancel', (evenement) => {
      evenement.preventDefault();
      fermer();
    });
    fenetre.addEventListener('click', cliquer);
    fenetre.addEventListener('change', changer);
    fenetre.addEventListener('input', changer);
    // 0.374.0 : catégories dépliées / repliées, gardées quand le panneau est refait.
    fenetre.addEventListener('toggle', (evenement) => {
      const cle = evenement.target.getAttribute?.('data-categorie-3d'); // (« dataset.categorie3d » ne lisait rien : chiffre après le tiret)
      if (cle) categoriesOuvertes.set(cle, evenement.target.open);
      const plan = evenement.target.getAttribute?.('data-calques-3d');
      if (plan) (evenement.target.open ? calquesOuverts.add(plan) : calquesOuverts.delete(plan));
    }, true);
    if (fenetre.classList.contains('flottante')) installerFenetreFlottante(fenetre, { cle: CLE_POSITION, selecteurBarre: '.barre-coupe' });
    // 0.384.0 : poser une étiquette = un toucher (sans glisser) sur la 3D quand « ＋ Poser une étiquette » est allumé.
    const toile = fenetre.querySelector('.toile-vue3d');
    let depart = null;
    toile.addEventListener('pointerdown', (ev) => { depart = { x: ev.clientX, y: ev.clientY }; });
    toile.addEventListener('pointerup', (ev) => {
      if (!poseEtiquette || !depart || Math.hypot(ev.clientX - depart.x, ev.clientY - depart.y) > 6) return;
      depart = null;
      poserEtiquette(ev.clientX, ev.clientY);
    });
  }

  const etiquettes = () => etiquettesValables(obtenirProjet()?.etiquettes3d);
  function montrerEtiquettes() {
    moteur?.etiquettes(etiquettes(), reglages.etiquettes !== false);
  }

  /** Étiquette au point touché : on demande le texte, puis elle est rangée dans le projet (partagée par Drive). */
  async function poserEtiquette(x, y) {
    if (!moteur || lectureSeule()) return;
    const point = moteur.pointSous(x, y);
    if (!point) return message('Touchez une surface, un bâtiment ou un objet pour y poser l\'étiquette.');
    poseEtiquette = false;
    afficherPanneau();
    const texte = await demanderTexte({ titre: 'Texte de l\'étiquette' });
    const e = nouvelleEtiquette3d({ texte, point, auteur: auteur() });
    if (!e) return;
    const projet = obtenirProjet();
    projet.etiquettes3d = [...(projet.etiquettes3d ?? []), e];
    if (reglages.etiquettes === false) { reglages.etiquettes = true; ecrireReglages(reglages); }
    quandChange();
    montrerEtiquettes();
    afficherPanneau();
  }

  async function renommerEtiquette(id) {
    const e = (obtenirProjet()?.etiquettes3d ?? []).find((x) => x.id === id);
    if (!e || lectureSeule()) return;
    const texte = await demanderTexte({ titre: 'Texte de l\'étiquette', valeur: e.texte });
    if (!texte?.trim()) return;
    e.texte = texte.trim().slice(0, 80);
    quandChange();
    montrerEtiquettes();
    afficherPanneau();
  }

  function supprimerEtiquette(bouton) {
    if (lectureSeule()) return;
    if (bouton.dataset.confirmer !== 'oui') {
      bouton.dataset.confirmer = 'oui';
      bouton.textContent = 'Supprimer ? Toucher encore';
      return;
    }
    const projet = obtenirProjet();
    projet.etiquettes3d = (projet.etiquettes3d ?? []).filter((x) => x.id !== bouton.dataset.id);
    quandChange();
    montrerEtiquettes();
    afficherPanneau();
  }

  /**
   * Ouvre la 3D. options.seulement (0.421.0, « 3D du stock ») : { ids (ids des surfaces), titre } : la 3D ne montre que ces
   * surfaces, avec « Tout afficher » pour revenir à la 3D complète ; sans : tout ce qui est montré sur le plan.
   */
  function ouvrir(options = {}) {
    // 0.514.0 (n° 158) : seulement.couleurs (« altitude ») : les couleurs de ces surfaces, sans changer les réglages gardés.
    seulement = options.seulement ? { ids: new Set(options.seulement.ids), titre: options.seulement.titre ?? '', couleurs: options.seulement.couleurs ?? null } : null;
    signature = '';
    return afficher();
  }

  async function afficher() {
    if (autreFenetre && !autreFenetre.closed) autreFenetre.focus();
    if (!fenetre) creer();
    // 0.377.0 : la fenêtre peut s'ouvrir dans une page plein écran (Plateformes) : une page modale bloque ce qui est derrière.
    const parent = obtenirParent() ?? document.body;
    if (fenetre.ownerDocument === document && fenetre.parentElement !== parent) {
      if (fenetre.open) fenetre.close();
      parent.append(fenetre);
    }
    if (!fenetre.open) fenetre.show(); // pas modale : le plan reste utilisable à côté (PC)
    preparerElements();
    afficherPanneau();
    if (!moteur) {
      const vide = fenetre.querySelector('.vide-3d');
      vide.hidden = false;
      vide.textContent = 'Chargement de la 3D…';
      try {
        const { creerScene3d } = await import('./moteur-3d.js');
        moteur = creerScene3d(fenetre.querySelector('.toile-vue3d'), { quandVueChange: tournerBoussole });
      } catch (erreur) {
        vide.textContent = `La 3D n'a pas pu être chargée (${erreur?.message ?? 'erreur inconnue'}). Avec une connexion, réessaie une fois : elle sera ensuite gardée sur l'appareil.`;
        return;
      }
      vide.hidden = true;
    }
    mettreDansLaScene();
  }

  function fermer() {
    moteur?.detruire();
    moteur = null;
    fenetre?.remove();
    fenetre = null;
    if (autreFenetre && !autreFenetre.closed) autreFenetre.close();
    autreFenetre = null;
  }

  /**
   * 0.376.0 (demande du 30.11) : la 3D dans une fenêtre à part du navigateur (PC), à glisser sur un 2e écran. La même
   * fenêtre 3D (réglages, vues, exports) y est déplacée ; le moteur est recréé dans la nouvelle fenêtre. Fermer cette
   * fenêtre ferme la 3D.
   */
  let autreFenetre = null;
  function sortirDansAutreFenetre() {
    if (!fenetre) return;
    const w = window.open('', 'topo-vue-3d', 'width=1200,height=800');
    if (!w) return message('Le navigateur a bloqué la nouvelle fenêtre : autorisez les fenêtres pour ce site, puis réessayez.');
    autreFenetre = w;
    const doc = w.document;
    doc.title = 'Topo — 3D';
    doc.head.innerHTML = '<meta charset="utf-8">';
    for (const el of document.querySelectorAll('link[rel="stylesheet"], style')) {
      if (el.tagName === 'LINK') {
        const l = doc.createElement('link');
        l.rel = 'stylesheet';
        l.href = el.href; // adresse complète (la nouvelle fenêtre n'a pas d'adresse de base)
        doc.head.append(l);
      } else doc.head.append(el.cloneNode(true));
    }
    doc.body.className = 'corps-autre-fenetre-3d';
    doc.body.replaceChildren();
    moteur?.detruire();
    moteur = null;
    if (fenetre.open) fenetre.close();
    fenetre.classList.remove('flottante');
    fenetre.classList.add('dans-autre-fenetre');
    fenetre.removeAttribute('style');
    fenetre.querySelector('[data-action="autre-fenetre"]')?.remove();
    doc.body.append(doc.adoptNode(fenetre));
    const quandFermee = () => {
      if (autreFenetre === w) {
        autreFenetre = null;
        fermer();
      }
    };
    w.addEventListener('pagehide', quandFermee);
    // 0.412.0 (n° 68) : Topo Bureau ne prévient pas toujours (« pagehide ») quand on ferme la fenêtre : on regarde aussi.
    const veille = setInterval(() => {
      if (autreFenetre !== w) clearInterval(veille);
      else if (w.closed) {
        clearInterval(veille);
        quandFermee();
      }
    }, 1000);
    afficher();
  }

  /** Le projet a changé : on refait la scène (une fois par image), si la fenêtre est ouverte. */
  function rafraichir() {
    if (!fenetre?.open || prevu) return;
    prevu = true;
    requestAnimationFrame(() => {
      prevu = false;
      if (!fenetre?.open) return;
      // On ne refait la scène que si ce qui est montré a changé (pas à chaque petite modification du projet).
      if (signatureDe(donnees()) === signature) return;
      preparerElements();
      afficherPanneau();
      mettreDansLaScene();
    });
  }

  /** Éléments de la scène, depuis le projet (règle du Z pour les points et les lignes 2D). */
  function preparerElements() {
    const d = donnees();
    signature = signatureDe(d);
    elements = [];
    // 0.374.0 : une surface (terrain…) est retirée sous les plateformes montrées, sinon elle les cache (déblai).
    const sousPlateformes = (d.surfaces ?? []).filter((s) => s.type === 'plateforme').flatMap((s) => s.triangles);
    for (const s0 of d.surfaces ?? []) {
      const s = s0.type === 'plateforme' || !sousPlateformes.length ? s0 : { ...s0, triangles: trianglesHorsEmprise(s0.triangles, sousPlateformes) };
      if (s.triangles.length) elements.push({ id: `s:${s.id}`, nom: s.nom, sorte: 'surface', plateforme: s.type === 'plateforme', swisstopo: s.type === 'swisstopo', etape: s.etape ?? null, couleur: RVB_EN_HEX(couleurCoupe(s.nature)), triangles: s.triangles });
    }
    for (const m of d.maquettes ?? []) {
      const triangles = trianglesMaquette(m.maquette, { cachees: m.cache }).map((x) => x.t);
      if (triangles.length) elements.push({ id: `m:${m.id}`, nom: m.nom, sorte: 'maquette', batiments: Boolean(m.batiments), couleur: m.batiments ? COULEUR_BATIMENTS : COULEUR_IFC, triangles });
    }
    const points = pointsPoses(d.points ?? [], altitudeReference);
    if (points.length) elements.push({ id: 'points', nom: `Points (${points.length})`, sorte: 'points', couleur: COULEUR_POINTS, points });
    const reseaux = (d.reseaux ?? []).filter((r) => r.sommets?.length >= 2);
    // 0.543.0 (n° 202) : chambres des levés chantier : un cylindre (tube debout) du fond au tampon.
    const chambres = (d.chambres ?? []).filter((c) => c.tampon > c.fond);
    if (reseaux.length || chambres.length) {
      elements.push({
        id: 'reseaux', nom: 'Réseaux', sorte: 'reseaux', couleur: '#db2777',
        // 0.414.0 (n° 66) : un tube par tronçon (le diamètre peut changer d'un tronçon à l'autre).
        tubes: reseaux.flatMap((r) => r.sommets.slice(1).map((b, i) => {
          const a = r.sommets[i];
          const d = diametreDuSegment(r, i) ?? 0.2;
          return { couleur: couleurDuReseau(r), rayon: d / 2, points: [a, b].map((p) => ({ est: p.est, nord: p.nord, altitude: p.fe + d / 2 })) };
        })).concat(chambres.map((c) => ({ couleur: c.couleur, rayon: c.rayon, points: [{ est: c.est, nord: c.nord, altitude: c.fond }, { est: c.est, nord: c.nord, altitude: c.tampon }] }))),
      });
    }
    const coupes = (d.coupes ?? []).filter((c) => c.debut && c.fin);
    if (coupes.length) elements.push({ id: 'coupes', nom: `Coupes (${coupes.length})`, sorte: 'coupes', couleur: '#f97316', coupes: coupes.map((c) => ({ debut: c.debut, fin: c.fin, couleur: c.couleur ?? '#f97316' })) });
    // Cadre : sans les plans 2D (un cadastre peut couvrir des kilomètres) ; avec eux s'il n'y a rien d'autre.
    const sommets = elements.flatMap((e) => e.triangles?.flat() ?? e.points ?? e.tubes?.flatMap((t) => t.points) ?? []);
    // 0.383.0 : plans de chantier (phase montrée) : engins, grues, installations… posés sur la surface de référence,
    // sinon à l'altitude la plus basse de ce qui est montré.
    const chantiers = d.chantiers ?? [];
    if (chantiers.length) {
      const altBas = sommets.length ? cadreDesSommets(sommets)?.altMin ?? 0 : 0;
      const sol = (est, nord) => altitudeReference?.(est, nord) ?? null;
      for (const e of elementsChantier(chantiers, d.bib ?? [], sol, altBas, d.solDeZone ?? null)) {
        if (chantiers.length > 1) e.nom = `${e.plan} · ${e.nom}`;
        elements.push(e);
        sommets.push(...e.sommets);
      }
    }
    const plans = (d.plans ?? []).filter((p) => p.lignes?.length);
    const cadre = cadreDesSommets(sommets.length ? sommets : plans.flatMap((p) => p.lignes.flatMap((l) => l.points)));
    for (const p of plans) {
      // 0.440.0 (n° 116) : calques montrés dans la 3D : comme sur le plan, sauf ceux changés ici (reglages.calques3d).
      const choix = reglages.calques3d?.[p.id] ?? {};
      const calques = (p.calques ?? []).map((c) => ({ ...c, couleur: p.lignes.find((l) => l.calque === c.nom)?.couleur || c.couleur || null, montre: choix[c.nom] ?? c.visible }));
      const caches = new Set(calques.filter((c) => !c.montre).map((c) => c.nom));
      const lignes = lignesPosees(p.lignes.filter((l) => !caches.has(l.calque)), altitudeReference, { pas: Math.max(0.5, (cadre?.taille ?? 100) / 400), altitudeAPlat: cadre?.altMin ?? 0 });
      elements.push({ id: `p:${p.id}`, nom: p.nom, sorte: 'lignes', couleur: '#1f2937', lignes, calques, dossier: (p.sousDossiers ?? [])[0] ?? null });
    }
    elements.cadre = cadre;
  }

  // Modèles du chantier (0.417.0) : « simple » (les modèles d'avant, rapides) ou « realiste ». Sans choix de l'utilisateur :
  // réalistes sur PC, simples sur tablette et téléphone (fenêtre en plein écran), où ils pourraient ramer.
  let realiste = null;
  let chargementRealiste = null;
  const modelesChoisis = () => (reglages.modeles === 'simple' || reglages.modeles === 'realiste' ? reglages.modeles : fenetreEnPleinEcran() ? 'simple' : 'realiste');

  function mettreDansLaScene() {
    if (!moteur) return;
    const vide = fenetre.querySelector('.vide-3d');
    if (!elements.cadre || elements.length === 0) {
      vide.hidden = false;
      vide.textContent = 'Rien à montrer en 3D : aucune surface, maquette, point, plan ni plan de chantier montré sur le plan.';
      return;
    }
    vide.hidden = true;
    // 0.417.0 : modèles du chantier « Réalistes » : chargés à la demande (gros fichier), les simples en attendant
    const veutRealiste = modelesChoisis() === 'realiste' && elements.some((e) => e.sorte === 'chantier');
    if (veutRealiste && !realiste && !chargementRealiste) {
      chargementRealiste = import('./realiste/branchement.js').then((m) => {
        realiste = m;
        mettreDansLaScene();
      }).catch(() => {
        message('Les modèles réalistes n\'ont pas pu être chargés (hors ligne ?) : modèles simples gardés.');
      }).finally(() => { chargementRealiste = null; });
    }
    moteur.mettre(elements, elements.cadre, { couleurs: seulement?.couleurs ?? reglages.couleurs, realiste: veutRealiste ? realiste : null });
    appliquerReglages();
    montrerBandeauSeulement();
    poserImages();
    montrerEtiquettes();
  }

  /**
   * Photo aérienne swisstopo (0.372.0) sur les éléments où elle est choisie (reglages.images[id] = 'ortho') : surfaces, et
   * toits des maquettes (bâtiments 3D, IFC). Les tuiles viennent d'internet (gardées en mémoire tant que l'appli est ouverte).
   */
  function poserImages() {
    const fine = !fenetreEnPleinEcran(); // PC : 4096 pixels de côté au plus ; tablette : 2048 (mémoire)
    for (const e of elements) {
      if (!(e.sorte === 'surface' || e.sorte === 'maquette')) continue;
      if (imageDeLElement(e, reglages.images) !== 'ortho') {
        moteur?.habiller(e.id, null);
        continue;
      }
      const zone = zoneDesSommets(e.triangles.flat());
      const scene = moteur;
      mosaiqueOrtho(zone, { maxPixels: fine ? 4096 : 2048, progres: (n, total) => n < total && message(`Photo aérienne : ${n} / ${total} tuiles…`) })
        .then((image) => {
          if (scene !== moteur) return; // la fenêtre a été fermée entre-temps
          moteur.habiller(e.id, image);
          if (image.manquantes) message(`Photo aérienne : ${image.manquantes} tuile(s) manquante(s) (gris)`);
        })
        .catch((erreur) => message(`Pas de photo aérienne sur « ${e.nom} » : ${erreur.message}`));
    }
  }

  function appliquerReglages() {
    ecrireReglages(reglages);
    // « 3D du stock » (0.421.0) : les surfaces choisies sont montrées même si elles étaient cachées dans les réglages.
    const cachees = seulement ? reglages.cachees.filter((id) => !seulement.ids.has(id.replace(/^s:/, ''))) : reglages.cachees;
    moteur?.regler({ ...reglages, cachees: new Set(cachees) });
  }

  /** Flèche du nord : tourne comme la caméra. */
  function tournerBoussole() {
    const boussole = fenetre?.querySelector('.boussole-3d');
    if (boussole && moteur) boussole.style.transform = `rotate(${-moteur.cap()}deg)`;
  }

  function cliquer(evenement) {
    const cible = evenement.target.closest('[data-action]');
    if (!cible) return;
    const action = cible.dataset.action;
    if (action === 'fermer') return fermer();
    if (action === 'autre-fenetre') return sortirDansAutreFenetre();
    if (action === 'tiroir') {
      tiroirOuvert = !tiroirOuvert;
      return afficherPanneau();
    }
    if (action === 'replier') {
      panneauReplie = !panneauReplie;
      return afficherPanneau();
    }
    if (action === 'onglet') {
      onglet = cible.dataset.onglet;
      return afficherPanneau();
    }
    if (!moteur) return;
    if (action === 'tout-afficher') {
      // 0.421.0 : retour à la 3D complète (ce qui est montré sur le plan).
      seulement = null;
      preparerElements();
      afficherPanneau();
      mettreDansLaScene();
      moteur?.recentrer();
      return;
    }
    if (action === 'recentrer') moteur.recentrer();
    else if (action === 'dessus') moteur.dessus();
    else if (action === 'zoom-plus') moteur.zoomer(0.7);
    else if (action === 'zoom-moins') moteur.zoomer(1 / 0.7);
    else if (action === 'image') exporter();
    else if (action === 'vue-enregistrer') enregistrerVue();
    else if (action === 'calques-comme-plan') {
      const choix = { ...(reglages.calques3d ?? {}) };
      delete choix[cible.dataset.plan];
      reglages.calques3d = choix;
      ecrireReglages(reglages);
      refaireLaScene();
    }
    else if (action === 'vue-aller') allerALaVue(cible.dataset.id);
    else if (action === 'vue-renommer') renommerVue(cible.dataset.id);
    else if (action === 'vue-supprimer') supprimerVue(cible);
    else if (action === 'etiquette-poser') {
      if (lectureSeule()) return;
      poseEtiquette = !poseEtiquette;
      if (poseEtiquette) message('Touchez l\'endroit de la 3D où poser l\'étiquette.');
      afficherPanneau();
    } else if (action === 'etiquette-renommer') renommerEtiquette(cible.dataset.id);
    else if (action === 'etiquette-supprimer') supprimerEtiquette(cible);
  }

  const vues = () => obtenirProjet()?.vues3d ?? [];

  /** « ＋ Enregistrer cette vue » : caméra et tous les réglages, rangés dans le projet (pour tout le monde, par Drive). */
  async function enregistrerVue() {
    if (lectureSeule()) return;
    const camera = moteur.lireCamera();
    if (!camera) return;
    const nom = await demanderTexte({ titre: 'Nom de la vue', valeur: `Vue ${vues().length + 1}` });
    if (!nom?.trim()) return;
    const projet = obtenirProjet();
    projet.vues3d = [...(projet.vues3d ?? []), nouvelleVue3d({ nom: nom.trim(), camera, reglages, auteur: auteur() })];
    quandChange();
    message(`Vue « ${nom.trim()} » enregistrée dans le projet`);
    afficherPanneau();
  }

  /** Remet la vue : réglages (éléments, transparences, fond, images…) puis caméra. */
  function allerALaVue(id) {
    const vue = vues().find((v) => v.id === id);
    if (!vue || !moteur) return;
    const couleursAvant = reglages.couleurs;
    reglages = { ...reglagesDeLaVue(vue, reglages), modeles: reglages.modeles }; // le choix simple / réaliste reste celui de l'appareil
    ecrireReglages(reglages);
    if (reglages.couleurs !== couleursAvant) mettreDansLaScene();
    else {
      appliquerReglages();
      poserImages();
    }
    moteur.ecrireCamera(vue.camera);
    afficherPanneau();
  }

  async function renommerVue(id) {
    const vue = vues().find((v) => v.id === id);
    if (!vue || lectureSeule()) return;
    const nom = await demanderTexte({ titre: 'Nouveau nom de la vue', valeur: vue.nom });
    if (!nom?.trim()) return;
    vue.nom = nom.trim();
    quandChange();
    afficherPanneau();
  }

  /** Supprimer : un 2e toucher confirme (pas de confirm()). */
  function supprimerVue(bouton) {
    if (lectureSeule()) return;
    if (bouton.dataset.confirmer !== 'oui') {
      bouton.dataset.confirmer = 'oui';
      bouton.textContent = 'Supprimer ? Toucher encore';
      return;
    }
    const projet = obtenirProjet();
    projet.vues3d = (projet.vues3d ?? []).filter((v) => v.id !== bouton.dataset.id);
    quandChange();
    afficherPanneau();
  }

  function changer(evenement) {
    const c = evenement.target;
    const champ = c.dataset.champ;
    if (!champ) return;
    if (champ === 'opacite') {
      // Glissière « Trans. » : 0 % = opaque, 90 % = presque invisible.
      reglages.opacites = { ...reglages.opacites, [c.dataset.id]: 1 - Number(c.value) / 100 };
      const texte = fenetre.querySelector(`[data-vivant-opacite="${CSS.escape(c.dataset.id)}"]`);
      if (texte) texte.textContent = `${c.value} %`;
      return appliquerReglages();
    }
    if (champ === 'opacite-categorie') {
      // 0.374.0 : transparence de toute une catégorie.
      const ids = idsDeCategorie(c.dataset.cle);
      const opacites = { ...reglages.opacites };
      for (const id of ids) opacites[id] = 1 - Number(c.value) / 100;
      reglages.opacites = opacites;
      const texte = fenetre.querySelector(`[data-vivant-categorie="${CSS.escape(c.dataset.cle)}"]`);
      if (texte) texte.textContent = `${c.value} %`;
      appliquerReglages();
      if (evenement.type === 'change') afficherPanneau();
      return;
    }
    if (evenement.type === 'input') return; // le reste : seulement au « change »
    if (champ === 'dossier-3d') {
      const cachees = new Set(reglages.cachees);
      for (const id of c.dataset.ids.split('|')) (c.checked ? cachees.delete(id) : cachees.add(id));
      reglages.cachees = [...cachees];
      appliquerReglages();
      return afficherPanneau();
    }
    if (champ === 'calque-3d') {
      if (evenement.type === 'input') return; // une case envoie « input » puis « change » : une seule fois
      // 0.440.0 (n° 116) : calque d'un plan montré / caché dans la 3D seulement (le plan ne change pas).
      const choix = { ...(reglages.calques3d ?? {}) };
      choix[c.dataset.plan] = { ...(choix[c.dataset.plan] ?? {}), [c.dataset.calque]: c.checked };
      reglages.calques3d = choix;
      ecrireReglages(reglages);
      return refaireLaScene();
    }
    if (champ === 'categorie') {
      const cachees = new Set(reglages.cachees);
      for (const id of idsDeCategorie(c.dataset.cle)) (c.checked ? cachees.delete(id) : cachees.add(id));
      reglages.cachees = [...cachees];
      appliquerReglages();
      return afficherPanneau();
    }
    if (champ === 'image-categorie') {
      if (!c.value) return;
      const images = { ...reglages.images };
      for (const id of idsDeCategorie(c.dataset.cle, true)) images[id] = c.value === 'aucune' ? '' : c.value;
      reglages.images = images;
      ecrireReglages(reglages);
      poserImages();
      return afficherPanneau();
    }
    if (champ === 'element') {
      const cachees = new Set(reglages.cachees);
      if (c.checked) cachees.delete(c.dataset.id);
      else cachees.add(c.dataset.id);
      reglages.cachees = [...cachees];
      appliquerReglages();
      return afficherPanneau(); // la case « tout » de la catégorie suit
    } else if (champ === 'fond') reglages.fond = c.value;
    else if (champ === 'grille' || champ === 'axes') reglages[champ] = c.checked;
    else if (champ === 'etiquettes') {
      reglages.etiquettes = c.checked;
      ecrireReglages(reglages);
      return montrerEtiquettes();
    }
    else if (champ === 'exageration') reglages.exageration = Number(c.value);
    else if (champ === 'image') {
      reglages.images = { ...reglages.images, [c.dataset.id]: c.value };
      ecrireReglages(reglages);
      return poserImages();
    } else if (champ === 'modeles') {
      reglages.modeles = c.value;
      ecrireReglages(reglages);
      return mettreDansLaScene();
    } else if (champ === 'couleurs') {
      reglages.couleurs = c.value;
      ecrireReglages(reglages);
      return mettreDansLaScene();
    } else return;
    appliquerReglages();
  }

  /** Ids des éléments d'une catégorie (habillables : seulement surfaces et maquettes, onglet Images). */
  function idsDeCategorie(cle, habillables = false) {
    const liste = habillables ? elements.filter((e) => e.sorte === 'surface' || e.sorte === 'maquette') : elements;
    return rangerParCategorie(liste).find((c) => c.cle === cle)?.elements.map((e) => e.id) ?? [];
  }

  /**
   * 0.374.0 : éléments rangés en catégories repliables (case « tout », nombre, réglage de toute la catégorie en tête),
   * plateformes regroupées par étape. ligne(e) : html d'un élément ; tete(c) : html en tête de la catégorie.
   */
  /** 0.440.0 (n° 116) : calques d'un plan DXF dans la 3D (cases ; « Comme le plan » remet ceux du plan). */
  function htmlCalques3d(e) {
    if (e.sorte !== 'lignes' || (e.calques?.length ?? 0) < 2) return '';
    const planId = e.id.slice(2);
    const montres = e.calques.filter((c) => c.montre).length;
    const ouvert = calquesOuverts.has(e.id);
    return `<details class="calques-3d" data-calques-3d="${echapper(e.id)}" ${ouvert ? 'open' : ''}>
        <summary>Calques <span class="nombre-categorie">${montres} / ${e.calques.length}</span></summary>
        ${e.calques.map((c) => `<label class="case"><input type="checkbox" data-champ="calque-3d" data-plan="${echapper(planId)}" data-calque="${echapper(c.nom)}" ${c.montre ? 'checked' : ''} />
          <span class="carre-legende" style="background: ${echapper(c.couleur || '#1f2937')}"></span>${echapper(c.nom)}</label>`).join('')}
        ${reglages.calques3d?.[planId] ? `<button type="button" class="bouton-lien" data-action="calques-comme-plan" data-plan="${echapper(planId)}">Comme le plan</button>` : ''}
      </details>`;
  }

  /** Refait les éléments et la scène (calques changés), sans bouger la vue. */
  function refaireLaScene() {
    preparerElements();
    afficherPanneau();
    mettreDansLaScene();
  }

  function htmlCategories(liste, ligne, tete) {
    const cachees = new Set(reglages.cachees);
    return rangerParCategorie(liste).map((c) => {
      const cle = `${onglet}:${c.cle}`;
      const ouverte = categoriesOuvertes.get(cle) ?? c.elements.length <= REPLIEE_AU_DELA;
      const montres = c.elements.filter((e) => !cachees.has(e.id)).length;
      const caseTout = onglet === 'elements'
        ? `<input type="checkbox" data-champ="categorie" data-cle="${c.cle}" ${montres === c.elements.length ? 'checked' : ''} ${montres > 0 && montres < c.elements.length ? 'data-partiel="oui"' : ''} aria-label="Tout montrer ou cacher : ${echapper(c.titre)}" />`
        : '';
      // 0.440.0 (n° 116) : les plans sont rangés par sous-dossier, avec une case pour montrer / cacher tout le sous-dossier.
      const groupes = c.cle === 'plateformes' ? parEtape(c.elements)
        : c.cle === 'plans' && c.elements.some((e) => e.dossier) ? parEtape(c.elements.map((e) => ({ ...e, etape: e.dossier ?? 'Sans sous-dossier' }))).map((g) => ({ ...g, dossier: true }))
        : [{ etape: null, elements: c.elements }];
      const titreGroupe = (g) => {
        if (!g.dossier || onglet !== 'elements') return `<p class="etape-3d">${echapper(g.etape)}</p>`;
        const montres = g.elements.filter((e) => !cachees.has(e.id)).length;
        return `<label class="case etape-3d dossier-3d"><input type="checkbox" data-champ="dossier-3d" data-ids="${echapper(g.elements.map((e) => e.id).join('|'))}" ${montres === g.elements.length ? 'checked' : ''} ${montres > 0 && montres < g.elements.length ? 'data-partiel="oui"' : ''} />📁 ${echapper(g.etape)}</label>`;
      };
      const corps = groupes.map((g) => `${g.etape ? titreGroupe(g) : ''}${g.elements.map(ligne).join('')}`).join('');
      return `<details class="categorie-3d" data-categorie-3d="${cle}" ${ouverte ? 'open' : ''}>
          <summary class="titre-categorie-3d">${caseTout}<span>${echapper(c.titre)}</span><span class="nombre-categorie">${c.elements.length}</span></summary>
          ${c.elements.length > 1 ? tete(c) : ''}${corps}
        </details>`;
    }).join('');
  }

  function afficherPanneau() {
    if (!fenetre) return;
    const pleinEcran = fenetre.classList.contains('plein-ecran');
    const corps = fenetre.querySelector('.corps-coupe');
    corps.classList.toggle('panneau-replie', panneauReplie && !pleinEcran);
    corps.classList.toggle('tiroir-ouvert', pleinEcran && tiroirOuvert);
    fenetre.querySelector('.bouton-tiroir-3d').hidden = !pleinEcran;
    fenetre.querySelector('.bouton-tiroir-3d').setAttribute('aria-expanded', String(tiroirOuvert));
    const replier = fenetre.querySelector('[data-action="replier"]');
    replier.hidden = pleinEcran;
    replier.innerHTML = panneauReplie ? '<span>◂</span><span class="mot-repli">Réglages</span>' : '▸';
    const cachees = new Set(reglages.cachees);
    const options = (liste, valeur) => liste.map(([v, t]) => `<option value="${v}" ${String(v) === String(valeur) ? 'selected' : ''}>${echapper(t)}</option>`).join('');
    const ongletBouton = (cle, texte) => `<button type="button" class="onglet-coupe ${onglet === cle ? 'actif' : ''}" data-action="onglet" data-onglet="${cle}" aria-selected="${onglet === cle}" role="tab">${texte}</button>`;
    const habillables = elements.filter((e) => e.sorte === 'surface' || e.sorte === 'maquette');
    const contenu = onglet === 'etiquettes'
      ? `<label class="case"><input type="checkbox" data-champ="etiquettes" ${reglages.etiquettes !== false ? 'checked' : ''} /> Montrer les étiquettes</label>
        <div class="ligne-coupe"><button type="button" class="${poseEtiquette ? 'bouton actif' : 'bouton'}" data-action="etiquette-poser" aria-pressed="${poseEtiquette}">${poseEtiquette ? 'Touchez la 3D… (toucher ici pour arrêter)' : '＋ Poser une étiquette'}</button></div>
        ${etiquettes().length === 0 ? '<p class="vide">Aucune étiquette dans ce projet.</p>' : etiquettes().map((e) => `
        <div class="vue-enregistree">
          <span class="texte-etiquette-3d">${echapper(e.texte)}</span>
          <button type="button" class="bouton-lien" data-action="etiquette-renommer" data-id="${echapper(e.id)}" aria-label="Changer le texte">✎</button>
          <button type="button" class="bouton-lien" data-action="etiquette-supprimer" data-id="${echapper(e.id)}" aria-label="Supprimer l'étiquette">✕</button>
        </div>`).join('')}`
      : onglet === 'vues'
      ? `${vues().length === 0 ? '<p class="vide">Aucune vue enregistrée dans ce projet.</p>' : vues().map((v) => `
        <div class="vue-enregistree">
          <button type="button" class="bouton-secondaire" data-action="vue-aller" data-id="${echapper(v.id)}">▶ ${echapper(v.nom)}</button>
          <button type="button" class="bouton-lien" data-action="vue-renommer" data-id="${echapper(v.id)}" aria-label="Renommer la vue">✎</button>
          <button type="button" class="bouton-lien" data-action="vue-supprimer" data-id="${echapper(v.id)}" aria-label="Supprimer la vue">✕</button>
        </div>`).join('')}
        <div class="ligne-coupe"><button type="button" class="bouton" data-action="vue-enregistrer">＋ Enregistrer cette vue</button></div>`
      : onglet === 'images'
      ? (habillables.length === 0 ? '<p class="vide">Aucune surface ni maquette.</p>' : htmlCategories(habillables, (e) => `
        <div class="ligne-coupe"><span>${echapper(e.nom)}${e.sorte === 'maquette' ? ' (toits)' : ''}</span>
          <select data-champ="image" data-id="${echapper(e.id)}">${options([['', 'Aucune'], ['ortho', 'Photo aérienne swisstopo']], imageDeLElement(e, reglages.images))}</select></div>`, (c) => `
        <div class="ligne-coupe tete-categorie-3d"><span>Toute la catégorie</span>
          <select data-champ="image-categorie" data-cle="${c.cle}"><option value="">…</option><option value="aucune">Aucune</option><option value="ortho">Photo aérienne swisstopo</option></select></div>`))
      : onglet === 'elements'
      ? (elements.length === 0 ? '<p class="vide">Rien à montrer.</p>' : htmlCategories(elements, (e) => {
        const trans = Math.round((1 - (reglages.opacites[e.id] ?? 1)) * 100);
        return `<div class="element-3d">
          <label class="case"><input type="checkbox" data-champ="element" data-id="${echapper(e.id)}" ${cachees.has(e.id) ? '' : 'checked'} />
            <span class="carre-legende" style="background: ${echapper(e.couleur)}"></span>${echapper(e.nom)}</label>
          <label class="reglette-3d"><span>Trans.</span><input type="range" min="0" max="90" step="5" value="${trans}" data-champ="opacite" data-id="${echapper(e.id)}" aria-label="Transparence de ${echapper(e.nom)}" /><span data-vivant-opacite="${echapper(e.id)}">${trans} %</span></label>
          ${htmlCalques3d(e)}
        </div>`;
      }, (c) => {
        // Transparence de toute la catégorie : celle du premier élément (les autres suivent quand on la change).
        const trans = Math.round((1 - (reglages.opacites[c.elements[0].id] ?? 1)) * 100);
        return `<label class="reglette-3d tete-categorie-3d"><span>Trans. de tout</span><input type="range" min="0" max="90" step="5" value="${trans}" data-champ="opacite-categorie" data-cle="${c.cle}" aria-label="Transparence de toute la catégorie ${echapper(c.titre)}" /><span data-vivant-categorie="${c.cle}">${trans} %</span></label>`;
      }))
      : `<div class="ligne-coupe"><span>Fond</span><select data-champ="fond">${options(CHOIX_FONDS, reglages.fond)}</select></div>
        <label class="case"><input type="checkbox" data-champ="grille" ${reglages.grille ? 'checked' : ''} /> Grille au sol</label>
        <label class="case"><input type="checkbox" data-champ="axes" ${reglages.axes ? 'checked' : ''} /> Axes (rouge Est, bleu Nord, vert haut)</label>
        <div class="ligne-coupe"><span>Hauteurs</span><select data-champ="exageration">${options(EXAGERATIONS_3D.map((v) => [v, `×${v}`]), reglages.exageration)}</select></div>
        <div class="ligne-coupe"><span>Couleurs des surfaces</span><select data-champ="couleurs">${options([['altitude', 'Selon l\'altitude'], ['element', 'Par élément']], reglages.couleurs)}</select></div>
        <div class="ligne-coupe"><span>Modèles du chantier ${bulle('modeles3d')}</span><select data-champ="modeles">${options([['simple', 'Simples (rapide)'], ['realiste', 'Réalistes']], modelesChoisis())}</select></div>`;
    fenetre.querySelector('.panneau-3d').innerHTML = `
      <div class="onglets-coupes onglets-3d" role="tablist">${ongletBouton('elements', 'Éléments')}${ongletBouton('images', 'Images')}${ongletBouton('affichage', 'Affichage')}${ongletBouton('etiquettes', 'Étiquettes')}${ongletBouton('vues', 'Vues')}</div>
      ${contenu}`;
    for (const c of fenetre.querySelectorAll('[data-partiel="oui"]')) c.indeterminate = true;
  }

  /**
   * Exporter (0.373.0) : image PNG ou PDF de ce que l'on voit, ou DXF 3D (MN95) des éléments montrés.
   * 0.404.0 (demande n° 39, étape 2) : dans la fenêtre Exporter commune (catégorie « Vues 3D »), réglée sur l'image.
   */
  /** PDF d'une page avec l'image de la vue 3D (cartouche de l'appli). */
  async function pdfDeLaVue(titre, note = '') {
    const png = await moteur.imagePng();
    const image = await new Promise((resoudre) => {
      const lecteur = new FileReader();
      lecteur.onload = () => resoudre(lecteur.result);
      lecteur.readAsDataURL(png);
    });
    const toile = fenetre.querySelector('.toile-vue3d');
    const { creerPdfVue3d } = await import('../export/pdf.js');
    return creerPdfVue3d({ image, largeur: toile.width, hauteur: toile.height, cartouche: obtenirCartouche() ?? {}, titre, note }).output('blob');
  }

  /**
   * 0.514.0 (n° 158) : image de la 3D de quelques surfaces seulement (stock de l'appli Stock, couleurs selon l'altitude),
   * pour l'export : ouvre la 3D comme « Vue 3D » (seulement : { ids, titre, couleurs }), attend le dessin, puis rend le
   * PDF (format 'pdf') ou le PNG (format 'png'). Renvoie null si la 3D n'a pas pu s'ouvrir.
   */
  async function imageSeulement(options, format = 'pdf') {
    const dejaOuverte = Boolean(fenetre?.open);
    await ouvrir({ seulement: options });
    if (!moteur) return null;
    for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
    const fichier = await (format === 'png' ? moteur.imagePng() : pdfDeLaVue(options.titre || 'Vue 3D'));
    // La 3D ouverte seulement pour l'image se referme (elle ne reste pas devant la fenêtre Exporter).
    if (!dejaOuverte) fermer();
    return fichier;
  }

  function exporter() {
    const imagePng = () => moteur.imagePng();
    const vue = {
      id: 'vue3d:ecran',
      nom: 'Vue 3D (ce que l\'on voit)',
      detail: reglages.exageration > 1 ? `hauteurs ×${reglages.exageration}` : '',
      defaut: true,
      fabriquer: {
        png: imagePng,
        dxf: () => genererDxf3d(elements, new Set(reglages.cachees)),
        pdf: () => pdfDeLaVue('Vue 3D', reglages.exageration > 1 ? `Hauteurs ×${reglages.exageration}.` : ''),
      },
    };
    ouvrirExporter?.({ format: 'png', ids: [vue.id], extras: { vues3d: [vue] } });
  }

  return { ouvrir, fermer, rafraichir, imageSeulement, estOuverte: () => Boolean(fenetre?.open) };
}
