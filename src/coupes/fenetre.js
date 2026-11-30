// Fenêtre Coupe (0.368.0, Intermédiaire, bouton « Coupe » du plan, à côté de « 3D ») : remplace l'ancien écran
// des coupes de Calculs › Volumes.
//  - Coupes en nombre libre (A, B, C…), chacune avec sa couleur, tracées sur le plan (2 touchers) ; sur le plan, on
//    glisse un bout ou tout le trait, la fenêtre suit en direct.
//  - Toutes les coupes se voient ensemble, l'une sous l'autre ; un onglet (ou un toucher sur une coupe) choisit celle
//    que l'on règle dans le panneau : coordonnées, sens du regard (« Inverser » échange début et fin), éléments
//    montrés (surfaces, points proches), distance des points, hauteurs ×1 à ×10, « dans le PDF ».
//  - Site PC / Topo Bureau / Topo Tablette : fenêtre flottante (déplacée par sa barre de titre, taille réglable),
//    le plan reste utilisable dessous. Tablette Android et téléphone : plein écran, panneau en tiroir (« ⚙ Réglages »).
//  - « ▾ » réduit la fenêtre en une barre en bas de l'écran (le plan se voit en entier) ; la barre la rouvre.
// Coordonnées : Est, Nord (m, MN95).
import { formaterNombre } from '../topo/format.js';
import { echapper } from '../outils/echapper.js';
import { bulle } from '../aide/bulles.js';
import { longueurCoupe, pointsPresDeCoupe, croisementsAvecLignes, lignesDeProfondeur, mesureDansCoupe } from '../topo/coupe.js';
import { coupeVerticale } from '../topo/ifc.js';
import { tuyauxSurCoupe, couleurDuType } from '../topo/reseau.js';
import { nouvelleCoupe, DISTANCES_POINTS, DISTANCE_POINTS_DEPART, PROFONDEURS } from './donnees.js';
import { altitudeAUtiliser } from '../topo/altitude-reference.js';
import { preparerDessinCoupe, coupeEnSvg, texteEchellesCoupe, couleurCoupe, EXAGERATIONS_COUPE } from './dessin.js';
import { estDansAppliAndroid, estDansAppliWindows } from '../android/pont.js';
import { ouvrirFenetreExport } from '../export/fenetre-export.js';
import { enregistrer } from '../export/ecran.js';
import { nomFichierExport } from '../outils/nom-fichier.js';
import { genererDxfCoupes } from './dxf-coupe.js';

// Styles du dessin écrits dans l'image PNG (les couleurs de style.css, sans variables).
const STYLE_IMAGE = `
  text { font: 3px sans-serif; fill: #5f6d77; }
  text.extremite { font-size: 4px; font-weight: 700; fill: #1b2b36; }
  .grille { stroke: #dde2e6; stroke-width: 0.15; }
  .axe { fill: none; stroke: #1b2b36; stroke-width: 0.3; }
  .profil { fill: none; stroke-width: 0.6; stroke-linejoin: round; }
  .profil.arriere { opacity: 0.3; stroke-width: 0.4; }
  .objet-coupe { stroke-width: 0.35; } polyline.objet-coupe { fill: none; } .objet-coupe.pale { opacity: 0.28; }
  .tuyau-coupe { stroke-width: 0.35; }
  .tranchee-coupe { fill: none; stroke: #92400e; stroke-width: 0.3; stroke-dasharray: 1 0.6; }
  .limite-coupe { stroke: #65a30d; stroke-width: 0.5; }
  .point-coupe { fill: #1b2b36; stroke: #ffffff; stroke-width: 0.25; } .point-coupe.pose { fill: #ffffff; stroke: #1b2b36; stroke-width: 0.35; }
  text.nom-point-coupe { font-size: 2.4px; fill: #1b2b36; }
  .mesure-coupe { stroke: #1b2b36; stroke-width: 0.3; stroke-dasharray: 1.2 0.6; }
  .bout-mesure-coupe { fill: #f6ab07; stroke: #1b2b36; stroke-width: 0.2; }
  text.texte-mesure-coupe { font-size: 2.6px; font-weight: 700; fill: #1b2b36; }`;

// Taille du dessin d'une coupe (mm de la viewBox, mis à la largeur de la fenêtre).
const DESSIN = { largeur: 170, hauteur: 70 };
const CLE_POSITION = 'topo-fenetre-coupe'; // position et taille de la fenêtre flottante (par appareil)

/** Vrai si la fenêtre s'ouvre en plein écran (tablette Android, téléphone, petit écran). */
function enPleinEcran() {
  return (estDansAppliAndroid() && !estDansAppliWindows() && !window.AppliAndroid?.estBureau) || !window.matchMedia('(min-width: 900px)').matches;
}

