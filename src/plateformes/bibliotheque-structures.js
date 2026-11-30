// Bibliothèque des structures (0.377.0, demande du 30.11, Expert) : on modifie les structures (nom, couches : matériau,
// épaisseur en cm, couleur), on en ajoute, on en retire ; un schéma de principe couche par couche se met à jour.
// Rangée dans les listes partagées (partie « structures », Drive : pour tous les projets). Calculs : topo/plateforme-structure.js.
import { echapper } from '../outils/echapper.js';
import { lireListesPartagees, ecrireListesPartagees } from '../reglages/listes-partagees.js';
import { STRUCTURES_DEPART, svgSchemaStructure, couleurMateriau, epaisseurTotale } from '../topo/plateforme-structure.js';

/** Ouvre la fenêtre dans « parent » (la page Plateformes). nouvelId() ; quandChange() après chaque changement. */
export function ouvrirBibliothequeStructures({ parent = document.body, nouvelId, quandChange = () => {}, message = () => {} }) {
  const lire = () => {
    const l = lireListesPartagees().structures ?? [];
    return structuredClone(l.length ? l : STRUCTURES_DEPART);
  };
  let structures = lire();
  let choisie = structures[0]?.id ?? null;
  const fenetre = document.createElement('dialog');
  fenetre.className = 'fenetre-choix fenetre-structures';
  parent.append(fenetre);

  const ecrire = () => {
    ecrireListesPartagees({ ...lireListesPartagees(), structures });
    quandChange();
  };

  function afficher() {
    const s = structures.find((x) => x.id === choisie) ?? structures[0] ?? null;
    fenetre.innerHTML = `<h2>Bibliothèque des structures</h2>
      <p class="aide-calage">Pour tous les projets (Drive).</p>
      <div class="liste-structures">${structures.map((x) => `<button type="button" data-structure-id="${echapper(x.id)}" class="${x.id === s?.id ? 'actif' : ''}">${echapper(x.nom)}</button>`).join('')}
        <button type="button" class="bouton-secondaire petit" data-action-st="ajouter">＋ Structure</button></div>
      ${s ? `<label class="champ-calage"><span>Nom</span><input type="text" data-st="nom" value="${echapper(s.nom)}" maxlength="60"></label>
      <table class="mesures-metre"><thead><tr><th>Matériau</th><th class="nb">cm</th><th>Couleur</th><th></th></tr></thead><tbody>
        ${(s.couches ?? []).map((c, i) => `<tr data-couche="${i}">
          <td><input type="text" data-couche-champ="materiau" value="${echapper(c.materiau)}" maxlength="40" aria-label="Matériau"></td>
          <td class="nb"><input type="text" inputmode="decimal" class="hv" data-couche-champ="cm" value="${Math.round(Number(c.epaisseur) * 1000) / 10}" aria-label="Épaisseur (cm)"></td>
          <td><input type="color" data-couche-champ="couleur" value="${couleurMateriau(c)}" aria-label="Couleur"></td>
          <td><button type="button" class="bouton-lien" data-action-st="monter" data-i="${i}" ${i ? '' : 'disabled'} aria-label="Monter">▲</button><button type="button" class="bouton-lien" data-action-st="retirer-couche" data-i="${i}" aria-label="Retirer la couche">✕</button></td></tr>`).join('')}
      </tbody></table>
      <div class="boutons-metre"><button type="button" class="bouton-secondaire petit" data-action-st="ajouter-couche">＋ Couche</button>
        <span class="aide-calage">Épaisseur totale ${(epaisseurTotale(s)).toFixed(3)} m</span></div>
      <div class="schema-structure-cadre">${svgSchemaStructure(s)}</div>
      <button type="button" class="bouton-lien" data-action-st="retirer">Retirer cette structure</button>` : '<p class="aide-calage">Aucune structure.</p>'}
      <div class="boutons-choix"><button type="button" class="bouton" data-action-st="fermer">Fermer</button></div>`;
  }

  const courante = () => structures.find((x) => x.id === choisie);
  fenetre.addEventListener('click', (ev) => {
    const choix = ev.target.closest('[data-structure-id]');
    if (choix) {
      choisie = choix.dataset.structureId;
      return afficher();
    }
    const b = ev.target.closest('[data-action-st]');
    if (!b) return;
    const a = b.dataset.actionSt;
    const s = courante();
    if (a === 'fermer') return fenetre.close();
    if (a === 'ajouter') {
      const n = { id: nouvelId(), nom: `Structure ${structures.length + 1}`, couches: [{ materiau: 'Grave 0/45', epaisseur: 0.3 }] };
      structures.push(n);
      choisie = n.id;
    } else if (!s) return;
    else if (a === 'ajouter-couche') s.couches = [...(s.couches ?? []), { materiau: 'Matériau', epaisseur: 0.1 }];
    else if (a === 'retirer-couche') s.couches.splice(Number(b.dataset.i), 1);
    else if (a === 'monter') {
      const i = Number(b.dataset.i);
      [s.couches[i - 1], s.couches[i]] = [s.couches[i], s.couches[i - 1]];
    } else if (a === 'retirer') {
      if (b.dataset.confirmer !== 'oui') {
        b.dataset.confirmer = 'oui';
        b.textContent = 'Retirer ? Toucher encore';
        return;
      }
      structures = structures.filter((x) => x !== s);
      choisie = structures[0]?.id ?? null;
    }
    ecrire();
    afficher();
  });
  fenetre.addEventListener('change', (ev) => {
    const c = ev.target;
    const s = courante();
    if (!s) return;
    if (c.dataset.st === 'nom') s.nom = c.value.trim() || s.nom;
    const ligne = c.closest('[data-couche]');
    if (ligne && c.dataset.coucheChamp) {
      const couche = s.couches[Number(ligne.dataset.couche)];
      if (c.dataset.coucheChamp === 'materiau') couche.materiau = c.value.trim() || couche.materiau;
      else if (c.dataset.coucheChamp === 'couleur') couche.couleur = c.value;
      else {
        const v = Number(String(c.value).replace(',', '.'));
        if (!Number.isFinite(v) || v < 0) {
          message('Épaisseur illisible (en cm, exemple : 40).', 3000);
          return afficher();
        }
        couche.epaisseur = Math.round(v * 10) / 1000;
      }
    }
    ecrire();
    afficher();
  });
  fenetre.addEventListener('close', () => fenetre.remove());
  afficher();
  fenetre.showModal();
}
