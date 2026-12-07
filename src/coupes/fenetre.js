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
//  - 0.438.0 (demande n° 112, Intermédiaire comme la fenêtre) : curseur : en glissant le doigt (ou la souris) sur une coupe,
//    un trait vertical donne la distance, l'altitude de chaque surface et leur écart ; le même endroit est montré sur le
//    plan (montrerSurPlan). Dans l'autre sens, la souris sur le trait de coupe du plan (ou un toucher) le ramène à la
//    perpendiculaire sur la coupe (montrerDepuisPlan). Mesurer s'accroche aux sommets, croisements et traits.
//    « En bas » accroche la fenêtre en bas de l'écran (plan au-dessus), hauteur réglée par la poignée du haut.
// Coordonnées : Est, Nord (m, MN95).
import { formaterNombre } from '../topo/format.js';
import { echapper } from '../outils/echapper.js';
import { bulle } from '../aide/bulles.js';
import { longueurCoupe, pointsPresDeCoupe, croisementsAvecLignes, lignesDeProfondeur, mesureDansCoupe, projeterSurCoupe, positionSurCoupe, altitudeDuProfil } from '../topo/coupe.js';
import { coupeVerticale } from '../topo/ifc.js';
import { tuyauxSurCoupe, couleurDuReseau } from '../topo/reseau.js';
import { nouvelleCoupe, DISTANCES_POINTS, DISTANCE_POINTS_DEPART, PROFONDEURS } from './donnees.js';
import { altitudeAUtiliser } from '../topo/altitude-reference.js';
import { preparerDessinCoupe, coupeEnSvg, texteEchellesCoupe, couleurCoupe, EXAGERATIONS_COUPE, accrocheDansDessin } from './dessin.js';
import { fenetreEnPleinEcran, installerFenetreFlottante } from '../outils/fenetre-flottante.js';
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
const CLE_EN_BAS = 'topo-coupe-en-bas'; // 0.438.0 : { actif, hauteur (px) } : fenêtre accrochée en bas (par appareil)

function lireEnBas() {
  try {
    const v = JSON.parse(localStorage.getItem(CLE_EN_BAS) ?? 'null');
    return { actif: Boolean(v?.actif), hauteur: Number(v?.hauteur) > 0 ? Number(v.hauteur) : null };
  } catch {
    return { actif: false, hauteur: null };
  }
}