function lirePosition() {
  try {
    return JSON.parse(localStorage.getItem(CLE_POSITION) ?? 'null');
  } catch {
    return null;
  }
}

function ecrirePosition(position) {
  try {
    localStorage.setItem(CLE_POSITION, JSON.stringify(position));
  } catch {
    // rien : la fenêtre reprendra sa place de départ
  }
}

/**
 * Crée la fenêtre (cachée tant qu'on ne l'ouvre pas). Options :
 * - obtenirProjet() : projet ouvert (projet.coupes)
 * - obtenirSurfaces() : surfaces montrées sur le plan [{ id, nom, nature }]
 * - obtenirProfil(surfaceId, coupe) : lignes du profil de cette surface (voir profilSurface)
 * - obtenirPoints() : points montrés sur le plan [{ nom, est, nord, altitude }]
 * - altitudeReference(est, nord) : altitude de la surface de référence (m) ou null
 * - obtenirMaquettes() : maquettes IFC et bâtiments swisstopo 3D montrés (voir maquettesPourCoupe)
 * - obtenirReseaux() : réseaux du projet (projet.canalisations) ; obtenirLimites() : lignes du cadastre montré
 * - commencerTrace(coupe), arreterTrace(), traceEnCours() : tracé sur le plan (2 touchers)
 * - lectureSeule() : vrai si le projet ne peut pas être modifié (main Drive chez un autre) ; dit pourquoi
 * - quandChange() : après chaque modification
 * - obtenirCartouche() : cartouche de l'affaire (nom des fichiers, PDF) ; message(texte) : petit message à l'écran
 * Renvoie { ouvrir(idCoupe?), fermer(), rafraichir(), estOuverte(), reduire(), restaurer() }.
 */
