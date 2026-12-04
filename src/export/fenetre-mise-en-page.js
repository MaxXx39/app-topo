// Fenêtre « Mise en page » commune des PDF (0.377.0, décision du 30.11 : une fenêtre commune, un réglage par projet).
// Mêmes réglages que Plans de chantier : cartouche sur mesure (informations, tailles, couleurs), logos, texte au-dessus,
// flèche du Nord, barre d'échelle, titre. Rangé dans projet.miseEnPage (part sur Drive avec le projet).
// Le papier, le sens et l'échelle restent choisis dans la fenêtre Exporter de chaque PDF.
import { echapper } from '../outils/echapper.js';
import { bulle } from '../aide/bulles.js';
import { CHAMPS_CARTOUCHE, COULEUR_TEXTE_CARTOUCHE, COULEURS_DEFAUT_CARTOUCHE, STYLES_NORD, STYLES_BARRE, STYLES_TITRE, ELEMENTS_TITRE } from '../topo/feuille-chantier.js';
import { reglagesMiseEnPage, champsDuCartouche, CHAMPS_ETIQUETTE, STYLES_ETIQUETTE } from '../topo/mise-en-page.js';
import { demanderChoix, demanderTexte } from '../outils/choix.js';
import { lireListesPartagees, ecrireListesPartagees } from '../reglages/listes-partagees.js';
import { gabaritsMiseEnPageDe, creerGabaritMiseEnPage, ajouterGabaritMiseEnPage, retirerGabaritMiseEnPage, appliquerGabaritMiseEnPage } from '../topo/gabarits-mise-en-page.js';
import { dessinerApercuCartouche, chargerLogos, chargerImage, logosEntreprise, estImageChoisie } from '../plans-chantier/feuille.js';

const gabaritsPartages = () => lireListesPartagees().gabaritsMiseEnPage ?? [];