function ecrireEnBas(valeur) {
  try {
    localStorage.setItem(CLE_EN_BAS, JSON.stringify(valeur));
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
  const { obtenirCartouche, message, obtenirProjet, obtenirSurfaces, obtenirProfil, obtenirPoints, altitudeReference, obtenirMaquettes = () => [], obtenirReseaux = () => [], obtenirLimites = () => [], commencerTrace, arreterTrace, traceEnCours, lectureSeule, quandChange, obtenirParent = () => document.body, ouvrirExporter = null, montrerSurPlan = () => {}, cadrerPlan = () => {}, zonePlan = () => null } = options;
  let fenetre = null;
  let choisie = null; // id de la coupe réglée dans le panneau
  let reduite = false;
  let tiroirOuvert = false;
  let panneauReplie = false;
  let prevu = false;
  let placeFlottante = null; // style de la fenêtre flottante pendant qu'elle est réduite
  let mesure = null; // outil Mesurer : { id (coupe), a: { distance, altitude } ou null }
  const dessins = new Map(); // dernier dessin de chaque coupe (pour l'outil Mesurer)
  const profilsVus = new Map(); // 0.438.0 : profils de chaque coupe (pour les altitudes du curseur)
  let curseur = null; // 0.438.0 : { id (coupe), distance (m), y (mm du dessin, si accroché), sorte } ou null
  const enBas = lireEnBas(); // 0.438.0 : fenêtre accrochée en bas de l'écran
  let place = 'libre'; // place de la fenêtre au dernier affichage : 'libre', 'reduite' ou 'bas'
  let prisePoignee = null; // poignée de hauteur tenue (fenêtre en bas)
  const zooms = new Map(); // 0.439.0 : zoom de chaque coupe : id → { x, y, l, h } (boîte vue, mm du dessin)
  let glisse = null; // 0.439.0 : coupe zoomée tirée à la souris : { id, x, y (écran), boite, bouge }

  const coupes = () => obtenirProjet()?.coupes ?? [];
  const coupeChoisie = () => coupes().find((c) => c.id === choisie) ?? coupes()[0] ?? null;

  function creer() {
    fenetre = document.createElement('dialog');
    fenetre.className = `fenetre-coupe ${fenetreEnPleinEcran() ? 'plein-ecran' : 'flottante'}`;
    fenetre.setAttribute('aria-label', 'Coupes');
    document.body.append(fenetre);
    fenetre.addEventListener('cancel', (evenement) => {
      evenement.preventDefault();
      fermer();
    });
    fenetre.addEventListener('click', cliquer);
    fenetre.addEventListener('pointerdown', toucherDessin);
    fenetre.addEventListener('pointermove', survolerDessin);
    fenetre.addEventListener('pointerleave', (evenement) => { if (evenement.pointerType === 'mouse' && curseur) effacerCurseur(); });
    fenetre.addEventListener('pointerup', lacherPoignee);
    fenetre.addEventListener('pointercancel', lacherPoignee);
    fenetre.addEventListener('change', changer);
    fenetre.addEventListener('wheel', zoomerMolette, { passive: false });
    fenetre.addEventListener('dblclick', (evenement) => {
      const bloc = evenement.target.closest?.('.bloc-coupe svg.dessin-coupe')?.closest('[data-coupe]');
      if (bloc && zooms.has(bloc.dataset.coupe)) remettreZoom(bloc.dataset.coupe);
    });
    window.addEventListener('resize', () => { if (fenetre?.open && place === 'bas') poserEnBas(); });
    if (fenetre.classList.contains('flottante')) installerFenetreFlottante(fenetre, { cle: CLE_POSITION, selecteurBarre: '.barre-coupe', actif: () => !reduite && !enBas.actif });
  }

  function ouvrir(idCoupe) {
    if (!fenetre) creer();
    if (idCoupe) choisie = idCoupe;
    reduite = false;
    // 0.377.0 : la fenêtre peut s'ouvrir dans une page plein écran (Plateformes) : une page modale bloque ce qui est derrière.
    const parent = obtenirParent() ?? document.body;
    if (fenetre.parentElement !== parent) {
      if (fenetre.open) fenetre.close();
      parent.append(fenetre);
    }
    if (!fenetre.open) fenetre.show(); // pas modale : le plan reste utilisable (tracé, glisser les bouts)
    afficher();
    if (enBas.actif) cadrerSurCoupe();
    // Aucune coupe : on commence la première tout de suite.
    if (coupes().length === 0 && !lectureSeule()) ajouter();
  }

  /** 0.438.0 (n° 112) : fenêtre en bas : le plan montre la coupe choisie dans la partie restée visible au-dessus. */
  function cadrerSurCoupe() {
    const coupe = coupeChoisie();
    if (!coupe?.debut || !coupe?.fin || reduite) return;
    const zone = zonePlan()?.getBoundingClientRect();
    const haut = fenetre.getBoundingClientRect().top;
    cadrerPlan([coupe.debut, coupe.fin], zone?.height > 0 ? zone.bottom - haut : window.innerHeight - haut);
  }

  function fermer() {
    if (traceEnCours()) arreterTrace();
    effacerCurseur();
    fenetre?.close();
  }

  function reduire() {
    if (!fenetre?.open) return;
    reduite = true;
    effacerCurseur();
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
    if (action === 'tout-voir-coupe') {
      const bloc = cible.closest('[data-coupe]');
      if (bloc) remettreZoom(bloc.dataset.coupe);
      return;
    }
    if (action === 'en-bas') {
      enBas.actif = !enBas.actif;
      ecrireEnBas(enBas);
      afficher();
      if (enBas.actif) cadrerSurCoupe();
      return;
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
    const profils = surfaces.map((s) => ({ nom: s.nom, nature: s.nature, couleur: s.couleur ?? null, lignes: obtenirProfil(s.id, coupe) }));
    profilsVus.set(coupe.id, profils);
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
      for (const s of surfaces) arrieres.push({ couleur: s.couleur ?? couleurCoupe(s.nature), lignes: obtenirProfil(s.id, l) });
    }
    const reseaux = masques.has('reseaux') ? [] : obtenirReseaux();
    const terrainEn = (d) => {
      const ici = position(d);
      return altitudeReference(ici.est, ici.nord);
    };
    const tuyaux = reseaux.length === 0 ? [] : tuyauxSurCoupe(reseaux, coupe.debut, coupe.fin, terrainEn)
      .map((t) => ({ x: t.x, fe: t.fe, diametre: t.diametre ?? t.reseau.diametre, etirement: t.etirement, couleur: couleurDuReseau(t.reseau), forme: t.forme }));
    // Limites du cadastre : à plat (Z 0) dans le plan, donc posées sur la surface de référence.
    // 0.374.0 : chaque limite garde la couleur de son cadastre sur le plan.
    const limites = masques.has('cadastre') ? [] : obtenirLimites().flatMap((ligne) => croisementsAvecLignes([ligne], coupe.debut, coupe.fin)
      .map((d) => ({ distance: d, altitude: terrainEn(d), couleur: ligne.couleur })));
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
   * Exporter (0.370.0) : 0.404.0 (demande n° 39, étape 2) : la fenêtre Exporter commune, réglée sur les coupes tracées
   * (PDF : 3 coupes par feuille A4 ; DXF : l'une sous l'autre, à plat ; Image : l'une sous l'autre).
   */
  function exporter() {
    const tracees = coupes().filter((c) => c.debut && c.fin);
    if (tracees.length === 0) return message?.('Aucune coupe tracée à exporter');
    ouvrirExporter?.({ format: 'pdf', ids: tracees.map((c) => c.id) });
  }

  /** Texte DXF des coupes données (dessinées à plat, l'une sous l'autre). */
  const dxfCoupes = (liste) => genererDxfCoupes(liste.filter((c) => c.debut && c.fin).map((c) => ({ coupe: c, ...donneesDe(c) })));

  /** Coupe prête pour le PDF : { ...coupe, profils, optionsDessin } (aussi pour le PDF du plan, case « Dans le PDF du plan »). */
  function pourPdf(coupe) {
    const donnees = donneesDe(coupe) ?? { profils: [], options: {} };
    return { ...coupe, profils: donnees.profils, optionsDessin: donnees.options };
  }

  /** Image PNG de la coupe (dessin de l'écran, styles écrits dedans, fond blanc, 10 pixels par mm). */
  async function imagePng(coupe) {
    if (!coupe) throw new Error('Coupe introuvable.');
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

  /** Point du dessin de la coupe sous le doigt / la souris : { svg, bloc, coupe, dessin, ici (mm) } ou null. */
  function pointSousPointeur(evenement) {
    const svg = evenement.target.closest?.('.bloc-coupe svg.dessin-coupe');
    const bloc = svg?.closest('[data-coupe]');
    const coupe = bloc && coupes().find((c) => c.id === bloc.dataset.coupe);
    const dessin = coupe && dessins.get(coupe.id);
    if (!dessin) return null;
    const pt = svg.createSVGPoint();
    [pt.x, pt.y] = [evenement.clientX, evenement.clientY];
    return { svg, bloc, coupe, dessin, ici: pt.matrixTransform(svg.getScreenCTM().inverse()) };
  }

  /**
   * Outil Mesurer : 1er toucher sur le dessin de la coupe = début, 2e = fin ; la mesure (horizontale, Δh, pente) est
   * gardée dans la coupe. 0.438.0 : le point s'accroche à un sommet ou un croisement (2,5 mm de la feuille au plus),
   * sinon sur un trait (2 mm), voir accrocheDansDessin. Sans Mesurer, un toucher place le curseur.
   */
  function toucherDessin(evenement) {
    if (poigneeTouchee(evenement)) return;
    const sous = pointSousPointeur(evenement);
    if (!sous) return;
    const { coupe, dessin, ici } = sous;
    // 0.439.0 : coupe zoomée : bouton du milieu de la souris (ou gauche hors Mesurer) = tirer le dessin.
    if (evenement.pointerType === 'mouse' && zooms.has(coupe.id) && (evenement.button === 1 || (evenement.button === 0 && mesure?.id !== coupe.id))) {
      evenement.preventDefault();
      glisse = { id: coupe.id, x: evenement.clientX, y: evenement.clientY, boite: { ...zooms.get(coupe.id) }, bouge: false };
      sous.svg.setPointerCapture?.(evenement.pointerId);
      if (evenement.button === 1) return;
    }
    const cible = accrocheDansDessin(dessin, ici);
    if (mesure?.id !== coupe.id) {
      placerCurseur(coupe.id, dessin.versDistance(cible.sorte === 'libre' ? ici.x : cible.x), cible, ici.y);
      return;
    }
    if (lectureSeule()) return;
    evenement.preventDefault();
    const point = { distance: Math.min(dessin.longueur, Math.max(0, dessin.versDistance(cible.x))), altitude: dessin.versAltitude(cible.y) };
    point.distance = Math.round(point.distance * 1000) / 1000;
    point.altitude = Math.round(point.altitude * 1000) / 1000;
    curseur = null;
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

  /** 0.438.0 : le doigt (appuyé) ou la souris bouge sur une coupe : le curseur suit (accroché comme Mesurer). */
  function survolerDessin(evenement) {
    if (prisePoignee) return deplacerPoignee(evenement);
    if (glisse && evenement.buttons) return tirerDessin(evenement);
    if (evenement.pointerType !== 'mouse' && !evenement.buttons) return;
    const sous = pointSousPointeur(evenement);
    if (!sous) {
      if (evenement.pointerType === 'mouse' && curseur) effacerCurseur();
      return;
    }
    const cible = accrocheDansDessin(sous.dessin, sous.ici);
    placerCurseur(sous.coupe.id, sous.dessin.versDistance(cible.sorte === 'libre' ? sous.ici.x : cible.x), cible, sous.ici.y);
  }

  function placerCurseur(id, distance, cible = null, yPointeur = null) {
    const dessin = dessins.get(id);
    if (!dessin) return;
    const accroche = cible && cible.sorte !== 'libre';
    curseur = { id, distance: Math.min(dessin.longueur, Math.max(0, distance)), y: accroche ? cible.y : null, sorte: cible?.sorte ?? 'libre', yCroix: accroche ? cible.y : yPointeur };
    dessinerCurseur();
  }

  function effacerCurseur() {
    curseur = null;
    dessinerCurseur();
  }

  /**
   * Curseur sur le dessin (trait vertical, rond sur chaque profil, accroche de Mesurer) et sa ligne de texte :
   * distance, altitude de chaque surface, écart entre les deux premières ; le même endroit sur le plan.
   */
  function dessinerCurseur() {
    for (const g of fenetre?.querySelectorAll('.curseur-coupe') ?? []) g.remove();
    for (const p of fenetre?.querySelectorAll('.info-curseur') ?? []) p.textContent = '';
    const coupe = curseur && coupes().find((c) => c.id === curseur.id);
    const dessin = coupe && dessins.get(coupe.id);
    const svg = dessin && fenetre?.querySelector(`.bloc-coupe[data-coupe="${CSS.escape(coupe.id)}"] svg.dessin-coupe`);
    if (!svg || !coupe.debut || !coupe.fin) {
      montrerSurPlan(null);
      return;
    }
    const d = curseur.distance;
    const x = dessin.versX(d).toFixed(2);
    const ns = 'http://www.w3.org/2000/svg';
    const groupe = document.createElementNS(ns, 'g');
    groupe.setAttribute('class', 'curseur-coupe');
    const element = (nom, attributs) => {
      const e = document.createElementNS(ns, nom);
      for (const [k, v] of Object.entries(attributs)) e.setAttribute(k, v);
      groupe.append(e);
    };
    element('line', { x1: x, y1: dessin.cadre.y, x2: x, y2: dessin.cadre.y + dessin.cadre.hauteur, class: 'trait-curseur' });
    // 0.439.0 : croix : trait horizontal à la hauteur du pointeur (ou de l'accroche).
    if (curseur.yCroix != null && curseur.yCroix >= dessin.cadre.y && curseur.yCroix <= dessin.cadre.y + dessin.cadre.hauteur) {
      element('line', { x1: dessin.cadre.x, y1: curseur.yCroix.toFixed(2), x2: dessin.cadre.x + dessin.cadre.largeur, y2: curseur.yCroix.toFixed(2), class: 'trait-curseur horizontal' });
    }
    const altitudes = [];
    for (const p of (profilsVus.get(coupe.id) ?? []).filter((x) => x.lignes.length > 0)) {
      const z = altitudeDuProfil(p.lignes, d);
      if (z == null) continue;
      altitudes.push({ nom: p.nom, z });
      element('circle', { cx: x, cy: dessin.versY(z).toFixed(2), r: (0.9 * echelleZoom(coupe.id)).toFixed(2), class: 'rond-curseur' });
    }
    // Repère d'accroche (comme en DAO) : carré = sommet, croix = croisement, rond = sur la ligne. Taille constante au zoom.
    if (curseur.y != null) {
      const r = 1.4 * echelleZoom(coupe.id);
      const [cx, cy] = [Number(x), curseur.y];
      const classe = `accroche-curseur ${curseur.sorte}`;
      if (curseur.sorte === 'sommet') element('rect', { x: (cx - r).toFixed(2), y: (cy - r).toFixed(2), width: (2 * r).toFixed(2), height: (2 * r).toFixed(2), class: classe });
      else if (curseur.sorte === 'croisement') element('path', { d: `M${cx - r} ${cy - r}L${cx + r} ${cy + r}M${cx - r} ${cy + r}L${cx + r} ${cy - r}`, class: classe });
      else element('circle', { cx, cy: cy.toFixed(2), r: r.toFixed(2), class: classe });
    }
    svg.append(groupe);
    const morceaux = [`${formaterNombre(d)} m`, ...altitudes.map((a) => `${a.nom} ${formaterNombre(a.z)}`)];
    if (altitudes.length >= 2) morceaux.push(`écart ${formaterNombre(altitudes[1].z - altitudes[0].z)} m`);
    if (curseur.y != null && altitudes.length === 0) morceaux.push(`Z ${formaterNombre(dessin.versAltitude(curseur.y))}`);
    const info = svg.closest('.bloc-coupe')?.querySelector('.info-curseur');
    if (info) info.textContent = morceaux.join(' · ');
    montrerSurPlan({ ...positionSurCoupe(coupe.debut, coupe.fin, d), couleur: coupe.couleur ?? '#f97316' });
  }

  /**
   * 0.438.0 : la souris (ou un toucher) sur le trait d'une coupe du plan : l'endroit, ramené à la perpendiculaire, est
   * montré sur la coupe. id null : la souris a quitté le trait.
   */
  function montrerDepuisPlan(id, position) {
    if (!fenetre?.open || reduite) return;
    const coupe = id && coupes().find((c) => c.id === id);
    if (!coupe?.debut || !coupe.fin || !position) {
      if (curseur) effacerCurseur();
      return;
    }
    const pied = projeterSurCoupe(position, coupe.debut, coupe.fin);
    if (!pied) return;
    if (!dessins.get(id)) return;
    placerCurseur(id, pied.distance);
    fenetre.querySelector(`.bloc-coupe[data-coupe="${CSS.escape(id)}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }

  /** 0.439.0 : boîte d'origine du dessin d'une coupe (mm). */
  function boiteOrigine(svg) {
    const [x, y, l, h] = (svg.dataset.origine ?? svg.getAttribute('viewBox')).split(/\s+/).map(Number);
    return { x, y, l, h };
  }

  /** 0.439.0 : rapport du zoom (1 = tout le dessin, 0.5 = zoomé 2 fois). */
  function echelleZoom(id) {
    const z = zooms.get(id);
    return z ? z.l / DESSIN.largeur : 1;
  }

  /** 0.439.0 : met la boîte vue (zoom) sur le dessin d'une coupe et montre « Tout voir ». */
  function poserZoom(id) {
    const svg = fenetre?.querySelector(`.bloc-coupe[data-coupe="${CSS.escape(id)}"] svg.dessin-coupe`);
    if (!svg) return;
    if (!svg.dataset.origine) svg.dataset.origine = svg.getAttribute('viewBox');
    const z = zooms.get(id);
    svg.setAttribute('viewBox', z ? `${z.x} ${z.y} ${z.l} ${z.h}` : svg.dataset.origine);
    const bouton = svg.closest('.bloc-coupe')?.querySelector('.tout-voir-coupe');
    if (bouton) {
      bouton.hidden = !z;
      bouton.textContent = z ? `⤢ Tout voir (zoom ×${(1 / echelleZoom(id)).toFixed(1)})` : '';
    }
  }

  /** 0.439.0 : molette sur la coupe : zoome autour de la souris (jusqu'à ×20). */
  function zoomerMolette(evenement) {
    const sous = pointSousPointeur(evenement);
    if (!sous) return;
    evenement.preventDefault();
    const origine = boiteOrigine(sous.svg);
    const z = zooms.get(sous.coupe.id) ?? origine;
    const facteur = evenement.deltaY > 0 ? 1.25 : 1 / 1.25;
    const l = Math.min(origine.l, Math.max(origine.l / 20, z.l * facteur));
    if (l >= origine.l - 1e-6) zooms.delete(sous.coupe.id);
    else {
      const k = l / z.l;
      const h = origine.h * (l / origine.l);
      zooms.set(sous.coupe.id, borner({ x: sous.ici.x - (sous.ici.x - z.x) * k, y: sous.ici.y - (sous.ici.y - z.y) * k, l, h }, origine));
    }
    poserZoom(sous.coupe.id);
    if (curseur) dessinerCurseur();
  }

  /** Garde la boîte vue dans le dessin. */
  function borner(z, origine) {
    return { ...z, x: Math.min(origine.x + origine.l - z.l, Math.max(origine.x, z.x)), y: Math.min(origine.y + origine.h - z.h, Math.max(origine.y, z.y)) };
  }

  /** 0.439.0 : coupe zoomée tirée à la souris. */
  function tirerDessin(evenement) {
    const svg = fenetre.querySelector(`.bloc-coupe[data-coupe="${CSS.escape(glisse.id)}"] svg.dessin-coupe`);
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const mmParPixel = Math.max(glisse.boite.l / rect.width, glisse.boite.h / rect.height);
    const [dx, dy] = [evenement.clientX - glisse.x, evenement.clientY - glisse.y];
    if (Math.hypot(dx, dy) > 3) glisse.bouge = true;
    zooms.set(glisse.id, borner({ ...glisse.boite, x: glisse.boite.x - dx * mmParPixel, y: glisse.boite.y - dy * mmParPixel }, boiteOrigine(svg)));
    poserZoom(glisse.id);
  }

  function remettreZoom(id) {
    zooms.delete(id);
    poserZoom(id);
    if (curseur) dessinerCurseur();
  }

  /** 0.439.0 : fenêtre « En bas » : posée sur le bas du plan seulement (pas sur la bande ni les panneaux à côté). */
  function poserEnBas() {
    const zone = zonePlan()?.getBoundingClientRect();
    const r = zone && zone.width > 0 && zone.height > 0 ? zone : { left: 0, width: window.innerWidth, bottom: window.innerHeight, height: window.innerHeight };
    const hauteur = Math.round(Math.min(r.height * 0.85, Math.max(Math.min(160, r.height * 0.85), enBas.hauteur ?? r.height * 0.45)));
    Object.assign(fenetre.style, { left: `${Math.round(r.left)}px`, right: 'auto', width: `${Math.round(r.width)}px`, top: 'auto', bottom: `${Math.round(window.innerHeight - r.bottom)}px`, height: `${hauteur}px` });
  }

  /** Poignée de hauteur (fenêtre en bas) : la glisser change la hauteur, gardée sur l'appareil. */
  function poigneeTouchee(evenement) {
    const poignee = evenement.target.closest?.('.poignee-hauteur-coupe');
    if (!poignee) return false;
    evenement.preventDefault();
    prisePoignee = { id: evenement.pointerId };
    poignee.setPointerCapture?.(evenement.pointerId);
    return true;
  }

  function deplacerPoignee(evenement) {
    if (evenement.pointerId !== prisePoignee.id) return;
    const zone = zonePlan()?.getBoundingClientRect();
    const bas = zone?.height > 0 ? zone.bottom : window.innerHeight;
    enBas.hauteur = Math.round(bas - evenement.clientY);
    poserEnBas();
  }

  function lacherPoignee(evenement) {
    glisse = null;
    if (!prisePoignee || evenement.pointerId !== prisePoignee.id) return;
    prisePoignee = null;
    ecrireEnBas(enBas);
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
      ${dessin ? '<p class="info-curseur" aria-live="polite"></p><button type="button" class="bouton-lien tout-voir-coupe" data-action="tout-voir-coupe" hidden></button>' : ''}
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
          <span class="carre-legende" style="background: rgb(${(s.couleur ?? couleurCoupe(s.nature)).join(',')})"></span>${echapper(s.nom)}</label>`).join('')}
      ${maquettes.map((m) => `
        <label class="case"><input type="checkbox" data-champ="surface" data-id="${m.id}" ${masques.has(m.id) ? '' : 'checked'} />
          <span class="carre-legende" style="background: ${m.batiments ? '#64748b' : '#a16207'}"></span>${echapper(m.nom)}</label>`).join('')}
      ${obtenirReseaux().length > 0 ? `<label class="case"><input type="checkbox" data-champ="surface" data-id="reseaux" ${masques.has('reseaux') ? '' : 'checked'} /><span class="carre-legende" style="background: #db2777"></span>Réseaux</label>` : ''}
      ${obtenirLimites().length > 0 ? `<label class="case"><input type="checkbox" data-champ="surface" data-id="cadastre" ${masques.has('cadastre') ? '' : 'checked'} /><span class="carre-legende" style="background: ${obtenirLimites()[0]?.couleur ?? '#65a30d'}"></span>Cadastre (limites)</label>` : ''}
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
    // 0.438.0 : « En bas » : toute la largeur, en bas de l'écran, à la hauteur choisie.
    const nouvellePlace = reduite ? 'reduite' : enBas.actif ? 'bas' : 'libre';
    if (place === 'libre' && nouvellePlace !== 'libre') placeFlottante = fenetre.getAttribute('style');
    if (nouvellePlace === 'libre' && place !== 'libre') {
      if (placeFlottante) fenetre.setAttribute('style', placeFlottante);
      else fenetre.removeAttribute('style');
      placeFlottante = null;
    } else if (nouvellePlace === 'reduite') fenetre.removeAttribute('style');
    else if (nouvellePlace === 'bas') {
      fenetre.removeAttribute('style');
      poserEnBas();
    }
    place = nouvellePlace;
    fenetre.classList.toggle('reduite', reduite);
    fenetre.classList.toggle('en-bas', nouvellePlace === 'bas');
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
      ${enBas.actif ? '<div class="poignee-hauteur-coupe" role="separator" aria-label="Glisser pour changer la hauteur" title="Glisser pour changer la hauteur"><span></span></div>' : ''}
      <div class="barre-coupe">
        <strong>✂ Coupe</strong> ${bulle('fenetreCoupe')}
        <span class="espace"></span>
        ${pleinEcran ? `<button type="button" class="bouton-secondaire" data-action="tiroir" aria-expanded="${tiroirOuvert}">⚙ Réglages</button>` : ''}
        <button type="button" class="bouton-barre bouton-en-bas" data-action="en-bas" aria-pressed="${enBas.actif}" title="${enBas.actif ? 'Détacher du bas de l\'écran' : 'Accrocher en bas du plan'}">${enBas.actif ? 'Détacher' : 'En bas'}</button>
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
    for (const id of zooms.keys()) poserZoom(id);
    if (curseur) dessinerCurseur();
  }

  return { ouvrir, fermer, reduire, restaurer, rafraichir, apresTrace, pourPdf, dxfCoupes, imagePng, montrerDepuisPlan, estOuverte: () => Boolean(fenetre?.open) };
}
