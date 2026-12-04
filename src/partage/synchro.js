// Partage des projets par Google Drive, avec un seul compte Google réservé à l'appli
// (décisions de l'utilisateur, 23.10.2026) : tout le monde voit tous les projets ; un projet
// ouvert sur un appareil est « verrouillé » à son nom (les autres peuvent prendre la main) ;
// l'envoi est automatique.
//
// Sur Drive (0.76.0, organisation de l'utilisateur) : un dossier « App Topo », dedans « Configuration
// Projet », puis un dossier par projet (nommé par son titre), qui contient les fichiers du projet
// (voir partage/fichiers.js). L'appli ne voit que les dossiers qu'elle a créés (accès « drive.file ») :
// elle crée elle-même « App Topo » et « Configuration Projet » (l'ancien dossier « Topo - projets »
// est ignoré). Le dossier du projet porte des propriétés lues par l'appli : projetId, titre,
// modifieLe, envoyePar (id de l'appareil qui a fait le dernier envoi, 0.103.4), et le verrou
// (verrouPar = id de l'appareil, verrouNom, verrouDepuis, verrouVu = dernier signe de vie de l'appareil).
// Un verrou sans signe de vie depuis 15 minutes (tablette éteinte, appli fermée sans ✕) ne compte
// plus : le projet est libre (décision du 23.10.2026).
// Sur l'appareil, une petite mémoire par projet (voir memoire.js) retient le dossier Drive, la
// date du dernier envoi, la date de Drive vue à ce moment (distantVu) et l'empreinte de chaque fichier
// envoyé (pour ne renvoyer que ce qui change).
// Règle (0.103.4) : un appareil n'envoie jamais par-dessus une version qu'un autre appareil a mise
// sur Drive et qu'il n'a pas reçue (par ex. après plus de 15 minutes sans réseau) : il prend
// d'abord la version de Drive (voir changeAilleurs).
import { TYPE_DOSSIER } from './drive.js';
import { centreDuProjet, texteDuCentre, centreDuTexte } from '../topo/centre-projet.js';
import { projetVersFichiers, fichiersVersProjet, comprimer, decomprimer, empreinte, sansContenu, FICHIER_PROJET } from './fichiers.js';

export const NOM_RACINE = 'App Topo';
export const NOM_PROJETS = 'Configuration Projet';
// Recap (0.119.0) : journaux des appareils et fichier Excel de la semaine.
export const NOM_RECAP = 'Recap';
export const NOM_FICHIER_RECAP = 'Recap App Topo.xlsx';
export const NOM_MATERIEL = 'Matériel';
const TYPE_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
// Signe de vie de l'appareil qui a le projet (ms), et durée après laquelle son verrou expire.
// 0.419.0 (demande n° 84) : verrou libéré après 5 minutes sans signe de vie (avant 15) ; signe de vie toutes les 90 s.
export const SIGNE_DE_VIE = 90 * 1000;
export const VERROU_EXPIRE = 5 * 60 * 1000;
// Un fichier gzip fait au moins 20 octets : en dessous, le fichier de Drive est vide ou abîmé.
const TAILLE_MIN_GZIP = 20;

/**
 * Vrai si le verrou { appareilId, nom, depuis, vu } compte encore : signe de vie de moins de
 * 15 minutes (maintenant : date en ms).
 */
export function verrouActif(verrou, maintenant = Date.now()) {
  if (!verrou) return false;
  const vu = Date.parse(verrou.vu ?? verrou.depuis ?? '');
  return Number.isFinite(vu) && maintenant - vu < VERROU_EXPIRE;
}

/**
 * Vrai si un autre appareil a mis sur Drive une version que cet appareil n'a pas reçue depuis son
 * dernier échange. proprietes : propriétés du dossier Drive (modifieLe, envoyePar, verrouPar) ;
 * memoire : mémoire du projet sur cet appareil (distantVu, ou envoyeLe pour les anciennes mémoires) ;
 * appareilId : cet appareil. La date de Drive est comparée telle quelle (pas d'horloge à comparer).
 */
