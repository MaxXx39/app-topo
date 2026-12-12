// Fenêtre « Entreprise » (Réglages › Entreprise, Expert + code de sécurité ; 0.406.0, demande n° 42, décisions d21 et d23) :
// nom, adresse (rue, NPA et ville, téléphone, mail, site web : 0.407.0), logos (le logo par défaut va dans les cartouches et sur les bâches), couleurs (PDF et engins, pas l'allure
// de l'appli). « Enregistrer » la garde sur cet appareil et l'envoie sur Drive (tous les appareils du compte).
// « Exporter le fichier » : un .json avec l'entreprise ET les listes partagées (utilisateurs, swipos, dossiers…) ;
// « Importer un fichier » : les remet sur cet appareil (puis Drive). « Retirer » : appli neutre.
import { echapper } from '../outils/echapper.js';
import { lireListesPartagees, ecrireListesPartagees } from './listes-partagees.js';
import { nettoyerEntreprise, aUneEntreprise, fichierEntreprise, lireFichierEntreprise, CHAMPS_COULEURS, COULEURS_NEUTRES, LISTES_DU_FICHIER, CHAMPS_ADRESSE } from '../topo/entreprise.js';
import { nomFichierExport } from '../outils/nom-fichier.js';
import { bulle } from '../aide/bulles.js';

/** Image choisie → data:… réduite (600 px de large au plus), PNG si elle a de la transparence possible, sinon JPEG. */
function lireImage(fichier) {
  return new Promise((ok, echec) => {
    const lecteur = new FileReader();
    lecteur.onerror = () => echec(new Error('Image illisible.'));
    lecteur.onload = () => {
      const img = new Image();
      img.onerror = () => echec(new Error('Image illisible (PNG ou JPEG attendu).'));
      img.onload = () => {
        const k = Math.min(1, 600 / img.naturalWidth);
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * k));
        c.height = Math.max(1, Math.round(img.naturalHeight * k));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        ok(fichier.type === 'image/png' ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.9));
      };
      img.src = lecteur.result;
    };
    lecteur.readAsDataURL(fichier);
  });
}

/** Résumé pour la ligne des Réglages : « Perrin SA · 3 logo(s) » ou « aucune (appli neutre) ». */
export function resumeEntreprise(e = lireListesPartagees().entreprise) {
  const x = nettoyerEntreprise(e);
  return aUneEntreprise(x) ? `${x.nom || 'sans nom'} · ${x.logos.length} logo(s)` : 'aucune (appli neutre)';
}

/**
 * Ouvre la fenêtre. outils : { telecharger(blob, nom), message(texte) } ; quandEnregistre() : après un changement.
 */
