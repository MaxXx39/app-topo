// Réglages de cet appareil (roue ⚙ de l'en-tête), gardés dans la mémoire du navigateur, jamais
// dans le projet :
// - « Mode téléphone » : textes, icônes et boutons plus petits, libellés plus courts
//   (classe mode-telephone sur la page, voir style.css) ;
// - mode « Base », « Intermédiaire » ou « Expert » (demande du 28.10.2026, tableau
//   docs/modes-base-intermediaire-expert.xlsx) : les fonctions avancées sont cachées selon le mode
//   (classe mode-base / mode-intermediaire / mode-expert sur la page ; éléments .seulement-intermediaire
//   et .seulement-expert, voir style.css ; et estModeBase() / aAcces() dans le code). Rien n'est
//   supprimé du projet. Intermédiaire par défaut ; l'ancien « Confirmé » devient « Expert » ;
// - bulles d'aide (même chose que le bouton « ? ») ;
// - partage par Google Drive (nom de l'appareil, connexion, état), déplacé de l'onglet Projet ;
// - Lame et 2e récepteur : toujours montrés en Expert (plus de case « Onglet Lame », 0.85.0) ;
// - « Listes partagées » (0.79.0, code de sécurité) : adresses mail et réglages swipos, pour tous
//   les appareils (voir listes-partagees.js) ;
// - « Fermer l'appli » (appli Android seulement), en rouge tout en haut.
import { echapper } from '../outils/echapper.js';
import { anydeskDisponible, ouvrirAnydesk, estDansAppliWindows, estDansAppliBureau, installerMiseAJourWindows, boutonsTabletteDisponibles, apprendreBoutonTablette, etatBoutonsTablette, ecouterBoutonsTablette, ACTIONS_BOUTON_TABLETTE, nomToucheWindows } from '../android/pont.js';
import { demanderCode } from '../outils/code.js';
import { bulle } from '../aide/bulles.js';
import { clavierTopoDisponible } from '../outils/clavier-tablette.js';
import { demanderTexte } from '../outils/choix.js';
import { CHOIX_AUTRE } from '../materiel/noms-tablette.js';
import { lireListesPartagees, ecrireListesPartagees } from './listes-partagees.js';
import { nettoyerUtilisateurs, separerNomPrenom, abreviationPour, nomComplet } from '../topo/utilisateurs.js';
import { modifierLibellesDeSorte } from '../leve/fenetre-libelles.js';
import { ouvrirFenetreListes } from './fenetre-listes.js';
import { ouvrirFenetreEntreprise, resumeEntreprise } from './fenetre-entreprise.js';
import { apkPublie, exePublie, exeBureauPublie, miseAJourDisponible, EDITION_TEST } from '../outils/mise-a-jour.js';

const CLE = 'topo-reglages';
const PAR_DEFAUT = { telephone: false, mode: 'intermediaire', tailleFormes: 'normale', tailleTexte: 'normal', theme: 'normal', clavierTopo: true, epaisseurDxf: 'fin' };
// Affichage de l'appareil (0.114.0, tous les modes) : [clé, titre]. « Sombre » = fond foncé pour le soir ou les tunnels (classes theme-… sur la page).
export const THEMES = [['normal', 'Normal'], ['sombre', 'Sombre']];
// Tailles à choisir sur le plan (0.104.0, propres à chaque appareil, tous les modes) : [clé, titre, facteur].
// Formes des points : « Normales » = 70 % de (3,5 px + 20 %), soit 2,94 px (0.105.3 : −30 %). Texte (noms et
// altitudes des points) : « Normal » = 60 % de la taille d'origine (0.105.3 : −20 % de plus).
export const TAILLES_FORMES = [['petite', 'Petites', 0.583], ['normale', 'Normales', 1.019], ['grande', 'Grandes', 1.454], ['tres-grande', 'Très grandes', 1.89]];
export const TAILLES_TEXTE = [['petit', 'Petit', 0.48], ['normal', 'Normal', 0.82], ['grand', 'Grand', 1.16], ['tres-grand', 'Très grand', 1.5]];
// Épaisseur des lignes des plans DXF à l'écran (0.424.0, demande n° 89, tous les modes) : [clé, titre, pixels]. Fin = comme
// avant ; les exports (PDF) gardent toujours le trait fin.
export const EPAISSEURS_DXF = [['fin', 'Fin', 1], ['moyen', 'Moyen', 1.6], ['large', 'Large', 2.3]];
const RAYON_FORME_DE_DEPART = 4.2; // 3,5 px + 20 %
// Les trois modes, du plus simple au plus complet (le rang sert à comparer : aAcces).
export const MODES = [['base', 'Base'], ['intermediaire', 'Intermédiaire'], ['expert', 'Expert']];
// Mode retenu (relu une fois, puis gardé ici) : estModeBase() est appelé très souvent par le plan.
let modeRetenu = null;

