// 0.513.0 (n° 158, maquette « Lever un stock » validée le 10.12) : fenêtre « Nouveau stock : catégorie », juste après
// « + Nouveau stock » : une tuile de couleur par catégorie, « ＋ Nouvelle catégorie… » (commune à toutes les tablettes)
// et « Sans catégorie ». Fermer la fenêtre = sans catégorie (le stock est déjà créé).
import { echapper } from '../outils/echapper.js';
import { demanderTexte } from '../outils/choix.js';
import { categoriesStock, ajouterCategorieStock } from '../topo/categories-stock.js';
import { lireListesPartagees, ecrireListesPartagees } from '../reglages/listes-partagees.js';

/** Ouvre la fenêtre ; résout { nom, couleur } ou null (sans catégorie). */
export function choisirCategorieStock() {
  return new Promise((resoudre) => {
    const fenetre = document.createElement('dialog');
    fenetre.className = 'fenetre-choix fenetre-type-leve fenetre-categorie-stock';
    let choix = null;
    let erreur = '';
    const dessiner = () => {
      const liste = categoriesStock(lireListesPartagees().categoriesStock);
      fenetre.innerHTML = `<div class="titre-type-leve"><h2>Nouveau stock : catégorie</h2><button type="button" class="fermer-type-leve" data-fermer aria-label="Fermer">✕</button></div>
        <div class="tuiles-categorie-stock">${liste.map((c, i) => `<button type="button" class="tuile-categorie-stock" data-categorie="${i}" style="--c: ${c.couleur}">${echapper(c.nom)}</button>`).join('')}
          <button type="button" class="tuile-categorie-stock nouvelle" data-nouvelle>＋ Nouvelle catégorie…</button></div>
        <p class="erreur" role="alert">${echapper(erreur)}</p>
        <div class="bas-categorie-stock"><button type="button" class="bouton-secondaire" data-sans>Sans catégorie</button></div>`;
      return liste;
    };
    let liste = dessiner();
    fenetre.addEventListener('click', async (evenement) => {
      const bouton = evenement.target.closest('button');
      if (evenement.target === fenetre || bouton?.dataset.fermer != null || bouton?.dataset.sans != null) return fenetre.close();
      if (!bouton) return undefined;
      if (bouton.dataset.categorie != null) {
        choix = liste[Number(bouton.dataset.categorie)] ?? null;
        return fenetre.close();
      }
      if (bouton.dataset.nouvelle != null) {
        const nom = await demanderTexte({ titre: 'Nom de la nouvelle catégorie', valeur: '' });
        if (nom == null || !String(nom).trim()) return undefined;
        const listes = lireListesPartagees();
        const r = ajouterCategorieStock(nom, listes.categoriesStock ?? []);
        if (r.erreur) {
          erreur = `Catégorie refusée : ${r.erreur}.`;
          liste = dessiner();
          return undefined;
        }
        ecrireListesPartagees({ ...listes, categoriesStock: r.ajoutees });
        choix = r.categorie;
        return fenetre.close();
      }
      return undefined;
    });
    fenetre.addEventListener('close', () => {
      fenetre.remove();
      resoudre(choix);
    });
    document.body.append(fenetre);
    fenetre.showModal();
  });
}
