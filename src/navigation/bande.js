// Bande du bas (0.156.0, demande du 08.11 ; maquette « A » sombre et Menu 1 en tuiles validés) :
// - à gauche, un bouton en 2 parties : l'application en cours (sa couleur, son icône, son nom) et
//   la sous-application (Point, Ligne… d'Implanter ; Contour, Ligne… de Lever ; Volumes… de Calculs) ;
// - toucher l'application ouvre la page « Applications » (bandeau du projet, puis les tuiles) ;
// - toucher la sous-application déroule la bande : on choisit une autre sous-application ;
// - appui long sur l'application : la roue des favoris (5 au plus, cochés sur les tuiles, par tablette) ;
// - au milieu, une zone d'infos propre à chaque application (à définir sous-application par sous-application) ;
//   0.157.0 : Lever y met le bouton Enreg. Pts ; rien à y mettre = la bande disparaît, seul le bouton
//   reste en bas à gauche et la zone de travail descend jusqu'en bas (classe body.bande-vide) ;
// - page Applications = menu de départ ; appui long sur une tuile = la déplacer (ordre gardé par tablette).
import { echapper } from '../outils/echapper.js';
import { aUneEntreprise, entreprise, couleursEntreprise } from '../topo/entreprise.js';
import { bulle } from '../aide/bulles.js';
import { appliDeCle, favorisVisibles, lireFavoris, ecrireFavoris, basculerFavori, MAX_FAVORIS, lireOrdre, ecrireOrdre, ordonner, lireMasquees, ecrireMasquees, changerMasquee, sansMasquees, groupesApplis } from './applis.js';
import { demanderChoix } from '../outils/choix.js';

const DUREE_APPUI_LONG = 500; // ms avant que la roue des favoris s'ouvre
const ICONE_REGLAGES = '<circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />';
const ICONE_LISTE = '<path d="M4 6h16M4 12h16M4 18h16" />';
const ICONE_APPLIS = '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />';

const svg = (trace) => `<svg viewBox="0 0 24 24" aria-hidden="true">${trace}</svg>`;

/**
 * Crée la bande dans « nav » et la page « Applications » (ajoutée au document).
 * actions :
 * - applis() : applications proposées (voir applisDisponibles) ;
 * - courante() : clé de l'application affichée ;
 * - sousApplis() : [{ cle, titre, actif }] de l'application affichée ([] : pas de sous-application) ;
 * - choisirSousAppli(cle) ; ouvrirAppli(cle) ;
 * - info() : HTML de la zone du milieu (déjà échappé), ou '' ;
 * - projet() : { titre, detail } du projet ouvert ;
 * - changerProjet(), nouveauProjet() (ou null si le mode ne le permet pas) ;
 * - comptes() : ligne en petit sous Import / Exporter / Contenu (ex. « 3 levés · 2 DXF ») ; detailTuile(cle) :
 *   ligne en petit sous le nom d'une tuile (ex. date du dernier contrôle) ;
 * - sousApplisDe(cle) : plus affichées sur les tuiles depuis la 0.273.0 (la fonction reste fournie par main.js, sans effet) ;
 * - reglages(), fermerAppli, reduireAppli (0.415.0) (ou null : pas de bouton) : pied de la page Applications ; avantPage() : juste
 *   avant d'ouvrir la page (fermer la page des réglages) ;
 * - partieProjet('import' | 'export' | 'points' | 'plans' | 'surfaces' | 'archives') : page Projet ouverte sur cette partie ; importPermis() ;
 * - choisir(champ, valeur) : liste ou champ de la zone du milieu changé (data-nav-champ) ;
 * - agir(cle) : bouton de la zone du milieu touché (data-nav="action", ex. « prendre » = Enreg. Pts) ;
 * - message(texte) : message court à l'écran ; vibrer() (facultatif).
 * Renvoie { mettreAJour(), fermer(), ouvrirPage(), pageOuverte() }.
 */
/** Titre d'application : en mode téléphone, la forme courte (`court`) si elle existe (0.172.0). */
function titreAbrege(appli, titre) {
  if (!appli?.court || titre !== appli.titre) return echapper(titre);
  return `<span class="t-long">${echapper(titre)}</span><span class="t-court">${echapper(appli.court)}</span>`;
}

/**
 * 0.502.0 (n° 175, maquette A validée le 10.12) : couleur et logo de chaque type d'implantation (bouton de la bande,
 * choix déroulés, cadre du plan). Les couleurs ne ressemblent pas au vert d'Implanter.
 */
export const TYPES_IMPLANTER = {
  point: { couleur: '#ea580c', logo: '<circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2" fill="currentColor" />' },
  ligne: { couleur: '#2563eb', logo: '<path d="M4 18 10 9l5 5 5-8" /><circle cx="4" cy="18" r="1.6" fill="currentColor" /><circle cx="20" cy="6" r="1.6" fill="currentColor" />' },
  surface: { couleur: '#16a34a', logo: '<path d="M4 17 8 6l10 2 2 10z" />' },
  altitude: { couleur: '#7c3aed', logo: '<path d="M12 20V5M6 11l6-6 6 6M5 20h14" />' },
  talus: { couleur: '#b45309', logo: '<path d="M3 18h5l8-10h5" />' },
};