export function changeAilleurs(proprietes, memoire, appareilId) {
  const distant = proprietes?.modifieLe;
  if (!distant) return false;
  if (distant === (memoire?.distantVu ?? memoire?.envoyeLe ?? null)) return false;
  // Envoi fait par cet appareil (réponse de Drive perdue) : rien de nouveau. Ancien dossier sans
  // envoyePar : celui qui avait le verrou a fait le dernier envoi.
  return (proprietes.envoyePar ?? proprietes.verrouPar) !== appareilId;
}

/**
 * Nom lisible d'un fichier du dossier Drive d'un projet (pour les messages d'erreur) ; projet
 * (facultatif) donne le nom du plan DXF.
 */
export function decrireFichier(nom, projet = null) {
  if (nom === FICHIER_PROJET) return 'fichier du projet';
  if (nom.startsWith('plan-')) {
    const plan = (projet?.plansDxf ?? []).find((p) => `plan-${p.id}.json.gz` === nom);
    return plan ? `plan DXF « ${plan.nom} »` : `plan DXF (${nom})`;
  }
  if (nom.startsWith('photo-')) return `photo (${nom})`;
  return nom;
}

/** Propriétés Drive : 124 octets au plus par clé + valeur ; on coupe les textes longs. */
const court = (texte) => String(texte ?? '').slice(0, 90);

/**
 * Crée la synchronisation. drive : voir partage/drive.js ; appareil : { id, nom }.
 */
