// Partage des projets par Google Drive, vu de l'appli : connexion, envoi automatique (environ
// 1 min après une modification, et quand on quitte l'appli), verrou du projet ouvert, ouverture
// d'un projet de Drive (voir synchro.js).
// main.js appelle : projetEnregistre(), avantDeChanger(), apresOuverture(), envoyerMaintenant(),
// rendreLaMain() (main touchée, ou 5 minutes sans rien faire sur le site), reprendreApresRendu(),
// prendreLaMain().
// Une seule main par projet (demande du 27.10.2026, 0.76.0) :
// - prendre la main à un autre appareil (site ou APK) : mode Expert et code de sécurité, toujours ;
//   on prend la version de Drive (ce que l'autre n'a pas encore envoyé est perdu : choix de l'utilisateur) ;
// - l'appareil qui perd la main le voit en 30 s au plus (verrou relu toutes les 30 s) : il est mis
//   en attente (fenêtre « … a la main », lecture seule) ; quand la main est rendue, il reprend tout
//   seul la version de Drive et la main ;
// - on peut ouvrir en lecture seule un projet qu'un autre appareil a en main : on voit et on
//   implante, mais rien ne s'enregistre ;
// - plus de fenêtre « a changé ici et sur Drive » : la version de Drive l'emporte.
// Robustesse (0.103.4) : un appareil revenu après plus de 15 minutes sans réseau (ou écran éteint)
// n'écrase jamais ce qu'un autre appareil a envoyé entre-temps : il prend d'abord la version de Drive.

import { creerDrive } from './drive.js';
import { creerSynchro, choisirVersion, verrouActif, SIGNE_DE_VIE } from './synchro.js';
import { creerConnexion, connexionPossible } from './connexion.js';
import { appareil, nomAutomatique, nommerAppareil, nommerUtilisateur, choisirArticle, etaitConnecte, retenirConnexion, memoireProjet, retenirProjet } from './memoire.js';
import { estDansAppliAndroid } from '../android/pont.js';
import { lireJournal, jourLocal } from '../recap/journal.js';
import { ongletsDuRecap } from '../recap/recap.js';
import { creerXlsx } from '../recap/xlsx.js';
import { nomsPourTablettes, normaliserParc } from '../materiel/donnees.js';
import { lireNomsMateriel, retenirNomsMateriel } from '../materiel/noms-tablette.js';
import { lireListesPartagees, ecrireListesPartagees, surChangementListes, fusionnerListes } from '../reglages/listes-partagees.js';

const DELAI_ENVOI = 60_000; // après une modification (ms) ; 1 min depuis la 0.496.0 (n° 167)
const DELAI_NOUVEL_ESSAI = 60_000; // après un échec (pas de réseau…)
const VERIFICATION = 30_000; // le verrou du projet ouvert est relu toutes les 30 s
const LISTES = 10 * 60_000; // listes partagées (adresses, swipos) relues toutes les 10 minutes
const JOURNAL_RECAP = 30 * 60_000; // journal de l'appareil envoyé sur Drive 30 min au plus souvent
const CLE_RECAP = 'topo-recap-fait'; // jour du dernier recap Excel écrit par cet appareil
const NOUVELLE_CONNEXION = 60_000; // APK : connexion ratée faute de réseau, nouvel essai dans 1 minute

/** Petite mémoire de l'appareil (localStorage), sans jamais planter. */
function lireMemoire(cle) {
  try {
    return localStorage.getItem(cle);
  } catch {
    return null;
  }
}
function ecrireMemoire(cle, valeur) {
  try {
    localStorage.setItem(cle, valeur);
  } catch {
    // mémoire indisponible : le recap sera simplement refait
  }
}

/** Vrai si l'erreur vient du réseau (pas d'un refus de Google ni d'une fenêtre annulée). */
export const erreurDeReseau = (erreur) => /injoignable|ne répond pas|réseau|network|code 7\b/i.test(erreur?.message ?? '');

/**
 * Crée le partage.
 * - obtenirProjet() : projet ouvert ; titreDe(projet) : son titre (nom du dossier Drive) ;
 * - lireLocal(id) : promesse du projet enregistré sur l'appareil (ou null) ;
 * - ouvrirProjet(projet) : ouvre ce projet dans l'appli (et l'enregistre sur l'appareil) ;
 * - demanderPriseDeMain(verrou, titre, { avecAnnuler }) : « lecture » (voir en lecture seule),
 *   « prendre » (prendre la main) ou null (ne pas ouvrir) ;
 * - autoriserPrise(verrou) : promesse vraie si on peut prendre la main (mode Expert, code) ;
 * - quandMainPrise(verrou) : un autre appareil vient de prendre la main (fenêtre d'attente) ;
 * - quandMainRendue(nom, { repris }) : il l'a rendue, le projet est à jour (fermer la fenêtre d'attente) ;
 *   repris : vrai si cet appareil a retrouvé la main, faux s'il reste en lecture seule ;
 * - quandChange() : l'état a changé (redessiner) ; message(texte) : petit message à l'écran.
 */
