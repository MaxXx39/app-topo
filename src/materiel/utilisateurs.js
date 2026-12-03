// Onglet « Utilisateurs » de Matériel (0.377.0, demande du 30.11) : les personnes qui utilisent Topo et les dossiers de
// projets que chacune voit. Modifier : Expert. Rangé dans les listes partagées (Drive, partie « utilisateurs »).
// Calculs : topo/utilisateurs.js. Choix de l'utilisateur à l'ouverture de l'appli : navigation/choix-utilisateur.js.
import { echapper } from '../outils/echapper.js';
import { aAcces } from '../reglages/reglages.js';
import { lireListesPartagees, ecrireListesPartagees } from '../reglages/listes-partagees.js';
import { lireDossiers, regrouperParDossier } from '../projet/dossiers.js';
import { nettoyerUtilisateurs, separerNomPrenom, abreviationPour, abreviationsEnDouble, nomComplet, utilisateursTries, etatProjetsVisibles, cocherTout, cocherDossier, cocherProjet, resumeProjetsVisibles, estInvite } from '../topo/utilisateurs.js';
import { ajouterDepart } from '../topo/utilisateurs-depart.js';
import { listerProjets } from '../projet/stockage.js';
import { titreProjet } from '../projet/projet.js';

const lire = () => nettoyerUtilisateurs(lireListesPartagees().utilisateurs ?? []);
const ecrire = (liste) => ecrireListesPartagees({ ...lireListesPartagees(), utilisateurs: nettoyerUtilisateurs(liste) });

// Projets pour la fenêtre « Projets visibles » : ceux de cet appareil ET ceux de Google Drive (0.398.0, retour du 02.12 sur
// Topo Bureau : « je ne vois que les projets déjà ouverts sur mon PC »). Un projet à plusieurs affaires donne une entrée par
// affaire (chacune a son dossier), mais la case coche le projet entier (son id). Relus à chaque ouverture de Matériel.
let projetsConnus = null;
let driveDeMateriel = () => ({ connecte: false, projets: [] });

/** Donné par main.js à l'ouverture de Matériel : () => { connecte, projets: liste du Drive [{ projetId, titre }] }. */
export function definirProjetsDrive(fn) {
  driveDeMateriel = typeof fn === 'function' ? fn : () => ({ connecte: false, projets: [] });
  projetsConnus = null; // relire (projets ajoutés depuis la dernière fois)
}

/**
 * Projets de l'appareil (résumés de stockage) + ceux de Drive absents de l'appareil (☁), triés par nom :
 * [{ id, nom, cleDossier?, drive? }]. Un projet présent des deux côtés n'apparaît qu'une fois (celui de l'appareil).
 */
export function reunirProjetsVisibles(locaux, projetsDrive = []) {
  const liste = (locaux ?? []).flatMap((p) => {
    const affaires = Array.isArray(p.affaires) ? p.affaires : [];
    const lieu = String(p.cartouche?.lieu ?? '').trim();
    let nom;
    try { nom = titreProjet(p); } catch { nom = p.nom || p.id; }
    return affaires.length > 1
      ? affaires.map((a) => ({ id: p.id, cleDossier: `${p.id}#${a.id}`, nom: [a.numero, lieu].filter(Boolean).join(' - ') || nom }))
      : [{ id: p.id, nom }];
  });
  const ids = new Set(liste.map((p) => p.id));
  for (const d of projetsDrive ?? []) {
    if (!d?.projetId || ids.has(d.projetId)) continue;
    ids.add(d.projetId);
    liste.push({ id: d.projetId, nom: d.titre || d.projetId, drive: true });
  }
  return liste.sort((x, y) => x.nom.localeCompare(y.nom, 'fr', { numeric: true }));
}

function chargerProjets(redessiner) {
  if (projetsConnus) return;
  projetsConnus = [];
  listerProjets().then((l) => {
    projetsConnus = reunirProjetsVisibles(l, driveDeMateriel().projets);
    redessiner?.();
  }).catch(() => { projetsConnus = reunirProjetsVisibles([], driveDeMateriel().projets); });
}

