// Ce que cet appareil retient pour le partage par Google Drive (dans la mémoire du navigateur,
// jamais dans le projet ni dans le fichier projet) :
// - l'appareil : { id (tiré au hasard une fois), nom (tapé une fois : « Tablette Max ») } ;
// - s'il était connecté à Drive (pour se reconnecter tout seul) ;
// - par projet : { dossierId (Drive), envoyeLe (date du projet au dernier échange), empreintes }.

import { ajouterRecent } from '../topo/utilisateurs.js';

const CLE_APPAREIL = 'topo-appareil';
const CLE_CONNECTE = 'topo-drive-connecte';
const CLE_PROJETS = 'topo-drive-projets';

function lire(cle, defaut) {
  try {
    return JSON.parse(localStorage.getItem(cle)) ?? defaut;
  } catch {
    return defaut;
  }
}

function ecrire(cle, valeur) {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur));
  } catch {
    // Mémoire indisponible : l'appli marche, elle ne retiendra simplement rien.
  }
}

/** Appareil : { id, nom } ('' tant que pas nommé). L'identifiant est créé au premier appel. */
export function appareil() {
  const lu = lire(CLE_APPAREIL, null);
  if (lu?.id) {
    // 0.440.0 (demande n° 117) : relié à un article du parc, l'appareil porte son n° (« Appareil 9534 ») partout,
    // plus le nom donné avant (ex. « Appareil 748d » inventé à la connexion à Drive).
    const nom = nomAvecArticle(lu);
    if (nom && nom !== lu.nom) {
      const corrige = { ...lu, nom };
      ecrire(CLE_APPAREIL, corrige);
      return corrige;
    }
    return lu;
  }
  const nouveau = { id: `app-${crypto.randomUUID().slice(0, 8)}`, nom: '' };
  ecrire(CLE_APPAREIL, nouveau);
  return nouveau;
}

/**
 * Nom donné tout seul à l'appareil (0.415.0, demande n° 72) quand on se connecte à Drive sans lui avoir donné de nom :
 * « Article 953 » s'il a un article du parc, sinon « Appareil » + 4 caractères de son identifiant (unique).
 */
export function nomAutomatique(a) {
  return nomAvecArticle(a) || `Appareil ${String(a?.id ?? '').replace(/^app-/, '').slice(0, 4)}`.trim();
}

/** 0.440.0 (n° 117) : nom d'un appareil relié à un article du parc (« Appareil 9534 »), '' sans article. */
export function nomAvecArticle(a) {
  const article = String(a?.article ?? '').trim();
  return article ? `Appareil ${article}`.slice(0, 40) : '';
}

export function nommerAppareil(nom) {
  ecrire(CLE_APPAREIL, { ...appareil(), nom: String(nom).trim().slice(0, 40) });
}

/** Personne qui utilise la tablette en ce moment (0.162.0) : sans effet sur Drive, seulement noté au journal du recap. */
export function nommerUtilisateur(nom) {
  const n = String(nom).trim().slice(0, 40), a = appareil();
  // 0.402.0 : les 3 derniers utilisateurs de l'appareil (fenêtre de démarrage)
  ecrire(CLE_APPAREIL, { ...a, utilisateur: n, utilisateursRecents: ajouterRecent(a.utilisateursRecents ?? (a.utilisateur ? [a.utilisateur] : []), n) });
}

/**
 * Article du parc (n° interne, ex. « 953 ») avec lequel travaille cette tablette (0.274.0) : la tablette
 * et sa canne GNSS portent le même n°. Noté au journal du recap ; '' = pas choisi.
 */
export function choisirArticle(numero) {
  ecrire(CLE_APPAREIL, { ...appareil(), article: String(numero ?? '').trim().slice(0, 100) });
}

export const etaitConnecte = () => lire(CLE_CONNECTE, false) === true;
export const retenirConnexion = (connecte) => ecrire(CLE_CONNECTE, Boolean(connecte));

/** Mémoire d'un projet (voir synchro.js), ou null. */
export function memoireProjet(projetId) {
  return lire(CLE_PROJETS, {})[projetId] ?? null;
}

export function retenirProjet(projetId, memoire) {
  const toutes = lire(CLE_PROJETS, {});
  if (memoire) toutes[projetId] = memoire;
  else delete toutes[projetId];
  ecrire(CLE_PROJETS, toutes);
}