export function creerSynchro(drive, appareil) {
  let racineId = null;
  let appTopoId = null; // dossier « App Topo » (les listes partagées y sont rangées)

  /** Dossier qui contient les projets : « App Topo › Configuration Projet » (créés au premier besoin). */
  async function racine() {
    if (racineId) return racineId;
    const dossier = async (nom, parentId, cle) => {
      const dans = parentId ? `'${parentId}' in parents and ` : '';
      const trouves = await drive.lister(`${dans}mimeType = '${TYPE_DOSSIER}' and appProperties has { key='topo' and value='${cle}' }`);
      return trouves[0]?.id ?? (await drive.creerDossier(nom, parentId, { topo: cle })).id;
    };
    appTopoId = await dossier(NOM_RACINE, null, 'app-topo');
    racineId = await dossier(NOM_PROJETS, appTopoId, 'configuration-projet');
    return racineId;
  }

  /** Fichier des listes partagées (adresses mail, réglages swipos) dans « App Topo », ou null. */
  async function fichierListes() {
    await racine();
    const trouves = await drive.lister(`'${appTopoId}' in parents and appProperties has { key='topo' and value='listes-partagees' }`);
    return trouves[0] ?? null;
  }

  /** Dossier Drive d'un projet, ou null. */
  async function dossierDuProjet(projetId) {
    const parent = await racine();
    const trouves = await drive.lister(`'${parent}' in parents and appProperties has { key='projetId' and value='${projetId}' }`);
    return trouves[0] ?? null;
  }

  const verrouDe = (dossier) => {
    const p = dossier.appProperties ?? {};
    return p.verrouPar
      ? { appareilId: p.verrouPar, nom: p.verrouNom ?? '?', depuis: p.verrouDepuis ?? null, vu: p.verrouVu ?? p.verrouDepuis ?? null, utilisateur: p.verrouUtil ?? null }
      : null;
  };
  const proprietesVerrou = () => {
    const maintenant = new Date().toISOString();
    // 0.419.0 (n° 94) : l'utilisateur de l'appareil (« Qui utilise Topo ? ») : le même utilisateur ailleurs peut reprendre la main sans code.
    return { verrouPar: appareil.id, verrouNom: court(appareil.nom), verrouDepuis: maintenant, verrouVu: maintenant, verrouUtil: appareil.utilisateur ? court(appareil.utilisateur) : null };
  };

  // Recap (0.119.0) : dossier « App Topo › Recap » (créé au premier besoin).
  let recapId = null;
  async function dossierRecap() {
    if (recapId) return recapId;
    await racine();
    const trouves = await drive.lister(`'${appTopoId}' in parents and mimeType = '${TYPE_DOSSIER}' and appProperties has { key='topo' and value='recap' }`);
    recapId = trouves[0]?.id ?? (await drive.creerDossier(NOM_RECAP, appTopoId, { topo: 'recap' })).id;
    return recapId;
  }

  // Matériel (0.274.0) : dossier « App Topo › Matériel » (créé au premier besoin) : le parc dans
  // « materiel.json.gz », chaque photo ou document dans son propre fichier (propriété fichier = id).
  let materielId = null;
  async function dossierMateriel() {
    if (materielId) return materielId;
    await racine();
    const trouves = await drive.lister(`'${appTopoId}' in parents and mimeType = '${TYPE_DOSSIER}' and appProperties has { key='topo' and value='materiel' }`);
    materielId = trouves[0]?.id ?? (await drive.creerDossier(NOM_MATERIEL, appTopoId, { topo: 'materiel' })).id;
    return materielId;
  }
  async function fichierParc() {
    const dossier = await dossierMateriel();
    return (await drive.lister(`'${dossier}' in parents and appProperties has { key='topo' and value='materiel-parc' }`))[0] ?? null;
  }
  async function fichierJoint(id) {
    const dossier = await dossierMateriel();
    return (await drive.lister(`'${dossier}' in parents and appProperties has { key='fichier' and value='${id}' }`))[0] ?? null;
  }

  return {
    /** Matériel : { parc, modifieLe } lu sur Drive, ou null s'il n'y est pas encore. */
    async lireMateriel() {
      const fichier = await fichierParc();
      if (!fichier) return null;
      return { parc: await decomprimer(await drive.lire(fichier.id)), modifieLe: fichier.appProperties?.modifieLe ?? null };
    },

    /** Date (modifieLe) du parc sur Drive, sans le télécharger ; null s'il n'y est pas. */
    async dateMateriel() {
      return (await fichierParc())?.appProperties?.modifieLe ?? null;
    },

    /** Écrit le parc sur Drive (fichier créé au premier envoi). */
    async ecrireMateriel(parc) {
      const fichier = await fichierParc();
      const blob = new Blob([await comprimer(parc)], { type: 'application/gzip' });
      const proprietes = { topo: 'materiel-parc', modifieLe: parc.modifieLe ?? '', envoyePar: appareil.id };
      if (fichier) {
        await drive.ecrireContenu(fichier.id, blob);
        await drive.modifier(fichier.id, { proprietes });
      } else {
        const cree = await drive.creerFichier('materiel.json.gz', await dossierMateriel(), blob);
        await drive.modifier(cree.id, { proprietes });
      }
    },

    /**
     * Matériel (0.374.0, demande du 30.11) : une seule personne à la fois, comme un projet. Le verrou est sur le
     * dossier « App Topo › Matériel » (mêmes propriétés que celui d'un projet, expire après 15 min sans signe de vie).
     * Renvoie le verrou d'un AUTRE appareil encore actif, ou null (libre, ou déjà à cet appareil).
     */
    async lireVerrouMateriel() {
      const verrou = verrouDe(await drive.decrire(await dossierMateriel()));
      return verrou && verrou.appareilId !== appareil.id && verrouActif(verrou) ? verrou : null;
    },

    /** Matériel : prend le verrou (ou renouvelle le signe de vie). Renvoie le verrou d'un autre appareil s'il l'a pris entre-temps (sans forcer), sinon null. */
    async prendreVerrouMateriel({ forcer = false } = {}) {
      const dossier = await dossierMateriel();
      const verrou = verrouDe(await drive.decrire(dossier));
      if (!forcer && verrou && verrou.appareilId !== appareil.id && verrouActif(verrou)) return verrou;
      const depuis = verrou?.appareilId === appareil.id && verrouActif(verrou) ? verrou.depuis : null;
      await drive.modifier(dossier, { proprietes: { ...proprietesVerrou(), ...(depuis ? { verrouDepuis: depuis } : {}) } });
      return null;
    },

    /** Matériel : rend le verrou (s'il est encore à cet appareil). */
    async rendreVerrouMateriel() {
      const dossier = await dossierMateriel();
      if (verrouDe(await drive.decrire(dossier))?.appareilId !== appareil.id) return;
      await drive.modifier(dossier, { proprietes: { verrouPar: null, verrouNom: null, verrouDepuis: null, verrouVu: null, verrouUtil: null } });
    },

    /** Matériel : envoie une photo ou un document (Blob) ; rien si déjà sur Drive (un fichier joint ne change jamais). */
    async ecrireFichierMateriel(id, nom, blob) {
      if (await fichierJoint(id)) return;
      const cree = await drive.creerFichier(nom, await dossierMateriel(), blob);
      await drive.modifier(cree.id, { proprietes: { topo: 'materiel-fichier', fichier: id } });
    },

    /** Matériel : photo ou document (Blob), ou null s'il n'est pas sur Drive. */
    async lireFichierMateriel(id) {
      const fichier = await fichierJoint(id);
      return fichier ? drive.lire(fichier.id) : null;
    },

    /** Matériel : met une photo ou un document à la corbeille de Drive. */
    async supprimerFichierMateriel(id) {
      const fichier = await fichierJoint(id);
      if (fichier) await drive.supprimer(fichier.id);
    },

    /**
     * Recap (0.119.0) : écrit le journal de cet appareil (voir recap/journal.js) dans « App Topo ›
     * Recap » (un fichier par appareil, créé au premier envoi).
     */
    async ecrireJournal(journal) {
      const dossier = await dossierRecap();
      const trouves = await drive.lister(`'${dossier}' in parents and appProperties has { key='journal' and value='${appareil.id}' }`);
      const blob = new Blob([await comprimer(journal)], { type: 'application/gzip' });
      if (trouves[0]) await drive.ecrireContenu(trouves[0].id, blob);
      else {
        const cree = await drive.creerFichier(`journal-${appareil.id}.json.gz`, dossier, blob);
        await drive.modifier(cree.id, { proprietes: { topo: 'journal', journal: appareil.id, nom: court(appareil.nom) } });
      }
    },

    /** Recap : journaux de tous les appareils (un journal illisible est sauté). */
    async lireJournaux() {
      const dossier = await dossierRecap();
      const fichiers = await drive.lister(`'${dossier}' in parents and appProperties has { key='topo' and value='journal' }`);
      const journaux = [];
      for (const fichier of fichiers) {
        try {
          journaux.push(await decomprimer(await drive.lire(fichier.id)));
        } catch {
          // fichier abîmé : le recap se fait sans lui
        }
      }
      return journaux;
    },

    /** Recap : écrit le fichier Excel (octets) « Recap App Topo.xlsx » dans « App Topo › Recap ». */
    async ecrireRecap(octets) {
      const dossier = await dossierRecap();
      const blob = new Blob([octets], { type: TYPE_XLSX });
      const trouves = await drive.lister(`'${dossier}' in parents and appProperties has { key='topo' and value='recap-xlsx' }`);
      if (trouves[0]) await drive.ecrireContenu(trouves[0].id, blob);
      else {
        const cree = await drive.creerFichier(NOM_FICHIER_RECAP, dossier, blob);
        await drive.modifier(cree.id, { proprietes: { topo: 'recap-xlsx' } });
      }
    },

    /** Projets sur Drive : [{ dossierId, projetId, titre, modifieLe, envoyePar, verrou: { appareilId, nom, depuis } ou null }]. */
    async listerProjets() {
      const parent = await racine();
      const dossiers = await drive.lister(`'${parent}' in parents and mimeType = '${TYPE_DOSSIER}'`);
      return dossiers
        // Sans date de modification, le premier envoi n'est pas fini (dossier créé, fichiers pas tous
        // arrivés) : il n'y a encore rien à ouvrir, le projet n'est pas proposé.
        .filter((d) => d.appProperties?.projetId && d.appProperties?.modifieLe)
        .map((d) => ({ dossierId: d.id, projetId: d.appProperties.projetId, centre: centreDuTexte(d.appProperties.centre), titre: d.appProperties.titre ?? d.name, modifieLe: d.appProperties.modifieLe ?? null, envoyePar: d.appProperties.envoyePar ?? null, verrou: verrouDe(d) }));
    },

    /**
     * Envoie le projet (seulement les fichiers changés depuis le dernier envoi, "memoire"), et le
     * verrouille au nom de cet appareil. Si un autre appareil a pris la main, rien n'est envoyé.
     * Si un autre appareil a envoyé une version que cet appareil n'a pas reçue, rien n'est envoyé non
     * plus (on ne l'écrase pas).
     * Renvoie { memoire } (nouvelle mémoire à garder), { repris: verrou } ou { changeAilleurs: true, dossierId }.
     */
    async envoyer(projet, memoire = null, titre = projet.nom) {
      let dossier = memoire?.dossierId ? await drive.decrire(memoire.dossierId).catch(() => null) : null;
      if (!dossier || dossier.trashed) dossier = await dossierDuProjet(projet.id);
      if (dossier) {
        // Verrou d'un autre appareil encore en vie : il a la main, on n'écrase rien.
        const verrou = verrouDe(dossier);
        if (verrou && verrou.appareilId !== appareil.id && verrouActif(verrou)) return { repris: verrou };
        if (changeAilleurs(dossier.appProperties, memoire, appareil.id)) return { changeAilleurs: true, dossierId: dossier.id };
      } else {
        // Nouveau dossier : seulement les propriétés qui ont une valeur (pas de « null » à la création).
        const proprietes = Object.fromEntries(Object.entries({ projetId: projet.id, titre: court(titre), centre: texteDuCentre(centreDuProjet(projet)), ...proprietesVerrou() }).filter(([, v]) => v != null));
        dossier = await drive.creerDossier(court(titre), await racine(), proprietes);
      }

      // Fichiers déjà sur Drive ; un même nom en double (ancien envoi interrompu) est mis à part.
      const existants = new Map();
      const doubles = [];
      for (const f of await drive.listerDossier(dossier.id)) {
        if (existants.has(f.name)) doubles.push(f);
        else existants.set(f.name, f);
      }
      const fichiers = projetVersFichiers(projet);
      const empreintes = {};
      // Le projet en dernier : quand il arrive, les plans et les photos sont déjà là.
      const noms = [...fichiers.keys()].sort((a, b) => Number(a === FICHIER_PROJET) - Number(b === FICHIER_PROJET));
      for (const nom of noms) {
        const contenu = fichiers.get(nom);
        empreintes[nom] = await empreinte(contenu);
        // Plan ou photo illisible quand le projet a été ouvert : la copie de Drive n'est pas touchée.
        if (sansContenu(nom, contenu)) continue;
        const existant = existants.get(nom);
        const enDouble = doubles.filter((f) => f.name === nom);
        // Fichier vide ou abîmé sur Drive, ou en double : renvoyé même s'il n'a pas changé ici (0.103.6).
        const abime = existant?.size != null && Number(existant.size) < TAILLE_MIN_GZIP;
        if (existant && !abime && !enDouble.length && memoire?.empreintes?.[nom] === empreintes[nom]) continue; // pas changé
        const blob = await comprimer(contenu);
        if (existant) await drive.ecrireContenu(existant.id, new Blob([blob], { type: 'application/gzip' }));
        else await drive.creerFichier(nom, dossier.id, new Blob([blob], { type: 'application/gzip' }));
        for (const f of enDouble) await drive.supprimer(f.id);
      }
      // Plans ou photos enlevés du projet : à la corbeille de Drive.
      for (const f of [...existants.values(), ...doubles]) if (!fichiers.has(f.name)) await drive.supprimer(f.id);

      // Main prise par un autre appareil pendant l'envoi : on ne lui reprend pas le verrou.
      const prisEntreTemps = verrouDe(await drive.decrire(dossier.id));
      if (prisEntreTemps && prisEntreTemps.appareilId !== appareil.id && verrouActif(prisEntreTemps)) return { repris: prisEntreTemps };
      const modifieLe = projet.modifieLe ?? '';
      // 0.216.0 : le centre du projet (« est,nord ») voyage avec le dossier Drive : la carte des projets place aussi les projets pas encore ouverts ici.
      const centre = texteDuCentre(centreDuProjet(projet));
      await drive.modifier(dossier.id, { nom: court(titre), proprietes: { titre: court(titre), modifieLe, envoyePar: appareil.id, ...(centre ? { centre } : {}), ...proprietesVerrou() } });
      return { memoire: { dossierId: dossier.id, envoyeLe: projet.modifieLe ?? null, distantVu: modifieLe, empreintes } };
    },

    /**
     * Télécharge un projet de Drive. Renvoie { projet, memoire, verrou, modifieLe, illisibles }.
     * Un plan DXF ou une photo illisible n'empêche pas d'ouvrir le projet (0.103.6) : il arrive sans
     * son contenu et illisibles le nomme (« plan DXF « Axe.dxf » ») ; le fichier du projet, lui, est
     * indispensable. Un nom en double : le premier fichier lisible est gardé.
     */
    async telecharger(dossierId) {
      const dossier = await drive.decrire(dossierId);
      const lus = new Map();
      const erreurs = new Map();
      const empreintes = {};
      for (const fichier of await drive.listerDossier(dossierId)) {
        if (lus.has(fichier.name)) continue;
        let objet;
        try {
          objet = await decomprimer(await drive.lire(fichier.id));
        } catch (erreur) {
          erreurs.set(fichier.name, erreur.message);
          continue;
        }
        lus.set(fichier.name, objet);
        empreintes[fichier.name] = await empreinte(objet);
      }
      // Le message dit quel fichier du dossier Drive pose problème.
      if (!lus.has(FICHIER_PROJET) && erreurs.has(FICHIER_PROJET)) throw new Error(`${decrireFichier(FICHIER_PROJET)} : ${erreurs.get(FICHIER_PROJET)}`);
      const projet = fichiersVersProjet(lus);
      const illisibles = [...erreurs.keys()].filter((nom) => !lus.has(nom)).map((nom) => decrireFichier(nom, projet));
      // distantVu : la date de Drive lue avant les fichiers (si un envoi arrive pendant la lecture,
      // il sera vu comme nouveau et relu).
      return {
        projet,
        memoire: { dossierId, envoyeLe: projet.modifieLe ?? null, distantVu: dossier.appProperties?.modifieLe ?? null, empreintes },
        verrou: verrouDe(dossier),
        modifieLe: dossier.appProperties?.modifieLe ?? projet.modifieLe ?? null,
        illisibles,
      };
    },

    /** Prend la main sur un projet : le verrou passe à cet appareil. */
    async prendreVerrou(dossierId) {
      await drive.modifier(dossierId, { proprietes: proprietesVerrou() });
    },

    /**
     * Rend un projet (on en ouvre un autre, « Rendre la main », 5 minutes sans rien faire) : le
     * verrou est enlevé, s'il est encore à cet appareil.
     */
    async rendreVerrou(dossierId) {
      const dossier = await drive.decrire(dossierId);
      if (verrouDe(dossier)?.appareilId !== appareil.id) return;
      await drive.modifier(dossierId, { proprietes: { verrouPar: null, verrouNom: null, verrouDepuis: null, verrouVu: null, verrouUtil: null } });
    },

    /**
     * Verrou d'un projet, lu toutes les 30 s (0.76.0) : { verrou (ou null), modifieLe, changeAilleurs }.
     * Un verrou sans signe de vie depuis 15 minutes compte comme null. changeAilleurs : vrai si un
     * autre appareil a envoyé une version pas encore reçue ici (memoire : mémoire du projet).
     */
    async lireVerrou(dossierId, memoire = null) {
      const dossier = await drive.decrire(dossierId);
      const verrou = verrouDe(dossier);
      return {
        verrou: verrouActif(verrou) ? verrou : null,
        modifieLe: dossier.appProperties?.modifieLe ?? null,
        changeAilleurs: Boolean(memoire) && changeAilleurs(dossier.appProperties, memoire, appareil.id),
      };
    },

    /**
     * Signe de vie (toutes les 5 minutes, projet ouvert) : le verrou reste à cet appareil.
     * Renvoie { repris: verrou } si un autre appareil a pris la main entre-temps, { changeAilleurs: true }
     * s'il a envoyé une version pas encore reçue ici (rien n'est écrit), sinon {}.
     */
    async signeDeVie(dossierId, memoire = null) {
      const dossier = await drive.decrire(dossierId);
      const verrou = verrouDe(dossier);
      if (verrou && verrou.appareilId !== appareil.id && verrouActif(verrou)) return { repris: verrou };
      if (memoire && changeAilleurs(dossier.appProperties, memoire, appareil.id)) return { changeAilleurs: true };
      await drive.modifier(dossierId, { proprietes: { ...proprietesVerrou(), verrouDepuis: verrou?.appareilId === appareil.id ? verrou.depuis : new Date().toISOString() } });
      return {};
    },

    /**
     * Listes partagées par tous les appareils (0.79.0, voir reglages/listes-partagees.js) :
     * { listes, modifieLe } lues sur Drive, ou null s'il n'y en a pas encore.
     */
    async lireListes() {
      const fichier = await fichierListes();
      if (!fichier) return null;
      return { listes: await decomprimer(await drive.lire(fichier.id)), modifieLe: fichier.appProperties?.modifieLe ?? null };
    },

    /** Écrit les listes partagées sur Drive (fichier créé au premier envoi). */
    async ecrireListes(listes) {
      const fichier = await fichierListes();
      const blob = new Blob([await comprimer(listes)], { type: 'application/gzip' });
      if (fichier) await drive.ecrireContenu(fichier.id, blob);
      else {
        const cree = await drive.creerFichier('listes-partagees.json.gz', appTopoId, blob);
        await drive.modifier(cree.id, { proprietes: { topo: 'listes-partagees' } });
      }
      const id = fichier?.id ?? (await fichierListes())?.id;
      if (id) await drive.modifier(id, { proprietes: { topo: 'listes-partagees', modifieLe: listes.modifieLe ?? '' } });
    },

    /** Supprime un projet de Drive (son dossier va à la corbeille de Drive). */
    async supprimerProjet(dossierId) {
      await drive.supprimer(dossierId);
    },
  };
}