/** Dossiers et leurs projets (un projet une seule fois par dossier) pour la fenêtre. */
function groupesDeProjets() {
  return regrouperParDossier(projetsConnus ?? [], lireDossiers()).map((g) => {
    const vus = new Set();
    return { ...g, projets: g.projets.filter((p) => (vus.has(p.id) ? false : vus.add(p.id))) };
  });
}

/**
 * Fenêtre « Projets visibles » (0.384.0, demande du 01.12) : tous les dossiers avec leurs projets ; on coche tout, rien,
 * un dossier entier (ses futurs projets compris) ou des projets un par un. Chaque case est enregistrée tout de suite.
 */
function ouvrirProjetsVisibles(id, redessiner) {
  const fenetre = document.createElement('dialog');
  fenetre.className = 'fenetre-choix fenetre-projets-visibles';
  const ouverts = new Set();
  const dessiner = () => {
    const u = lire().find((x) => x.id === id);
    if (!u) { fenetre.close(); return; }
    const groupes = groupesDeProjets();
    const etat = etatProjetsVisibles(u, groupes);
    fenetre.innerHTML = `<h2>Projets visibles · ${echapper(nomComplet(u))}</h2>
      <label class="case pv-tout"><input type="checkbox" data-pv-tout ${etat.tout ? 'checked' : ''}> <strong>Tout</strong> (aussi les futurs dossiers)</label>
      <ul class="pv-dossiers">${groupes.map((g) => `<li>
        <div class="pv-ligne-dossier"><button type="button" class="pv-ouvrir" data-pv-ouvrir="${echapper(g.id)}" aria-expanded="${ouverts.has(g.id)}" aria-label="${ouverts.has(g.id) ? 'Replier' : 'Déplier'} ${echapper(g.nom)}" ${g.projets.length ? '' : 'disabled'}>${ouverts.has(g.id) ? '▾' : '▸'}</button>
          <label class="case"><input type="checkbox" data-pv-dossier="${echapper(g.id)}" ${etat.dossiers[g.id] === 'tout' ? 'checked' : ''} ${etat.dossiers[g.id] === 'partiel' ? 'data-partiel' : ''}> 📁 ${echapper(g.nom)} <span class="aide">(${g.projets.length})</span></label></div>
        ${ouverts.has(g.id) ? `<ul class="pv-projets">${g.projets.map((p) => `<li><label class="case"><input type="checkbox" data-pv-projet="${echapper(p.id)}" data-pv-dans="${echapper(g.id)}" ${etat.projets.has(p.id) ? 'checked' : ''}> ${p.drive ? '<span title="Sur Google Drive, pas encore ouvert sur cet appareil">☁</span> ' : ''}${echapper(p.nom)}</label></li>`).join('')}</ul>` : ''}
      </li>`).join('') || '<li class="aide">Aucun projet.</li>'}</ul>
      ${driveDeMateriel().connecte ? '' : '<p class="aide">⚠ Drive non connecté : seulement les projets de cet appareil.</p>'}
      <div class="boutons-fenetre"><button type="button" class="bouton" data-pv-fermer>Fermer</button></div>`;
    for (const c of fenetre.querySelectorAll('[data-partiel]')) c.indeterminate = true;
  };
  const changer = (fn) => {
    const liste = lire();
    const i = liste.findIndex((x) => x.id === id);
    if (i < 0) return;
    liste[i] = fn(liste[i], groupesDeProjets());
    ecrire(liste);
    dessiner();
    redessiner();
  };
  fenetre.addEventListener('click', (e) => {
    const o = e.target.closest('[data-pv-ouvrir]');
    if (o) { const g = o.dataset.pvOuvrir; if (ouverts.has(g)) ouverts.delete(g); else ouverts.add(g); dessiner(); return; }
    if (e.target.closest('[data-pv-fermer]')) fenetre.close();
  });
  fenetre.addEventListener('change', (e) => {
    const c = e.target;
    if (c.dataset.pvTout !== undefined) changer((u) => cocherTout(u, c.checked));
    else if (c.dataset.pvDossier !== undefined) changer((u, g) => cocherDossier(u, g, c.dataset.pvDossier, c.checked));
    else if (c.dataset.pvProjet) changer((u, g) => cocherProjet(u, g, c.dataset.pvDans, c.dataset.pvProjet, c.checked));
  });
  fenetre.addEventListener('close', () => fenetre.remove());
  // Hors de la page Matériel (elle est redessinée à chaque case) ; ouverte en modale, elle passe au-dessus d'elle.
  document.body.append(fenetre);
  dessiner();
  fenetre.showModal();
}

