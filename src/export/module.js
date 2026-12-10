// Page « Exporter » du projet (0.403.0, demande n° 39 du 02.12, maquette validée : décisions d20 et d22 de l'Atelier).
// 1) Format : tuiles PDF, DXF, CSV / TXT (LandXML, Paquet, Projet en Expert) ;
// 2) Quoi ? : liste par catégories à cocher ; ce qui n'existe pas dans le format est grisé avec la raison ; tout ce qui
//    est coché va dans UN SEUL fichier (fabrication.js) ;
// 3) Réglages du format (ecran.js), puis « Exporter » : la petite fenêtre Enregistrer / mail / envoyer (fenetre-export.js).
// Le format et les cases touchées sont retenus par projet (categories-export.js). Paquet et Projet gardent leur panneau.
// 0.404.0 (étape 2) : la même page s'ouvre aussi en fenêtre depuis les applis (fenetre-exporter.js), déjà réglée sur ce
// qu'on regarde (format et cases données, rien n'est retenu), avec les éléments propres à l'appli (« extras »).
import { echapper } from '../outils/echapper.js';
import { bulle } from '../aide/bulles.js';
import { aAcces } from '../reglages/reglages.js';
import { FORMATS_EXPORT, FORMATS_AVEC_LISTE, CATEGORIES_EXPORT, etatExport, selectionPossible, contenuDuNom, lireChoixExport, retenirChoixExport, titreFormat } from './categories-export.js';
import { htmlReglagesFormats, resumerReglages, remettreReglages, retenirReglages, telecharger } from './ecran.js';
import { brancherFeuillePrevue } from './mise-en-page.js';
import { lireCartouche } from './cartouche.js';
import { zonePremiereFeuille } from './zone-plan.js';
import { fabriquerExport } from './fabrication.js';

/**
 * Crée la page dans "conteneur". actions :
 * - elements() : { fond, listes, volumes, dessins, controles, implantations, coupes } → [{ id, nom, detail, defaut, formats?, niveau?, plan? }] ;
 * - idProjet() ; sources : voir fabrication.js ;
 * - exporterPaquet(options, dire), exporterProjet().
 * reglage (fenêtre ouverte depuis une appli, 0.404.0) : { format, ids (cochés, le reste décoché), extras ({ cle de
 *   catégorie: [éléments avec fabriquer, voir fabrication.js] }), boutonsEnPlus ([{ titre, detail, faire }] : autres
 *   actions de l'appli, à côté d'Exporter) } ou null.
 * Renvoie { afficher(projet), rafraichir() }.
 */