export function creerFenetreCoupes(options) {
  const { obtenirCartouche, message, obtenirProjet, obtenirSurfaces, obtenirProfil, obtenirPoints, altitudeReference, obtenirMaquettes = () => [], obtenirReseaux = () => [], obtenirLimites = () => [], commencerTrace, arreterTrace, traceEnCours, lectureSeule, quandChange } = options;
  let fenetre = null;
  let choisie = null; // id de la coupe réglée dans le panneau
  let reduite = false;
  let tiroirOuvert = false;
  let panneauReplie = false;
  let prevu = false;
  let placeFlottante = null; // style de la fenêtre flottante pendant qu'elle est réduite
  let mesure = null; // outil Mesurer : { id (coupe), a: { distance, altitude } ou null }
  const dessins = new Map(); // dernier dessin de chaque coupe (pour l'outil Mesurer)

  const coupes = () => obtenirProjet()?.coupes ?? [];
  const coupeChoisie = () => coupes().find((c) => c.id === choisie) ?? coupes()[0] ?? null;

  function creer() {
    fenetre = document.createElement('dialog');
    fenetre.className = `fenetre-coupe ${enPleinEcran() ? 'plein-ecran' : 'flottante'}`;
    fenetre.setAttribute('aria-label', 'Coupes');
    document.body.append(fenetre);
    fenetre.addEventListener('cancel', (evenement) => {
      evenement.preventDefault();
      fermer();
    });
    fenetre.addEventListener('click', cliquer);
    fenetre.addEventListener('pointerdown', toucherDessin);
    fenetre.addEventListener('change', changer);
    if (fenetre.classList.contains('flottante')) {
      const position = lirePosition();
      if (position) Object.assign(fenetre.style, { left: `${position.x}px`, top: `${position.y}px`, width: `${position.l}px`, height: `${position.h}px` });
      installerDeplacement();
      // Taille réglée par le coin (CSS resize) : gardée pour la prochaine ouverture.
      new ResizeObserver(() => memoriser()).observe(fenetre);
    }
  }

  function memoriser() {
    if (!fenetre?.open || reduite || !fenetre.classList.contains('flottante')) return;
    const r = fenetre.getBoundingClientRect();
    if (r.width > 0) ecrirePosition({ x: Math.round(r.left), y: Math.round(r.top), l: Math.round(r.width), h: Math.round(r.height) });
  }

  /** La barre de titre déplace la fenêtre flottante (souris ou doigt). */
  function installerDeplacement() {
    let prise = null;
    fenetre.addEventListener('pointerdown', (evenement) => {
      const barre = evenement.target.closest('.barre-coupe');
      if (!barre || evenement.target.closest('button, select, input') || reduite) return;
      const r = fenetre.getBoundingClientRect();
      prise = { id: evenement.pointerId, dx: evenement.clientX - r.left, dy: evenement.clientY - r.top };
      barre.setPointerCapture(evenement.pointerId);
    });
    fenetre.addEventListener('pointermove', (evenement) => {
      if (!prise || evenement.pointerId !== prise.id) return;
      const x = Math.min(window.innerWidth - 80, Math.max(0, evenement.clientX - prise.dx));
      const y = Math.min(window.innerHeight - 40, Math.max(0, evenement.clientY - prise.dy));
      Object.assign(fenetre.style, { left: `${x}px`, top: `${y}px` });
    });
    const lacher = (evenement) => {
      if (prise && evenement.pointerId === prise.id) {
        prise = null;
        memoriser();
      }
    };
    fenetre.addEventListener('pointerup', lacher);
    fenetre.addEventListener('pointercancel', lacher);
  }

  function ouvrir(idCoupe) {
    if (!fenetre) creer();
    if (idCoupe) choisie = idCoupe;
    reduite = false;
    if (!fenetre.open) fenetre.show(); // pas modale : le plan reste utilisable (tracé, glisser les bouts)
    afficher();
    // Aucune coupe : on commence la première tout de suite.
    if (coupes().length === 0 && !lectureSeule()) ajouter();
  }

  function fermer() {
    if (traceEnCours()) arreterTrace();
    fenetre?.close();
  }

  function reduire() {
    if (!fenetre?.open) return;
    reduite = true;
    afficher();
  }

  function restaurer() {
    if (!fenetre?.open) return ouvrir();
    reduite = false;
    afficher();
  }

  /** Redessin demandé (plan glissé, projet changé) : une seule fois par image. */
  function rafraichir() {
    if (!fenetre?.open || prevu) return;
    prevu = true;
    requestAnimationFrame(() => {
      prevu = false;
      afficher();
    });
  }

  function ajouter() {
    if (lectureSeule()) return;
    const nouvelle = nouvelleCoupe(obtenirProjet());
    choisie = nouvelle.id;
    quandChange();
    tracer(nouvelle);
  }

  /** Tracé sur le plan : la fenêtre se réduit pour laisser le plan libre, elle revient quand la coupe est tracée. */
  function tracer(coupe) {
    reduite = true;
    commencerTrace(coupe);
    afficher();
  }

  /** Appelé par main.js quand le tracé d'une coupe est fini : la fenêtre revient sur cette coupe. */
  function apresTrace(idCoupe) {
    if (!fenetre?.open) return;
    choisie = idCoupe;
    reduite = false;
    afficher();
  }

  function cliquer(evenement) {
    const cible = evenement.target.closest('[data-action]');
    if (!cible) {
      // Toucher une coupe dans la liste la choisit.
      const bloc = evenement.target.closest('[data-coupe]');
      if (bloc && bloc.dataset.coupe !== choisie) {
        choisie = bloc.dataset.coupe;
        afficher();
      }
      return;
    }
    const action = cible.dataset.action;
    const coupe = coupes().find((c) => c.id === (cible.dataset.id ?? choisie)) ?? coupeChoisie();
    if (action === 'fermer') return fermer();
    if (action === 'reduire') return reduire();
    if (action === 'restaurer') return restaurer();
    if (action === 'tiroir') {
      tiroirOuvert = !tiroirOuvert;
      return afficher();
    }
    if (action === 'replier') {
      panneauReplie = !panneauReplie;
      return afficher();
    }
    if (action === 'choisir') {
      choisie = cible.dataset.id;
      return afficher();
    }
    if (action === 'exporter') return exporter();
    if (action === 'annuler-trace') {
      arreterTrace();
      reduite = false;
      return afficher();
    }
    if (lectureSeule()) return;
    if (action === 'ajouter') return ajouter();
    if (!coupe) return;
    if (action === 'retracer') return tracer(coupe);
    if (action === 'mesurer') {
      mesure = mesure?.id === coupe.id ? null : { id: coupe.id, a: null };
      return afficher();
    }
    if (action === 'retirer-mesure') {
      coupe.mesures = (coupe.mesures ?? []).filter((_, i) => i !== Number(cible.dataset.rang));
      quandChange();
      return afficher();
    }
    if (action === 'inverser' && coupe.debut && coupe.fin) {
      // Regarder de l'autre côté = échanger le début et la fin (A reste à gauche du dessin).
      [coupe.debut, coupe.fin] = [coupe.fin, coupe.debut];
      quandChange();
    } else if (action === 'supprimer') {
      // Pas de confirm() (bloqué dans certaines fenêtres) : un 2e toucher confirme.
      if (cible.dataset.confirmer !== 'oui') {
        cible.dataset.confirmer = 'oui';
        cible.textContent = `Supprimer ${coupe.nom} ? Toucher encore`;
        return;
      }
      if (traceEnCours()?.id === coupe.id) arreterTrace();
      const projet = obtenirProjet();
      projet.coupes = projet.coupes.filter((c) => c !== coupe);
      choisie = projet.coupes[0]?.id ?? null;
      quandChange();
    }
    afficher();
  }

  function changer(evenement) {
    const cible = evenement.target;
    const coupe = coupeChoisie();
    if (!coupe || !cible.dataset.champ) return;
    if (lectureSeule()) return afficher();
    const champ = cible.dataset.champ;
    if (champ === 'exageration') coupe.exageration = Number(cible.value);
    else if (champ === 'pdf') coupe.dansPdf = cible.checked;
    else if (champ === 'points') coupe.points = cible.checked;
    else if (champ === 'distance-points') coupe.distancePoints = Number(cible.value);
    else if (champ === 'profondeur') {
      // « libre » : la valeur tapée dans le champ à côté (m, 0 à 100).
      coupe.profondeur = cible.value === 'libre' ? (coupe.profondeur > 0 && !PROFONDEURS.includes(coupe.profondeur) ? coupe.profondeur : 3) : Number(cible.value);
    } else if (champ === 'profondeur-libre') {
      const v = Number(cible.value.replace(',', '.'));
      if (!(v >= 0 && v <= 100)) return afficher();
      coupe.profondeur = v;
    }
    else if (champ === 'surface') {
      const masques = new Set(coupe.masques ?? []);
      if (cible.checked) masques.delete(cible.dataset.id);
      else masques.add(cible.dataset.id);
      coupe.masques = [...masques];
    } else if (champ === 'coordonnee') {
      // Coordonnée corrigée au clavier (Est ou Nord du début ou de la fin, m).
      const valeur = Number(cible.value.replace(',', '.'));
      const bout = coupe[cible.dataset.bout];
      if (!bout || cible.value.trim() === '' || !Number.isFinite(valeur)) return afficher();
      bout[cible.dataset.axe] = valeur;
    } else return;
    quandChange();
    afficher();
  }

  /**
   * Dessin d'une coupe : surfaces cochées, points proches (posés sur la surface si leur Z n'est pas cru), maquettes IFC et
   * bâtiments coupés, tuyaux des réseaux, limites du cadastre (posées sur la surface), profondeur de vue (estompée), mesures.
   */
  function donneesDe(coupe) {
    if (!coupe.debut || !coupe.fin) return null;
    const masques = new Set(coupe.masques ?? []);
    const longueur = longueurCoupe(coupe.debut, coupe.fin) || 1;
    const position = (d) => ({
      est: coupe.debut.est + (d / longueur) * (coupe.fin.est - coupe.debut.est),
      nord: coupe.debut.nord + (d / longueur) * (coupe.fin.nord - coupe.debut.nord),
    });
    const surfaces = obtenirSurfaces().filter((s) => !masques.has(s.id));
    const profils = surfaces.map((s) => ({ nom: s.nom, nature: s.nature, lignes: obtenirProfil(s.id, coupe) }));
    const points = coupe.points === false
      ? []
      : pointsPresDeCoupe(obtenirPoints(), coupe.debut, coupe.fin, coupe.distancePoints ?? DISTANCE_POINTS_DEPART).map((p) => {
        const ici = position(p.distance);
        return { ...p, ...altitudeAUtiliser(p.altitude, altitudeReference(ici.est, ici.nord)) };
      });
    // Maquettes IFC et bâtiments swisstopo 3D : coupés par la ligne (et par les lignes de la profondeur, estompés).
    const maquettes = obtenirMaquettes().filter((m) => !masques.has(m.id));
    const couper = (debut, fin, pale) => maquettes.flatMap((m) => coupeVerticale(m.maquette, debut, fin)
      .filter((o) => !m.cache.has(o.type))
      .map((o) => ({ ...o, couleur: m.batiments ? '#64748b' : o.couleur, pale })));
    const objets = couper(coupe.debut, coupe.fin, false);
    const arrieres = [];
    for (const l of lignesDeProfondeur(coupe.debut, coupe.fin, coupe.profondeur ?? 0)) {
      objets.unshift(...couper(l.debut, l.fin, true));
      for (const s of surfaces) arrieres.push({ couleur: couleurCoupe(s.nature), lignes: obtenirProfil(s.id, l) });
    }
    const reseaux = masques.has('reseaux') ? [] : obtenirReseaux();
    const terrainEn = (d) => {
      const ici = position(d);
      return altitudeReference(ici.est, ici.nord);
    };
    const tuyaux = reseaux.length === 0 ? [] : tuyauxSurCoupe(reseaux, coupe.debut, coupe.fin, terrainEn)
      .map((t) => ({ x: t.x, fe: t.fe, diametre: t.reseau.diametre, etirement: t.etirement, couleur: couleurDuType(t.reseau.type), forme: t.forme }));
    // Limites du cadastre : à plat (Z 0) dans le plan, donc posées sur la surface de référence.
    const limites = masques.has('cadastre') ? [] : croisementsAvecLignes(obtenirLimites(), coupe.debut, coupe.fin)
      .map((d) => ({ distance: d, altitude: terrainEn(d) }));
    return { profils, options: { points, objets, tuyaux, limites, arrieres, mesures: coupe.mesures ?? [] } };
  }

  /** Dessin d'une coupe à l'écran (gardé pour l'outil Mesurer). */
  function dessinDe(coupe) {
    const donnees = donneesDe(coupe);
    const dessin = donnees ? preparerDessinCoupe(coupe, donnees.profils, DESSIN.largeur, DESSIN.hauteur, donnees.options) : null;
    dessins.set(coupe.id, dessin);
    return dessin;
  }

  /**
   * Exporter (0.370.0) : PDF (toutes les coupes, A4, 3 par feuille), DXF (toutes, l'une sous l'autre) ou image PNG
   * (la coupe choisie, telle qu'elle se voit). Nom « affaire_coupes_date ».
   */
  function exporter() {
    const tracees = coupes().filter((c) => c.debut && c.fin);
    if (tracees.length === 0) return message?.('Aucune coupe tracée à exporter');
    const coupe = coupeChoisie();
    const nomDe = (contenu, extension) => `${nomFichierExport(obtenirCartouche?.()?.affaire, contenu)}.${extension}`;
    ouvrirFenetreExport({
      titre: 'Coupes',
      formats: [['pdf', 'PDF', 'toutes les coupes'], ['dxf', 'DXF', 'toutes les coupes'], ['png', 'Image', `la coupe ${coupe?.nom ?? ''}`]],
      enregistrer,
      message: message ?? (() => {}),
      fabriquer: async (format) => {
        if (format === 'dxf') {
          const texte = genererDxfCoupes(tracees.map((c) => ({ coupe: c, ...donneesDe(c) })));
          return { blob: new Blob([texte], { type: 'application/dxf' }), nom: nomDe('coupes', 'dxf') };
        }
        if (format === 'png') return { blob: await imagePng(coupe), nom: nomDe(`coupe_${coupe.nom}`, 'png') };
        const { creerPdfCoupes } = await import('../export/pdf.js');
        const doc = creerPdfCoupes({ coupes: tracees.map((c) => pourPdf(c)), cartouche: obtenirCartouche?.() ?? {} });
        if (!doc) throw new Error('Rien à dessiner dans les coupes (aucune surface, aucun point ni objet traversé).');
        return { blob: doc.output('blob'), nom: nomDe('coupes', 'pdf') };
      },
    });
  }

  /** Coupe prête pour le PDF : { ...coupe, profils, optionsDessin } (aussi pour le PDF du plan, case « Dans le PDF du plan »). */
  function pourPdf(coupe) {
    const donnees = donneesDe(coupe) ?? { profils: [], options: {} };
    return { ...coupe, profils: donnees.profils, optionsDessin: donnees.options };
  }

  /** Image PNG de la coupe (dessin de l'écran, styles écrits dedans, fond blanc, 10 pixels par mm). */
  async function imagePng(coupe) {
    const donnees = donneesDe(coupe);
    const dessin = donnees && preparerDessinCoupe(coupe, donnees.profils, DESSIN.largeur, DESSIN.hauteur, donnees.options);
    if (!dessin) throw new Error(`La coupe ${coupe.nom} n'a rien à dessiner.`);
    const svg = coupeEnSvg(dessin, DESSIN.largeur).replace('>', `><style>${STYLE_IMAGE}</style>`);
    const [largeur, hauteur] = [DESSIN.largeur * 10, Math.ceil(dessin.hauteurTotale * 10)];
    const image = new Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${largeur}" height="${hauteur}" `))}`;
    await image.decode();
    const toile = document.createElement('canvas');
    [toile.width, toile.height] = [largeur, hauteur];
    const contexte = toile.getContext('2d');
    contexte.fillStyle = '#ffffff';
    contexte.fillRect(0, 0, largeur, hauteur);
    contexte.drawImage(image, 0, 0, largeur, hauteur);
    return new Promise((resoudre) => toile.toBlob(resoudre, 'image/png'));
  }

  /**
   * Outil Mesurer : 1er toucher sur le dessin de la coupe = début, 2e = fin ; la mesure (horizontale, Δh, pente) est
   * gardée dans la coupe. Le point s'accroche au sommet dessiné le plus proche (2,5 mm de la feuille au plus).
   */
  function toucherDessin(evenement) {
    if (!mesure) return;
    const svg = evenement.target.closest('.bloc-coupe svg.dessin-coupe');
    const bloc = evenement.target.closest('[data-coupe]');
    if (!svg || bloc?.dataset.coupe !== mesure.id) return;
    const coupe = coupes().find((c) => c.id === mesure.id);
    const dessin = dessins.get(mesure.id);
    if (!coupe || !dessin || lectureSeule()) return;
    evenement.preventDefault();
    const pt = svg.createSVGPoint();
    [pt.x, pt.y] = [evenement.clientX, evenement.clientY];
    const ici = pt.matrixTransform(svg.getScreenCTM().inverse());
    const sommets = [
      ...dessin.courbes.flatMap((c) => c.lignes.flat()),
      ...dessin.points,
      ...dessin.objets.filter((o) => !o.pale).flatMap((o) => o.points),
      ...dessin.tuyaux.map((t) => ({ x: t.cx, y: t.cy + t.ry })),
      ...dessin.limites,
    ];
    let proche = null;
    let meilleur = 2.5;
    for (const p of sommets) {
      const d = Math.hypot(p.x - ici.x, p.y - ici.y);
      if (d < meilleur) [meilleur, proche] = [d, p];
    }
    const cible = proche ?? ici;
    const point = { distance: Math.min(dessin.longueur, Math.max(0, dessin.versDistance(cible.x))), altitude: dessin.versAltitude(cible.y) };
    point.distance = Math.round(point.distance * 1000) / 1000;
    point.altitude = Math.round(point.altitude * 1000) / 1000;
    if (!mesure.a) {
      mesure.a = point;
      afficher();
      return;
    }
    coupe.mesures = [...(coupe.mesures ?? []), { a: mesure.a, b: point }];
    mesure = { id: coupe.id, a: null }; // on peut enchaîner une autre mesure
    quandChange();
    afficher();
  }

  function htmlBlocCoupe(coupe, trace) {
    const actif = coupe.id === coupeChoisie()?.id;
    const style = `style="--couleur-coupe: ${echapper(coupe.couleur ?? '#f97316')}"`;
    const nom = echapper(coupe.nom);
    if (trace?.id === coupe.id || !coupe.debut || !coupe.fin) {
      const texte = trace?.id === coupe.id ? (trace.etape === 'debut' ? `Touche le début (${nom}) sur le plan` : `Touche la fin (${nom}') sur le plan`) : 'Pas encore tracée';
      return `<section class="bloc-coupe ${actif ? 'actif' : ''}" data-coupe="${coupe.id}" ${style}>
        <h3><span class="nom-coupe">${nom} – ${nom}'</span></h3>
        <p class="vide">${texte}</p>
      </section>`;
    }
    const dessin = dessinDe(coupe);
    const enMesure = mesure?.id === coupe.id;
    return `<section class="bloc-coupe ${actif ? 'actif' : ''} ${enMesure ? 'en-mesure' : ''}" data-coupe="${coupe.id}" ${style}>
      ${enMesure ? `<p class="consigne-mesure">${mesure.a ? 'Touche le 2e point' : 'Touche le 1er point'} <button type="button" class="bouton-lien" data-action="mesurer">Terminer</button></p>` : ''}
      <h3><span class="nom-coupe">${nom} – ${nom}'</span> <span class="aide">${formaterNombre(longueurCoupe(coupe.debut, coupe.fin))} m${dessin ? ` · ${texteEchellesCoupe(dessin)}` : ''}</span></h3>
      ${dessin ? coupeEnSvg(dessin, DESSIN.largeur) : '<p class="avertissement">La coupe ne traverse aucune surface cochée ni aucun point proche.</p>'}
      ${dessin ? `<ul class="legende-coupe">${dessin.courbes.map(({ nom: n, couleur }) => `<li><span style="background: rgb(${couleur.join(',')})"></span>${echapper(n)}</li>`).join('')}${dessin.points.length ? `<li><span class="rond-legende"></span>${dessin.points.length} point${dessin.points.length > 1 ? 's' : ''}</li>` : ''}</ul>` : ''}
    </section>`;
  }

  function htmlPanneau(coupe) {
    if (!coupe) return '<p class="vide">Aucune coupe.</p>';
    const id = coupe.id;
    const nom = echapper(coupe.nom);
    const trace = coupe.debut && coupe.fin;
    const champ = (bout, axe) => `<input type="text" inputmode="decimal" data-champ="coordonnee" data-bout="${bout}" data-axe="${axe}" value="${formaterNombre(coupe[bout][axe])}" aria-label="${axe === 'est' ? 'Est' : 'Nord'} ${bout === 'debut' ? 'du début' : 'de la fin'}" />`;
    const masques = new Set(coupe.masques ?? []);
    const surfaces = obtenirSurfaces();
    const maquettes = obtenirMaquettes();
    const profondeur = coupe.profondeur ?? 0;
    const libre = profondeur > 0 && !PROFONDEURS.includes(profondeur);
    const choix = (valeurs, actuelle, champNom, texte) => `<select data-champ="${champNom}">${valeurs.map((v) => `<option value="${v}" ${v === actuelle ? 'selected' : ''}>${texte(v)}</option>`).join('')}</select>`;
    return `
      <h4 style="--couleur-coupe: ${echapper(coupe.couleur ?? '#f97316')}"><span class="nom-coupe">Coupe ${nom}</span></h4>
      ${trace ? `
        <table class="coordonnees-coupe">
          <tr><th></th><th>Est (m)</th><th>Nord (m)</th></tr>
          <tr><td>${nom}</td><td>${champ('debut', 'est')}</td><td>${champ('debut', 'nord')}</td></tr>
          <tr><td>${nom}'</td><td>${champ('fin', 'est')}</td><td>${champ('fin', 'nord')}</td></tr>
        </table>
        <div class="ligne-coupe"><span>Sens du regard</span><button type="button" class="bouton-secondaire" data-action="inverser">⇄ Inverser</button></div>` : ''}
      <div class="ligne-coupe"><button type="button" class="bouton-secondaire" data-action="retracer">${trace ? 'Retracer sur le plan' : 'Tracer sur le plan'}</button></div>
      <h4>Éléments</h4>
      ${surfaces.length === 0 ? '<p class="vide">Aucune surface montrée sur le plan.</p>' : surfaces.map((s) => `
        <label class="case"><input type="checkbox" data-champ="surface" data-id="${s.id}" ${masques.has(s.id) ? '' : 'checked'} />
          <span class="carre-legende" style="background: rgb(${couleurCoupe(s.nature).join(',')})"></span>${echapper(s.nom)}</label>`).join('')}
      ${maquettes.map((m) => `
        <label class="case"><input type="checkbox" data-champ="surface" data-id="${m.id}" ${masques.has(m.id) ? '' : 'checked'} />
          <span class="carre-legende" style="background: ${m.batiments ? '#64748b' : '#a16207'}"></span>${echapper(m.nom)}</label>`).join('')}
      ${obtenirReseaux().length > 0 ? `<label class="case"><input type="checkbox" data-champ="surface" data-id="reseaux" ${masques.has('reseaux') ? '' : 'checked'} /><span class="carre-legende" style="background: #db2777"></span>Réseaux</label>` : ''}
      ${obtenirLimites().length > 0 ? `<label class="case"><input type="checkbox" data-champ="surface" data-id="cadastre" ${masques.has('cadastre') ? '' : 'checked'} /><span class="carre-legende" style="background: #65a30d"></span>Cadastre (limites)</label>` : ''}
      <label class="case"><input type="checkbox" data-champ="points" ${coupe.points === false ? '' : 'checked'} /> Points levés</label>
      <div class="ligne-coupe"><span>Points à moins de</span>${choix(DISTANCES_POINTS, coupe.distancePoints ?? DISTANCE_POINTS_DEPART, 'distance-points', (v) => `${formaterNombre(v).replace(/\.?0+$/, '')} m`)}</div>
      <div class="ligne-coupe"><span>Profondeur</span>
        <select data-champ="profondeur">
          ${[0, ...PROFONDEURS].map((v) => `<option value="${v}" ${!libre && v === profondeur ? 'selected' : ''}>${v === 0 ? 'Aucune' : `${v} m`}</option>`).join('')}
          <option value="libre" ${libre ? 'selected' : ''}>Libre</option>
        </select>
        ${libre ? `<input type="text" inputmode="decimal" class="champ-court" data-champ="profondeur-libre" value="${formaterNombre(profondeur)}" aria-label="Profondeur (m)" />` : ''}</div>
      <h4>Mesures</h4>
      <div class="ligne-coupe"><button type="button" class="bouton-secondaire ${mesure?.id === id ? 'actif' : ''}" data-action="mesurer" aria-pressed="${mesure?.id === id}">📏 Mesurer</button></div>
      ${(coupe.mesures ?? []).map((m, i) => {
        const r = mesureDansCoupe(m.a, m.b);
        return `<div class="ligne-coupe mesure-liste"><span>${formaterNombre(r.horizontale)} m · Δh ${formaterNombre(r.denivele)}${r.pente == null ? '' : ` · ${r.pente.toFixed(1)} %`}</span><button type="button" class="bouton-lien" data-action="retirer-mesure" data-rang="${i}" aria-label="Retirer la mesure">✕</button></div>`;
      }).join('')}
      <h4>Affichage</h4>
      <div class="ligne-coupe"><span>Hauteurs</span>${choix(EXAGERATIONS_COUPE, EXAGERATIONS_COUPE.includes(coupe.exageration) ? coupe.exageration : 1, 'exageration', (v) => `×${v}`)}</div>
      <label class="case"><input type="checkbox" data-champ="pdf" ${coupe.dansPdf ? 'checked' : ''} /> Dans le PDF du plan</label>
      <div class="ligne-coupe"><button type="button" class="bouton" data-action="exporter">Exporter…</button></div>
      <div class="ligne-coupe"><button type="button" class="bouton-lien" data-action="supprimer" data-id="${id}">Supprimer la coupe ${nom}</button></div>`;
  }

  function afficher() {
    if (!fenetre?.open) return;
    const liste = coupes();
    if (!liste.some((c) => c.id === choisie)) choisie = liste[0]?.id ?? null;
    const coupe = coupeChoisie();
    const trace = traceEnCours();
    // Réduite : la barre se met en bas au milieu ; la place et la taille de la fenêtre flottante sont gardées à part.
    if (reduite && !fenetre.classList.contains('reduite')) {
      placeFlottante = fenetre.getAttribute('style');
      fenetre.removeAttribute('style');
    } else if (!reduite && fenetre.classList.contains('reduite') && placeFlottante) {
      fenetre.setAttribute('style', placeFlottante);
      placeFlottante = null;
    }
    fenetre.classList.toggle('reduite', reduite);
    if (reduite) {
      const enTrace = trace ? liste.find((c) => c.id === trace.id) : null;
      fenetre.innerHTML = `<div class="barre-coupe barre-reduite">
        <button type="button" class="bouton-restaurer" data-action="restaurer">✂ Coupe${coupe ? ` ${echapper(coupe.nom)}` : ''} ▴</button>
        ${enTrace ? `<span class="consigne-trace">${trace.etape === 'debut' ? `Touche le début (${echapper(enTrace.nom)})` : `Touche la fin (${echapper(enTrace.nom)}')`}</span>
          <button type="button" class="bouton-secondaire" data-action="annuler-trace">Arrêter le tracé</button>` : ''}
        <button type="button" class="fermer-coupe" data-action="fermer" aria-label="Fermer les coupes">✕</button>
      </div>`;
      return;
    }
    const pleinEcran = fenetre.classList.contains('plein-ecran');
    const defilement = fenetre.querySelector('.vues-coupes')?.scrollTop ?? 0;
    fenetre.innerHTML = `
      <div class="barre-coupe">
        <strong>✂ Coupe</strong> ${bulle('fenetreCoupe')}
        <span class="espace"></span>
        ${pleinEcran ? `<button type="button" class="bouton-secondaire" data-action="tiroir" aria-expanded="${tiroirOuvert}">⚙ Réglages</button>` : ''}
        <button type="button" class="bouton-barre" data-action="reduire" aria-label="Réduire (voir le plan)" title="Réduire (voir le plan)">▾</button>
        <button type="button" class="bouton-barre" data-action="fermer" aria-label="Fermer les coupes" title="Fermer">✕</button>
      </div>
      <div class="onglets-coupes" role="tablist">
        ${liste.map((c) => `<button type="button" role="tab" class="onglet-coupe ${c.id === coupe?.id ? 'actif' : ''}" aria-selected="${c.id === coupe?.id}" data-action="choisir" data-id="${c.id}" style="--couleur-coupe: ${echapper(c.couleur ?? '#f97316')}">${echapper(c.nom)} – ${echapper(c.nom)}'</button>`).join('')}
        <button type="button" class="onglet-coupe ajouter" data-action="ajouter">＋ Nouvelle</button>
      </div>
      <div class="corps-coupe ${panneauReplie && !pleinEcran ? 'panneau-replie' : ''} ${pleinEcran && tiroirOuvert ? 'tiroir-ouvert' : ''}">
        <div class="vues-coupes">${liste.length === 0 ? '<p class="vide">Aucune coupe : « ＋ Nouvelle », puis touche le début et la fin sur le plan.</p>' : liste.map((c) => htmlBlocCoupe(c, trace)).join('')}</div>
        ${pleinEcran ? '' : `<button type="button" class="bouton-replier-panneau" data-action="replier" aria-expanded="${!panneauReplie}" title="Replier ou déplier les réglages">${panneauReplie ? '<span>◂</span><span class="mot-repli">Réglages</span>' : '▸'}</button>`}
        <aside class="panneau-coupe">${htmlPanneau(coupe)}</aside>
      </div>`;
    const vues = fenetre.querySelector('.vues-coupes');
    if (vues) vues.scrollTop = defilement;
  }

  return { ouvrir, fermer, reduire, restaurer, rafraichir, apresTrace, pourPdf, estOuverte: () => Boolean(fenetre?.open) };
}