// Recherche dans la liste (0.407.0, demande n° 37) : nom, prénom et / ou abréviation, à n'importe quel endroit du mot ;
// gardée quand la page est redessinée. Les lignes qui ne correspondent pas sont cachées (rien n'est retiré).
let recherche = '';
const simple = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Vrai si l'utilisateur correspond à tous les mots tapés (ex. « max go », « mgo »). */
export function correspondARecherche(u, texte) {
  const mots = simple(texte).split(/\s+/).filter(Boolean);
  const dans = simple(`${u.nom} ${u.prenom ?? ''} ${u.abreviation ?? ''}`);
  return mots.every((m) => dans.includes(m));
}
function filtrerLignes(partie) {
  for (const tr of partie.querySelectorAll('tr[data-utilisateur]')) tr.hidden = !correspondARecherche({ nom: tr.dataset.n, prenom: tr.dataset.p, abreviation: tr.dataset.a }, recherche);
  const rien = partie.querySelector('[data-utilisateur-rien]');
  if (rien) rien.hidden = [...partie.querySelectorAll('tr[data-utilisateur]')].some((tr) => !tr.hidden);
}
if (typeof document !== 'undefined') {
  document.addEventListener('input', (e) => {
    const champ = e.target.closest?.('[data-utilisateur-chercher]');
    if (!champ) return;
    recherche = champ.value;
    filtrerLignes(champ.closest('.partie-utilisateurs'));
  });
}

/** HTML de l'onglet. */
export function htmlUtilisateurs(redessiner) {
  chargerProjets(redessiner);
  const liste = utilisateursTries(lire()); // 0.384.0 : par nom de famille, puis prénom
  const expert = aAcces('expert');
  const doubles = abreviationsEnDouble(liste);
  const champ = (cle, valeur, etiquette, largeur = '', fixe = false) => (expert && !fixe
    ? `<input type="text" data-utilisateur-${cle} value="${echapper(valeur)}" maxlength="40" aria-label="${etiquette}" ${largeur}>`
    : echapper(valeur));
  return `<div class="partie-utilisateurs">
    ${expert ? `<div class="barre-materiel"><input type="text" data-utilisateur-nouveau placeholder="NOM Prénom (ex. GOYARD Maxime)" maxlength="80" aria-label="Nom et prénom du nouvel utilisateur"><button type="button" class="bouton" data-action="utilisateur-ajouter">＋ Utilisateur</button><button type="button" class="bouton-secondaire" data-action="utilisateur-depart">Ajouter la liste de départ</button></div>` : '<p class="aide">Modifier les utilisateurs : mode Expert.</p>'}
    ${Object.keys(doubles).length ? `<p class="aide">⚠ Même abréviation pour plusieurs personnes : ${Object.entries(doubles).map(([a, n]) => `${echapper(a)} (${n.map(echapper).join(', ')})`).join(' ; ')}.</p>` : ''}
    ${liste.length ? `<input type="search" class="recherche-utilisateurs" data-utilisateur-chercher value="${echapper(recherche)}" placeholder="Chercher (nom, prénom, abréviation)" aria-label="Chercher un utilisateur" autocomplete="off">
      <p class="vide" data-utilisateur-rien ${liste.some((u) => correspondARecherche(u, recherche)) ? 'hidden' : ''}>Aucun utilisateur ne correspond.</p>
      <table class="tableau-materiel tableau-utilisateurs"><thead><tr><th>Nom</th><th>Prénom</th><th>Abrév.</th><th>Projets visibles</th><th></th></tr></thead><tbody>
      ${liste.map((u) => `<tr data-utilisateur="${echapper(u.id)}" data-n="${echapper(u.nom)}" data-p="${echapper(u.prenom ?? '')}" data-a="${echapper(u.abreviation ?? '')}"${correspondARecherche(u, recherche) ? '' : ' hidden'}${estInvite(u) ? ' class="utilisateur-invite"' : ''}>
        <td>${champ('nom', u.nom, 'Nom', '', estInvite(u))}</td>
        <td>${champ('prenom', u.prenom, 'Prénom', '', estInvite(u))}</td>
        <td>${champ('abreviation', u.abreviation, 'Abréviation', 'size="5" maxlength="5" style="text-transform:uppercase"', estInvite(u))}</td>
        <td><span class="resume-projets-visibles">${echapper(resumeProjetsVisibles(u))}</span>
          ${expert ? `<button type="button" class="bouton-secondaire" data-action="utilisateur-projets" data-id="${echapper(u.id)}">Choisir…</button>` : ''}</td>
        <td>${expert && !estInvite(u) ? `<button type="button" class="bouton-lien" data-action="utilisateur-retirer" data-id="${echapper(u.id)}" aria-label="Retirer ${echapper(nomComplet(u))}">✕</button>` : ''}</td></tr>`).join('')}</tbody></table>`
    : '<p class="vide">Aucun utilisateur : sans liste, Topo ne demande pas qui l\'utilise.</p>'}
  </div>`;
}

