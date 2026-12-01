// Onglet « Utilisateurs » de Matériel (0.377.0, demande du 30.11) : les personnes qui utilisent Topo et les dossiers de
// projets que chacune voit. Modifier : Expert. Rangé dans les listes partagées (Drive, partie « utilisateurs »).
// Calculs : topo/utilisateurs.js. Choix de l'utilisateur à l'ouverture de l'appli : navigation/choix-utilisateur.js.
import { echapper } from '../outils/echapper.js';
import { aAcces } from '../reglages/reglages.js';
import { lireListesPartagees, ecrireListesPartagees } from '../reglages/listes-partagees.js';
import { lireDossiers, dossiersTries } from '../projet/dossiers.js';
import { nettoyerUtilisateurs, separerNomPrenom, abreviationPour, abreviationsEnDouble, nomComplet } from '../topo/utilisateurs.js';
import { ajouterDepart } from '../topo/utilisateurs-depart.js';
import { listerProjets } from '../projet/stockage.js';

const lire = () => nettoyerUtilisateurs(lireListesPartagees().utilisateurs ?? []);
const ecrire = (liste) => ecrireListesPartagees({ ...lireListesPartagees(), utilisateurs: nettoyerUtilisateurs(liste) });

// Projets de cet appareil (id + nom), lus une fois à l'ouverture de l'onglet pour les cases « projets visibles ».
let projetsConnus = null;
const ouverts = new Set(); // personnes dont la liste « dossiers et projets » est ouverte (reste ouverte après une case cochée)
function chargerProjets(redessiner) {
  if (projetsConnus) return;
  projetsConnus = [];
  listerProjets().then((l) => {
    projetsConnus = (l ?? []).map((p) => ({ id: p.id, nom: p.nom || p.id })).sort((x, y) => x.nom.localeCompare(y.nom, 'fr'));
    redessiner?.();
  }).catch(() => { projetsConnus = []; });
}

/** HTML de l'onglet. */
export function htmlUtilisateurs(redessiner) {
  chargerProjets(redessiner);
  const liste = lire();
  const dossiers = dossiersTries(lireDossiers());
  const expert = aAcces('expert');
  const doubles = abreviationsEnDouble(liste);
  const projets = projetsConnus ?? [];
  const champ = (cle, valeur, etiquette, largeur = '') => (expert
    ? `<input type="text" data-utilisateur-${cle} value="${echapper(valeur)}" maxlength="40" aria-label="${etiquette}" ${largeur}>`
    : echapper(valeur));
  return `<div class="partie-utilisateurs">
    ${expert ? `<div class="barre-materiel"><input type="text" data-utilisateur-nouveau placeholder="NOM Prénom (ex. GAUSSET Quentin)" maxlength="80" aria-label="Nom et prénom du nouvel utilisateur"><button type="button" class="bouton" data-action="utilisateur-ajouter">＋ Utilisateur</button><button type="button" class="bouton-secondaire" data-action="utilisateur-depart">Ajouter la liste de départ</button></div>` : '<p class="aide">Modifier les utilisateurs : mode Expert.</p>'}
    ${Object.keys(doubles).length ? `<p class="aide">⚠ Même abréviation pour plusieurs personnes : ${Object.entries(doubles).map(([a, n]) => `${echapper(a)} (${n.map(echapper).join(', ')})`).join(' ; ')}.</p>` : ''}
    ${liste.length ? `<table class="tableau-materiel tableau-utilisateurs"><thead><tr><th>Nom</th><th>Prénom</th><th>Abrév.</th><th>Projets visibles</th><th></th></tr></thead><tbody>
      ${liste.map((u) => `<tr data-utilisateur="${echapper(u.id)}">
        <td>${champ('nom', u.nom, 'Nom')}</td>
        <td>${champ('prenom', u.prenom, 'Prénom')}</td>
        <td>${champ('abreviation', u.abreviation, 'Abréviation', 'size="5" maxlength="5" style="text-transform:uppercase"')}</td>
        <td><label class="case"><input type="checkbox" data-utilisateur-tous ${u.dossiers === null ? 'checked' : ''} ${expert ? '' : 'disabled'}> Tous</label>
          ${u.dossiers !== null ? `<details ${ouverts.has(u.id) ? 'open' : ''}><summary>Dossiers (${u.dossiers.length}) et projets (${u.projets.length})</summary>
            ${dossiers.map((d) => `<label class="case"><input type="checkbox" data-utilisateur-dossier="${echapper(d.id)}" ${u.dossiers.includes(d.id) ? 'checked' : ''} ${expert ? '' : 'disabled'}> 📁 ${echapper(d.nom)}</label>`).join('') || '<span class="aide">aucun dossier de projets</span>'}
            ${projets.map((p) => `<label class="case"><input type="checkbox" data-utilisateur-projet="${echapper(p.id)}" ${u.projets.includes(p.id) ? 'checked' : ''} ${expert ? '' : 'disabled'}> ${echapper(p.nom)}</label>`).join('')}
          </details>` : ''}</td>
        <td>${expert ? `<button type="button" class="bouton-lien" data-action="utilisateur-retirer" data-id="${echapper(u.id)}" aria-label="Retirer ${echapper(nomComplet(u))}">✕</button>` : ''}</td></tr>`).join('')}</tbody></table>`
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
    const resume = c.closest('summary');
    if (resume && ligne) { // le navigateur ouvre / ferme tout seul : on note l'état d'après
      if (ouverts.has(ligne.dataset.utilisateur)) ouverts.delete(ligne.dataset.utilisateur);
      else ouverts.add(ligne.dataset.utilisateur);
      return false;
    }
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
    } else if (b.dataset.action === 'utilisateur-retirer') ecrire(liste.filter((x) => x.id !== b.dataset.id));
    else return false;
    redessiner();
    return true;
  }
  if (evenement.type !== 'change' || !u) return false;
  if (c.dataset.utilisateurNom !== undefined || c.dataset.utilisateurPrenom !== undefined) {
    const nom = c.dataset.utilisateurNom !== undefined ? c.value.trim() : u.nom;
    const prenom = c.dataset.utilisateurPrenom !== undefined ? c.value.trim() : u.prenom;
    if (nom && !liste.some((x) => x !== u && nomComplet(x).toLowerCase() === nomComplet({ nom, prenom }).toLowerCase())) { u.nom = nom; u.prenom = prenom; } else message('Nom vide ou déjà pris.', 3000);
  } else if (c.dataset.utilisateurAbreviation !== undefined) u.abreviation = c.value;
  else if (c.dataset.utilisateurProjet) {
    const ids = new Set(u.projets ?? []);
    if (c.checked) ids.add(c.dataset.utilisateurProjet);
    else ids.delete(c.dataset.utilisateurProjet);
    u.projets = [...ids];
  } else if (c.dataset.utilisateurTous !== undefined) u.dossiers = c.checked ? null : [];
  else if (c.dataset.utilisateurDossier) {
    const ids = new Set(u.dossiers ?? []);
    if (c.checked) ids.add(c.dataset.utilisateurDossier);
    else ids.delete(c.dataset.utilisateurDossier);
    u.dossiers = [...ids];
  } else return false;
  ecrire(liste);
  redessiner();
  return true;
}

/** Noms « NOM Prénom » des utilisateurs (liste partagée) : proposés à la place des anciens responsables tapés à la main. */
export function nomsUtilisateurs() {
  return lire().map(nomComplet).sort((a, b) => a.localeCompare(b, 'fr'));
}