export function creerNavigation(nav, actions) {
  let pageOuverte = false;
  let deroulee = false;
  let derniereSignature = '';
  let minuterie = null;
  let appuiLongFait = false;
  let rouePage = null; // contexte de la roue quand elle vient d'une appli plein écran
  let dernierProjet = ''; // nom du projet montré dans l'encadré de la page
  // Déplacement d'une tuile (appui long) : { tuile, minuterie, x, y, actif }.
  let deplacement = null;
  let pretADeplacer = null; // 0.219.0 : tuile choisie par « Déplacer » du menu : le prochain appui la déplace tout de suite

  // --- Page « Applications » ---
  const page = document.createElement('section');
  page.className = 'page-applis';
  page.hidden = true;
  page.setAttribute('aria-label', 'Applications');
  document.body.append(page);

  // --- Roue des favoris ---
  const roue = document.createElement('div');
  roue.className = 'roue-favoris';
  roue.hidden = true;
  document.body.append(roue);

  nav.addEventListener('click', quandClicBande);
  nav.addEventListener('contextmenu', (evenement) => evenement.preventDefault());
  nav.addEventListener('pointerdown', (evenement) => {
    if (!evenement.target.closest('[data-nav="appli"]') || pageOuverte) return;
    appuiLongFait = false;
    clearTimeout(minuterie);
    document.body.classList.add('appui-en-cours');
    minuterie = setTimeout(() => {
      appuiLongFait = true;
      sansSelection();
      actions.vibrer?.();
      ouvrirRoue();
    }, DUREE_APPUI_LONG);
  });
  for (const fin of ['pointerup', 'pointercancel', 'pointerleave']) {
    nav.addEventListener(fin, () => {
      clearTimeout(minuterie);
      document.body.classList.remove('appui-en-cours');
    });
  }
  // L'appui long d'Android sélectionne le texte et ouvre un menu : jamais sur la bande, la page ou la roue.
  for (const zone of [nav, page, roue]) {
    zone.addEventListener('contextmenu', (evenement) => evenement.preventDefault());
    zone.addEventListener('selectstart', (evenement) => evenement.preventDefault());
  }
  page.addEventListener('click', quandClicPage);
  // 0.459.0 (n° 134) : Topo Tablette Windows : languette ‹ au milieu du bord du menu pour le ranger (le plan prend tout) ;
  // rangé, le bouton « ☰ Menu » (même forme que celui des applis, fond couleur de l'entreprise) le rouvre. Voir style.css.
  const languetteMenu = document.createElement('button');
  languetteMenu.type = 'button';
  languetteMenu.className = 'languette-menu';
  languetteMenu.title = 'Ranger le menu : plan plus grand';
  languetteMenu.setAttribute('aria-label', 'Ranger le menu');
  languetteMenu.textContent = '‹';
  const boutonMenuRange = document.createElement('button');
  boutonMenuRange.type = 'button';
  boutonMenuRange.className = 'partie-appli bouton-menu-range';
  boutonMenuRange.title = 'Rouvrir le menu';
  boutonMenuRange.innerHTML = `${svg(ICONE_LISTE)}<span>Menu</span>`;
  document.body.append(languetteMenu, boutonMenuRange);
  const rangerMenu = (range) => {
    if (range) {
      // Couleur du bandeau des PDF du fichier entreprise ; sans fichier : vert foncé de Topo.
      const fond = aUneEntreprise(entreprise()) ? couleursEntreprise().pdf : '#0f766e';
      const [r, v, b] = [1, 3, 5].map((i) => parseInt(fond.slice(i, i + 2), 16));
      boutonMenuRange.style.setProperty('--fond-menu', fond);
      boutonMenuRange.style.setProperty('--texte-menu', 0.299 * r + 0.587 * v + 0.114 * b > 150 ? '#1f2937' : '#ffffff');
    }
    document.body.classList.toggle('menu-range', range);
    window.dispatchEvent(new Event('resize'));
  };
  languetteMenu.addEventListener('click', () => rangerMenu(true));
  boutonMenuRange.addEventListener('click', () => rangerMenu(false));
  page.addEventListener('pointerdown', debutDeplacement);
  // 0.272.3 : appui long sur la puce d'un dossier réservé au projet : couleur / suppression.
  let minuterieDossier = null;
  page.addEventListener('pointerdown', (evenement) => {
    const puce = evenement.target.closest('[data-propre]');
    if (!puce) return;
    clearTimeout(minuterieDossier);
    minuterieDossier = setTimeout(() => {
      appuiLongFait = true;
      setTimeout(() => { appuiLongFait = false; }, 400);
      actions.modifierSousDossier?.(puce.dataset.dossier);
    }, 600);
  });
  for (const fin of ['pointerup', 'pointercancel', 'pointermove']) page.addEventListener(fin, () => clearTimeout(minuterieDossier));
  page.addEventListener('pointermove', suiteDeplacement);
  for (const fin of ['pointerup', 'pointercancel']) page.addEventListener(fin, finDeplacement);
  // 0.457.0 (n° 132) : si la page est redessinée pendant l'appui long (récepteur, contrôle…), la tuile touchée est remplacée
  // et le lâcher n'arrivait plus à la page : toutes les tuiles restaient pâles (« déplacement » jamais fini).
  for (const fin of ['pointerup', 'pointercancel']) window.addEventListener(fin, finDeplacement);
  // Pendant un déplacement, le doigt ne fait pas défiler la page.
  page.addEventListener('touchmove', (evenement) => {
    if (deplacement?.actif) evenement.preventDefault();
  }, { passive: false });
  roue.addEventListener('click', (evenement) => {
    const bouton = evenement.target.closest('[data-appli]');
    const contexte = rouePage;
    fermerRoue();
    rouePage = null;
    if (!bouton) return;
    // Depuis une appli plein écran : on la ferme d'abord (son « retour » ouvre le menu), puis on ouvre l'application choisie.
    if (contexte?.quitter) {
      contexte.quitter();
      if (pageOuverte) fermerPage();
    }
    actions.ouvrirAppli(bouton.dataset.appli);
  });
  // 0.327.0 : appui long sur le bouton « ☰ Nom » d'une appli plein écran (Calage, Matériel…) = la même roue des favoris.
  document.addEventListener('roue-favoris', (evenement) => ouvrirRoue(evenement.detail ?? null));
  // Toucher ailleurs que la bande : elle se replie.
  document.addEventListener('pointerdown', (evenement) => {
    if (deroulee && !nav.contains(evenement.target)) {
      deroulee = false;
      mettreAJour();
    }
  });

  function quandClicBande(evenement) {
    const bouton = evenement.target.closest('[data-nav]');
    if (!bouton) return;
    const quoi = bouton.dataset.nav;
    if (quoi === 'appli') {
      // Le toucher qui suit un appui long ne fait rien de plus (la roue est ouverte).
      if (appuiLongFait) {
        appuiLongFait = false;
        return;
      }
      deroulee = false;
      if (pageOuverte) fermerPage();
      else ouvrirPage();
      return;
    }
    if (quoi === 'sous') {
      deroulee = !deroulee;
      mettreAJour();
      return;
    }
    if (quoi === 'choix-sous') {
      deroulee = false;
      actions.choisirSousAppli(bouton.dataset.cle);
      mettreAJour();
      return;
    }
    if (quoi === 'action') actions.agir?.(bouton.dataset.cle);
  }

  // 0.167.0 : liste ou champ de la zone du milieu (surface à suivre, altitude voulue) : le choix est transmis.
  nav.addEventListener('change', (evenement) => {
    const champ = evenement.target.closest?.('[data-nav-champ]');
    if (champ) actions.choisir?.(champ.dataset.navChamp, champ.value);
  });

  /** Enlève une sélection de texte faite par l'appui long. */
  function sansSelection() {
    try {
      window.getSelection()?.removeAllRanges();
    } catch {
      // rien à enlever
    }
  }

  // --- Déplacer une tuile : appui long, puis glisser ; l'ordre est gardé sur la tablette ---
  function debutDeplacement(evenement) {
    const tuile = evenement.target.closest('.tuile-appli');
    if (!tuile || evenement.target.closest('[data-favori], [data-liste-appli]')) return;
    clearTimeout(deplacement?.minuterie);
    deplacement = { tuile, x: evenement.clientX, y: evenement.clientY, actif: false, fait: false };
    deplacement.minuterie = setTimeout(() => {
      deplacement.actif = true;
      sansSelection();
      actions.vibrer?.();
      tuile.classList.add('en-deplacement');
      page.classList.add('deplacement');
      try {
        tuile.setPointerCapture?.(evenement.pointerId);
      } catch {
        // pas grave : le doigt reste suivi par la page
      }
    }, tuile === pretADeplacer ? 0 : DUREE_APPUI_LONG);
    if (tuile === pretADeplacer) {
      pretADeplacer = null;
      tuile.classList.remove('pret-a-deplacer');
    }
  }

  /**
   * 0.219.0 (demande du 12.11) : appui long sur une tuile, sans glisser = petit menu « Masquer / Déplacer ».
   * (Appui long puis glisser déplace toujours la tuile, comme avant.)
   */
  async function menuTuile(tuile) {
    const appli = appliDeCle(tuile.dataset.appli);
    const choix = await demanderChoix({
      titre: appli?.titre ?? 'Application',
      boutons: [
        { cle: 'masquer', texte: 'Masquer', detail: 'Elle revient avec « Applications masquées », en bas de cette page', principal: true },
        { cle: 'deplacer', texte: 'Déplacer', detail: 'Puis appuie sur la tuile et glisse-la où tu veux' },
        { cle: 'fermer', texte: 'Fermer' },
      ],
    });
    if (choix === 'masquer') {
      ecrireMasquees(changerMasquee(lireMasquees(), tuile.dataset.appli, true));
      dessinerPage();
    } else if (choix === 'deplacer') {
      pretADeplacer = tuile;
      tuile.classList.add('pret-a-deplacer');
    }
  }

  /** Fenêtre « Applications masquées » : toucher une application la fait revenir. */
  async function montrerMasquees() {
    const masquees = lireMasquees().map((cle) => appliDeCle(cle)).filter(Boolean);
    if (masquees.length === 0) return;
    const choix = await demanderChoix({
      titre: 'Applications masquées',
      boutons: [...masquees.map((a) => ({ cle: a.cle, texte: a.titre, detail: 'Faire revenir', principal: false })), { cle: '', texte: 'Fermer' }],
    });
    if (!choix) return;
    ecrireMasquees(changerMasquee(lireMasquees(), choix, false));
    dessinerPage();
    // On propose les autres (une par une) tant qu'il en reste.
    if (lireMasquees().length > 0) montrerMasquees();
  }

  function suiteDeplacement(evenement) {
    if (!deplacement) return;
    if (!deplacement.actif) {
      // Le doigt bouge avant l'appui long : c'est un défilement, pas un déplacement.
      if (Math.hypot(evenement.clientX - deplacement.x, evenement.clientY - deplacement.y) > 10) {
        clearTimeout(deplacement.minuterie);
        deplacement = null;
      }
      return;
    }
    const sous = document.elementFromPoint(evenement.clientX, evenement.clientY)?.closest('.tuile-appli');
    const { tuile } = deplacement;
    if (!sous || sous === tuile || sous.parentNode !== tuile.parentNode) return;
    const tuiles = [...tuile.parentNode.children];
    // Posée avant la tuile survolée si on recule, après si on avance.
    if (tuiles.indexOf(sous) < tuiles.indexOf(tuile)) sous.before(tuile);
    else sous.after(tuile);
    deplacement.fait = true;
  }

  function finDeplacement() {
    if (!deplacement) return;
    clearTimeout(deplacement.minuterie);
    if (deplacement.actif) {
      deplacement.tuile.classList.remove('en-deplacement');
      page.classList.remove('deplacement');
      // Appui long sans glisser : le menu « Masquer / Déplacer » (0.219.0).
      if (!deplacement.fait) menuTuile(deplacement.tuile);
      ecrireOrdre([...page.querySelectorAll('.tuile-appli')].map((t) => t.dataset.appli));
      // Le toucher qui finit le déplacement n'ouvre pas l'application.
      appuiLongFait = true;
      setTimeout(() => { appuiLongFait = false; }, 400);
    }
    deplacement = null;
  }

  function quandClicPage(evenement) {
    if (appuiLongFait) return;
    const favori = evenement.target.closest('[data-favori]');
    if (favori) {
      evenement.stopPropagation();
      const montrees = sansMasquees(actions.applis(), lireMasquees()).map((a) => a.cle);
      const { liste, refuse } = basculerFavori(favorisVisibles(lireFavoris(), montrees), favori.dataset.favori);
      if (refuse) actions.message(`${MAX_FAVORIS} favoris au plus : décoche d'abord une autre application.`);
      else ecrireFavoris(liste);
      dessinerPage();
      return;
    }
    // 0.195.0 : bouton « liste » d'une tuile : le tableau des points, avec la catégorie de l'application cochée.
    const liste = evenement.target.closest('[data-liste-appli]');
    if (liste) {
      evenement.stopPropagation();
      fermerPage();
      actions.ouvrirListe?.(liste.dataset.listeAppli);
      return;
    }
    // 0.159.0 : Réglages et « Fermer l'appli » (pied de la page, pas des applications).
    const pied = evenement.target.closest('[data-pied]');
    if (pied) {
      if (pied.dataset.pied === 'masquees') {
        montrerMasquees();
        return;
      }
      if (pied.dataset.pied === 'reglages') {
        fermerPage();
        actions.reglages?.();
      }
      else if (pied.dataset.pied === 'reduire') actions.reduireAppli?.();
      else actions.fermerAppli?.();
      return;
    }
    const fleche = evenement.target.closest('[data-defiler-dossiers]');
    if (fleche) { // 0.357.0 : flèches pour aller voir les dossiers qui ne tiennent pas dans le cadre
      const ligne = page.querySelector('.puces-dossiers');
      ligne?.scrollBy({ left: Number(fleche.dataset.defilerDossiers) * ligne.clientWidth * 0.7, behavior: 'smooth' });
      return;
    }
    const puceDossier = evenement.target.closest('[data-dossier], [data-dossier-nouveau]');
    if (puceDossier) {
      if (puceDossier.hasAttribute('data-dossier-nouveau')) actions.nouveauSousDossier?.();
      else actions.choisirSousDossier?.(puceDossier.dataset.dossier);
      return;
    }
    const projet = evenement.target.closest('[data-projet]');
    if (projet) {
      fermerPage();
      const quoi = projet.dataset.projet;
      if (quoi === 'carte') actions.carteProjets?.();
      else if (quoi === 'changer') actions.changerProjet();
      else if (quoi === 'nouveau') actions.nouveauProjet?.();
      else actions.partieProjet?.(quoi);
      return;
    }
    // Une sous-application écrite en petit sur la tuile : on ouvre l'application directement dessus.
    const sous = evenement.target.closest('[data-sous]');
    const tuile = evenement.target.closest('[data-appli]');
    if (tuile) {
      fermerPage();
      actions.ouvrirAppli(tuile.dataset.appli, sous?.dataset.sous ?? null, true);
    }
  }

  function ouvrirPage() {
    actions.avantPage?.();
    pageOuverte = true;
    const zone = page.querySelector('.zone-tuiles-applis');
    if (zone) zone.scrollTop = 0; // une page qu'on ouvre commence en haut
    dessinerPage();
    placerSousEntete(page);
    page.hidden = false;
    document.body.classList.remove('menu-range'); // le menu s'ouvre toujours déplié
    document.body.classList.add('page-applis-ouverte');
    document.dispatchEvent(new CustomEvent('page-applis'));
    mettreAJour();
  }

  function fermerPage() {
    pageOuverte = false;
    page.hidden = true;
    document.body.classList.remove('page-applis-ouverte', 'menu-range');
    document.dispatchEvent(new CustomEvent('page-applis'));
    mettreAJour();
  }

  /** La page commence sous l'en-tête (sa hauteur change avec la barre du récepteur et le mode téléphone). */
  function placerSousEntete(element) {
    const entete = document.querySelector('.entete');
    element.style.top = `${Math.max(0, entete?.getBoundingClientRect().bottom ?? 0)}px`;
  }

  const comptes0 = () => actions.comptes?.() ?? '';
  // Ce qui, dans l'encadré du projet, peut changer : la page n'est redessinée que si cela change.
  // 0.270.1 : avant, la comparaison de mettreAJour ne prenait pas la même chose (toujours « changé ») :
  // la page était redessinée à chaque mise à jour de Lever (5 fois par seconde avec le récepteur) et remontait en haut.
  const signaturePage = () => JSON.stringify([actions.projet(), comptes0(), actions.sousDossiers?.() ?? null]);

  function dessinerPage() {
    const favoris = lireFavoris();
    // 0.457.0 (n° 132) : jamais de tuiles pâles en dehors d'un déplacement en cours.
    if (!deplacement?.actif) page.classList.remove('deplacement');
    // 0.257.0 : la page est redessinée souvent ; la ligne des dossiers garde sa position (sinon elle revenait au début pendant le défilement).
    const defilementDossiers = page.querySelector('.puces-dossiers')?.scrollLeft ?? null;
    // 0.270.1 : la liste des tuiles garde aussi sa position quand la page est redessinée.
    const defilementTuiles = page.querySelector('.zone-tuiles-applis')?.scrollTop ?? null;
    const { titre, detail } = actions.projet();
    dernierProjet = signaturePage();
    const courante = actions.courante();
    const comptes = actions.comptes?.() ?? '';
    const nouveau = actions.nouveauProjet
      ? `<button type="button" class="bouton-bandeau-projet bouton-logo-projet nouveau" data-projet="nouveau" aria-label="Nouveau projet" title="Nouveau projet">${svg('<path d="M12 5v14M5 12h14" />')}</button>`
      : '';
    const partie = (cle, titre, icone) => `<button type="button" class="bouton-partie-projet" data-projet="${cle}">${svg(icone)}${titre}</button>`;
    // 0.227.0 : les 6 boutons de même taille, en grille de 3 colonnes (2 lignes en Expert) :
    // Importer, Exporter, Liste de points / Plans, Archives, Surfaces importées.
    // Importer et Surfaces importées : Expert ; Archives : dès Intermédiaire (un bouton caché ne laisse pas de trou).
    const expert = actions.importPermis?.();
    const parties = `<div class="grille-parties-projet">${[
      expert ? partie('import', 'Importer', '<path d="M12 15V3M7 10l5 5 5-5M4 21h16" />') : '',
      partie('export', 'Exporter', '<path d="M12 3v12M7 8l5-5 5 5M4 21h16" />'),
      partie('points', 'Liste de points', '<path d="M8 6h13M8 12h13M8 18h13" /><circle cx="3.5" cy="6" r="1.2" /><circle cx="3.5" cy="12" r="1.2" /><circle cx="3.5" cy="18" r="1.2" />'),
      partie('plans', 'Plans', '<path d="M3 21 21 3M3 9l6-6M15 21l6-6M3 15h6v6" />'),
      `<button type="button" class="bouton-partie-projet seulement-intermediaire" data-projet="archives">${svg('<path d="M3 4h18v4H3zM5 8v12h14V8M10 12h4" />')}Archives</button>`,
      expert ? partie('surfaces', 'Surfaces importées', '<path d="M3 17 9 7l5 6 3-4 4 8z" /><path d="M3 17h18" />') : '',
    ].join('')}</div>`;
    // 0.251.0 : puces des dossiers (Tout / Terrassement / Canalo…) : seuls les éléments rangés dans le dossier choisi sont montrés.
    const dossiers = actions.sousDossiers?.();
    // Dossiers vides cachés (sauf celui qui est choisi) ; « Tout » n'a de sens que s'il y a des dossiers remplis.
    const remplis = (dossiers?.liste ?? []).filter((d) => d.nombre > 0 || d.nom === dossiers.choisi);
    const puces = dossiers?.visible
      ? `<div class="cadre-dossiers"><button type="button" class="fleche-dossiers gauche" data-defiler-dossiers="-1" aria-label="Dossiers à gauche" title="Dossiers à gauche">‹</button><div class="puces-dossiers" role="group" aria-label="Dossier du projet">
          ${remplis.length > 0 ? `<button type="button" class="puce-dossier ${dossiers.choisi === '' ? 'actif' : ''}" data-dossier="" aria-pressed="${dossiers.choisi === ''}">Tout</button>` : ''}
          ${remplis.map((d) => `<button type="button" class="puce-dossier ${dossiers.choisi === d.nom ? 'actif' : ''}" data-dossier="${echapper(d.nom)}"${d.propre ? ' data-propre' : ''} aria-pressed="${dossiers.choisi === d.nom}"><i style="background: ${d.couleur}"></i>${echapper(d.nom)}</button>`).join('')}
          ${dossiers.peutCreer ? '<button type="button" class="puce-dossier nouveau-dossier" data-dossier-nouveau aria-label="Nouveau dossier" title="Nouveau dossier">＋</button>' : ''}
        </div><button type="button" class="fleche-dossiers droite" data-defiler-dossiers="1" aria-label="Dossiers à droite" title="Dossiers à droite">›</button></div>`
      : '';
    // 0.159.0 : tout ce qui touche au projet dans un seul encadré ; chaque bouton ouvre sa page.
    page.innerHTML = `
      <div class="cadre-projet-applis">
        <div class="bandeau-projet-applis">
          <div class="texte-bandeau-projet">
            <b>${echapper(titre)}</b>
            ${detail ? `<span>${echapper(detail)}</span>` : ''}
          </div>
          <div class="boutons-bandeau-projet">
            <button type="button" class="bouton-bandeau-projet bouton-logo-projet bouton-carte-projets" data-projet="carte" aria-label="Carte des projets" title="Carte des projets">${svg('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.4" />')}</button>
            <button type="button" class="bouton-bandeau-projet bouton-texte-projet" data-projet="changer" title="Ouvrir un autre projet">Ouvrir</button>
            ${nouveau}
          </div>
        </div>
        ${puces}
        <div class="parties-projet-applis">${parties}</div>
        ${comptes ? `<p class="comptes-projet-applis">${echapper(comptes)}</p>` : ''}
      </div>
      <div class="zone-tuiles-applis">
      <!-- 0.515.0 (n° 184) : plus de titre « Applications » ; deux cadres Terrain / Bureau, titre penché à gauche. -->
      ${groupesApplis(ordonner(sansMasquees(actions.applis(), lireMasquees()), lireOrdre())).map((g) => `
      <div class="groupe-applis groupe-applis-${g.cle}" role="group" aria-label="${g.titre}">
        <span class="titre-groupe-applis" aria-hidden="true">${g.titre}</span>
        <div class="tuiles-applis">
        ${g.applis.map((a) => `
          <div class="tuile-appli ${a.cle === courante ? 'en-cours' : ''}" data-appli="${a.cle}" role="button" tabindex="0"
            style="--couleur-appli: ${a.couleur}; --texte-appli: ${a.texte}">
            <span class="tete-tuile">
              <span class="nom-et-icone">${svg(a.icone)}<span class="nom-tuile">${echapper(actions.titre?.(a) ?? a.titre)}</span></span>
              ${actions.categorieListe?.(a.cle) ? `<button type="button" class="bouton-liste-tuile" data-liste-appli="${a.cle}" aria-label="Liste des points : ${echapper(a.titre)}" title="Liste des points">${svg('<path d="M8 6h13M8 12h13M8 18h13" /><circle cx="3.5" cy="6" r="1.2" /><circle cx="3.5" cy="12" r="1.2" /><circle cx="3.5" cy="18" r="1.2" />')}</button>` : '<span></span>'}
            </span>
            ${(() => {
              const detail = actions.detailTuile?.(a.cle) ?? '';
              return detail ? `<small class="detail-tuile">${echapper(detail)}</small>` : '';
            })()}
            <button type="button" class="coche-favori ${favoris.includes(a.cle) ? 'coche' : ''}" data-favori="${a.cle}"
              aria-pressed="${favoris.includes(a.cle)}" aria-label="Favori de la roue">★</button>
          </div>`).join('')}
        </div>
      </div>`).join('')}
      ${lireMasquees().length > 0 ? `<button type="button" class="bouton-masquees" data-pied="masquees">Applications masquées (${lireMasquees().length})</button>` : ''}
      </div>
      <div class="pied-applis">
        <!-- 0.408.0 (n° 55) : « Fermer l'appli » à droite, jamais sous le ☰ (en bas à gauche) ; 0.436.0 (n° 105) : Réduire = logo seul -->
        ${bulle('applications')}
        <button type="button" class="bouton-pied-applis" data-pied="reglages">${svg(ICONE_REGLAGES)}Réglages</button>
        ${actions.reduireAppli ? `<button type="button" class="bouton-pied-applis reduire" data-pied="reduire" aria-label="Réduire" title="Réduire">${svg('<path d="M5 19h14" /><path d="M12 4v10M7 9l5 5 5-5" />')}</button>` : ''}
        ${actions.fermerAppli ? `<button type="button" class="bouton-pied-applis fermer" data-pied="fermer">${svg('<path d="M12 3v9" /><path d="M6.3 7.3a8 8 0 1 0 11.4 0" />')}Fermer l'appli</button>` : ''}
      </div>`;
    suivreLigneDossiers(defilementDossiers);
    const zoneTuiles = page.querySelector('.zone-tuiles-applis');
    if (zoneTuiles && defilementTuiles != null) zoneTuiles.scrollTop = defilementTuiles;
  }

  /**
   * Dossiers sur UNE seule ligne (0.253.0) : si tout ne rentre pas, la ligne défile au doigt ; un dégradé du côté où il en reste
   * (classes « reste-gauche » / « reste-droite ») et le dossier choisi est ramené dans la vue.
   */
  function suivreLigneDossiers(defilementGarde = null) {
    const ligne = page.querySelector('.puces-dossiers');
    if (!ligne) return;
    const majBords = () => {
      ligne.classList.toggle('reste-gauche', ligne.scrollLeft > 2);
      ligne.classList.toggle('reste-droite', ligne.scrollLeft + ligne.clientWidth < ligne.scrollWidth - 2);
      const cadre = ligne.parentElement;
      cadre?.classList.toggle('reste-gauche', ligne.scrollLeft > 2);
      cadre?.classList.toggle('reste-droite', ligne.scrollLeft + ligne.clientWidth < ligne.scrollWidth - 2);
    };
    ligne.addEventListener('scroll', majBords, { passive: true });
    const choisie = ligne.querySelector('.puce-dossier.actif');
    if (defilementGarde !== null) ligne.scrollLeft = defilementGarde;
    else if (choisie && ligne.scrollWidth > ligne.clientWidth) ligne.scrollLeft = Math.max(0, choisie.offsetLeft - (ligne.clientWidth - choisie.offsetWidth) / 2);
    majBords();
    requestAnimationFrame(majBords); // la page peut ne pas encore avoir sa largeur finale
  }

  /**
   * Ouvre la roue des favoris. contexte (0.327.0, applis plein écran) : { bouton (point de départ), hote (la page ouverte : une fenêtre
   * modale cache tout ce qui est hors d'elle), quitter() (ferme la page avant d'ouvrir l'application choisie) }.
   */
  function ouvrirRoue(contexte = null) {
    rouePage = contexte;
    const disponibles = sansMasquees(actions.applis(), lireMasquees());
    const favoris = lireFavoris().map((cle) => disponibles.find((a) => a.cle === cle)).filter(Boolean);
    if (favoris.length === 0) {
      actions.message('Aucun favori : coche l\'étoile des applications dans la page Applications.');
      return;
    }
    // Les bulles sont posées en arc de cercle autour du bouton : de la verticale (au-dessus) vers la droite,
    // en s'arrêtant à 15° au-dessus de l'horizontale pour ne pas tomber sur la bande.
    const bouton = (contexte?.bouton ?? nav.querySelector('[data-nav="appli"]')).getBoundingClientRect();
    const telephone = document.body.classList.contains('mode-telephone');
    const rayon = telephone ? 150 : 200;
    const x0 = bouton.left + bouton.width / 2;
    const y0 = bouton.top + bouton.height / 2;
    const n = favoris.length;
    roue.innerHTML = favoris.map((a, i) => {
      const angle = (n === 1 ? 50 : 92 - (i * 77) / (n - 1)) * (Math.PI / 180);
      const x = x0 + rayon * Math.cos(angle);
      const y = y0 - rayon * Math.sin(angle);
      return `<button type="button" class="bulle-favori" data-appli="${a.cle}" style="left: ${x}px; top: ${y}px; --couleur-appli: ${a.couleur}; --texte-appli: ${a.texte}">
        ${svg(a.icone)}<span>${echapper(actions.titre?.(a) ?? a.titre)}</span></button>`;
    }).join('');
    if (contexte?.hote) contexte.hote.append(roue);
    roue.hidden = false;
  }

  function fermerRoue() {
    roue.hidden = true;
    roue.innerHTML = '';
    if (roue.parentNode !== document.body) document.body.append(roue); // revient hors de la page plein écran
  }

  /** Redessine la bande si quelque chose a changé (appelé souvent : comparaison d'une signature). */
  function mettreAJour() {
    // Page ouverte avant que le projet soit chargé (démarrage) : son encadré suit le nom du projet.
    if (pageOuverte && !deplacement) {
      if (signaturePage() !== dernierProjet) dessinerPage();
    }
    const courante = pageOuverte ? null : actions.courante();
    const appli = courante ? appliDeCle(courante) : null;
    const sous = appli ? actions.sousApplis() : [];
    if (sous.length === 0) deroulee = false;
    const info = appli ? actions.info() : '';
    // Rien à montrer au milieu : la bande s'efface, seul le bouton reste (la zone de travail s'agrandit).
    const vide = !info && !deroulee;
    document.body.classList.toggle('bande-vide', vide);
    document.body.classList.toggle('bande-action', info.includes('data-nav="action"'));
    const signature = JSON.stringify([courante, sous, info, deroulee, actions.titre?.(appli ?? {}) ?? '']);
    if (signature === derniereSignature) return;
    // 0.171.0 : on tape dans un champ de la bande (altitude voulue) : on ne la redessine pas (le clavier se fermerait).
    if (document.activeElement?.tagName === 'INPUT' && nav.contains(document.activeElement)) return;
    derniereSignature = signature;
    const active = sous.find((s) => s.actif) ?? null;
    // 0.502.0 (n° 175, maquette A) : Implanter : le type (point, ligne…) a sa couleur et son logo dans le bouton, plus large,
    // et le plan prend un cadre de la même couleur (style.css, body[data-type-implanter]).
    const typeImplanter = courante === 'implanter' && active ? TYPES_IMPLANTER[active.cle] ?? null : null;
    if (typeImplanter) {
      document.body.dataset.typeImplanter = active.cle;
      document.body.style.setProperty('--couleur-type-implanter', typeImplanter.couleur);
    } else {
      delete document.body.dataset.typeImplanter;
      document.body.style.removeProperty('--couleur-type-implanter');
    }
    const logoType = (cle) => (courante === 'implanter' && TYPES_IMPLANTER[cle] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${TYPES_IMPLANTER[cle].logo}</svg>` : '');
    const partieAppli = appli
      ? `<button type="button" class="partie-appli" data-nav="appli" title="Menu des applications (appui long : favoris)">${svg(ICONE_LISTE)}<span>${titreAbrege(appli, actions.titre?.(appli) ?? appli.titre)}</span></button>`
      : `<button type="button" class="partie-appli applis" data-nav="appli" title="Revenir">${svg(ICONE_APPLIS)}<span>Applications</span></button>`;
    // 0.171.0 : Lever : la nature du levé en cours est seulement écrite (pas de bouton, rien ne se déroule).
    const infoSeule = sous.length > 0 && sous.every((x) => x.info);
    const partieSous = infoSeule
      ? (active ? `<span class="partie-sous info"><span>${echapper(active.titre)}</span></span>` : '')
      : sous.length > 0
      ? `<button type="button" class="partie-sous ${deroulee ? 'ouverte' : ''} ${typeImplanter ? 'type-colore' : ''}" data-nav="sous" aria-expanded="${deroulee}" ${typeImplanter ? `style="--couleur-type: ${typeImplanter.couleur}"` : ''}>
          ${typeImplanter ? logoType(active.cle) : ''}<span>${echapper(active?.titre ?? 'Choisir')}</span><span class="fleche-sous">${deroulee ? '▸' : '▾'}</span></button>`
      : '';
    const milieu = deroulee
      ? `<div class="choix-sous-appli" role="group">${sous.map((s) => `<button type="button" class="${s.actif ? 'actif' : ''} ${logoType(s.cle) ? 'type-colore' : ''}" data-nav="choix-sous" data-cle="${echapper(s.cle)}" ${logoType(s.cle) ? `style="--couleur-type: ${TYPES_IMPLANTER[s.cle].couleur}"` : ''}>${logoType(s.cle)}${echapper(s.titre)}</button>`).join('')}</div>`
      : (vide ? '' : `<div class="zone-info-appli">${info}</div>`);
    nav.style.setProperty('--couleur-appli', appli?.couleur ?? '#1b2b36');
    nav.style.setProperty('--texte-appli', appli?.texte ?? '#ffffff');
    // 0.185.0 : aussi sur la page, pour que les cadres et titres des écrans suivent la couleur de l'appli.
    document.body.style.setProperty('--couleur-appli', appli?.couleur ?? '#1b2b36');
    document.body.style.setProperty('--texte-appli', appli?.texte ?? '#ffffff');
    nav.classList.toggle('deroulee', deroulee);
    nav.classList.toggle('vide', vide);
    nav.innerHTML = `<div class="bouton-appli ${appli ? '' : 'neutre'}">${partieAppli}${partieSous}</div>${milieu}`;
  }

  return {
    mettreAJour,
    /** Ferme la page Applications et la roue (changement d'onglet venu d'ailleurs). */
    fermer() {
      fermerRoue();
      if (pageOuverte) fermerPage();
    },
    pageOuverte: () => pageOuverte,
    /** Ouvre la page Applications (menu de départ). */
    ouvrirPage() {
      if (!pageOuverte) ouvrirPage();
    },
  };
}