/** Gestes de l'onglet (clics et changements dans « page ») ; redessiner() après un changement ; message(texte). Vrai si traité. */
export function gesteUtilisateurs(evenement, redessiner, message = () => {}) {
  const c = evenement.target;
  if (!c.closest?.('.partie-utilisateurs') || !aAcces('expert')) return false;
  const liste = lire();
  const ligne = c.closest('[data-utilisateur]');
  const u = ligne ? liste.find((x) => x.id === ligne.dataset.utilisateur) : null;
  if (evenement.type === 'click') {
    const b = c.closest('button[data-action]');
    if (!b) return false;
    if (b.dataset.action === 'utilisateur-ajouter') {
      const champ = c.closest('.partie-utilisateurs').querySelector('[data-utilisateur-nouveau]');
      const { nom, prenom } = separerNomPrenom(champ.value);
      if (!nom) return (message('Tapez le nom et le prénom (NOM Prénom).', 2500), true);
      if (liste.some((x) => nomComplet(x).toLowerCase() === nomComplet({ nom, prenom }).toLowerCase())) return (message(`« ${nomComplet({ nom, prenom })} » existe déjà.`, 3000), true);
      ecrire([...liste, { id: `util-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, nom, prenom, abreviation: abreviationPour(nom, prenom), dossiers: null, projets: [] }]);
    } else if (b.dataset.action === 'utilisateur-depart') {
      const apres = ajouterDepart(liste);
      ecrire(apres);
      message(`${apres.length - liste.length} utilisateur(s) ajouté(s).`, 3000);
    } else if (b.dataset.action === 'utilisateur-retirer') ecrire(liste.filter((x) => x.id !== b.dataset.id || estInvite(x)));
    else if (b.dataset.action === 'utilisateur-projets') { ouvrirProjetsVisibles(b.dataset.id, redessiner); return true; }
    else return false;
    redessiner();
    return true;
  }
  if (evenement.type !== 'change' || !u || estInvite(u)) return false;
  if (c.dataset.utilisateurNom !== undefined || c.dataset.utilisateurPrenom !== undefined) {
    const nom = c.dataset.utilisateurNom !== undefined ? c.value.trim() : u.nom;
    const prenom = c.dataset.utilisateurPrenom !== undefined ? c.value.trim() : u.prenom;
    if (nom && !liste.some((x) => x !== u && nomComplet(x).toLowerCase() === nomComplet({ nom, prenom }).toLowerCase())) { u.nom = nom; u.prenom = prenom; } else message('Nom vide ou déjà pris.', 3000);
  } else if (c.dataset.utilisateurAbreviation !== undefined) u.abreviation = c.value;
  else return false;
  ecrire(liste);
  redessiner();
  return true;
}

/** Noms « NOM Prénom » des utilisateurs (liste partagée) : proposés à la place des anciens responsables tapés à la main. */
export function nomsUtilisateurs() {
  return lire().filter((u) => !estInvite(u)).map(nomComplet).sort((a, b) => a.localeCompare(b, 'fr'));
}