/** Mode connu : l'ancien « Confirmé » (réglages d'avant 0.85.0) devient « Expert ». */
function modeValide(mode) {
  if (mode === 'confirme') return 'expert';
  return MODES.some(([cle]) => cle === mode) ? mode : PAR_DEFAUT.mode;
}

/** Réglages enregistrés : { telephone, mode: 'base', 'intermediaire' ou 'expert', tailleFormes, tailleTexte, theme }. */
export function lireReglages() {
  try {
    const reglages = { ...PAR_DEFAUT, ...JSON.parse(localStorage.getItem(CLE) ?? '{}') };
    reglages.mode = modeValide(reglages.mode);
    if (!THEMES.some(([cle]) => cle === reglages.theme)) reglages.theme = 'normal'; // 0.243.0 : « Plein soleil » supprimé
    return reglages;
  } catch {
    return { ...PAR_DEFAUT };
  }
}

/** Facteur de la taille choisie dans une liste de tailles (1 si inconnue). */
function facteurDe(tailles, cle) {
  return tailles.find(([c]) => c === cle)?.[2] ?? 1;
}

/** Rayon (en pixels) des formes de points sur le plan, selon le réglage de l'appareil. */
export function rayonFormes() {
  return RAYON_FORME_DE_DEPART * facteurDe(TAILLES_FORMES, lireReglages().tailleFormes);
}

/** Épaisseur (pixels) des lignes des plans DXF à l'écran, selon le réglage de l'appareil. */
export function epaisseurDxf() {
  return facteurDe(EPAISSEURS_DXF, lireReglages().epaisseurDxf);
}

/** Facteur de taille du texte du plan (noms et altitudes des points) : 1 = taille de départ. */
export function echelleTexte() {
  return facteurDe(TAILLES_TEXTE, lireReglages().tailleTexte);
}

/** Mode de l'appareil : 'base', 'intermediaire' ou 'expert'. */
export function modeAppli() {
  if (modeRetenu == null) modeRetenu = lireReglages().mode;
  return modeRetenu;
}

/** Vrai si le mode de l'appareil est au moins `minimum` (ex. aAcces('intermediaire') : faux en Base). */
export function aAcces(minimum) {
  const rang = (cle) => MODES.findIndex(([c]) => c === cle);
  return rang(modeAppli()) >= rang(minimum);
}

/** Vrai en mode Base (fonctions avancées cachées). */
export function estModeBase() {
  return modeAppli() === 'base';
}

/** Vrai si le guidage de lame (et le 2e récepteur) est montré : mode Expert. */
export function lameActive() {
  return aAcces('expert');
}

// Logo du mode : une pyramide en 3 paliers (0.87.0). Palier du bas vert, du milieu jaune, pointe
// rouge. Base = le palier vert seul allumé, Intermédiaire = vert + jaune, Expert = les 3 ; les paliers
// pas atteints sont gris.
const PALIERS_MODE = [
  { couleur: '#16a34a', haut: 15.5, bas: 21 }, // vert (le bas)
  { couleur: '#eab308', haut: 9.5, bas: 14.5 }, // jaune
  { couleur: '#dc2626', haut: 3, bas: 8.5 }, // rouge (la pointe)
];
export function barresDuMode(mode) {
  const allumes = MODES.findIndex(([cle]) => cle === mode) + 1;
  const largeur = (y) => ((y - 3) * 10) / 18; // demi-largeur de la pyramide à la hauteur y
  const paliers = PALIERS_MODE.map(({ couleur, haut, bas }, i) => {
    const points = [[12 - largeur(haut), haut], [12 + largeur(haut), haut], [12 + largeur(bas), bas], [12 - largeur(bas), bas]]
      .map(([x, y]) => `${x.toFixed(2)},${y}`).join(' ');
    return `<polygon points="${points}" fill="${i < allumes ? couleur : '#9aa5ad'}" opacity="${i < allumes ? 1 : 0.5}" />`;
  });
  return `<svg viewBox="0 0 24 24" aria-hidden="true" class="barres-mode barres-${mode}">${paliers.join('')}</svg>`;
}

function ecrireReglages(reglages) {
  modeRetenu = reglages.mode;
  try {
    localStorage.setItem(CLE, JSON.stringify(reglages));
  } catch {
    // Mémoire indisponible : le réglage vaut jusqu'à la fermeture de l'appli.
  }
}

/**
 * Applique les réglages à la page : classes mode-telephone et mode-base / mode-intermediaire /
 * mode-expert, pyramide du mode dans l'en-tête.
 */
const LARGEUR_TELEPHONE = 500;
let ecouteLargeur = false;

