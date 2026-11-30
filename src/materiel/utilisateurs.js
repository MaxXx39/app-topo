// Onglet « Utilisateurs » de Matériel (0.377.0, demande du 30.11) : les personnes qui utilisent Topo et les dossiers de
// projets que chacune voit. Modifier : Expert. Rangé dans les listes partagées (Drive, partie « utilisateurs »).
// Calculs : topo/utilisateurs.js. Choix de l'utilisateur à l'ouverture de l'appli : navigation/choix-utilisateur.js.
import { echapper } from '../outils/echapper.js';
import { aAcces } from '../reglages/reglages.js';
import { lireListesPartagees, ecrireListesPartagees } from '../reglages/listes-partagees.js';
import { lireDossiers, dossiersTries } from '../projet/dossiers.js';
import { nettoyerUtilisateurs } from '../topo/utilisateurs.js';

const lire = () => nettoyerUtilisateurs(lireListesPartagees().utilisateurs ?? []);
const ecrire = (liste) => ecrireListesPartagees({ ...lireListesPartagees(), utilisateurs: nettoyerUtilisateurs(liste) });

/** HTML de l'onglet. */
export function htmlUtilisateurs() {
  const liste = lire();
  const dossiers = dossiersTries(lireDossiers());
  const expert = aAcces('expert');
  return `<div class="partie-utilisateurs">
    ${expert ? `<div class="barre-materiel"><input type="text" data-utilisateur-nouveau placeholder="Nom (ex. Maxime)" maxlength="40" aria-label="Nom du nouvel utilisateur"><button type="button" class="bouton" data-action="utilisateur-ajouter">＋ Utilisateur</button></div>` : '<p class="aide">Modifier les utilisateurs : mode Expert.</p>'}
    ${liste.length ? `<table class="tableau-materiel tableau-utilisateurs"><thead><tr><th>Utilisateur</th><th>Dossiers de projets visibles</th><th></th></tr></thead><tbody>
      ${liste.map((u) => `<tr data-utilisateur="${echapper(u.id)}">
        <td>${expert ? `<input type="text" data-utilisateur-nom value="${echapper(u.nom)}" maxlength="40" aria-label="Nom">` : echapper(u.nom)}</td>
        <td><label class="case"><input type="checkbox" data-utilisateur-tous ${u.dossiers === null ? 'checked' : ''} ${expert ? '' : 'disabled'}> Tous</label>
          ${u.dossiers !== null ? dossiers.map((d) => `<label class="case"><input type="checkbox" data-utilisateur-dossier="${echapper(d.id)}" ${u.dossiers.includes(d.id) ? 'checked' : ''} ${expert ? '' : 'disabled'}> ${echapper(d.nom)}</label>`).join('') || '<span class="aide">aucun dossier de projets</span>' : ''}</td>
        <td>${expert ? `<button type="button" class="bouton-lien" data-action="utilisateur-retirer" data-id="${echapper(u.id)}" aria-label="Retirer ${echapper(u.nom)}">✕</button>` : ''}</td></tr>`).join('')}</tbody></table>`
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
      const nom = champ.value.trim();
      if (!nom) return (message('Tapez le nom.', 2500), true);
      if (liste.some((x) => x.nom.toLowerCase() === nom.toLowerCase())) return (message(`« ${nom} » existe déjà.`, 3000), true);
      ecrire([...liste, { id: `util-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, nom, dossiers: null }]);
    } else if (b.dataset.action === 'utilisateur-retirer') ecrire(liste.filter((x) => x.id !== b.dataset.id));
    else return false;
    redessiner();
    return true;
  }
  if (evenement.type !== 'change' || !u) return false;
  if (c.dataset.utilisateurNom !== undefined) {
    const nom = c.value.trim();
    if (nom && !liste.some((x) => x !== u && x.nom.toLowerCase() === nom.toLowerCase())) u.nom = nom;
    else message('Nom vide ou déjà pris.', 3000);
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
