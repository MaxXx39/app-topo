// 0.506.0 (demande n° 179, maquette « règles » validée le 10.12, Intermédiaire) : fenêtre « Étiquettes du plan »,
// ouverte par le bouton « Étiquettes » de la barre du plan. Haut : interrupteur « Montrer les étiquettes », puis la liste
// des règles (œil, nom, nombre de points, résumé, ✎), « ＋ Nouvelle règle » et « ＋ Toucher des points ».
// ✎ : réglage d'une règle : 1. Quels points ? (levé / liste, catégorie, type, nature : puces, vide = tous) ;
// 2. Quoi écrire ? ; 3. Allure (style A / B / C, couleur) ; « Supprimer la règle » et « Enreg. ».
import { echapper } from '../outils/echapper.js';
import { CHAMPS_REGLE, STYLES_ETIQUETTE, regleValide, reglageEtiquettes, nombreDePoints, nomDeRegle } from '../topo/regles-etiquettes.js';

/**
 * deps = { projet() (le projet en cours), modifie(), listes() ([{ id, nom, points }] montrées), infosDe(point)
 * ({ categorie, type, nature, couleur }), noms() ({ categories: {cle: nom}, types: {abr: nom} }), toucherPoints(regleId)
 * (commence « Toucher des points » sur le plan), message(texte) }.
 */
