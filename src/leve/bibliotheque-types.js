// 0.512.0 (n° 183, demande du 10.12) : bibliothèque des types du levé sur une seule page, au style de la « Fiche des types »
// que l'utilisateur a remplie (outils-dev/fiche-types/page.mjs) : une carte par catégorie ; dedans, ses listes (choix séparés
// par des virgules, couleurs des natures), puis ses types en petites fiches (abréviation, nom, point ou ligne, logo, couleur,
// listes à cocher, « Levé sur »). Chaque changement est enregistré tout de suite (bibliothèque commune, envoyée par Drive).
// Ouverte par la roue ⚙ d'une catégorie de la fenêtre « Type du point » (Expert) ; elle remplace les fenêtres de catégorie.
// Différences avec la fiche (validées le 10.12) : les 6 catégories sont fixes ; les listes de Topo gardent leur sorte (seules
// leurs valeurs changent) ; les listes ajoutées restent libres.
import { echapper } from '../outils/echapper.js';
import { demanderTexte, demanderChoix } from '../outils/choix.js';
import { FORMES, symboleDeForme } from '../plan/formes.js';
import { CATEGORIES_CHANTIER, categorieDuLibelle, couleurDuType, couleurDeNature, listesDeCategorie, listesDuType, titreDeListe, estListePerso, cleListePerso, refusTitreListe, NOMS_MODES_LEVE, TYPES_LEVE_CHOIX } from '../topo/chantier.js';
import { lireLibellesChantier, libellesAChoisir, lireNaturesChantier, enregistrerNaturesChantier, lireListesChantier, enregistrerListesChantier, retirerListePerso } from './libelles-chantier.js';

/** Sorte de chaque liste de Topo (fixe) : 'choix' (valeurs à choisir) ou 'tape' (valeur tapée sur le terrain). */
const SORTES = { nature: 'Choix', forme: 'Choix', leveSur: 'Choix', diametre: 'Choix', materiau: 'Choix', nombre: 'Choix', typeLeve: 'Choix', arrivees: 'Choix', profondeur: 'Nombre', gaine: 'Texte', largeur: 'Texte', remarque: 'Texte' };
/** Listes de Topo dont les choix sont fixes (les calculs en dépendent). */
const CHOIX_FIXES = { forme: ['Rond', 'Carré'], leveSur: Object.values(NOMS_MODES_LEVE), typeLeve: TYPES_LEVE_CHOIX.map(([, t]) => t), arrivees: ['Arrivée', 'Sortie'] };
/** Listes de Topo dont on change les valeurs (clé dans lireListesChantier). */
const LISTES_A_VALEURS = ['diametre', 'materiau', 'nombre'];

/** Les valeurs tapées « a, b, c » → liste propre (sans vide ni doublon). */
export function valeursTapees(texte) {
  return [...new Set(String(texte ?? '').split(',').map((v) => v.trim()).filter(Boolean))];
}

/**
 * Ouvre la page. actions : { ajouterType(saisie, pourTous), modifierType(abreviation, saisie), retirerType(abreviation),
 * apres() (redessiner Lever) } ; les trois premières renvoient { erreur } si refusé. cle : catégorie montrée en premier.
 */
