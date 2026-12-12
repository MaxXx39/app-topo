// 0.506.0 (demande n° 179, maquette « règles » validée le 10.12, Intermédiaire) : fenêtre « Étiquettes du plan »,
// ouverte par le bouton « Étiquettes » de la barre du plan. Haut : interrupteur « Montrer les étiquettes », puis la liste
// des règles (œil, nom, nombre de points, résumé, ✎), « ＋ Nouvelle règle » et « ＋ Toucher des points ».
// ✎ : réglage d'une règle : 1. Quels points ? (levé / liste, catégorie, type, nature : puces, vide = tous) ;
// 2. Quoi écrire ? ; 3. Allure (style A / B / C, couleur) ; « Supprimer la règle » et « Enregistrer ».
import { echapper } from '../outils/echapper.js';
import { CHAMPS_REGLE, STYLES_ETIQUETTE, regleValide, reglageEtiquettes, nombreDePoints, nomDeRegle, pointDansRegle, lignesDuPoint } from '../topo/regles-etiquettes.js';
import { svgExempleEtiquette } from './etiquettes-points.js';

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
    deps.projet().etiquettesPoints = { montrer: r.montrer, regles: r.regles, decalages: r.decalages, particulieres: r.particulieres };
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
    // 0.525.0 (n° 179) : un vrai interrupteur « Montrée / Cachée » par règle ; les groupes de points portent leur titre.
    const lignes = g.regles.map((r, i) => `<div class="regle-etiq ${r.visible ? '' : 'cachee'}">
        <button type="button" class="inter-etiq ${r.visible ? 'oui' : ''}" data-oeil="${i}" role="switch" aria-checked="${r.visible}" title="${r.visible ? 'Cacher' : 'Montrer'} ces étiquettes"><i></i><span>${r.visible ? 'Montrée' : 'Cachée'}</span></button>
        <span class="texte-regle-etiq"><b>${r.main ? '<em class="marque-groupe-etiq">Groupe</em> ' : ''}${echapper(r.nom || nomDeRegle(r, noms))} · ${nombreDePoints(r, listes, deps.infosDe)} points</b><small>${echapper(resume(r))}</small></span>
        <button type="button" class="crayon-etiq" data-regler="${i}" title="Régler" aria-label="Régler">✎</button>
      </div>`).join('');
    const aPart = Object.keys(g.particulieres).length;
    return `<button type="button" class="inter-etiq grand ${g.montrer ? 'oui' : ''}" data-montrer role="switch" aria-checked="${g.montrer}"><i></i><span>${g.montrer ? 'Étiquettes montrées sur le plan' : 'Étiquettes cachées'}</span></button>
      <div class="liste-regles-etiq">${lignes || '<p class="aide">Aucune règle</p>'}</div>
      ${aPart ? `<div class="a-part-etiq"><span>${aPart} étiquette(s) réglée(s) à part (cachée ou réécrite)</span><button type="button" class="bouton-secondaire petit" data-remettre>Tout remettre</button></div>` : ''}
      <div class="pied-etiq"><button type="button" class="bouton" data-nouvelle>＋ Nouvelle règle</button><button type="button" class="bouton-secondaire" data-main>＋ Nouveau groupe de points</button></div>`;
  }

  /** Étiquette d'exemple : le 1er point pris par la règle, sinon un point inventé. */
  function htmlExemple(r) {
    let point = null, infos = {};
    for (const l of deps.listes()) {
      point = (l.points ?? []).find((p) => pointDansRegle(r, l.id, p, deps.infosDe(p) ?? {}));
      if (point) { infos = deps.infosDe(point) ?? {}; break; }
    }
    point ??= { nom: 'P-EU-CH-1', est: 2500000, nord: 1117000, altitude: 412.48, etiquette: 'Texte libre', chantier: { libelle: 'CH', libelleNom: 'Chambre', nature: 'EU', diametre: 250, materiau: 'PVC', remarque: 'remarque' }, creeLe: '2026-12-11' };
    const lignes = lignesDuPoint(point, r.champs);
    const couleur = r.couleur === 'point' ? infos.couleur || '#b45309' : r.couleur === 'noir' ? '#111827' : r.couleur;
    return `<div class="exemple-etiq"><small>Exemple</small>${svgExempleEtiquette({ lignes, style: r.style, couleur })}</div>`;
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
      ? `<p class="aide">${r.points.length} point(s) dans ce groupe.</p><button type="button" class="bouton-secondaire" data-main-regle>Choisir les points sur le plan</button>`
      : [
        groupe('Levé / liste', 'listes', listes.map((l) => [l.id, l.nom]), 'Tous'),
        groupe('Catégorie', 'categories', [...vus.categories].map((c) => [c, noms.categories?.[c] ?? c]), 'Toutes'),
        groupe('Type', 'types', [...vus.types].sort().map((t) => [t, noms.types?.[t] ?? t]), 'Tous'),
        groupe('Nature', 'natures', [...vus.natures].sort().map((n) => [n, n]), 'Toutes'),
      ].join('');
    const autre = r.couleur !== 'point' && r.couleur !== 'noir';
    const champNom = `<label class="nom-regle-etiq">${r.main ? 'Titre du groupe' : 'Nom de la règle'} <input type="text" data-nom-regle value="${echapper(r.nom)}" placeholder="${echapper(r.main ? 'ex. Regards EU' : nomDeRegle(r, noms))}" autocomplete="off" /></label>`;
    return `${htmlExemple(r)}${r.main ? champNom : ''}<p class="titre-etape-etiq">1. Quels points ?</p>${quels}
      <p class="titre-etape-etiq">2. Quoi écrire ?</p><div class="puces-etiq">${CHAMPS_REGLE.map(([c, t]) => puce(r.champs.includes(c), `data-ecrire="${c}"`, t)).join('')}</div>
      <p class="titre-etape-etiq">3. Allure</p>
      <div class="groupe-etiq"><span class="titre-groupe-etiq">Style</span><div class="puces-etiq">${STYLES_ETIQUETTE.map(([s, t]) => puce(r.style === s, `data-style="${s}"`, t)).join('')}</div></div>
      <div class="groupe-etiq"><span class="titre-groupe-etiq">Couleur</span><div class="puces-etiq">${puce(r.couleur === 'point', 'data-couleur="point"', 'Celle du point')}${puce(r.couleur === 'noir', 'data-couleur="noir"', 'Noir')}
        <label class="puce-etiq ${autre ? 'actif' : ''}">${autre ? '✓ ' : ''}Autre… <input type="color" data-autre-couleur value="${autre ? r.couleur : '#dc2626'}" /></label></div></div>
      ${r.main ? '' : champNom}
      <div class="pied-etiq"><button type="button" class="bouton-secondaire" data-supprimer>${r.main ? 'Supprimer le groupe' : 'Supprimer la règle'}</button><button type="button" class="bouton" data-enreg>Enregistrer</button></div>`;
  }

  function dessiner() {
    const titre = enCours ? `${enCours.main ? 'Groupe' : 'Règle'} · ${echapper(enCours.nom || nomDeRegle(enCours, deps.noms()))}` : 'Étiquettes du plan';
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
    if (cible.hasAttribute('data-montrer')) { g.montrer = !g.montrer; enregistrer(g); dessiner(); return; }
    if (cible.hasAttribute('data-remettre')) { g.particulieres = {}; enregistrer(g); dessiner(); return; }
    if (d.oeil !== undefined) { g.regles[Number(d.oeil)].visible = !g.regles[Number(d.oeil)].visible; enregistrer(g); dessiner(); return; }
    if (d.regler !== undefined) { enCours = { ...g.regles[Number(d.regler)] }; dessiner(); return; }
    if (cible.hasAttribute('data-nouvelle')) { enCours = regleValide({ champs: ['nom', 'altitude'] }); dessiner(); return; }
    // 0.525.0 (n° 179) : chaque « Nouveau groupe » est un groupe à part, avec son titre et ses réglages.
    if (cible.hasAttribute('data-main')) {
      const numero = g.regles.filter((x) => x.main).length + 1;
      enCours = regleValide({ main: true, nom: `Groupe ${numero}`, champs: ['nom', 'altitude'] });
      dessiner();
      return;
    }
    if (cible.hasAttribute('data-main-regle')) {
      const r = garderRegle();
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