/**
 * Quelle version ouvrir quand un projet existe sur l'appareil et sur Drive ?
 * - local : modifieLe de la copie de l'appareil ; envoyeLe : date du projet au dernier envoi
 *   (ou téléchargement) depuis cet appareil ; distant : modifieLe sur Drive (dates ISO) ;
 *   distantVu : modifieLe de Drive au dernier échange (0.103.4 ; absent dans les anciennes mémoires).
 * Renvoie 'local' (rien de nouveau sur Drive), 'distant' (Drive plus récent, rien à perdre ici)
 * ou 'conflit' (modifié des deux côtés depuis le dernier envoi).
 */
export function choisirVersion({ local, envoyeLe, distant, distantVu }) {
  if (!distant) return 'local';
  if (!local) return 'distant';
  if (local === distant) return 'local';
  // Jamais échangé avec Drive depuis cet appareil, et les deux copies diffèrent : on demande.
  if (!envoyeLe) return 'conflit';
  const changeIci = local > envoyeLe;
  // Changé sur Drive : sa date n'est plus celle vue au dernier échange (sans comparer d'horloges).
  const changeLaBas = distantVu != null ? distant !== distantVu : distant > envoyeLe;
  if (changeIci && changeLaBas) return 'conflit';
  return changeLaBas ? 'distant' : 'local';
}