export function appliquerReglages(reglages = lireReglages()) {
  modeRetenu = modeValide(reglages.mode);
  // 0.173.0 : un écran étroit (moins de 500 px de large, un téléphone) est toujours en mode téléphone.
  document.body.classList.toggle('mode-telephone', Boolean(reglages.telephone) || (typeof window !== 'undefined' && window.innerWidth < LARGEUR_TELEPHONE));
  if (!ecouteLargeur && typeof window !== 'undefined') {
    ecouteLargeur = true;
    window.addEventListener('resize', () => appliquerReglages());
  }
  document.body.style.setProperty('--echelle-texte', String(facteurDe(TAILLES_TEXTE, reglages.tailleTexte)));
  for (const [cle] of MODES) document.body.classList.toggle(`mode-${cle}`, cle === modeRetenu);
  for (const [cle] of THEMES) document.body.classList.toggle(`theme-${cle}`, cle !== 'normal' && cle === reglages.theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', reglages.theme === 'sombre' ? '#0a1116' : '#1b2b36');
  const bouton = document.querySelector('#bouton-mode');
  if (bouton) {
    bouton.innerHTML = barresDuMode(modeRetenu);
    const texte = `Mode ${MODES.find(([cle]) => cle === modeRetenu)[1]} (toucher pour changer)`;
    bouton.title = texte;
    bouton.setAttribute('aria-label', texte);
  }
}

// Parties de la fenêtre des réglages (0.114.0) : [clé, titre, classe du mode]. La dernière ouverte est
// reprise à la prochaine ouverture (tant que l'appli reste ouverte).
const PAGES_REGLAGES = [
  ['affichage', 'Affichage', ''],
  ['libelles', 'Libellés', 'seulement-intermediaire'],
  ['drive', 'Utilisateur', ''], // 0.379.0 : « Drive » devient « Utilisateur » (même page : l'utilisateur, la liste, puis le Drive)
  ['recepteur', 'Récepteur', ''],
  ['entreprise', 'Entreprise', 'seulement-expert'], // 0.406.0 (demande n° 42) : fichier entreprise
];
let pageOuverte = 'affichage';

/** « 41 utilisateur(s) » (liste partagée, la même que Matériel › Utilisateurs). */
function compteUtilisateurs() {
  return `${nettoyerUtilisateurs(lireListesPartagees().utilisateurs ?? []).filter((u) => u.id !== 'invite').length} utilisateur(s)`; // sans l'invité
}

/** « 2 adresse(s) mail · 1 réglage(s) swipos » (listes partagées). */
function compteListes() {
  const { adresses, swipos } = lireListesPartagees();
  return `${adresses.length} adresse(s) mail · ${swipos.length} réglage(s) swipos`;
}

/**
 * Ouvre la fenêtre des réglages. options : { aideActive, basculerAide(), fermerAppli() (ou null
 * hors de l'appli Android), partage: { html() (bloc Partage, voir projet/ecran.js), actions } ou null,
 * changerMode() : appelé après un changement de mode (pour redessiner les écrans) }.
 * Renvoie { rafraichir() } : redessine le bloc Partage (son état a changé), tant que la fenêtre est ouverte.
 */
// 0.160.0 (demande du 08.11) : enPage = vraie page plein écran (entre l'en-tête et la bande du bas) au lieu
// d'une fenêtre ; « ← » en haut la ferme et appelle quandRetour (retour à la page Applications).
export function ouvrirReglages({ aideActive, basculerAide, fermerAppli, partage, changerMode, recepteur = null, enPage = false, quandRetour = null, page = null, message = () => {} }) {
  const reglages = lireReglages();
  // 0.213.0 : page à montrer d'office (le nuage Drive de l'en-tête ouvre la page « Drive »).
  if (page && PAGES_REGLAGES.some(([cle]) => cle === page)) pageOuverte = page;
  if (!PAGES_REGLAGES.some(([cle]) => cle === pageOuverte) || (pageOuverte === 'recepteur' && !recepteur)) pageOuverte = 'affichage';
  const fenetre = document.createElement('dialog');
  fenetre.className = `fenetre-reglages${enPage ? ' en-page' : ''}`;
  fenetre.innerHTML = `
    <form method="dialog">
      <h2 class="titre-reglages">${enPage ? '<button type="button" class="retour-reglages" data-action="retour-reglages" aria-label="Retour aux applications"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7" /></svg></button>' : ''}Réglages · <span data-titre-page>${PAGES_REGLAGES.find(([cle]) => cle === pageOuverte)?.[1] ?? ''}</span></h2>
      <div class="onglets-reglages" role="tablist" aria-label="Parties des réglages">
        ${PAGES_REGLAGES.filter(([cle]) => cle !== 'recepteur' || recepteur).map(([cle, titre, classe]) => `<button type="button" role="tab" class="onglet-reglages ${classe} ${cle === pageOuverte ? 'actif' : ''}" data-page-reglages="${cle}" aria-selected="${cle === pageOuverte}">${titre}</button>`).join('')}
      </div>
      <div class="page-reglages" data-page="affichage">
      <div class="choix-mode-appli" role="radiogroup" aria-label="Mode de l'appli">
        ${MODES.map(([cle, titre]) => `<label class="puce-mode ${reglages.mode === cle ? 'actif' : ''}">
          <input type="radio" name="mode-appli" data-reglage="mode" value="${cle}" ${reglages.mode === cle ? 'checked' : ''} />
          ${barresDuMode(cle)}${titre}</label>`).join('')}
      </div>
      <div class="ligne-telephone-ecran">
      <label class="case-reglage"><input type="checkbox" data-reglage="telephone" ${reglages.telephone ? 'checked' : ''} />
        <span><strong>Mode téléphone</strong><span class="aide">textes et boutons plus petits</span></span></label>
      ${anydeskDisponible() ? '<div class="cadre-aide-ecran"><span class="titre-aide-ecran">⚠ Aide</span><button type="button" class="bouton-aide-ecran" data-action="partage-ecran">Partage écran</button></div>' : ''}
      </div>
      <div class="choix-taille" role="radiogroup" aria-label="Affichage">
        <span class="titre-taille">Affichage</span>
        ${THEMES.map(([cle, titre]) => `<label class="puce-mode ${reglages.theme === cle ? 'actif' : ''}">
          <input type="radio" name="theme" data-reglage="theme" value="${cle}" ${reglages.theme === cle ? 'checked' : ''} />${titre}</label>`).join('')}
      </div>
      <div class="choix-taille" role="radiogroup" aria-label="Taille des formes de points">
        <span class="titre-taille">Formes des points</span>
        ${TAILLES_FORMES.map(([cle, titre]) => `<label class="puce-mode ${reglages.tailleFormes === cle ? 'actif' : ''}">
          <input type="radio" name="taille-formes" data-reglage="tailleFormes" value="${cle}" ${reglages.tailleFormes === cle ? 'checked' : ''} />${titre}</label>`).join('')}
      </div>
      <div class="choix-taille" role="radiogroup" aria-label="Épaisseur des lignes des plans DXF">
        <span class="titre-taille">Lignes des plans DXF ${bulle('epaisseurDxf')}</span>
        ${EPAISSEURS_DXF.map(([cle, titre]) => `<label class="puce-mode ${reglages.epaisseurDxf === cle ? 'actif' : ''}">
          <input type="radio" name="epaisseur-dxf" data-reglage="epaisseurDxf" value="${cle}" ${reglages.epaisseurDxf === cle ? 'checked' : ''} />${titre}</label>`).join('')}
      </div>
      <div class="choix-taille" role="radiogroup" aria-label="Taille du texte du plan">
        <span class="titre-taille">Texte du plan (noms, altitudes)</span>
        ${TAILLES_TEXTE.map(([cle, titre]) => `<label class="puce-mode ${reglages.tailleTexte === cle ? 'actif' : ''}">
          <input type="radio" name="taille-texte" data-reglage="tailleTexte" value="${cle}" ${reglages.tailleTexte === cle ? 'checked' : ''} />${titre}</label>`).join('')}
      </div>
 ${clavierTopoDisponible() ? `<label class="case-reglage"><input type="checkbox" data-reglage="clavierTopo" ${reglages.clavierTopo !== false ? 'checked' : ''} />
        <span><strong>Clavier de Topo</strong><span class="aide">chiffres et lettres à nous, au lieu du clavier du système</span></span></label>` : ''}
      <label class="case-reglage"><input type="checkbox" data-reglage="aide" ${aideActive ? 'checked' : ''} />
        <span><strong>Bulles d'aide « ? »</strong></span></label>
      <!-- 0.505.0 (essai 0.503.0, n° 178) : dans la page qui défile, plus fixé en bas. -->
      ${boutonsTabletteDisponibles() ? `<div class="case-reglage seulement-expert boutons-tablette-reglages">
        <span><strong>Boutons de la tablette</strong> ${bulle('boutonsTablette')}</span>
        <div class="liste-boutons-tablette" data-zone="boutons-tablette"></div>
      </div>` : ''}
      </div>
      <div class="page-reglages" data-page="libelles">
      <div class="case-reglage listes-reglages seulement-expert">
        <span><strong>Libellés des points</strong><span class="aide">partagés par Drive</span></span>
        <span class="boutons-libelles">
          <button type="button" class="bouton-secondaire" data-action="libelles" data-valeur="lignes">Lignes</button>
          <button type="button" class="bouton-secondaire" data-action="libelles" data-valeur="points">Points</button>
          <button type="button" class="bouton-secondaire" data-action="libelles" data-valeur="aires">Aires</button>
        </span>
      </div>
      <div class="case-reglage listes-reglages seulement-intermediaire">
        <span><strong>Listes partagées</strong><span class="aide" data-zone="compte-listes">${compteListes()}</span></span>
        <button type="button" class="bouton-secondaire" data-action="listes">Modifier</button>
      </div>
      </div>
      <div class="page-reglages" data-page="drive">
        <div class="case-reglage listes-reglages seulement-expert">
          <span><strong>Liste des utilisateurs</strong><span class="aide" data-zone="compte-utilisateurs">${compteUtilisateurs()}</span></span>
          <button type="button" class="bouton-secondaire" data-action="ajouter-utilisateur">＋ Ajouter</button>
        </div>
        <div class="partage-reglages" data-zone="partage">${partage ? '' : '<p class="aide">Google Drive n\'est pas disponible ici.</p>'}</div>
        <p class="seulement-expert"><a class="bouton-lien bouton-lien-neutre" href="guide-github-google.html" target="_blank" rel="noopener">Guide : GitHub et Google (changer de compte)</a></p>
      </div>
      <div class="page-reglages" data-page="entreprise">
        <div class="case-reglage listes-reglages seulement-expert">
          <span><strong>Entreprise</strong><span class="aide" data-zone="resume-entreprise">${echapper(resumeEntreprise())}</span></span>
          <button type="button" class="bouton-secondaire" data-action="entreprise">Modifier</button>
        </div>
      </div>
      ${recepteur ? `<div class="page-reglages" data-page="recepteur">
        <button type="button" class="bouton-secondaire bouton-large" data-action="recepteur">Récepteur GNSS, corrections, hauteur de canne…</button>
      </div>` : ''}
      <p class="aide version-reglages">Version de l'appli : ${__VERSION_APPLI__}${estDansAppliBureau() ? ' (Topo Bureau)' : estDansAppliWindows() ? ' (Topo Tablette Windows)' : recepteur ? ' (Topo Android)' : ' (Topo Web)'}</p>
      ${recepteur || estDansAppliBureau() ? `<div class="mise-a-jour-reglages">
        <button type="button" class="bouton-lien bouton-lien-neutre" data-action="chercher-mise-a-jour">Chercher une mise à jour</button>
        <span class="aide" data-zone="mise-a-jour" role="status"></span>
      </div>` : ''}
      <div class="ligne-outils pied-reglages">
        ${enPage ? "" : "<button class=\"bouton\">OK</button>"}
      </div>
    </form>`;
  const zonePartage = fenetre.querySelector('[data-zone="partage"]');
  let modifierUtilisateur = false; // crayon de l'utilisateur de la tablette (0.162.0)
  let modifierArticle = false; // crayon de l'article du parc de cette tablette (0.274.0)
  const autre = { article: false, utilisateur: false }; // « Autre… » choisi dans la liste : on tape le nom
  const optionsPartage = () => ({ modifierNom, modifierUtilisateur, modifierArticle, autre });
  let modifierNom = false; // crayon touché : le nom de l'appareil devient modifiable
  let deverrouille = false; // bon code tapé (voir outils/code.js) : vaut jusqu'à la fermeture de la fenêtre
  // On ne redessine pas pendant qu'on tape le nom de l'appareil (le curseur serait perdu). Un lien
  // touché (« se déconnecter », « envoyer maintenant »…) garde le focus : on redessine quand même.
  const rafraichir = () => {
    const enSaisie = zonePartage.contains(document.activeElement) && document.activeElement.matches('input');
    if (!partage || !fenetre.open || enSaisie) return;
    zonePartage.innerHTML = partage.html(optionsPartage());
  };
  fenetre.addEventListener('change', (evenement) => {
    if (evenement.target.dataset.champ === 'action-nouveau-bouton') actionNouveauBouton = evenement.target.value;
    if (evenement.target.dataset.champ === 'action-bouton-tablette') apprendreBoutonTablette(`action:${evenement.target.dataset.code}:${evenement.target.value}`);
    const champ = evenement.target.dataset.reglage;
    if (champ === 'mode') changerModeProtege(evenement.target);
    else if (champ === 'clavierTopo') {
      reglages.clavierTopo = evenement.target.checked;
      ecrireReglages(reglages);
    } else if (champ === 'telephone') {
      reglages.telephone = evenement.target.checked;
      ecrireReglages(reglages);
      appliquerReglages(reglages);
    } else if (champ === 'tailleFormes' || champ === 'tailleTexte' || champ === 'theme' || champ === 'epaisseurDxf') {
      reglages[champ] = evenement.target.value;
      ecrireReglages(reglages);
      appliquerReglages(reglages);
      for (const puce of fenetre.querySelectorAll(`[data-reglage="${champ}"]`)) puce.closest('.puce-mode').classList.toggle('actif', puce.checked);
      changerMode?.(); // le plan est redessiné avec les nouvelles tailles
    } else if (champ === 'aide') basculerAide();
    else if (['utilisateur', 'article'].includes(evenement.target.dataset.champ)) {
      // 0.274.0 : liste déroulante (articles / responsables du parc) ; « Autre… » ouvre un champ pour taper un nom ponctuel.
      const quoi = evenement.target.dataset.champ;
      if (evenement.target.value === CHOIX_AUTRE) {
        autre[quoi] = true;
        zonePartage.innerHTML = partage.html(optionsPartage());
        zonePartage.querySelector(`[data-champ="${quoi}-autre"]`)?.focus();
        return;
      }
      autre[quoi] = false;
      if (quoi === 'utilisateur') {
        modifierUtilisateur = false;
        partage?.actions.nommerUtilisateur(evenement.target.value.trim());
      } else {
        modifierArticle = false;
        partage?.actions.choisirArticle(evenement.target.value.trim());
      }
    } else if (['utilisateur-autre', 'article-autre'].includes(evenement.target.dataset.champ)) {
      const quoi = evenement.target.dataset.champ.replace('-autre', '');
      autre[quoi] = false;
      if (quoi === 'utilisateur') {
        modifierUtilisateur = false;
        partage?.actions.nommerUtilisateur(evenement.target.value.trim());
      } else {
        modifierArticle = false;
        partage?.actions.choisirArticle(evenement.target.value.trim());
      }
    } else if (evenement.target.dataset.champ === 'nom-appareil') {
      modifierNom = false;
      partage?.actions.nommerAppareil(evenement.target.value.trim());
    }
  });
  /** Montre une seule partie des réglages (onglet touché). */
  function montrerPage(cle) {
    pageOuverte = cle;
    for (const onglet of fenetre.querySelectorAll('[data-page-reglages]')) {
      onglet.classList.toggle('actif', onglet.dataset.pageReglages === cle);
      onglet.setAttribute('aria-selected', String(onglet.dataset.pageReglages === cle));
    }
    for (const page of fenetre.querySelectorAll('.page-reglages')) page.hidden = page.dataset.page !== cle;
    const titre = fenetre.querySelector('[data-titre-page]');
    if (titre) titre.textContent = PAGES_REGLAGES.find(([c]) => c === cle)?.[1] ?? '';
  }
  /** Boutons de la tablette Windows (0.266.0 ; 0.448.0, n° 122) : boutons appris et leur action, « ＋ Apprendre un bouton ». */
  let actionNouveauBouton = 'enreg';
  function montrerBoutonsTablette(etat = etatBoutonsTablette()) {
    const zone = fenetre.querySelector('[data-zone="boutons-tablette"]');
    if (!zone) return;
    const options = (choisie) => ACTIONS_BOUTON_TABLETTE.map(([cle, nom]) => `<option value="${cle}"${cle === choisie ? ' selected' : ''}>${nom}</option>`).join('');
    const lignes = (etat.boutons || []).map((b) => `<div class="ligne-bouton-tablette">
        <span class="nom-bouton-tablette">${echapper(nomToucheWindows(b.code))}</span>
        <select data-champ="action-bouton-tablette" data-code="${Number(b.code)}" aria-label="Action du bouton">${options(b.action)}</select>
        <button type="button" class="bouton-lien bouton-lien-neutre" data-action="retirer-bouton-tablette" data-code="${Number(b.code)}" aria-label="Oublier ce bouton">✕</button>
      </div>`).join('');
    const apprend = etat.apprend
      ? `<div class="ligne-bouton-tablette apprend-bouton-tablette"><span role="status">Appuie maintenant sur le bouton de la tablette…</span>
          <button type="button" class="bouton-lien bouton-lien-neutre" data-action="annuler-bouton-tablette">annuler</button></div>`
      : `<div class="ligne-bouton-tablette">
          <select data-champ="action-nouveau-bouton" aria-label="Action du bouton à apprendre">${options(actionNouveauBouton)}</select>
          <button type="button" class="bouton-secondaire" data-action="apprendre-bouton-tablette">＋ Apprendre un bouton</button>
        </div>`;
    zone.innerHTML = `${etat.erreur ? `<p class="aide">⚠ ${echapper(etat.erreur)}</p>` : ''}${lignes}${apprend}`;
  }
  if (boutonsTabletteDisponibles()) {
    montrerBoutonsTablette();
    ecouterBoutonsTablette((etat) => montrerBoutonsTablette(etat));
  }
  fenetre.addEventListener('click', (evenement) => {
    const onglet = evenement.target.closest('[data-page-reglages]');
    if (onglet) {
      montrerPage(onglet.dataset.pageReglages);
      return;
    }
    if (evenement.target.closest('[data-action="retour-reglages"]')) {
      fenetre.close();
      quandRetour?.();
      return;
    }
    if (evenement.target.closest('[data-action="recepteur"]')) {
      fenetre.close();
      recepteur?.();
      return;
    }
    if (evenement.target.closest('[data-action="fermer-appli"]')) {
      fenetre.close();
      fermerAppli();
      return;
    }
    if (evenement.target.closest('[data-action="ajouter-utilisateur"]')) {
      ajouterUnUtilisateur();
      return;
    }
    if (evenement.target.closest('[data-action="listes"]')) {
      modifierListes();
      return;
    }
    if (evenement.target.closest('[data-action="entreprise"]')) {
      modifierEntreprise();
      return;
    }
    // 0.448.0 (n° 122, appli Windows) : apprendre un bouton de la tablette pour une action (le prochain bouton appuyé est retenu).
    if (evenement.target.closest('[data-action="apprendre-bouton-tablette"]')) {
      apprendreBoutonTablette(`nouveau:${actionNouveauBouton}`);
      montrerBoutonsTablette({ ...etatBoutonsTablette(), apprend: actionNouveauBouton });
      return;
    }
    if (evenement.target.closest('[data-action="annuler-bouton-tablette"]')) {
      apprendreBoutonTablette('annuler');
      montrerBoutonsTablette({ ...etatBoutonsTablette(), apprend: '' });
      return;
    }
    const oublierBouton = evenement.target.closest('[data-action="retirer-bouton-tablette"]');
    if (oublierBouton) {
      apprendreBoutonTablette(`retirer:${oublierBouton.dataset.code}`);
      return;
    }
    const libelles = evenement.target.closest('[data-action="libelles"]');
    if (libelles) {
      modifierLibelles(libelles.dataset.valeur);
      return;
    }
    if (evenement.target.closest('[data-action="partage-ecran"]')) {
      ouvrirAnydesk();
      return;
    }
    if (evenement.target.closest('[data-action="chercher-mise-a-jour"]')) {
      chercherMiseAJour();
      return;
    }
    const bouton = evenement.target.closest('[data-zone="partage"] button[data-action]');
    if (bouton?.dataset.action === 'modifierNomAppareil') modifierNomProtege();
    if (bouton?.dataset.action === 'modifierUtilisateur') modifierUtilisateurProtege();
    if (bouton?.dataset.action === 'modifierArticle') modifierArticleProtege();
    else if (bouton) partage?.actions[bouton.dataset.action]?.();
  });
  /** Ajoute un utilisateur (NOM Prénom) à la liste partagée ; son abréviation est proposée, modifiable dans Matériel. */
  async function ajouterUnUtilisateur() {
    const texte = await demanderTexte({ titre: 'Nouvel utilisateur (NOM Prénom, ex. GAUSSET Quentin)' });
    if (!texte) return;
    const { nom, prenom } = separerNomPrenom(texte);
    const liste = nettoyerUtilisateurs(lireListesPartagees().utilisateurs ?? []);
    if (!nom || liste.some((u) => nomComplet(u).toLowerCase() === nomComplet({ nom, prenom }).toLowerCase())) return;
    ecrireListesPartagees({ ...lireListesPartagees(), utilisateurs: [...liste, { id: `util-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, nom, prenom, abreviation: abreviationPour(nom, prenom), dossiers: null, projets: [] }] });
    const zone = fenetre.querySelector('[data-zone="compte-utilisateurs"]');
    if (zone) zone.textContent = compteUtilisateurs();
    partage?.actions.rafraichir?.();
    fenetre.dispatchEvent(new CustomEvent('utilisateurs-changes'));
  }
  /**
   * Mise à jour de l'APK (0.119.3) : compare la version installée à celle du dernier APK publié
   * sur GitHub ; si elle est plus récente, un lien télécharge Topo.apk (Android demande « Installer »).
   */
  async function chercherMiseAJour() {
    const zone = fenetre.querySelector('[data-zone="mise-a-jour"]');
    zone.textContent = 'Recherche…';
    // 0.237.0 : dans l'appli Windows, on cherche le dernier Topo.exe ; il s'installe tout seul (l'appli se relance).
    // 0.277.0 : Topo Tablette (windows-derniere-version) ou Topo Bureau (bureau-derniere-version) : même installation.
    const bureau = estDansAppliBureau();
    const windows = estDansAppliWindows() || bureau;
    const apk = bureau ? await exeBureauPublie() : windows ? await exePublie() : await apkPublie();
    if (!apk) zone.textContent = 'Impossible de savoir (pas de réseau ?)';
    // 0.385.0 : une version de test propose aussi la même version fabriquée plus tard (n° de fabrication).
    else if (!miseAJourDisponible(apk)) zone.textContent = `À jour (version ${__VERSION_APPLI__}${EDITION_TEST ? ' Test' : ''})`;
    else if (windows) {
      zone.innerHTML = `Version ${echapper(apk.version)} disponible : <button type="button" class="bouton-secondaire" data-action="installer-windows">Installer</button>`;
      zone.querySelector('[data-action="installer-windows"]').addEventListener('click', () => {
        zone.textContent = 'Téléchargement… l\'appli va se relancer.';
        installerMiseAJourWindows(apk.adresse);
      });
    } else zone.innerHTML = `Version ${echapper(apk.version)} disponible : <a href="${echapper(apk.adresse)}">télécharger ${EDITION_TEST ? 'TopoTest' : 'Topo'}-${echapper(apk.version)}.apk</a>, puis toucher « Installer »`;
  }

  /** Mode choisi : monter en Expert demande le code de sécurité (0.90.0) ; descendre, non. */
  async function changerModeProtege(choix) {
    if (choix.value === 'expert' && reglages.mode !== 'expert' && !deverrouille) {
      if (!(await demanderCode('Passer en mode Expert'))) {
        for (const radio of fenetre.querySelectorAll('[data-reglage="mode"]')) radio.checked = radio.value === reglages.mode;
        return;
      }
      deverrouille = true;
    }
    reglages.mode = choix.value;
    ecrireReglages(reglages);
    appliquerReglages(reglages);
    for (const puce of fenetre.querySelectorAll('.puce-mode')) puce.classList.toggle('actif', puce.contains(choix));
    changerMode?.();
  }

  /** Fichier entreprise (0.406.0, demande n° 42) : protégé par le code de sécurité. */
  async function modifierEntreprise() {
    if (!deverrouille && !(await demanderCode('Entreprise'))) return;
    deverrouille = true;
    const { telecharger } = await import('../export/ecran.js');
    ouvrirFenetreEntreprise({ telecharger, message }, () => {
      const zone = fenetre.querySelector('[data-zone="resume-entreprise"]');
      if (zone) zone.textContent = resumeEntreprise();
    });
  }

  /** Listes partagées (adresses mail, réglages swipos) : protégées par le code de sécurité. */
  async function modifierListes() {
    if (!deverrouille && !(await demanderCode('Listes partagées'))) return;
    deverrouille = true;
    ouvrirFenetreListes(() => {
      const zone = fenetre.querySelector('[data-zone="compte-listes"]');
      if (zone) zone.textContent = compteListes();
    });
  }

  /**
   * Libellés des points (0.95.0, Expert) : ceux de départ ne se modifient pas (leur couleur oui),
   * ceux ajoutés oui ; enregistrés dans les listes partagées (Drive).
   */
  function modifierLibelles(sorte) {
    modifierLibellesDeSorte(sorte, () => changerMode?.());
  }

  /** Crayon de l'utilisateur de la tablette : protégé par le code, comme le nom de l'appareil (0.162.0). */
  async function modifierUtilisateurProtege() {
    if (!deverrouille && !(await demanderCode('Changer l\'utilisateur de la tablette'))) return;
    deverrouille = true;
    modifierUtilisateur = true;
    zonePartage.innerHTML = partage.html(optionsPartage());
    zonePartage.querySelector('[data-champ="utilisateur"]')?.focus();
  }

  /** Crayon de l'article du parc de cette tablette (0.274.0) : protégé par le code, comme le nom de l'appareil. */
  async function modifierArticleProtege() {
    if (!deverrouille && !(await demanderCode('Changer l\'article de la tablette'))) return;
    deverrouille = true;
    modifierArticle = true;
    zonePartage.innerHTML = partage.html(optionsPartage());
    zonePartage.querySelector('[data-champ="article"]')?.focus();
  }

  /** Crayon du nom de l'appareil : protégé par le code (demandé une fois par ouverture de la fenêtre). */
  async function modifierNomProtege() {
    if (!deverrouille && !(await demanderCode('Modifier le nom de l\'appareil'))) return;
    deverrouille = true;
    modifierNom = true;
    zonePartage.innerHTML = partage.html(optionsPartage());
    zonePartage.querySelector('[data-champ="nom-appareil"]')?.focus();
  }
  // « Entrée » dans un champ (utilisateur, nom de l'appareil…) valide le champ sans fermer la page (0.165.0).
  fenetre.addEventListener('keydown', (evenement) => {
    if (evenement.key === 'Enter' && evenement.target.matches('input:not([type="radio"]):not([type="checkbox"])')) {
      evenement.preventDefault();
      evenement.target.blur();
    }
  });
  fenetre.addEventListener('focusout', () => setTimeout(rafraichir, 0));
  fenetre.addEventListener('close', () => fenetre.remove());
  document.body.append(fenetre);
  montrerPage(pageOuverte);
  if (enPage) {
    // Page : sous l'en-tête (sa hauteur change avec la barre du récepteur), sans fond grisé.
    fenetre.style.top = `${Math.max(0, document.querySelector('.entete')?.getBoundingClientRect().bottom ?? 0)}px`;
    fenetre.show();
    // 0.162.0 : pas de bande du bas (le bouton de la dernière application) dans la page Réglages.
    document.body.classList.add('reglages-en-page');
    fenetre.addEventListener('close', () => document.body.classList.remove('reglages-en-page'));
  } else fenetre.showModal();
  rafraichir();
  return { rafraichir, fermer: () => fenetre.open && fenetre.close(), ouverte: () => fenetre.open };
}