export function creerPartage({ obtenirProjet, titreDe, lireLocal, ouvrirProjet, demanderPriseDeMain, autoriserPrise, quandMainPrise, quandMainRendue, quandChange, message }) {
  const etat = {
    possible: connexionPossible(),
    connecte: false,
    // 'deconnecte', 'connexion', 'a-jour', 'a-envoyer' (modification pas encore partie : nuage orange, 0.496.0),
    // 'envoi', 'attente' (hors ligne, nouvel essai bientôt),
    // 'repris' (un autre appareil a la main : lecture seule), 'rendu', 'erreur'
    etat: 'deconnecte',
    message: '',
    derniereSynchro: null,
    projetsDrive: [],
    // { projetId, appareilId, nom, depuis, vu, attente } : un autre appareil a la main (lecture seule) ;
    // attente : vrai si cet appareil l'avait (il la reprendra tout seul quand elle sera rendue).
    repris: null,
    rendu: null, // { projetId } : main rendue (ou libre) : lecture seule jusqu'à la reprendre (main grise, 0.80.0)
    // Connexion ou comparaison avec Drive du projet ouvert en cours (0.92.1) : l'appli montre
    // « En attente de synchronisation » et ne laisse rien modifier.
    synchroEnCours: false,
  };
  let enSynchro = 0;
  /** Début (+1) ou fin (−1) d'une synchronisation : met à jour etat.synchroEnCours et prévient l'appli. */
  function compterSynchro(pas) {
    enSynchro = Math.max(0, enSynchro + pas);
    const enCours = enSynchro > 0;
    if (enCours === etat.synchroEnCours) return;
    etat.synchroEnCours = enCours;
    quandChange();
  }
  let synchro = null;
  let minuterie = null;
  let envoiEnCours = null;
  // 0.496.0 (n° 167) : vrai dès qu'une modification du projet ouvert attend son envoi (le nuage n'est vert qu'après).
  let resteAEnvoyer = false;

  let dernierSigneDeVie = 0;
  // Numéro de l'ouverture en cours : un téléchargement fini après l'ouverture d'un autre projet
  // n'ouvre plus rien (sinon il remplacerait le projet que l'utilisateur vient d'ouvrir).
  let generation = 0;
  let choixEnAttente = false; // fenêtre de démarrage : le projet ouvert n'est pas encore celui qu'on garde
  let silence = false; // projet ouvert par le partage lui-même : son enregistrement ne relance rien
  // Ouverture, prise de main ou vérification en cours : la vérification du verrou attend (sinon
  // elle pourrait croire que la main est perdue pendant qu'on l'ouvre).
  let occupe = 0;

  // Toutes les 30 s : le verrou du projet ouvert. Cet appareil a la main : un autre la lui a-t-il
  // prise ? (et, toutes les 5 minutes, signe de vie : sinon, au bout de 15 minutes, le projet est
  // libre). Un autre a la main : l'a-t-il rendue ?
  setInterval(() => verifierMaintenant(), VERIFICATION);

  /** Vérifie le verrou du projet ouvert (toutes les 30 s, et au retour de l'appli au premier plan). */
  async function verifierMaintenant() {
    if (occupe > 0 || envoiEnCours || !etat.connecte || !synchro) return;
    occupe += 1;
    try {
      await verifierVerrou();
    } catch (erreur) {
      // Pas de réseau : nouvel essai dans 30 s (un téléchargement commencé ne reste pas affiché).
      if (etat.etat === 'envoi') changer(etat.repris?.projetId === obtenirProjet().id ? 'repris' : 'attente', erreur.message);
    } finally {
      occupe -= 1;
    }
  }

  // Listes partagées (0.79.0) : relues à la connexion et toutes les 10 minutes ; une modification
  // faite ici part tout de suite sur Drive.
  setInterval(() => synchroniserListes().catch((erreur) => signalerListes(erreur)), LISTES);
  // Recap (0.119.0) : journal de cet appareil envoyé toutes les 30 min au plus, recap Excel refait
  // une fois par jour (le premier appareil connecté du jour s'en charge).
  setInterval(() => mettreAJourRecap(), LISTES);
  // Matériel (0.274.0) : listes des articles et responsables du parc, relues à la connexion et toutes les 10 minutes.
  setInterval(() => rafraichirNomsMateriel(), LISTES);
  surChangementListes((listes, { depuisDrive }) => {
    // Une modification ici est fusionnée avec Drive (partie par partie) avant l'envoi, jamais écrasée.
    if (!depuisDrive && etat.connecte && synchro) synchroniserListes().catch((erreur) => signalerListes(erreur));
  });

  /**
   * Matériel (0.274.0) : relit sur Drive les articles et responsables du parc (pour les listes
   * déroulantes de Réglages › Drive) quand le parc a changé. Sans réseau : on garde les listes d'avant.
   */
  /** Lance une action Drive du matériel, ou une erreur claire si Drive n'est pas connecté. */
  function avecDrive(action) {
    if (!etat.connecte || !synchro) return Promise.reject(new Error('Google Drive n\'est pas connecté (Réglages › Drive)'));
    return action(synchro);
  }

  async function rafraichirNomsMateriel() {
    if (!etat.connecte || !synchro) return;
    try {
      const date = await synchro.dateMateriel();
      if (!date || date === lireNomsMateriel().modifieLe) return;
      const lu = await synchro.lireMateriel();
      if (lu) retenirNomsMateriel(nomsPourTablettes(normaliserParc(lu.parc)), lu.modifieLe);
    } catch {
      // Pas de réseau : les listes d'avant restent (on peut aussi taper un nom).
    }
  }

  /** Échec de la synchro des listes partagées : jamais silencieux (message en bas de l'écran). */
  function signalerListes(erreur) {
    message?.(`Listes partagées (dossiers…) pas synchronisées : ${erreur?.message ?? erreur}`);
  }

  /** Garde la version la plus récente des listes partagées, ici ou sur Drive. */
  async function synchroniserListes() {
    if (!etat.connecte || !synchro) return;
    const local = lireListesPartagees();
    const distant = await synchro.lireListes();
    if (!distant) {
      if (local.modifieLe) await synchro.ecrireListes(local);
      return;
    }
    const { listes, changeLocal, changeDistant } = fusionnerListes(local, { ...distant.listes, modifieLe: distant.listes?.modifieLe ?? distant.modifieLe });
    if (changeLocal) ecrireListesPartagees(listes, { modifieLe: listes.modifieLe, depuisDrive: true });
    if (changeDistant) await synchro.ecrireListes(listes);
  }

  async function verifierVerrou() {
    const projet = obtenirProjet();
    const gen = generation;
    const memoire = memoireProjet(projet.id);
    const dossierId = memoire?.dossierId;
    if (!dossierId || etat.rendu?.projetId === projet.id) return;
    if (etat.repris?.projetId === projet.id) {
      const { verrou } = await synchro.lireVerrou(dossierId);
      if (!verrou || verrou.appareilId === appareil().id) await mainLiberee(dossierId, gen);
      else if (verrou.appareilId !== etat.repris.appareilId) {
        etat.repris = { ...etat.repris, ...verrou };
        changer('repris');
      }
      return;
    }
    // Cet appareil a la main : un autre la lui a-t-il prise ? A-t-il envoyé une version pas reçue
    // ici (cet appareil était hors ligne ou éteint plus de 15 minutes) ?
    const lu = await synchro.lireVerrou(dossierId, memoire);
    let pris = lu.verrou && lu.verrou.appareilId !== appareil().id ? lu.verrou : null;
    let ailleurs = lu.changeAilleurs;
    // Signe de vie toutes les 5 minutes, ou tout de suite si le verrou a expiré (appareil revenu).
    if (!pris && !ailleurs && (!lu.verrou || Date.now() - dernierSigneDeVie >= SIGNE_DE_VIE)) {
      const vie = await synchro.signeDeVie(dossierId, memoire);
      dernierSigneDeVie = Date.now();
      pris = vie.repris ?? null;
      ailleurs = Boolean(vie.changeAilleurs);
    }
    if (obtenirProjet().id !== projet.id || gen !== generation) return;
    if (pris) perdreLaMain(projet, pris);
    else if (ailleurs) await prendreVersionDrive(projet, dossierId);
  }

  /**
   * Un autre appareil a envoyé une version du projet ouvert pendant que cet appareil ne l'avait plus
   * (plus de 15 minutes sans réseau ou écran éteint), puis l'a rendue : la version de Drive
   * l'emporte (ce qui n'était pas encore parti d'ici est remplacé) et la main revient ici.
   */
  async function prendreVersionDrive(projet, dossierId) {
    clearTimeout(minuterie);
    const memoire = memoireProjet(projet.id);
    const changeIci = Boolean(memoire?.envoyeLe && projet.modifieLe && projet.modifieLe > memoire.envoyeLe);
    compterSynchro(1);
    try {
      await ouvrirVersionDrive({ dossierId, projetId: projet.id }, { prendre: true, conflit: changeIci, absence: true, gen: generation });
    } finally {
      compterSynchro(-1);
    }
  }

  /** Un autre appareil a pris la main sur le projet ouvert : plus d'envoi, lecture seule, fenêtre d'attente. */
  function perdreLaMain(projet, verrou) {
    // Projet déjà fermé ici (envoi fait en changeant de projet) : rien à montrer, le nouveau projet
    // ouvert n'est pas concerné.
    if (obtenirProjet().id !== projet.id) return;
    clearTimeout(minuterie);
    etat.repris = { projetId: projet.id, ...verrou, attente: true };
    changer('repris');
    quandMainPrise(etat.repris);
  }

  /**
   * Le projet ouvert en lecture seule est libre : on prend la version de Drive. Cet appareil
   * l'avait en main (attente) : il la reprend tout seul ; sinon la main reste libre (main grise).
   */
  async function mainLiberee(dossierId, gen) {
    const { attente, nom, projetId } = etat.repris;
    changer('envoi', 'téléchargement…');
    if (attente) await synchro.prendreVerrou(dossierId);
    const lu = await synchro.telecharger(dossierId);
    // Un autre projet ouvert entre-temps : on n'ouvre rien.
    if (gen !== generation || etat.repris?.projetId !== projetId) {
      if (attente) await synchro.rendreVerrou(dossierId).catch(() => {});
      return;
    }
    etat.repris = null;
    etat.rendu = attente ? null : { projetId: lu.projet.id };
    await ouvrirTelecharge(lu, gen);
    if (attente) dernierSigneDeVie = Date.now();
    changer(attente ? 'a-jour' : 'rendu');
    if (lu.illisibles?.length) message(`Projet mis à jour${sansFichiers(lu)}`);
    quandMainRendue(nom, { repris: Boolean(attente) });
  }

  /**
   * Ouvre un projet téléchargé de Drive (sans relancer d'envoi) et retient l'échange. En l'ouvrant,
   * l'appli l'enregistre (sa date change) : cette date devient celle du dernier échange, pour ne pas
   * croire ensuite qu'il a été modifié ici. Renvoie faux (rien ouvert) si un autre projet a été
   * ouvert entre-temps (gen : numéro de l'ouverture attendue).
   */
  async function ouvrirTelecharge(lu, gen) {
    if (gen !== generation) return false;
    retenirProjet(lu.projet.id, lu.memoire);
    await ouvrirEnSilence(lu.projet);
    const ouvert = obtenirProjet();
    if (ouvert.id === lu.projet.id && ouvert.modifieLe) retenirProjet(lu.projet.id, { ...lu.memoire, envoyeLe: ouvert.modifieLe });
    return true;
  }

  /** Fin du message d'ouverture quand des plans ou des photos de Drive sont illisibles (0.103.6). */
  function sansFichiers(lu) {
    return lu.illisibles?.length ? ` — ouvert sans : ${lu.illisibles.join(', ')} (illisible sur Drive)` : '';
  }

  /**
   * Quelle version ouvrir (voir choisirVersion) ? Un dernier envoi fait par cet appareil (réponse de
   * Drive perdue) ne compte pas comme un changement fait ailleurs.
   */
  function versionAOuvrir(local, memoire, surDrive) {
    const distantVu = surDrive.envoyePar === appareil().id ? surDrive.modifieLe : memoire?.distantVu;
    return choisirVersion({ local: local?.modifieLe, envoyeLe: memoire?.envoyeLe, distant: surDrive.modifieLe, distantVu });
  }

  /** Ouvre un projet sans que son enregistrement sur l'appareil ne relance un envoi ou une prise de main. */
  async function ouvrirEnSilence(projet) {
    silence = true;
    try {
      await ouvrirProjet(projet);
    } finally {
      silence = false;
    }
  }

  function changer(nouvel, texte = '') {
    etat.etat = nouvel;
    etat.message = texte;
    quandChange();
  }

  /** Connexion à Drive (bouton, ou toute seule au démarrage si on était connecté) ; une seule à la fois. */
  let connexionEnCours = null;
  let reconnexion = null;
  function connecter() {
    connexionEnCours ??= connecterUneFois().finally(() => {
      connexionEnCours = null;
    });
    return connexionEnCours;
  }

  /**
   * Recap des contrôles (0.119.0, voir recap/) : envoie le journal de cet appareil sur Drive (30 min
   * au plus souvent), puis, une fois par jour (ou "forcer"), relit les journaux de tous les appareils
   * et réécrit « App Topo › Recap › Recap App Topo.xlsx ». Renvoie { fait } ou { erreur }, sans
   * jamais lancer d'erreur (le travail continue sans recap).
   */
  let recapEnCours = null;
  let dernierJournal = 0;
  function mettreAJourRecap({ forcer = false } = {}) {
    if (!etat.connecte || !synchro) return Promise.resolve({ erreur: 'Drive n\'est pas connecté' });
    if (recapEnCours) return recapEnCours;
    const travail = async () => {
      const jour = jourLocal(new Date());
      const aRefaire = forcer || lireMemoire(CLE_RECAP) !== jour;
      if (!aRefaire && Date.now() - dernierJournal < JOURNAL_RECAP) return {};
      await synchro.ecrireJournal(lireJournal(appareil()));
      dernierJournal = Date.now();
      if (!aRefaire) return {};
      const journaux = await synchro.lireJournaux();
      await synchro.ecrireRecap(creerXlsx(ongletsDuRecap(journaux)));
      ecrireMemoire(CLE_RECAP, jour);
      return { fait: true };
    };
    recapEnCours = travail()
      .catch((erreur) => ({ erreur: erreur.message ?? String(erreur) }))
      .finally(() => {
        recapEnCours = null;
      });
    return recapEnCours;
  }

  async function connecterUneFois() {
    // 0.415.0 (demande n° 72) : plus besoin de nommer l'appareil avant : il prend un nom tout seul (Article 953, Appareil 1a2b).
    if (!appareil().nom) nommerAppareil(nomAutomatique(appareil()));
    compterSynchro(1);
    changer('connexion', 'connexion à Google…');
    const connexion = creerConnexion();
    // 0.419.0 (n° 94) : nom, id et utilisateur relus à chaque verrou (l'utilisateur peut changer sans reconnecter Drive).
    synchro = creerSynchro(creerDrive({ obtenirJeton: connexion.obtenirJeton }), {
      get id() { return appareil().id; },
      get nom() { return appareil().nom; },
      get utilisateur() { return appareil().utilisateur ?? null; },
    });
    try {
      await connexion.obtenirJeton();
      etat.connecte = true;
      retenirConnexion(true);
      await rafraichirListe();
      changer('a-jour');
      synchroniserListes().catch((erreur) => signalerListes(erreur));
      mettreAJourRecap();
      rafraichirNomsMateriel();
      // Choix du projet pas encore fait (fenêtre de démarrage) : rien n'est comparé ni pris pour l'instant.
      if (!choixEnAttente) await apresOuverture();
    } catch (erreur) {
      etat.connecte = false;
      synchro = null;
      // APK démarrée sans réseau (chantier) : nouvel essai toutes les minutes, sinon la tablette
      // travaillerait toute la journée sans Drive ni main (0.103.4). Jamais après un refus ou une
      // fenêtre Google annulée (elle se rouvrirait toute seule).
      const reessayer = estDansAppliAndroid() && erreurDeReseau(erreur);
      changer(reessayer ? 'attente' : 'erreur', erreur.message);
      if (reessayer) {
        clearTimeout(reconnexion);
        reconnexion = setTimeout(() => {
          if (etaitConnecte() && !etat.connecte) connecter();
        }, NOUVELLE_CONNEXION);
      }
    } finally {
      compterSynchro(-1);
    }
  }

  /**
   * Se déconnecter : ce qui n'est pas encore parti est d'abord envoyé et la main rendue (sinon le
   * verrou resterait 15 minutes et ces changements pourraient être remplacés plus tard par Drive).
   */
  async function deconnecter() {
    if (etat.connecte && synchro) {
      changer('envoi', 'envoi avant la déconnexion…');
      await avantDeChanger();
    }
    clearTimeout(minuterie);
    clearTimeout(reconnexion);
    retenirConnexion(false);
    etat.connecte = false;
    etat.projetsDrive = [];
    etat.repris = null;
    etat.rendu = null;
    synchro = null;
    changer('deconnecte');
  }

  async function rafraichirListe() {
    if (!synchro) return;
    etat.projetsDrive = await synchro.listerProjets();
    quandChange();
  }

  /** Envoi dans "delai" ms (le délai repart à chaque modification). */
  function planifier(delai = DELAI_ENVOI) {
    if (!etat.connecte) return;
    clearTimeout(minuterie);
    minuterie = setTimeout(() => envoyer(), delai);
  }

  /** Envoie le projet ouvert, ou "projet" (un seul envoi à la fois). */
  /**
   * Envoie le projet sur Drive. 0.461.0 (n° 135) : renvoie true seulement s'il est vraiment parti (sinon false, raison
   * dans derniereErreurEnvoi) : rendre la main ou fermer l'appli n'a lieu qu'après un envoi réussi.
   */
  let derniereErreurEnvoi = '';
  async function envoyer(projet = obtenirProjet()) {
    if (!etat.connecte || !synchro) {
      derniereErreurEnvoi = 'Drive pas connecté';
      return false;
    }
    // La minuterie est celle du projet ouvert : l'envoi d'un projet qu'on quitte ne l'arrête pas.
    const ouvert = () => obtenirProjet().id === projet.id;
    if (ouvert()) clearTimeout(minuterie);
    if (envoiEnCours) {
      await envoiEnCours;
      return envoyer(projet);
    }
    if (etat.repris?.projetId === projet.id) { // ouvert ailleurs : on n'écrase rien
      derniereErreurEnvoi = 'un autre appareil a la main';
      return false;
    }
    if (etat.rendu?.projetId === projet.id) { // main rendue : rien ne part sans la reprendre
      derniereErreurEnvoi = 'main déjà rendue';
      return false;
    }
    let parti = false;
    if (ouvert()) resteAEnvoyer = false; // ce qui est modifié pendant l'envoi le remettra à vrai
    envoiEnCours = (async () => {
      changer('envoi', 'envoi…');
      try {
        const resultat = await synchro.envoyer(projet, memoireProjet(projet.id), titreDe(projet));
        if (resultat.repris) {
          derniereErreurEnvoi = 'un autre appareil a pris la main';
          perdreLaMain(projet, resultat.repris);
          return;
        }
        if (resultat.changeAilleurs) {
          // Un autre appareil a envoyé une version pas reçue ici : on ne l'écrase pas, la version de
          // Drive l'emporte. Projet déjà quitté : il restera tel quel ici (comparé à sa prochaine ouverture).
          derniereErreurEnvoi = 'une version plus récente est sur Drive';
          if (ouvert()) await prendreVersionDrive(projet, resultat.dossierId);
          return;
        }
        retenirProjet(projet.id, resultat.memoire);
        etat.derniereSynchro = new Date();
        parti = true;
        mettreAJourRecap();
        // Premier envoi de ce projet : il apparaît maintenant sur Drive (☁ dans la liste).
        if (!etat.projetsDrive.some((p) => p.projetId === projet.id)) await rafraichirListe().catch(() => {});
        changer(resteAEnvoyer && ouvert() ? 'a-envoyer' : 'a-jour');
      } catch (erreur) {
        derniereErreurEnvoi = erreur.message;
        changer('attente', erreur.message);
        planifier(DELAI_NOUVEL_ESSAI);
      }
    })();
    try {
      await envoiEnCours;
    } finally {
      envoiEnCours = null;
    }
    return parti;
  }

  /**
   * Après l'ouverture d'un projet (ou la connexion) : version plus récente sur Drive ? verrou
   * pris par un autre appareil (lecture seule, ou prendre la main) ? Sinon, on l'envoie bientôt
   * (il prend le verrou).
   */
  async function apresOuverture() {
    choixEnAttente = false;
    const gen = ++generation;
    etat.repris = null;
    etat.rendu = null;
    if (!etat.connecte || !synchro) return;
    const projet = obtenirProjet();
    occupe += 1;
    compterSynchro(1);
    try {
      await rafraichirListe();
      const surDrive = etat.projetsDrive.find((p) => p.projetId === projet.id);
      if (surDrive) {
        const choix = versionAOuvrir(projet, memoireProjet(projet.id), surDrive);
        const verrou = autreMain(surDrive.verrou);
        if (verrou) {
          if (choix !== 'local' && !(await ouvrirVersionDrive(surDrive, { prendre: false, gen }))) return;
          retenirProjet(projet.id, { ...(memoireProjet(projet.id) ?? {}), dossierId: surDrive.dossierId });
          etat.repris = { projetId: projet.id, ...verrou, attente: false };
          changer('repris');
          if ((await demanderPriseDeMain(verrou, surDrive.titre)) === 'prendre') await prendreLaMain();
          return;
        }
        if (choix !== 'local') {
          await ouvrirVersionDrive(surDrive, { prendre: true, conflit: choix === 'conflit', gen });
          return;
        }
      }
      planifier(2_000);
      rendreAutresVerrous(projet.id);
    } catch (erreur) {
      // Pas de réseau : nouvel essai plus tard ; l'envoi compare lui-même avec Drive (main prise
      // ailleurs, version envoyée par un autre appareil) avant d'écrire quoi que ce soit.
      changer('attente', erreur.message);
      planifier(DELAI_NOUVEL_ESSAI);
    } finally {
      occupe -= 1;
      compterSynchro(-1);
    }
  }

  /** Verrou d'un autre appareil encore en vie (il a la main), ou null. */
  function autreMain(verrou) {
    return verrou && verrou.appareilId !== appareil().id && verrouActif(verrou) ? verrou : null;
  }

  /**
   * Un seul projet ouvert par appareil : les autres projets encore verrouillés au nom de cet
   * appareil (ancien changement de projet sans réseau…) sont rendus.
   */
  async function rendreAutresVerrous(projetOuvertId) {
    for (const p of etat.projetsDrive) {
      if (p.projetId === projetOuvertId || p.verrou?.appareilId !== appareil().id) continue;
      try {
        await synchro.rendreVerrou(p.dossierId);
        p.verrou = null;
      } catch {
        // Pas grave : il expirera tout seul (15 minutes sans signe de vie).
      }
    }
    quandChange();
  }

  /**
   * Avant d'ouvrir un autre projet : on envoie ce qui reste et on rend le verrou, en arrière-plan
   * (l'autre projet s'ouvre tout de suite, sans attendre internet). Renvoie la promesse de l'envoi.
   */
  function avantDeChanger() {
    // Projet de départ pas encore comparé à Drive (fenêtre de démarrage) : rien à envoyer ; le choix
    // est fait, c'est le projet ouvert maintenant qui sera comparé (apresOuverture).
    if (choixEnAttente) {
      choixEnAttente = false;
      return Promise.resolve(true);
    }
    if (!etat.connecte || !synchro) return Promise.resolve(true);
    const projet = obtenirProjet();
    if (etat.repris?.projetId === projet.id || etat.rendu?.projetId === projet.id) return Promise.resolve(true);
    // 0.461.0 (n° 135) : renvoie true si le projet est parti et la main rendue ; false sinon (la main est gardée, rien
    // n'est perdu : l'autre appareil ne reprend pas une version plus ancienne sans le code).
    return (async () => {
      try {
        if (!(await envoyer(projet))) return false;
        const memoire = memoireProjet(projet.id);
        if (memoire && etat.repris?.projetId !== projet.id) await synchro.rendreVerrou(memoire.dossierId);
        return true;
      } catch (erreur) {
        // Pas de réseau : le verrou restera ; l'autre appareil pourra prendre la main.
        derniereErreurEnvoi = erreur.message;
        return false;
      }
    })();
  }

  /**
   * Ouvre la version Drive d'un projet. prendre : la main passe à cet appareil (avant le
   * téléchargement : l'autre appareil n'envoie plus rien) ; sinon lecture seule. conflit : modifié
   * ici et sur Drive depuis le dernier échange : la version de Drive l'emporte (0.76.0).
   * absence : version envoyée par un autre appareil pendant l'absence de celui-ci (message).
   * gen : numéro de l'ouverture ; renvoie faux si un autre projet a été ouvert entre-temps.
   */
  async function ouvrirVersionDrive(surDrive, { prendre, conflit = false, absence = false, gen }) {
    changer('envoi', 'téléchargement…');
    if (prendre) await synchro.prendreVerrou(surDrive.dossierId);
    const lu = await synchro.telecharger(surDrive.dossierId);
    if (!(await ouvrirTelecharge(lu, gen))) {
      if (prendre) await synchro.rendreVerrou(surDrive.dossierId).catch(() => {});
      return false;
    }
    if (prendre) dernierSigneDeVie = Date.now();
    if (absence) message(`Version de Drive ouverte : un autre appareil a modifié le projet pendant ton absence${conflit ? ' (tes changements pas encore envoyés sont remplacés)' : ''}${sansFichiers(lu)}`);
    else if (conflit) message(`Version de Drive ouverte : les changements faits ici depuis le dernier envoi sont remplacés${sansFichiers(lu)}`);
    else if (prendre) message(`Version de Drive ouverte${surDrive.verrou?.nom ? ` (dernier envoi : ${surDrive.verrou.nom})` : ''}${sansFichiers(lu)}`);
    else if (lu.illisibles?.length) message(`Lecture seule${sansFichiers(lu)}`);
    changer('a-jour');
    return true;
  }

  /**
   * Prendre la main sur le projet ouvert, qu'un autre appareil a (mode Expert, code de
   * sécurité) : le verrou passe ici, puis on ouvre la version de Drive.
   */
  async function prendreLaMain() {
    const projet = obtenirProjet();
    const surDrive = etat.projetsDrive.find((p) => p.projetId === projet.id);
    const dossierId = memoireProjet(projet.id)?.dossierId ?? surDrive?.dossierId;
    if (!synchro || !dossierId || etat.repris?.projetId !== projet.id) return;
    const { nom } = etat.repris;
    if (!(await autoriserPrise(etat.repris))) return;
    const gen = generation;
    occupe += 1;
    try {
      changer('envoi', 'téléchargement…');
      await synchro.prendreVerrou(dossierId);
      const lu = await synchro.telecharger(dossierId);
      if (gen !== generation) return;
      etat.repris = null;
      etat.rendu = null;
      await ouvrirTelecharge(lu, gen);
      dernierSigneDeVie = Date.now();
      message(`Tu as la main (dernière version envoyée par ${nom})${sansFichiers(lu)}`);
      changer('a-jour');
    } catch (erreur) {
      changer('attente', erreur.message);
    } finally {
      occupe -= 1;
    }
  }

  /**
   * Rend la main sur le projet ouvert : on envoie ce qui reste, puis le verrou est enlevé (un autre
   * appareil peut l'ouvrir sans rien demander). raison : texte affiché (ex. « 5 min sans activité »).
   */
  /**
   * Rend la main : le projet part sur Drive, PUIS le verrou est rendu. 0.461.0 (n° 135) : si l'envoi échoue, la main
   * est gardée (avant, elle était rendue quand même et l'autre appareil reprenait l'ancienne version). Renvoie
   * { rendue: true } ou { rendue: false, raison }.
   */
  async function rendreLaMain(raison = '') {
    if (!etat.connecte || !synchro) return { rendue: false, raison: 'Drive pas connecté' };
    const projet = obtenirProjet();
    if (etat.repris?.projetId === projet.id || etat.rendu?.projetId === projet.id) return { rendue: false, raison: 'main déjà rendue ou prise' };
    try {
      if (!(await envoyer(projet))) return { rendue: false, raison: derniereErreurEnvoi || 'envoi impossible' };
      if (etat.repris?.projetId === projet.id) return { rendue: false, raison: 'un autre appareil a pris la main' };
      const dossierId = memoireProjet(projet.id)?.dossierId;
      if (!dossierId) return { rendue: false, raison: 'projet pas encore sur Drive' };
      await synchro.rendreVerrou(dossierId);
      etat.rendu = { projetId: projet.id };
      await rafraichirListe().catch(() => {});
      changer('rendu', raison);
      return { rendue: true };
    } catch (erreur) {
      changer('attente', erreur.message);
      return { rendue: false, raison: erreur.message };
    }
  }

  return {
    etat,
    connecter,
    rendreLaMain,

    /** Main rendue, et on veut de nouveau envoyer : comme à l'ouverture (version, verrou), puis envoi. */
    reprendreApresRendu() {
      if (etat.rendu?.projetId !== obtenirProjet().id) return;
      apresOuverture();
    },
    deconnecter,
    rafraichirListe,
    nommerAppareil(nom) {
      nommerAppareil(nom);
      quandChange();
    },
    nommerUtilisateur(nom) {
      nommerUtilisateur(nom);
      quandChange();
    },
    choisirArticle(numero) {
      choisirArticle(numero);
      quandChange();
    },
    appareil,
    mettreAJourRecap,

    /**
     * Matériel (0.274.0) : accès au parc sur Drive (voir synchro.js). Chaque fonction lance une
     * erreur claire si Drive n'est pas connecté.
     */
    materiel: {
      connecte: () => Boolean(etat.connecte && synchro),
      lire: () => avecDrive((s) => s.lireMateriel()),
      date: () => avecDrive((s) => s.dateMateriel()),
      ecrire: (parc) => avecDrive((s) => s.ecrireMateriel(parc)),
      ecrireFichier: (id, nom, blob) => avecDrive((s) => s.ecrireFichierMateriel(id, nom, blob)),
      lireFichier: (id) => avecDrive((s) => s.lireFichierMateriel(id)),
      journaux: () => avecDrive((s) => s.lireJournaux()), // recap : journaux de toutes les tablettes (Planning › Réel / Comparer)
      supprimerFichier: (id) => avecDrive((s) => s.supprimerFichierMateriel(id)),
      // 0.374.0 : une seule personne à la fois (verrou du dossier Matériel, comme la main d'un projet).
      verrou: () => avecDrive((s) => s.lireVerrouMateriel()),
      prendre: (options) => avecDrive((s) => s.prendreVerrouMateriel(options)),
      rendre: () => avecDrive((s) => s.rendreVerrouMateriel()),
      retenirNoms: (parc) => retenirNomsMateriel(nomsPourTablettes(parc), parc.modifieLe),
    },

    /** Au démarrage de l'appli : se reconnecte si on l'était (dans l'APK, sans rien demander). */
    demarrer({ choixEnAttente: attente = false } = {}) {
      // Fenêtre de démarrage (0.84.0) : si on n'ouvre pas le dernier projet, il n'est ni comparé à
      // Drive ni envoyé ; c'est le projet ouvert ensuite (apresOuverture) qui le sera.
      choixEnAttente = attente;
      if (etat.possible && etaitConnecte() && appareil().nom) connecter();
    },

    /**
     * On commence à travailler (autre onglet que Projet) : si la fenêtre de démarrage a laissé le
     * projet de départ sans comparaison (« Ouvrir un projet » puis retour sans en ouvrir un autre),
     * il est comparé à Drive maintenant, puis envoyé normalement.
     */
    choixFait() {
      if (choixEnAttente) apresOuverture();
    },

    /** Le projet ouvert vient d'être enregistré sur l'appareil : envoi dans 1 min, nuage orange en attendant (0.496.0). */
    projetEnregistre() {
      if (choixEnAttente || silence || etat.repris?.projetId === obtenirProjet().id) return;
      // Main rendue : lecture seule, rien ne part (on la reprend en touchant la main grise, 0.80.0).
      if (etat.rendu?.projetId === obtenirProjet().id) return;
      resteAEnvoyer = true;
      if (etat.connecte && etat.etat === 'a-jour') changer('a-envoyer');
      planifier();
    },

    envoyerMaintenant: () => {
      if (etat.rendu?.projetId === obtenirProjet().id) return Promise.resolve();
      return envoyer();
    },
    avantDeChanger,
    apresOuverture,

    /**
     * Ouvre un projet de la liste Drive. Un autre appareil l'a en main : lecture seule, ou prendre
     * la main (mode Expert, code de sécurité).
     */
    async ouvrirDepuisDrive(dossierId) {
      const surDrive = etat.projetsDrive.find((p) => p.dossierId === dossierId);
      if (!surDrive || !synchro) return;
      const verrou = autreMain(surDrive.verrou);
      let prendre = true;
      if (verrou) {
        const choix = await demanderPriseDeMain(verrou, surDrive.titre, { avecAnnuler: true });
        if (!choix || (choix === 'prendre' && !(await autoriserPrise(verrou)))) return;
        prendre = choix === 'prendre';
      }
      occupe += 1;
      try {
        avantDeChanger(); // en arrière-plan
        // Le choix de la fenêtre de démarrage est fait : ce projet s'envoie normalement (sinon rien
        // ne partait plus sur Drive après « Ouvrir un projet » puis un projet seulement sur Drive).
        choixEnAttente = false;
        const gen = ++generation;
        etat.repris = null;
        etat.rendu = null;
        if (!prendre) {
          retenirProjet(surDrive.projetId, { ...(memoireProjet(surDrive.projetId) ?? {}), dossierId });
          etat.repris = { projetId: surDrive.projetId, ...verrou, attente: false };
          if (await ouvrirVersionDrive(surDrive, { prendre: false, gen })) changer('repris');
          return;
        }
        const local = await lireLocal(surDrive.projetId);
        const memoire = memoireProjet(surDrive.projetId);
        const choix = versionAOuvrir(local, memoire, surDrive);
        if (choix === 'local' && !verrou) {
          await synchro.prendreVerrou(dossierId);
          if (gen !== generation) return;
          retenirProjet(local.id, { ...(memoire ?? {}), dossierId });
          await ouvrirProjet(local);
          dernierSigneDeVie = Date.now();
          changer('a-jour');
          return;
        }
        await ouvrirVersionDrive(surDrive, { prendre: true, conflit: choix === 'conflit' && !verrou, gen });
      } catch (erreur) {
        changer('attente', erreur.message);
        message(`Ouverture de « ${surDrive.titre} » impossible : ${erreur.message}`);
      } finally {
        occupe -= 1;
      }
    },

    /** Supprime un projet de Drive (dossier à la corbeille de Drive), puis rafraîchit la liste. */
    async supprimerDeDrive(projetId) {
      const surDrive = etat.projetsDrive.find((p) => p.projetId === projetId);
      if (!synchro || !surDrive) return;
      await synchro.supprimerProjet(surDrive.dossierId);
      retenirProjet(projetId, null);
      await rafraichirListe();
    },

    /** « Prendre la main » sur le projet ouvert, qu'un autre appareil a (main rouge, réglages). */
    prendreLaMain,

    /** Retour de l'appli au premier plan : le verrou est vérifié tout de suite (sans attendre 30 s). */
    verifierMaintenant,
  };
}