export function ouvrirFenetreEntreprise({ telecharger, message = () => {} } = {}, quandEnregistre = () => {}) {
  let e = nettoyerEntreprise(lireListesPartagees().entreprise);
  let erreur = '';
  const fenetre = document.createElement('dialog');
  fenetre.className = 'fenetre-choix fenetre-entreprise';

  /** Relit les champs tapés (avant de redessiner). */
  function lire() {
    const v = (cle) => fenetre.querySelector(`[data-ent="${cle}"]`)?.value;
    e = {
      ...e,
      nom: v('nom') ?? e.nom,
      adresse: Object.fromEntries(CHAMPS_ADRESSE.map(([c]) => [c, v(`adresse-${c}`) ?? e.adresse[c]])),
      logoDefaut: fenetre.querySelector('[data-ent-defaut]:checked')?.value ?? e.logoDefaut,
      logos: e.logos.map((l, i) => ({ ...l, nom: fenetre.querySelector(`[data-ent-logo-nom="${i}"]`)?.value ?? l.nom })),
      couleurs: Object.fromEntries(CHAMPS_COULEURS.map(([c]) => [c, fenetre.querySelector(`[data-ent-couleur="${c}"]`)?.value ?? e.couleurs[c]])),
    };
  }

  function dessiner() {
    fenetre.innerHTML = `
      <div class="entete-fenetre-champs">
        <h2>Entreprise ${bulle('entreprise')}</h2>
        <button type="button" class="bouton-retour" data-action="fermer" title="Fermer" aria-label="Fermer">✕</button>
      </div>
      <label class="titre-choix">Nom<input type="text" data-ent="nom" maxlength="80" value="${echapper(e.nom)}" placeholder="aucune (appli neutre)"></label>
      <p class="titre-choix">Adresse</p>
      <div class="adresse-entreprise">
        ${CHAMPS_ADRESSE.map(([c, titre, type]) => `<label>${titre}<input type="${type}" data-ent="adresse-${c}" maxlength="120" value="${echapper(e.adresse[c])}" autocomplete="off"></label>`).join('')}
      </div>
      <p class="titre-choix">Logos ${bulle('entrepriseLogos')}</p>
      ${e.logos.map((l, i) => `<div class="ligne-logo-entreprise">
          <img src="${echapper(l.image)}" alt="${echapper(l.nom)}">
          <input type="text" data-ent-logo-nom="${i}" value="${echapper(l.nom)}" maxlength="60" aria-label="Nom du logo">
          <label class="choix-defaut"><input type="radio" name="logo-defaut" data-ent-defaut value="${echapper(l.id)}" ${l.id === e.logoDefaut ? 'checked' : ''}> par défaut</label>
          <button type="button" class="bouton-secondaire petit" data-action="retirer-logo" data-index="${i}" aria-label="Retirer ce logo" title="Retirer ce logo">✕</button>
        </div>`).join('') || '<p class="aide">Aucun logo.</p>'}
      <div class="ligne-outils"><label class="bouton-secondaire">＋ Ajouter un logo<input type="file" accept="image/png,image/jpeg" data-action-fichier="logo" hidden></label></div>
      <p class="titre-choix">Couleurs ${bulle('entrepriseCouleurs')}</p>
      <div class="couleurs-entreprise">
        ${CHAMPS_COULEURS.map(([c, titre]) => `<label><input type="color" data-ent-couleur="${c}" value="${echapper(e.couleurs[c])}"><span>${titre}</span></label>`).join('')}
        <button type="button" class="bouton-lien" data-action="couleurs-neutres">Couleurs neutres</button>
      </div>
      ${erreur ? `<p class="erreur">${echapper(erreur)}</p>` : ''}
      <div class="ligne-outils">
        <button type="button" class="bouton-secondaire" data-action="exporter">Exporter le fichier</button>
        <label class="bouton-secondaire">Importer un fichier<input type="file" accept=".json,application/json" data-action-fichier="importer" hidden></label>
        <button type="button" class="bouton-lien" data-action="retirer">Retirer l'entreprise</button>
      </div>
      <div class="boutons-choix"><button type="button" class="bouton" data-action="enregistrer"><strong>Enregistrer</strong><span>sur tous les appareils (Drive)</span></button></div>`;
  }

  /** Garde l'entreprise (et des listes) sur cet appareil et sur Drive. */
  function garder(entreprise, listes = {}) {
    ecrireListesPartagees({ ...lireListesPartagees(), ...listes, entreprise });
    quandEnregistre();
  }

  fenetre.addEventListener('click', (evenement) => {
    const bouton = evenement.target.closest('button[data-action]');
    if (!bouton) return;
    const action = bouton.dataset.action;
    if (action === 'fermer') {
      fenetre.close();
      return;
    }
    lire();
    erreur = '';
    if (action === 'retirer-logo') e.logos.splice(Number(bouton.dataset.index), 1);
    else if (action === 'couleurs-neutres') e.couleurs = { ...COULEURS_NEUTRES };
    else if (action === 'exporter') {
      const contenu = fichierEntreprise(e, lireListesPartagees());
      const blob = new Blob([JSON.stringify(contenu, null, 1)], { type: 'application/json' });
      telecharger?.(blob, `${nomFichierExport(e.nom || 'entreprise', 'entreprise')}.json`);
    } else if (action === 'retirer') {
      if (!confirm('Retirer l\'entreprise de tous les appareils ? L\'appli redevient neutre (sans logo, engins gris). Les listes partagées restent.')) return;
      garder(undefined);
      message('Entreprise retirée : appli neutre');
      fenetre.close();
      return;
    } else if (action === 'enregistrer') {
      garder(nettoyerEntreprise(e));
      message('Entreprise enregistrée');
      fenetre.close();
      return;
    }
    dessiner();
  });

  fenetre.addEventListener('change', async (evenement) => {
    const champ = evenement.target.closest('input[type="file"][data-action-fichier]');
    const fichier = champ?.files?.[0];
    if (!fichier) return;
    lire();
    erreur = '';
    try {
      if (champ.dataset.actionFichier === 'logo') {
        const image = await lireImage(fichier);
        const id = `logo-${Date.now()}`;
        e.logos = [...e.logos, { id, nom: fichier.name.replace(/\.\w+$/, '').slice(0, 60), image }];
        if (!e.logoDefaut) e.logoDefaut = id;
      } else {
        const { entreprise, listes } = lireFichierEntreprise(await fichier.text());
        const parties = LISTES_DU_FICHIER.filter((p) => listes[p] !== undefined).length;
        if (!confirm(`Importer « ${entreprise.nom || 'sans nom'} » ? L'entreprise${parties ? ` et ${parties} liste(s) partagée(s) (utilisateurs, dossiers…)` : ''} remplace(nt) celles de tous les appareils.`)) return;
        garder(entreprise, listes);
        message(`Entreprise « ${entreprise.nom || 'sans nom'} » importée`);
        fenetre.close();
        return;
      }
    } catch (err) {
      erreur = err.message;
    }
    dessiner();
  });
  fenetre.addEventListener('close', () => fenetre.remove());
  dessiner();
  document.body.append(fenetre);
  fenetre.showModal();
  return fenetre;
}