export function ouvrirBibliothequeTypes(actions, cle = null) {
  const page = document.createElement('dialog');
  page.className = 'fenetre-choix fenetre-type-leve bibliotheque-types';
  let message = '';

  const typesDe = (c) => libellesAChoisir(lireLibellesChantier()).filter((l) => categorieDuLibelle(l) === c);

  /** Une ligne de liste : nom, sorte, valeurs, ✕ (listes ajoutées seulement). */
  function htmlListe(c, l, natures, listes) {
    const sorteNature = c === 'reseau' ? 'reseau' : 'bordure';
    const perso = estListePerso(l) ? listes.perso.find((p) => p.titre === titreDeListe(l)) : null;
    const nom = perso
      ? `<input type="text" value="${echapper(perso.titre)}" data-renommer-liste="${echapper(perso.titre)}" aria-label="Nom de la liste">`
      : `<span class="nom-liste-bib">${echapper(titreDeListe(l))}</span>`;
    const sorte = perso ? 'Choix' : SORTES[l] ?? 'Texte';
    let valeurs;
    if (l === 'nature') valeurs = natures[sorteNature].join(', ');
    else if (perso) valeurs = perso.valeurs.join(', ');
    else if (LISTES_A_VALEURS.includes(l)) valeurs = listes[l].join(', ');
    else if (CHOIX_FIXES[l]) valeurs = CHOIX_FIXES[l].join(', ');
    else valeurs = null;
    const modifiable = l === 'nature' || perso || LISTES_A_VALEURS.includes(l);
    const champValeurs = valeurs === null
      ? '<input type="text" disabled placeholder="Valeur tapée sur le terrain" aria-label="Valeur tapée sur le terrain">'
      : `<input type="text" value="${echapper(valeurs)}" ${modifiable ? `data-valeurs-liste="${echapper(l)}" data-categorie="${c}"` : 'disabled'} aria-label="Choix de ${echapper(titreDeListe(l))}">`;
    const couleurs = l === 'nature'
      ? `<div class="couleurs-liste-bib"><span>« Nature » donne la couleur du point :</span>${natures[sorteNature].map((n) => `<label><input type="color" value="${couleurDeNature(n, natures.couleurs)}" data-couleur-nature="${echapper(n)}" aria-label="Couleur de ${echapper(n)}">${echapper(n)}</label>`).join('')}</div>`
      : '';
    return `<div class="liste-bib">${nom}<span class="sorte-bib">${sorte}${modifiable || valeurs === null ? '' : ' (fixe)'}</span>${champValeurs}${perso ? `<button type="button" class="croix-bib" data-retirer-liste="${echapper(perso.titre)}" aria-label="Retirer la liste ${echapper(perso.titre)}">✕</button>` : '<span></span>'}</div>${couleurs}`;
  }

  /** La petite fiche d'un type. */
  function htmlType(c, t, lesListes) {
    const demandees = listesDuType(t);
    const selonNature = demandees.includes('nature');
    const fige = t.libre ? 'disabled' : '';
    const a = echapper(t.abreviation);
    const couleur = selonNature
      ? '<span class="champ-bib etroit"><span>Couleur</span><span class="selon-bib">selon Nature</span></span>'
      : `<label class="champ-bib etroit">Couleur<input type="color" value="${couleurDuType(t)}" data-champ-type="couleur" ${fige}></label>`;
    return `<div class="type-bib" data-type-bib="${a}" style="--c: ${selonNature ? '#d1d5db' : couleurDuType(t)}">
      <div class="rang-bib"><input type="text" class="abr-bib" value="${a}" readonly aria-label="Abréviation (fixe)"><input type="text" value="${echapper(t.nom)}" data-champ-type="nom" aria-label="Nom du type" ${fige}>${t.libre ? '' : `<button type="button" class="croix-bib" data-retirer-type="${a}" aria-label="Retirer le type ${echapper(t.nom)}">✕</button>`}</div>
      ${t.duProjet ? '<span class="pastille-bib">ce projet</span>' : ''}
      <div class="rang-bib">
        <label class="champ-bib">Point ou ligne<select data-champ-type="ligne" ${fige}><option value="point" ${t.ligne ? '' : 'selected'}>Point</option><option value="ligne" ${t.ligne ? 'selected' : ''}>Ligne</option></select></label>
        <label class="champ-bib">Logo sur le plan<span class="logo-bib"><i class="symbole-libelle" style="color: ${couleurDuType(t)}">${symboleDeForme(t.forme)}</i><select data-champ-type="forme" ${fige}>${FORMES.map(([v, , n]) => `<option value="${v}" ${(t.forme ?? '') === v ? 'selected' : ''}>${echapper(n)}</option>`).join('')}</select></span></label>
        ${couleur}
      </div>
      ${t.libre ? '<p class="note-bib">« Libre » : seulement une remarque et des photos (ne se modifie pas).</p>' : `<div class="cases-bib" role="group" aria-label="Listes demandées">${lesListes.map((l) => `<label><input type="checkbox" data-case-type="${echapper(l)}" ${demandees.includes(l) ? 'checked' : ''}>${echapper(titreDeListe(l))}</label>`).join('')}</div>
      ${demandees.includes('leveSur') ? `<div class="cases-bib modes-bib" role="group" aria-label="Levé sur"><span>Levé sur :</span>${Object.entries(NOMS_MODES_LEVE).map(([m, n]) => `<label><input type="checkbox" data-mode-type="${m}" ${(t.modes ?? []).includes(m) ? 'checked' : ''}>${echapper(n)}</label>`).join('')}</div>` : ''}`}
    </div>`;
  }

  function dessiner() {
    const natures = lireNaturesChantier();
    const listes = lireListesChantier();
    const corps = CATEGORIES_CHANTIER.map(([c, nom]) => {
      const lesListes = listesDeCategorie(c, listes.perso);
      return `<section class="categorie-bib" data-categorie-bib="${c}">
        <h3>${echapper(nom)}</h3>
        <h4>Listes de la catégorie</h4>
        ${lesListes.map((l) => htmlListe(c, l, natures, listes)).join('')}
        <button type="button" class="plus-bib" data-plus-liste="${c}">＋ Liste</button>
        <h4>Types</h4>
        <div class="types-bib">${typesDe(c).map((t) => htmlType(c, t, lesListes)).join('')}</div>
        <button type="button" class="plus-bib" data-plus-type="${c}">＋ Type dans ${echapper(nom)}</button>
      </section>`;
    }).join('');
    const haut = page.querySelector('.corps-bib')?.scrollTop ?? 0;
    // Le champ qui avait la main la retrouve après le nouveau dessin (Tab, clavier de Topo).
    const actif = page.contains(document.activeElement) ? document.activeElement : null;
    const attribut = actif && [...actif.attributes].find((a) => a.name.startsWith('data-'));
    const fiche = actif?.closest('[data-type-bib], [data-categorie-bib]');
    const cherche = attribut && fiche ? `[${fiche.dataset.typeBib ? `data-type-bib="${CSS.escape(fiche.dataset.typeBib)}"` : `data-categorie-bib="${fiche.dataset.categorieBib}"`}] [${attribut.name}="${CSS.escape(attribut.value)}"]` : null;
    page.innerHTML = `<div class="titre-type-leve"><h2>Bibliothèque des types</h2><button type="button" class="fermer-type-leve" data-fermer aria-label="Fermer">✕</button></div>
      <p class="message-bib" role="status">${echapper(message)}</p>
      <div class="corps-bib">${corps}</div>`;
    page.querySelector('.corps-bib').scrollTop = haut;
    if (cherche) page.querySelector(cherche)?.focus({ preventScroll: true });
  }

  const dire = (texte) => {
    message = texte;
    const zone = page.querySelector('.message-bib');
    if (zone) zone.textContent = texte;
  };
  const fini = (texte = '') => {
    actions.apres?.();
    message = texte;
    dessiner();
  };

  /** Relit la fiche d'un type et l'enregistre (modifierType). */
  function enregistrerType(fiche) {
    const abr = fiche.dataset.typeBib;
    const champ = (n) => fiche.querySelector(`[data-champ-type="${n}"]`);
    const type = libellesAChoisir(lireLibellesChantier()).find((t) => t.abreviation === abr);
    const saisie = {
      nom: champ('nom').value,
      ligne: champ('ligne').value === 'ligne',
      forme: champ('forme').value,
      couleur: champ('couleur')?.value ?? type?.couleur,
      cases: [...fiche.querySelectorAll('[data-case-type]:checked')].map((c) => c.dataset.caseType),
      // « Levé sur » coché pour la première fois : tous les choix au départ (on décoche ensuite).
      modes: fiche.querySelector('[data-mode-type]') ? [...fiche.querySelectorAll('[data-mode-type]:checked')].map((c) => c.dataset.modeType) : Object.keys(NOMS_MODES_LEVE),
      perso: lireListesChantier().perso,
    };
    const r = actions.modifierType(abr, saisie) ?? {};
    fini(r.erreur ? `Type ${abr} non modifié : ${r.erreur}.` : `✓ ${abr} enregistré`);
  }

  /** Enregistre les valeurs tapées d'une liste. */
  function enregistrerValeurs(cleListe, categorie, texte) {
    const valeurs = valeursTapees(texte);
    if (cleListe === 'nature') {
      if (!valeurs.length) return fini('Il faut garder au moins une nature.');
      const natures = lireNaturesChantier();
      natures[categorie === 'reseau' ? 'reseau' : 'bordure'] = valeurs;
      enregistrerNaturesChantier(natures);
      return fini('✓ Natures enregistrées');
    }
    const listes = lireListesChantier();
    if (estListePerso(cleListe)) {
      listes.perso.find((p) => p.titre === titreDeListe(cleListe)).valeurs = valeurs;
    } else {
      if (!valeurs.length) return fini('Il faut garder au moins une valeur.');
      if (cleListe === 'diametre' || cleListe === 'nombre') {
        const nombres = valeurs.map((v) => Number(v.replace(',', '.')));
        const faux = valeurs.filter((v, i) => !(cleListe === 'diametre' ? nombres[i] > 0 : Number.isInteger(nombres[i]) && nombres[i] >= 1));
        if (faux.length) return fini(`${cleListe === 'diametre' ? 'Ø' : 'Nombre'} illisible : ${faux.join(', ')} (${cleListe === 'diametre' ? 'en millimètres, exemple : 315' : 'un nombre entier, exemple : 8'}).`);
        listes[cleListe] = nombres;
      } else listes[cleListe] = valeurs;
    }
    enregistrerListesChantier(listes);
    return fini('✓ Liste enregistrée');
  }

  /** Renomme une liste ajoutée (les types qui la demandent suivent). */
  function renommerListe(ancien, nouveau) {
    const titre = String(nouveau ?? '').trim();
    if (titre === ancien) return undefined;
    const listes = lireListesChantier();
    const refus = refusTitreListe(titre, listes.perso.filter((p) => p.titre !== ancien));
    if (refus) return fini(`Liste non renommée : ${refus}.`);
    listes.perso.find((p) => p.titre === ancien).titre = titre;
    const libelles = lireLibellesChantier().map((l) => ({ ...l, champs: (l.champs ?? []).map((ch) => (ch === cleListePerso(ancien) ? cleListePerso(titre) : ch)) }));
    enregistrerListesChantier(listes, libelles);
    return fini('✓ Liste renommée');
  }

  page.addEventListener('change', (evenement) => {
    const cible = evenement.target;
    if (cible.dataset.couleurNature) {
      const natures = lireNaturesChantier();
      natures.couleurs = { ...natures.couleurs, [cible.dataset.couleurNature]: cible.value };
      enregistrerNaturesChantier(natures);
      return fini('✓ Couleur enregistrée');
    }
    if (cible.dataset.valeursListe) return enregistrerValeurs(cible.dataset.valeursListe, cible.dataset.categorie, cible.value);
    if (cible.dataset.renommerListe) return renommerListe(cible.dataset.renommerListe, cible.value);
    const fiche = cible.closest('[data-type-bib]');
    if (fiche && (cible.dataset.champType || cible.dataset.caseType || cible.dataset.modeType)) return enregistrerType(fiche);
    return undefined;
  });

  page.addEventListener('click', async (evenement) => {
    if (evenement.target === page || evenement.target.closest('[data-fermer]')) return page.close();
    const bouton = evenement.target.closest('button');
    if (!bouton) return undefined;
    if (bouton.dataset.plusType) {
      const c = bouton.dataset.plusType;
      const nom = String((await demanderTexte({ titre: `Nom du nouveau type (${CATEGORIES_CHANTIER.find(([k]) => k === c)?.[1] ?? ''})`, valeur: '' })) ?? '').trim();
      if (!nom) return undefined;
      const r = actions.ajouterType({ nom, categorie: c, ligne: false, cases: ['remarque'], perso: lireListesChantier().perso }, true) ?? {};
      fini(r.erreur ? `Type non ajouté : ${r.erreur}.` : `✓ Type « ${nom} » ajouté : choisis ce qu'il demande`);
      return page.querySelector(`[data-categorie-bib="${c}"] .type-bib:last-child`)?.scrollIntoView({ block: 'center' });
    }
    if (bouton.dataset.retirerType) {
      const abr = bouton.dataset.retirerType;
      const type = libellesAChoisir(lireLibellesChantier()).find((t) => t.abreviation === abr);
      const choix = await demanderChoix({ titre: `Retirer le type « ${type?.nom ?? abr} » ?`, texte: 'Il ne sera plus proposé. Les points déjà levés gardent leur type.', boutons: [{ cle: 'non', texte: 'Garder le type', principal: true }, { cle: 'oui', texte: 'Retirer le type' }] });
      if (choix !== 'oui') return undefined;
      const r = actions.retirerType(abr) ?? {};
      return fini(r.erreur ? `Type non retiré : ${r.erreur}.` : `✓ Type ${abr} retiré`);
    }
    if (bouton.dataset.plusListe) {
      const c = bouton.dataset.plusListe;
      const titre = String((await demanderTexte({ titre: `Nom de la nouvelle liste (${CATEGORIES_CHANTIER.find(([k]) => k === c)?.[1] ?? ''})`, valeur: '' })) ?? '').trim();
      if (!titre) return undefined;
      const listes = lireListesChantier();
      const refus = refusTitreListe(titre, listes.perso);
      if (refus) return dire(`Liste refusée : ${refus}.`);
      listes.perso.push({ titre, categorie: c, valeurs: [] });
      enregistrerListesChantier(listes);
      return fini(`✓ Liste « ${titre} » ajoutée : écris ses choix, séparés par des virgules`);
    }
    if (bouton.dataset.retirerListe) {
      const titre = bouton.dataset.retirerListe;
      const choix = await demanderChoix({ titre: `Supprimer la liste « ${titre} » ?`, texte: 'Les types ne la demanderont plus. Les points déjà levés gardent leur valeur.', boutons: [{ cle: 'non', texte: 'Garder la liste', principal: true }, { cle: 'oui', texte: 'Supprimer la liste' }] });
      if (choix !== 'oui') return undefined;
      retirerListePerso(titre);
      return fini(`✓ Liste « ${titre} » supprimée`);
    }
    return undefined;
  });
  page.addEventListener('close', () => page.remove());
  dessiner();
  document.body.append(page);
  page.showModal();
  if (cle) page.querySelector(`[data-categorie-bib="${cle}"]`)?.scrollIntoView({ block: 'start' });
}