/** Ouvre la fenêtre. projet() : le projet ouvert ; modifie() : à appeler après un changement ; message(texte, durée). */
export function ouvrirMiseEnPage({ projet, modifie, message = () => {}, lectureSeule = () => false }) {
  const fenetre = document.createElement('dialog');
  fenetre.className = 'fenetre-choix fenetre-mise-en-page';
  document.body.append(fenetre);
  const f = () => (projet().miseEnPage ??= {});
  const ouvertes = new Set(['cartouche']);

  function changer(fonction) {
    if (lectureSeule()) {
      message('Projet ouvert en lecture seule ici : rien n\'est modifié.', 4000);
      return dessiner();
    }
    fonction(f());
    modifie();
    dessiner();
  }

  function dessiner() {
    const r = reglagesMiseEnPage(projet());
    const champs = champsDuCartouche({ affaire: projet().affaire ?? '', lieu: projet().nom ?? '', echelle: 500 }, r, 'A3 paysage');
    const perso = r.cartouchePerso?.champs ?? {};
    const section = (cle, titre, contenu) => `<details class="categorie-metre" data-section="${cle}" ${ouvertes.has(cle) ? 'open' : ''}><summary>${titre}</summary><div class="corps-categorie-metre">${contenu}</div></details>`;
    const caseC = (attr, coche, texte) => `<label class="case"><input type="checkbox" data-mp="${attr}" ${coche ? 'checked' : ''}> ${texte}</label>`;
    const liste = (attr, options, valeur) => `<select data-mp="${attr}">${options.map(([c, t]) => `<option value="${c}" ${c === valeur ? 'selected' : ''}>${echapper(t)}</option>`).join('')}</select>`;
    const champ = (titre, html) => `<label class="champ-calage"><span>${titre}</span>${html}</label>`;
    const nombre = (attr, v, mini, maxi, pas = 1) => `<input type="number" data-mp="${attr}" value="${v}" min="${mini}" max="${maxi}" step="${pas}">`;
    const couleur = (attr, v) => `<input type="color" data-mp="${attr}" value="${echapper(v)}">`;
    fenetre.innerHTML = `<h2>Mise en page des PDF ${bulle('miseEnPage')}</h2>
      <p class="aide-calage">Pour tous les PDF de ce projet.</p>
      <canvas class="apercu-cartouche-mp" data-zone="apercu"></canvas>
      ${section('gabarits', 'Gabarits', `<p class="aide-calage">Un gabarit = toute cette mise en page sous un nom, à remettre en un clic.</p>
        <div class="ligne-mp"><select data-gabarit-mp aria-label="Gabarit"><option value="">— choisir —</option>
          ${gabaritsMiseEnPageDe(projet()).length ? `<optgroup label="Ce projet">${gabaritsMiseEnPageDe(projet()).map((g) => `<option value="p:${echapper(g.id)}">${echapper(g.nom)}</option>`).join('')}</optgroup>` : ''}
          ${gabaritsPartages().length ? `<optgroup label="Tous les projets (Drive)">${gabaritsPartages().map((g) => `<option value="d:${echapper(g.id)}">${echapper(g.nom)}</option>`).join('')}</optgroup>` : ''}</select>
          <button type="button" class="bouton-secondaire" data-action-mp="gabarit-utiliser">Utiliser</button>
          <button type="button" class="bouton-lien" data-action-mp="gabarit-supprimer">Supprimer</button></div>
        <button type="button" class="bouton-secondaire" data-action-mp="gabarit-enregistrer">＋ Enregistrer cette mise en page comme gabarit</button>`)}
      ${section('cartouche', 'Cartouche', `${caseC('cartoucheActif', r.cartoucheActif, 'Cartouche sur la feuille')}
        ${caseC('cartoucheA4', r.cartoucheA4, 'Taille A4 sur les grandes feuilles')}
        ${champ('Affaire - désignation (vide = celle du projet)', `<input type="text" data-mp="chantier" value="${echapper(r.chantier)}" maxlength="120">`)}
        ${champ('Titre du plan (vide = celui de l\'export)', `<input type="text" data-mp="titre" value="${echapper(r.titre)}" maxlength="120">`)}
        <div class="ligne-mp">${champ('Indice', `<input type="text" data-mp="indice" value="${echapper(r.indice)}" maxlength="8">`)}${champ('Dessiné par', `<input type="text" data-mp="auteur" value="${echapper(r.auteur)}" maxlength="60">`)}</div>
        <table class="mesures-metre"><thead><tr><th>Information</th><th>Voir</th><th>Taille (pt)</th><th>Couleur</th></tr></thead><tbody>
        ${CHAMPS_CARTOUCHE.map(([c, nom, taille]) => `<tr><td>${echapper(nom)}</td>
          <td><input type="checkbox" data-mp-champ="${c}" data-quoi="visible" ${perso[c]?.visible !== false ? 'checked' : ''} aria-label="Voir ${echapper(nom)}"></td>
          <td><input type="number" data-mp-champ="${c}" data-quoi="taille" value="${perso[c]?.taille ?? taille}" min="4" max="16" step="0.5" aria-label="Taille de ${echapper(nom)}"></td>
          <td><input type="color" data-mp-champ="${c}" data-quoi="couleur" value="${echapper(perso[c]?.couleur ?? COULEURS_DEFAUT_CARTOUCHE[c] ?? COULEUR_TEXTE_CARTOUCHE)}" aria-label="Couleur de ${echapper(nom)}"></td></tr>`).join('')}</tbody></table>`)}
      ${section('logos', `Logos (${r.logos.length})`, `${(Object.keys(logosEntreprise()).length ? [['defaut', 'Logo par défaut de l\'entreprise'], ...Object.entries(logosEntreprise())] : []).map(([l, nom]) => caseC(`logo:${l}`, r.logos.includes(l), nom)).join('') || '<p class="aide-calage">Aucun logo dans le fichier entreprise.</p>'}
        ${r.logos.filter(estImageChoisie).map((l, i) => `<div class="ligne-mp"><img class="logo-mp" src="${echapper(l)}" alt="Logo choisi ${i + 1}"><button type="button" class="bouton-lien" data-action-mp="retirer-logo" data-i="${i}">Retirer</button></div>`).join('')}
        <button type="button" class="bouton-secondaire" data-action-mp="ajouter-logo">＋ Autre image…</button>`)}
      ${section('texte', 'Texte au-dessus du cartouche', `<textarea data-mp="texteCartouche.texte" rows="3" maxlength="300">${echapper(r.texteCartouche.texte)}</textarea>
        <div class="ligne-mp">${champ('Taille (pt)', nombre('texteCartouche.taille', r.texteCartouche.taille, 4, 20, 0.5))}${champ('Couleur', couleur('texteCartouche.couleur', r.texteCartouche.couleur))}</div>
        ${caseC('texteCartouche.fond', r.texteCartouche.fond, 'Fond blanc')}`)}
      ${section('nord', 'Flèche du Nord', `${caseC('nord', r.nord, 'Flèche du Nord')}
        <div class="ligne-mp">${champ('Style', liste('nordStyle', STYLES_NORD, r.nordStyle))}${champ('Taille (%)', nombre('nordTaille', r.nordTaille, 50, 250, 10))}${champ('Couleur', couleur('nordCouleur', r.nordCouleur))}</div>`)}
      ${section('barre', 'Barre d\'échelle', `${caseC('barre', r.barre, 'Barre d\'échelle')}
        <div class="ligne-mp">${champ('Style', liste('barreStyle', STYLES_BARRE, r.barreStyle))}${champ('Taille (%)', nombre('barreTaille', r.barreTaille, 50, 250, 10))}${champ('Couleur', couleur('barreCouleur', r.barreCouleur))}</div>
        <div class="ligne-mp">${champ('Longueur (m, 0 = auto)', nombre('barreLongueur', r.barreLongueur, 0, 5000, 1))}${caseC('barreFond', r.barreFond, 'Fond blanc')}</div>`)}
      ${section('titre', 'Titre de la feuille', `${caseC('titrePage.actif', r.titrePage.actif, 'Bandeau de titre en haut du plan')}
        <div class="ligne-mp">${champ('Style', liste('titrePage.style', STYLES_TITRE, r.titrePage.style))}${champ('Taille (pt)', nombre('titrePage.taille', r.titrePage.taille, 8, 40, 1))}</div>
        <div class="ligne-mp">${champ('Texte', couleur('titrePage.couleur', r.titrePage.couleur))}${champ('Fond / trait', couleur('titrePage.couleurFond', r.titrePage.couleurFond))}</div>
        ${champ('Texte libre', `<input type="text" data-mp="titrePage.texteLibre" value="${echapper(r.titrePage.texteLibre)}" maxlength="120">`)}
        <div class="ligne-mp ligne-cases-mp">${ELEMENTS_TITRE.filter(([c]) => c !== 'phase').map(([c, t]) => caseC(`titreElement:${c}`, r.titrePage.elements.includes(c), t)).join('')}</div>`)}
      ${section('etiquettes', 'Étiquettes des points', `${caseC('etiquettes.actif', r.etiquettes.actif, 'Étiquettes réglées ici (sinon : nom et altitude selon l\'export)')}
        <div class="ligne-mp ligne-cases-mp">${CHAMPS_ETIQUETTE.map(([c, t]) => caseC(`etiquetteChamp:${c}`, r.etiquettes.champs.includes(c), t)).join('')}</div>
        <div class="ligne-mp">${champ('Style', liste('etiquettes.style', STYLES_ETIQUETTE, r.etiquettes.style))}${champ('Taille (pt)', nombre('etiquettes.taille', r.etiquettes.taille, 4, 12, 0.5))}</div>
        <p class="aide-calage">Texte libre d'un point : dans sa fiche, « ✎ Modifier ».</p>`)}
      <div class="boutons-choix"><button type="button" class="bouton" data-action-mp="fermer">Fermer</button>
        <button type="button" class="bouton-lien" data-action-mp="defaut">Remettre les réglages de départ</button></div>`;
    const toile = fenetre.querySelector('[data-zone="apercu"]');
    chargerLogos(r).then((logos) => {
      if (!toile.isConnected) return;
      dessinerApercuCartouche(toile, { r, champs, logos, dim: { l: 135, h: 36, k: 1 } });
    });
  }

  const ecrire = (obj, chemin, valeur) => {
    const [a, b] = chemin.split('.');
    if (b) obj[a] = { ...(obj[a] ?? {}), [b]: valeur };
    else obj[a] = valeur;
  };

  fenetre.addEventListener('toggle', (ev) => {
    const cle = ev.target.dataset?.section;
    if (cle) (ev.target.open ? ouvertes.add(cle) : ouvertes.delete(cle));
  }, true);

  fenetre.addEventListener('change', (ev) => {
    const c = ev.target;
    if (c.dataset.mpChamp) {
      return changer((x) => {
        const r = reglagesMiseEnPage(projet());
        const champs = { ...(r.cartouchePerso?.champs ?? {}) };
        const cle = c.dataset.mpChamp;
        const v = c.dataset.quoi === 'visible' ? c.checked : c.dataset.quoi === 'taille' ? Number(c.value) : c.value;
        champs[cle] = { ...(champs[cle] ?? {}), [c.dataset.quoi]: v };
        x.cartouchePerso = { champs };
      });
    }
    const cle = c.dataset.mp;
    if (!cle) return;
    if (cle.startsWith('logo:')) {
      const l = cle.slice(5);
      return changer((x) => {
        const logos = reglagesMiseEnPage(projet()).logos.filter((y) => y !== l);
        x.logos = (c.checked ? [l, ...logos] : logos).slice(0, 4);
      });
    }
    if (cle.startsWith('etiquetteChamp:')) {
      const e = cle.slice(15);
      return changer((x) => {
        const champs = new Set(reglagesMiseEnPage(projet()).etiquettes.champs);
        if (c.checked) champs.add(e);
        else champs.delete(e);
        x.etiquettes = { ...(x.etiquettes ?? {}), champs: CHAMPS_ETIQUETTE.map(([k]) => k).filter((k) => champs.has(k)) };
      });
    }
    if (cle.startsWith('titreElement:')) {
      const e = cle.slice(13);
      return changer((x) => {
        const els = new Set(reglagesMiseEnPage(projet()).titrePage.elements);
        if (c.checked) els.add(e);
        else els.delete(e);
        x.titrePage = { ...(x.titrePage ?? {}), elements: ELEMENTS_TITRE.map(([k]) => k).filter((k) => els.has(k)) };
      });
    }
    const valeur = c.type === 'checkbox' ? c.checked : c.type === 'number' ? Number(c.value) : c.value;
    changer((x) => ecrire(x, cle, valeur));
  });

  fenetre.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-action-mp]');
    if (!b) return;
    const a = b.dataset.actionMp;
    if (a === 'fermer') return fenetre.close();
    if (a === 'defaut') {
      if (b.dataset.confirmer !== 'oui') {
        b.dataset.confirmer = 'oui';
        b.textContent = 'Tout remettre ? Toucher encore';
        return;
      }
      return changer(() => { projet().miseEnPage = {}; });
    }
    if (a.startsWith('gabarit-')) {
      const choisi = fenetre.querySelector('[data-gabarit-mp]')?.value ?? '';
      const partage = choisi.startsWith('d:');
      const id = choisi.slice(2);
      if (a === 'gabarit-enregistrer') {
        const ou = await demanderChoix({ titre: 'Gabarit pour…', boutons: [
          { cle: 'projet', texte: 'Ce projet seulement', principal: true },
          { cle: 'tous', texte: 'Tous les projets', detail: 'envoyé sur Drive ; les logos « image » ajoutés à la main ne suivent pas' },
          { cle: 'non', texte: 'Annuler' }] });
        if (!ou || ou === 'non') return;
        const nom = await demanderTexte({ titre: 'Nom du gabarit', valeur: 'Gabarit' });
        if (!nom) return;
        if (ou === 'tous') {
          const g = creerGabaritMiseEnPage(projet().miseEnPage ?? {}, nom, { sansImages: true });
          ecrireListesPartagees({ ...lireListesPartagees(), gabaritsMiseEnPage: ajouterGabaritMiseEnPage(gabaritsPartages(), g) });
          message(`Gabarit « ${g.nom} » enregistré pour tous les projets (envoyé sur Drive).`, 4000, { ok: true });
        } else {
          if (lectureSeule()) return message('Projet ouvert en lecture seule ici : rien n\'est modifié.', 4000);
          const g = creerGabaritMiseEnPage(projet().miseEnPage ?? {}, nom);
          projet().gabaritsMiseEnPage = ajouterGabaritMiseEnPage(gabaritsMiseEnPageDe(projet()), g);
          modifie();
          message(`Gabarit « ${g.nom} » enregistré pour ce projet.`, 3500, { ok: true });
        }
        return dessiner();
      }
      if (!choisi) return message('Choisissez d\'abord un gabarit dans la liste.', 3000);
      if (a === 'gabarit-utiliser') {
        const g = (partage ? gabaritsPartages() : gabaritsMiseEnPageDe(projet())).find((x) => x.id === id);
        if (!g) return;
        return changer(() => { appliquerGabaritMiseEnPage(projet(), g); message(`Mise en page « ${g.nom} » appliquée.`, 3000, { ok: true }); });
      }
      if (a === 'gabarit-supprimer') {
        const r = await demanderChoix({ titre: 'Supprimer ce gabarit ?', texte: partage ? 'Il disparaît pour tous les projets et tous vos appareils.' : 'Il disparaît de ce projet.', boutons: [{ cle: 'non', texte: 'Garder', principal: true }, { cle: 'oui', texte: 'Supprimer' }] });
        if (r !== 'oui') return;
        if (partage) ecrireListesPartagees({ ...lireListesPartagees(), gabaritsMiseEnPage: retirerGabaritMiseEnPage(gabaritsPartages(), id) });
        else if (!lectureSeule()) { projet().gabaritsMiseEnPage = retirerGabaritMiseEnPage(gabaritsMiseEnPageDe(projet()), id); modifie(); }
        return dessiner();
      }
    }
    if (a === 'retirer-logo') {
      const autres = reglagesMiseEnPage(projet()).logos.filter(estImageChoisie);
      const enlever = autres[Number(b.dataset.i)];
      return changer((x) => { x.logos = reglagesMiseEnPage(projet()).logos.filter((l) => l !== enlever); });
    }
    if (a === 'ajouter-logo') {
      const entree = document.createElement('input');
      entree.type = 'file';
      entree.accept = 'image/png,image/jpeg';
      const fichier = await new Promise((ok) => {
        entree.addEventListener('change', () => ok(entree.files?.[0] ?? null));
        entree.click();
      });
      if (!fichier) return;
      const image = await chargerImage(URL.createObjectURL(fichier));
      if (!image) return message(`« ${fichier.name} » n'est pas une image lisible.`, 5000);
      const k = Math.min(1, 600 / Math.max(image.width, image.height));
      const toile = document.createElement('canvas');
      toile.width = Math.round(image.width * k);
      toile.height = Math.round(image.height * k);
      toile.getContext('2d').drawImage(image, 0, 0, toile.width, toile.height);
      const adresse = toile.toDataURL(fichier.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.9);
      changer((x) => { x.logos = [...reglagesMiseEnPage(projet()).logos, adresse].slice(0, 4); });
    }
  });
  fenetre.addEventListener('close', () => fenetre.remove());
  dessiner();
  fenetre.showModal();
  return fenetre;
}