export function ouvrirFenetreEtiquettes(deps) {
  document.querySelector('dialog.fenetre-etiquettes')?.remove();
  const fenetre = document.createElement('dialog');
  fenetre.className = 'fenetre-choix fenetre-etiquettes';
  let enCours = null; // règle en réglage (copie), ou null : la liste
  const reglage = () => reglageEtiquettes(deps.projet());
  const enregistrer = (r) => {
    deps.projet().etiquettesPoints = { montrer: r.montrer, regles: r.regles, decalages: r.decalages };
    deps.modifie();
  };
  const puce = (actif, attributs, texte) => `<button type="button" class="puce-etiq ${actif ? 'actif' : ''}" aria-pressed="${actif}" ${attributs}>${actif ? '✓ ' : ''}${echapper(texte)}</button>`;

  function resume(r) {
    const champs = r.champs.map((c) => CHAMPS_REGLE.find(([k]) => k === c)?.[1] ?? c).join(', ');
    const style = STYLES_ETIQUETTE.find(([s]) => s === r.style)?.[1] ?? '';
    return `${champs} · style ${style}`;
  }

  function htmlListe() {
    const g = reglage();
    const listes = deps.listes();
    const noms = deps.noms();
    const lignes = g.regles.map((r, i) => `<div class="regle-etiq ${r.visible ? '' : 'cachee'}">
        <button type="button" class="oeil-etiq" data-oeil="${i}" aria-pressed="${r.visible}" title="${r.visible ? 'Cacher' : 'Montrer'} cette règle">${r.visible ? '👁' : '—'}</button>
        <span class="texte-regle-etiq"><b>${echapper(r.nom || nomDeRegle(r, noms))} · ${nombreDePoints(r, listes, deps.infosDe)} points</b><small>${echapper(resume(r))}</small></span>
        <button type="button" class="crayon-etiq" data-regler="${i}" title="Régler la règle" aria-label="Régler la règle">✎</button>
      </div>`).join('');
    return `<label class="montrer-etiq"><input type="checkbox" data-montrer ${g.montrer ? 'checked' : ''} /> Montrer les étiquettes</label>
      <div class="liste-regles-etiq">${lignes || '<p class="aide">Aucune règle</p>'}</div>
      <div class="pied-etiq"><button type="button" class="bouton" data-nouvelle>＋ Nouvelle règle</button><button type="button" class="bouton-secondaire" data-main>＋ Toucher des points</button></div>`;
  }

  function htmlRegle() {
    const r = enCours;
    const listes = deps.listes();
    const noms = deps.noms();
    // Valeurs proposées : celles des points des listes montrées (catégories, types, natures).
    const vus = { categories: new Set(), types: new Set(), natures: new Set() };
    for (const l of listes) for (const p of l.points ?? []) {
      const i = deps.infosDe(p) ?? {};
      if (i.categorie) vus.categories.add(i.categorie);
      if (i.type) vus.types.add(i.type);
      if (i.nature) vus.natures.add(i.nature);
    }
    const groupe = (titre, champ, valeurs, tous) => `<div class="groupe-etiq"><span class="titre-groupe-etiq">${titre}</span><div class="puces-etiq">
        ${puce(r[champ].length === 0, `data-tous="${champ}"`, tous)}
        ${valeurs.map(([v, t]) => puce(r[champ].includes(v), `data-champ="${champ}" data-valeur="${echapper(v)}"`, t)).join('')}</div></div>`;
    const quels = r.main
      ? `<p class="aide">${r.points.length} point(s) touché(s) sur le plan. « Toucher des points » en ajoute ou en retire.</p><button type="button" class="bouton-secondaire" data-main-regle>Toucher des points</button>`
      : [
        groupe('Levé / liste', 'listes', listes.map((l) => [l.id, l.nom]), 'Tous'),
        groupe('Catégorie', 'categories', [...vus.categories].map((c) => [c, noms.categories?.[c] ?? c]), 'Toutes'),
        groupe('Type', 'types', [...vus.types].sort().map((t) => [t, noms.types?.[t] ?? t]), 'Tous'),
        groupe('Nature', 'natures', [...vus.natures].sort().map((n) => [n, n]), 'Toutes'),
      ].join('');
    const autre = r.couleur !== 'point' && r.couleur !== 'noir';
    return `<p class="titre-etape-etiq">1. Quels points ?</p>${quels}
      <p class="titre-etape-etiq">2. Quoi écrire ?</p><div class="puces-etiq">${CHAMPS_REGLE.map(([c, t]) => puce(r.champs.includes(c), `data-ecrire="${c}"`, t)).join('')}</div>
      <p class="titre-etape-etiq">3. Allure</p>
      <div class="groupe-etiq"><span class="titre-groupe-etiq">Style</span><div class="puces-etiq">${STYLES_ETIQUETTE.map(([s, t]) => puce(r.style === s, `data-style="${s}"`, t)).join('')}</div></div>
      <div class="groupe-etiq"><span class="titre-groupe-etiq">Couleur</span><div class="puces-etiq">${puce(r.couleur === 'point', 'data-couleur="point"', 'Celle du point')}${puce(r.couleur === 'noir', 'data-couleur="noir"', 'Noir')}
        <label class="puce-etiq ${autre ? 'actif' : ''}">${autre ? '✓ ' : ''}Autre… <input type="color" data-autre-couleur value="${autre ? r.couleur : '#dc2626'}" /></label></div></div>
      <label class="nom-regle-etiq">Nom de la règle <input type="text" data-nom-regle value="${echapper(r.nom)}" placeholder="${echapper(nomDeRegle(r, noms))}" autocomplete="off" /></label>
      <div class="pied-etiq"><button type="button" class="bouton-secondaire" data-supprimer>Supprimer la règle</button><button type="button" class="bouton" data-enreg>Enreg.</button></div>`;
  }

  function dessiner() {
    const titre = enCours ? `Règle · ${echapper(enCours.nom || nomDeRegle(enCours, deps.noms()))}` : 'Étiquettes du plan';
    fenetre.innerHTML = `<div class="titre-type-leve"><h2>${titre}</h2><button type="button" class="fermer-type-leve" data-fermer aria-label="Fermer">✕</button></div>
      <div class="corps-etiq">${enCours ? htmlRegle() : htmlListe()}</div>`;
  }

  /** Garde la règle en cours (nouvelle ou modifiée) et revient à la liste. */
  function garderRegle() {
    const g = reglage();
    const nom = fenetre.querySelector('[data-nom-regle]')?.value.trim() ?? enCours.nom;
    const r = regleValide({ ...enCours, nom });
    const i = g.regles.findIndex((x) => x.id === r.id);
    if (i >= 0) g.regles[i] = r; else g.regles.push(r);
    enregistrer(g);
    return r;
  }

  fenetre.addEventListener('click', (evenement) => {
    if (evenement.target === fenetre || evenement.target.closest('[data-fermer]')) { fenetre.close(); return; }
    const cible = evenement.target.closest('button, input[type="checkbox"]');
    if (!cible) return;
    const d = cible.dataset;
    const g = reglage();
    if (cible.hasAttribute('data-montrer')) { g.montrer = cible.checked; enregistrer(g); return; }
    if (d.oeil !== undefined) { g.regles[Number(d.oeil)].visible = !g.regles[Number(d.oeil)].visible; enregistrer(g); dessiner(); return; }
    if (d.regler !== undefined) { enCours = { ...g.regles[Number(d.regler)] }; dessiner(); return; }
    if (cible.hasAttribute('data-nouvelle')) { enCours = regleValide({ champs: ['nom', 'altitude'] }); dessiner(); return; }
    if (cible.hasAttribute('data-main') || cible.hasAttribute('data-main-regle')) {
      // Règle « à la main » : la 1re existante, sinon une nouvelle ; on touche ensuite les points sur le plan.
      let r = cible.hasAttribute('data-main-regle') ? garderRegle() : g.regles.find((x) => x.main);
      if (!r) { r = regleValide({ main: true, champs: ['nom', 'altitude'] }); g.regles.push(r); enregistrer(g); }
      fenetre.close();
      deps.toucherPoints(r.id);
      return;
    }
    if (!enCours) return;
    if (d.tous) enCours[d.tous] = [];
    else if (d.champ) {
      const l = enCours[d.champ];
      enCours[d.champ] = l.includes(d.valeur) ? l.filter((v) => v !== d.valeur) : [...l, d.valeur];
    } else if (d.ecrire) {
      const l = enCours.champs;
      enCours.champs = l.includes(d.ecrire) ? l.filter((v) => v !== d.ecrire) : CHAMPS_REGLE.map(([c]) => c).filter((c) => c === d.ecrire || l.includes(c));
      if (!enCours.champs.length) { enCours.champs = [d.ecrire]; deps.message('Une étiquette écrit au moins une chose.'); }
    } else if (d.style) enCours.style = d.style;
    else if (d.couleur) enCours.couleur = d.couleur;
    else if (cible.hasAttribute('data-supprimer')) {
      g.regles = g.regles.filter((x) => x.id !== enCours.id);
      enregistrer(g);
      enCours = null;
    } else if (cible.hasAttribute('data-enreg')) {
      garderRegle();
      enCours = null;
    } else return;
    enCours = enCours && { ...enCours, nom: fenetre.querySelector('[data-nom-regle]')?.value.trim() ?? enCours.nom };
    dessiner();
  });
  fenetre.addEventListener('input', (evenement) => {
    if (enCours && evenement.target.matches('[data-autre-couleur]')) enCours.couleur = evenement.target.value;
  });
  fenetre.addEventListener('change', (evenement) => {
    if (enCours && evenement.target.matches('[data-autre-couleur]')) {
      enCours = { ...enCours, couleur: evenement.target.value, nom: fenetre.querySelector('[data-nom-regle]')?.value.trim() ?? enCours.nom };
      dessiner();
    }
  });
  fenetre.addEventListener('close', () => fenetre.remove());
  dessiner();
  document.body.append(fenetre);
  fenetre.showModal();
  return fenetre;
}