export function creerModuleExport(conteneur, actions, reglage = null) {
  let projetActuel = null;
  let format = 'pdf';
  let coches = {};
  const replies = new Set(); // catégories repliées (▾), pendant que l'appli est ouverte
  const niveauOk = (niveau) => !niveau || aAcces(niveau);

  conteneur.innerHTML = `
    <div class="carte-section panneau-onglet-projet module-export">
      ${reglage ? '' : `<p class="titre-panneau-projet">Exporter ${bulle('exporterProjet')}</p>`}
      <p class="titre-choix titre-etape">Format</p>
      <div class="tuiles-export tuiles-formats-export" role="radiogroup" aria-label="Format">
        ${FORMATS_EXPORT.map(([cle, titre, detail, niveau]) => `<button type="button" class="tuile-export ${niveau ? `seulement-${niveau}` : ''}" data-format-export="${cle}" role="radio"><strong>${titre}</strong><small>${detail}</small></button>`).join('')}
      </div>
      <div data-zone="quoi">
        <p class="titre-choix titre-etape">Quoi ? <span class="aide" data-zone="sous-titre-quoi">tout dans un seul fichier</span></p>
        <div class="ligne-outils rapides-export">
          <button type="button" class="bouton-lien bouton-lien-neutre" data-rapide="tout">Tout</button>
          <button type="button" class="bouton-lien bouton-lien-neutre" data-rapide="rien">Rien</button>
          <button type="button" class="bouton-lien bouton-lien-neutre" data-rapide="plan">Comme le plan</button>
        </div>
        <div class="categories-export" data-zone="liste"></div>
      </div>
      <div data-zone="reglages">
        <p class="titre-choix titre-etape"><span data-zone="titre-reglages">Réglages</span></p>
        ${htmlReglagesFormats()}
      </div>
      <div data-zone="transfert" hidden>
        <p class="titre-choix titre-etape">Vers quel projet ?</p>
        <div class="champs-export"><label>Projet d'arrivée <select data-champ="projet-transfert"></select></label></div>
      </div>
      <div class="panneau-export" data-panneau="paquet" hidden></div>
      <div class="panneau-export" data-panneau="projet" hidden></div>
      <div class="pied-export" data-zone="pied">
        <span class="nom-fichier-export" data-zone="nom-fichier"></span>
        ${(reglage?.boutonsEnPlus ?? []).map((b, i) => `<button type="button" class="bouton-secondaire" data-plus-export="${i}" title="${echapper(b.detail ?? '')}">${echapper(b.titre)}</button>`).join('')}
        <button type="button" class="bouton bouton-exporter" data-action="exporter">Exporter</button>
      </div>
      <p class="aide" data-zone="message"></p>
    </div>`;
  const zone = (nom) => conteneur.querySelector(`[data-zone="${nom}"]`);
  const message = (texte) => {
    zone('message').textContent = texte;
  };
  remettreReglages(conteneur);

  /**
   * Catégories du projet, avec leurs éléments (les catégories vides ne sont pas montrées). Un élément d'une appli
   * remplace celui du projet qui a le même id (ex. le plan de chantier ouvert, qui sait se fabriquer).
   */
  const categories = () => {
    const parCle = actions.elements();
    return CATEGORIES_EXPORT.map((c) => {
      const extras = reglage?.extras?.[c.cle] ?? [];
      const ids = new Set(extras.map((e) => e.id));
      let elements = [...(parCle[c.cle] ?? []).filter((e) => !ids.has(e.id)), ...extras];
      // 0.430.0 (n° 98) : Transférer : seulement ce qui est rangé dans le projet (le reste grisé).
      if (format === 'transfert') elements = elements.map((e) => (actions.peutTransferer?.(e.id) ? e : { ...e, transfert: false }));
      return { ...c, elements };
    });
  };
  const selection = () => selectionPossible(categories(), coches, format, niveauOk);
  // Fenêtre d'une appli : rien n'est retenu (la page Exporter du projet garde son propre choix).
  // 0.430.0 : Transférer n'est pas retenu (Exporter repart sur un vrai format).
  const retenir = () => (reglage || format === 'transfert' ? null : retenirChoixExport(actions.idProjet(), { format, coches }));

  /** Le format est-il permis dans ce mode ? (sinon : PDF) */
  const formatPermis = (f) => {
    const tuile = FORMATS_EXPORT.find(([c]) => c === (f === 'txt' ? 'csv' : f));
    return Boolean(tuile) && niveauOk(tuile[3]);
  };

  function dessinerListe() {
    const sel = selection();
    const html = categories().map((c) => {
      const etat = etatExport(c, null, format, niveauOk);
      if (!etat.visible || !c.elements.length) return '';
      const elements = c.elements.map((e) => ({ e, etat: etatExport(c, e, format, niveauOk) })).filter((x) => x.etat.visible);
      if (!elements.length) return '';
      const possibles = elements.filter((x) => x.etat.possible);
      const nb = possibles.filter((x) => sel.has(x.e.id)).length;
      const replie = replies.has(c.cle) || !etat.possible;
      const tete = `<div class="tete-categorie-export">
          <input type="checkbox" data-categorie-export="${c.cle}" aria-label="${echapper(c.titre)} : tout" ${etat.possible && possibles.length && nb === possibles.length ? 'checked' : ''} ${etat.possible && possibles.length ? '' : 'disabled'} ${nb > 0 && nb < possibles.length ? 'data-partiel="1"' : ''} />
          <button type="button" class="bouton-lien bouton-lien-neutre" data-replier="${c.cle}" aria-expanded="${!replie}" ${etat.possible ? '' : 'disabled'}>${replie ? '▸' : '▾'} ${echapper(c.titre)}</button>
          ${etat.possible ? `<span class="compte-categorie-export">${nb} / ${possibles.length}</span>` : `<span class="raison-export">${echapper(etat.raison)}</span>`}
        </div>`;
      const lignes = replie ? '' : elements.map(({ e, etat: et }) => `<label class="case element-export ${et.possible ? '' : 'grise'}">
          <input type="checkbox" data-element-export="${echapper(e.id)}" ${et.possible && sel.has(e.id) ? 'checked' : ''} ${et.possible ? '' : 'disabled'} />
          <span>${echapper(e.nom)}</span>
          <span class="detail-element-export">${et.possible ? echapper(e.detail ?? '') : echapper(et.raison)}</span></label>`).join('');
      return `<div class="categorie-export ${etat.possible ? '' : 'grise'}" data-cle="${c.cle}">${tete}${lignes}</div>`;
    }).join('');
    zone('liste').innerHTML = html || '<p class="vide">Rien à exporter dans ce projet.</p>';
    for (const caseTout of zone('liste').querySelectorAll('[data-partiel]')) caseTout.indeterminate = true;
    dessinerNom();
  }

  /**
   * 0.466.0 (n° 139) : seuls des éléments d'applis cochés (plan de chantier…) = ils sortent avec leur propre mise en page :
   * les réglages du PDF des levés (cases, « A4 auto… », feuille prévue, Mise en page) sont cachés.
   */
  function marquerApplisSeules() {
    const sel = selection();
    const elements = categories().flatMap((c) => c.elements).filter((e) => sel.has(e.id));
    zone('reglages').classList.toggle('applis-seules', format === 'pdf' && elements.length > 0 && elements.every((e) => typeof e.fabriquer?.pdf === 'function'));
  }

  function dessinerNom() {
    if (!FORMATS_AVEC_LISTE.includes(format)) return;
    marquerApplisSeules();
    if (format === 'transfert') {
      zone('nom-fichier').innerHTML = selection().size ? '<span class="aide">Copie : le projet ouvert ne change pas</span>' : '<span class="aide">Rien de coché</span>';
      return;
    }
    const sel = selection();
    const extension = { pdf: 'pdf', dxf: 'dxf', csv: 'csv', txt: 'txt', png: 'png', photos: 'zip', landxml: 'xml' }[format];
    const nom = actions.sources.nomFichier(contenuDuNom(categories(), sel), lireCartouche(conteneur).date);
    zone('nom-fichier').innerHTML = sel.size ? `Fichier : <strong>${echapper(nom)}.${extension}</strong>` : '<span class="aide">Rien de coché</span>';
  }

  function montrerFormat() {
    if (!formatPermis(format)) format = 'pdf';
    const tuile = format === 'txt' ? 'csv' : format;
    for (const b of conteneur.querySelectorAll('[data-format-export]')) {
      const actif = b.dataset.formatExport === tuile;
      b.classList.toggle('actif', actif);
      b.setAttribute('aria-checked', String(actif));
    }
    for (const b of conteneur.querySelectorAll('[data-sous-format]')) b.classList.toggle('actif', b.dataset.sousFormat === format);
    const avecListe = FORMATS_AVEC_LISTE.includes(format);
    zone('quoi').hidden = !avecListe;
    zone('reglages').hidden = !avecListe || format === 'png' || format === 'photos' || format === 'transfert'; // l'image n'a pas de réglages : telle qu'à l'écran
    zone('transfert').hidden = format !== 'transfert';
    zone('sous-titre-quoi').textContent = format === 'transfert' ? 'copié dans un autre projet' : 'tout dans un seul fichier';
    conteneur.querySelector('[data-action="exporter"]').textContent = format === 'transfert' ? 'Transférer' : 'Exporter';
    if (format === 'transfert') remplirProjetsTransfert();
    zone('pied').hidden = !avecListe;
    for (const p of conteneur.querySelectorAll('[data-panneau]')) p.hidden = p.dataset.panneau !== format;
    for (const bloc of zone('reglages').querySelectorAll('[data-pour]')) bloc.hidden = !bloc.dataset.pour.split(' ').includes(format);
    zone('titre-reglages').textContent = `Réglages du ${titreFormat(format)}`;
    const resume = zone('reglages').querySelector('[data-zone="resume-options"]');
    if (resume) resume.textContent = resumerReglages(conteneur, format);
    zone('reglages').querySelector('.options-export').hidden = !['pdf', 'dxf', 'landxml'].includes(format);
    zone('message').textContent = '';
    if (avecListe) dessinerListe();
    feuilleAJour();
  }

  // Papier et échelle du futur PDF, en direct (0.152.0).
  const feuilleAJour = brancherFeuillePrevue(conteneur, () => zonePremiereFeuille(actions.sources.donneesPlan(selection())), () => format === 'pdf');

  conteneur.addEventListener('click', (ev) => {
    const tuile = ev.target.closest('[data-format-export]');
    if (tuile) {
      // CSV / TXT : la tuile reprend le dernier des deux choisi.
      format = tuile.dataset.formatExport === 'csv' ? (format === 'txt' || (!reglage && lireChoixExport(actions.idProjet()).format === 'txt') ? 'txt' : 'csv') : tuile.dataset.formatExport;
      retenir();
      return montrerFormat();
    }
    const sous = ev.target.closest('[data-sous-format]');
    if (sous) {
      format = sous.dataset.sousFormat;
      retenir();
      return montrerFormat();
    }
    const rapide = ev.target.closest('[data-rapide]')?.dataset.rapide;
    if (rapide) {
      if (rapide === 'plan') coches = {};
      else {
        for (const c of categories()) for (const e of c.elements) if (etatExport(c, e, format, niveauOk).possible) coches[e.id] = rapide === 'tout';
      }
      retenir();
      return dessinerListe();
    }
    const replier = ev.target.closest('[data-replier]')?.dataset.replier;
    if (replier) {
      if (replies.has(replier)) replies.delete(replier); else replies.add(replier);
      return dessinerListe();
    }
    const bouton = ev.target.closest('[data-panneau] button[data-export]');
    if (bouton?.dataset.export === 'projet') return actions.exporterProjet();
    if (bouton?.dataset.export === 'paquet') return actions.exporterPaquet({ ...choixPaquet }, (texte) => { const z = conteneur.querySelector('[data-zone="message-paquet"]'); if (z) z.textContent = texte; });
    if (ev.target.closest('[data-action="exporter"]')) return exporter();
    // Autre action de l'appli (0.404.0 : « Enregistrer dans le levé » de la Mesure rapide) : la fenêtre se ferme.
    const plus = ev.target.closest('[data-plus-export]')?.dataset.plusExport;
    if (plus != null) {
      conteneur.closest('dialog')?.close();
      reglage?.boutonsEnPlus?.[Number(plus)]?.faire();
    }
  });

  conteneur.addEventListener('change', (ev) => {
    const element = ev.target.dataset.elementExport;
    const categorie = ev.target.dataset.categorieExport;
    if (element != null || categorie) {
      if (element != null) coches[element] = ev.target.checked;
      else {
        const c = categories().find((x) => x.cle === categorie);
        for (const e of c?.elements ?? []) if (etatExport(c, e, format, niveauOk).possible) coches[e.id] = ev.target.checked;
      }
      retenir();
      return dessinerListe();
    }
    if (ev.target.dataset.champ === 'projet-transfert') {
      choixTransfert = ev.target.value;
      return;
    }
    const paquet = ev.target.closest('[data-paquet]');
    if (paquet) return changerPaquet(paquet);
    // Réglages des formats : retenus sur l'appareil (comme avant).
    retenirReglages(conteneur, format);
    const resume = zone('reglages').querySelector('[data-zone="resume-options"]');
    if (resume) resume.textContent = resumerReglages(conteneur, format);
    dessinerNom();
  });

  // 0.430.0 (demande n° 98) : liste des projets d'arrivée (« ＋ Nouveau projet » en premier, puis ceux de l'appareil).
  let choixTransfert = 'nouveau';
  async function remplirProjetsTransfert() {
    const liste = zone('transfert').querySelector('[data-champ="projet-transfert"]');
    const projets = (await actions.projetsPourTransfert?.()) ?? [];
    if (!projets.some((p) => p.id === choixTransfert)) choixTransfert = 'nouveau';
    liste.innerHTML = `<option value="nouveau">＋ Nouveau projet</option>${projets.map((p) => `<option value="${echapper(p.id)}">${echapper(p.titre)}</option>`).join('')}`;
    liste.value = choixTransfert;
  }

  async function exporter() {
    const sel = selection();
    if (format === 'transfert') {
      if (!sel.size) return message('Rien de coché à transférer.');
      const bouton = conteneur.querySelector('[data-action="exporter"]');
      bouton.disabled = true;
      try {
        message(await actions.transferer(sel, choixTransfert));
        await remplirProjetsTransfert();
      } catch (erreur) {
        message(erreur?.message || 'Le transfert n\'a pas pu se faire.');
      } finally {
        bouton.disabled = false;
      }
      return;
    }
    if (!sel.size) return message('Rien de coché à exporter.');
    const bouton = conteneur.querySelector('[data-action="exporter"]');
    bouton.disabled = true;
    try {
      const fichier = await fabriquerExport({ format, selection: sel, categories: categories(), conteneur, sources: actions.sources, dire: message });
      message(fichier.avertissement ? `⚠ ${fichier.avertissement}` : `Prêt : ${fichier.nom}${fichier.resume ? ` (${fichier.resume})` : ''}.`);
      telecharger(fichier.blob, fichier.nom, { resume: fichier.resume, quandFerme: fichier.quandFerme });
    } catch (erreur) {
      message(erreur?.message || 'Le fichier n\'a pas pu être fabriqué.');
    } finally {
      bouton.disabled = false;
    }
  }

  // Paquet « Cadastre · Swisstopo · photo » (0.121.0) : cases, marge, pixel, gardés quand le panneau est redessiné.
  const choixPaquet = { cadastre: true, cadastreNumeros: true, cadastrePoints: false, swisstopo: true, surfaceId: '', batiments: true, formatSurface: 'txt', photo: true, marge: 30, resolution: 0.1 };
  function changerPaquet(champ) {
    const cle = champ.dataset.paquet;
    if (champ.type === 'checkbox') choixPaquet[cle] = champ.checked;
    else if (cle === 'marge') choixPaquet.marge = Math.min(500, Math.max(0, Number(String(champ.value).replace(',', '.')) || 0));
    else if (cle === 'formatSurface' || cle === 'surfaceId') choixPaquet[cle] = champ.value;
    else choixPaquet[cle] = Number(champ.value);
  }
  const bouton = (texte, attributs) => `<button type="button" class="bouton" ${attributs}>${texte}</button>`;
  function dessinerPanneaux(projet) {
    const nbCadastres = projet.leves.filter((l) => l.cadastre).length;
    const swisstopo = projet.surfaces.filter((x) => x.type === 'swisstopo');
    const case1 = (cle, texte) => `<label class="case"><input type="checkbox" data-paquet="${cle}" ${choixPaquet[cle] ? 'checked' : ''} /> ${texte}</label>`;
    conteneur.querySelector('[data-panneau="paquet"]').innerHTML = `<p class="aide">un seul clic : un fichier ZIP avec le cadastre en DXF, la surface Swisstopo (TXT de points ou DXF 3D) et la photo aérienne géoréférencée</p>
      ${case1('cadastre', `Cadastre importé : les lignes <span class="aide">(${nbCadastres})</span>`)}
      ${case1('cadastreNumeros', 'Avec les numéros des parcelles')}
      ${case1('cadastrePoints', 'Avec les points du cadastre')}
      ${case1('swisstopo', `Surface Swisstopo <span class="aide">(${swisstopo.length})</span>`)}
      ${swisstopo.length > 1 ? `<div class="champs-export"><label>Laquelle
          <select data-paquet="surfaceId"><option value="" ${choixPaquet.surfaceId ? '' : 'selected'}>Toutes (${swisstopo.length})</option>${swisstopo.map((x) => `<option value="${echapper(x.id)}" ${x.id === choixPaquet.surfaceId ? 'selected' : ''}>${echapper(x.nom)}</option>`).join('')}</select></label></div>` : ''}
      ${case1('batiments', `Bâtiments swisstopo (DXF) <span class="aide">(${(projet.plansDxf ?? []).filter((p) => p.batiments && !p.contenu?.maquette).length})</span>`)}
      <div class="champs-export">
        <label>Surface Swisstopo en
          <select data-paquet="formatSurface">${[['txt', 'TXT (points)'], ['dxf', 'DXF (faces 3D)']].map(([v, t]) => `<option value="${v}" ${v === choixPaquet.formatSurface ? 'selected' : ''}>${t}</option>`).join('')}</select>
        </label>
      </div>
      ${case1('photo', 'Photo aérienne swisstopo (GeoTIFF, internet nécessaire)')}
      <div class="champs-export">
        <label>Marge de la photo (m)<input type="text" inputmode="decimal" data-paquet="marge" value="${choixPaquet.marge}" /></label>
        <label>Taille du pixel
          <select data-paquet="resolution">${[[0.1, '10 cm'], [0.25, '25 cm'], [0.5, '50 cm'], [1, '1 m']].map(([v, t]) => `<option value="${v}" ${v === choixPaquet.resolution ? 'selected' : ''}>${t}</option>`).join('')}</select>
        </label>
      </div>
      <div class="ligne-outils">${bouton('Exporter en ZIP', 'data-export="paquet"')}</div>
      <p class="aide" data-zone="message-paquet"></p>`;
    conteneur.querySelector('[data-panneau="projet"]').innerHTML = `<p class="aide">tout le projet, pour l'ouvrir sur un autre appareil sans Drive</p>
      <div class="ligne-outils">${bouton('Fichier projet (.topo.json)', 'data-export="projet"')}</div>`;
  }

  function afficher(projet) {
    // Autre projet : son propre choix retenu (format et cases).
    if (projet !== projetActuel && projet?.id !== projetActuel?.id) {
      const retenu = lireChoixExport(actions.idProjet());
      const voulu = reglage?.format ?? retenu.format;
      format = voulu && formatPermis(voulu) ? voulu : 'pdf';
      coches = { ...retenu.coches };
      if (reglage) {
        // Déjà réglée sur ce qu'on regarde : seulement ces éléments cochés.
        const ids = new Set(reglage.ids ?? []);
        coches = Object.fromEntries(categories().flatMap((c) => c.elements).map((e) => [e.id, ids.has(e.id)]));
      }
    }
    projetActuel = projet;
    dessinerPanneaux(projet);
    montrerFormat();
  }

  return {
    afficher,
    /** Redessine avec le dernier projet (après un changement de mode). */
    rafraichir: () => projetActuel && afficher(projetActuel),
  };
}
