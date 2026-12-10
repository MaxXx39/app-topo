// Fabrique la page « Fiche des types de Lever » (demande n° 168, 10.12) : une fiche préremplie avec les catégories, types,
// listes, formes et couleurs d'aujourd'hui, que l'utilisateur corrige puis renvoie par « Copier ma réponse ».
// Lancer : node outils-dev/fiche-types/page.mjs <dossier de sortie>   (écrit index.html ; outil de Claude, pas dans l'appli)
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { LIBELLES_CHANTIER_DEPART, CATEGORIES_CHANTIER, categorieDuLibelle, NATURES_RESEAU_DEPART, NATURES_BORDURE_DEPART, MATERIAUX, COULEURS_NATURES_DEPART } from '../../src/topo/chantier.js';
import { FORMES } from '../../src/plan/formes.js';

const NOMS_CHAMPS = { diametre: 'Ø', gaine: 'Ø gaine', nombre: 'Nombre', profondeur: 'Profondeur', materiau: 'Matériau', remarque: 'Remarque' };
const NOMS_MODES = { tampon: 'Tampon', dessus: 'Dessus', fe: 'FE' };
// Règle du 10.12 (n° 168) : un type qui demande une liste « qui donne la couleur » (Nature) prend la couleur du choix, pas la sienne.
const couleursDe = (noms) => Object.fromEntries(noms.map((n) => [n, COULEURS_NATURES_DEPART[n] ?? '#6b7280']));
const LISTES = {
  reseau: [
    { nom: 'Nature', sorte: 'choix', valeurs: NATURES_RESEAU_DEPART.join(', '), donneCouleur: true, couleurs: couleursDe(NATURES_RESEAU_DEPART) },
    { nom: 'Forme', sorte: 'choix', valeurs: 'Rond, Carré' },
    { nom: 'Levé sur', sorte: 'choix', valeurs: 'Tampon, Dessus, FE, Dessous' },
    { nom: 'Ø', sorte: 'nombre', valeurs: '' },
    { nom: 'Profondeur', sorte: 'nombre', valeurs: '' },
    { nom: 'Matériau', sorte: 'choix', valeurs: MATERIAUX.join(', ') },
    { nom: 'Ø gaine', sorte: 'nombre', valeurs: '' },
    { nom: 'Nombre', sorte: 'nombre', valeurs: '' },
    { nom: 'Remarque', sorte: 'texte', valeurs: '' },
  ],
  routes: [{ nom: 'Nature', sorte: 'choix', valeurs: NATURES_BORDURE_DEPART.join(', '), donneCouleur: true, couleurs: couleursDe(NATURES_BORDURE_DEPART) }, { nom: 'Remarque', sorte: 'texte', valeurs: '' }],
};
const categories = CATEGORIES_CHANTIER.map(([cle, nom]) => ({
  cle,
  nom,
  listes: structuredClone(LISTES[cle] ?? [{ nom: 'Remarque', sorte: 'texte', valeurs: '' }]),
  types: LIBELLES_CHANTIER_DEPART.filter((l) => categorieDuLibelle(l) === cle).map((l) => {
    const listes = [];
    if (cle === 'reseau' && l.reseau) listes.push('Nature');
    if (cle === 'routes') listes.push('Nature');
    if (l.ouvrage) listes.push('Forme');
    if (l.modes?.length) listes.push('Levé sur');
    for (const c of l.champs ?? []) listes.push(NOMS_CHAMPS[c]);
    return { abr: l.abreviation, nom: l.nom, role: l.ligne ? 'ligne' : 'point', couleur: l.couleur ?? '#6b7280', forme: l.forme || 'rond', listes, leveSur: (l.modes ?? []).map((m) => NOMS_MODES[m]).join(', ') };
  }),
}));
const formes = FORMES.map(([cle, nom]) => [cle, nom]);
if (!formes.some(([cle]) => cle === 'rond')) formes.unshift(['rond', 'Rond plein']);

const html = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Fiche des types de Lever</title>
<meta name="claude:search" content="Fiche à remplir pour régler les types de points d'une appli de levé de chantier : catégories, types, listes demandées, forme et couleur de chaque type. Elle est préremplie avec les réglages actuels ; on corrige, on ajoute, puis un bouton copie la réponse. Formulaire clair, une carte par catégorie.">
<style>
/* Mise en page : une carte par catégorie ; dedans, ses listes puis ses types en petites fiches qui passent à la ligne. */
:root { --fond: #f6f5f1; --carte: #ffffff; --encre: #16202e; --doux: #5b6676; --trait: #d9dde3; --lever: #d99300; --lever-pale: #fdf3d7; --alerte: #b42318;
  --texte: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color-scheme: light; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --fond: #10151d; --carte: #19212d; --encre: #e7ebf1; --doux: #9aa6b6; --trait: #2c3848; --lever: #eab308; --lever-pale: #3a2f0c; --alerte: #ff8a7a; color-scheme: dark; } }
:root[data-theme="dark"] { --fond: #10151d; --carte: #19212d; --encre: #e7ebf1; --doux: #9aa6b6; --trait: #2c3848; --lever: #eab308; --lever-pale: #3a2f0c; --alerte: #ff8a7a; color-scheme: dark; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--fond); color: var(--encre); font: 16px/1.45 var(--texte); padding: 20px 16px 120px; }
.page { max-width: 1100px; margin: 0 auto; display: flex; flex-direction: column; gap: 18px; }
h1 { font-size: clamp(26px, 5vw, 38px); line-height: 1.1; margin: 0; text-wrap: balance; }
h2 { font-size: 15px; text-transform: uppercase; letter-spacing: .06em; color: var(--doux); margin: 14px 0 6px; }
p { margin: 0; max-width: 68ch; color: var(--doux); }
.categorie { background: var(--carte); border: 1px solid var(--trait); border-top: 5px solid var(--lever); border-radius: 12px; padding: 14px; }
.tete { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.tete input { font-size: 20px; font-weight: 700; flex: 1 1 220px; }
input, select, textarea, button { font: inherit; color: inherit; }
input[type="text"], select, textarea { background: var(--fond); border: 1px solid var(--trait); border-radius: 8px; padding: 7px 9px; min-width: 0; width: 100%; }
input[type="color"] { width: 44px; height: 38px; padding: 2px; border: 1px solid var(--trait); border-radius: 8px; background: var(--fond); }
:focus-visible { outline: 3px solid var(--lever); outline-offset: 1px; }
.liste { display: grid; grid-template-columns: minmax(110px, 1fr) 130px minmax(140px, 3fr) 40px; gap: 6px; margin-bottom: 6px; align-items: center; }
.couleurs-liste { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; margin: 0 0 12px; padding: 8px 10px; border-left: 4px solid var(--lever); background: var(--lever-pale); border-radius: 0 8px 8px 0; font-size: 14px; }
.couleurs-liste label { display: inline-flex; align-items: center; gap: 5px; }
.couleurs-liste input[type="color"] { width: 34px; height: 28px; }
.selon { font-size: 12px; color: var(--doux); border: 1px dashed var(--trait); border-radius: 8px; padding: 4px 6px; line-height: 1.2; }
.types { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 10px; }
.type { border: 1px solid var(--trait); border-left: 8px solid var(--c, #888); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.rang { display: flex; gap: 6px; align-items: center; min-width: 0; }
span.champ { display: flex; flex-direction: column; gap: 2px; font-size: 12px; color: var(--doux); }
.rang .abr { flex: 0 0 76px; font-weight: 700; text-transform: uppercase; }
label.champ { display: flex; flex-direction: column; gap: 2px; font-size: 12px; color: var(--doux); flex: 1 1 0; min-width: 0; }
.cases { display: flex; flex-wrap: wrap; gap: 6px; }
.cases label { display: inline-flex; align-items: center; gap: 5px; border: 1px solid var(--trait); border-radius: 999px; padding: 4px 10px; font-size: 14px; cursor: pointer; }
.cases label:has(input:checked) { background: var(--lever-pale); border-color: var(--lever); font-weight: 600; }
button { border: 1px solid var(--trait); background: var(--carte); border-radius: 8px; padding: 8px 12px; cursor: pointer; }
button.plus { border-style: dashed; color: var(--doux); }
button.croix { color: var(--alerte); padding: 6px 0; }
button.principal { background: var(--lever); border-color: var(--lever); color: #1b1400; font-weight: 700; font-size: 17px; padding: 12px 18px; }
.pied { position: fixed; left: 0; right: 0; bottom: 0; background: var(--carte); border-top: 1px solid var(--trait); padding: 10px 16px; display: flex; gap: 10px; align-items: center; justify-content: center; flex-wrap: wrap; }
.pied span { color: var(--doux); font-size: 14px; }
#texte { min-height: 90px; font-size: 13px; font-family: ui-monospace, monospace; }
@media (max-width: 560px) { .liste { grid-template-columns: 1fr 110px 40px; } .liste .valeurs { grid-column: 1 / -1; grid-row: 2; } }
</style></head><body>
<div class="page">
  <h1>Fiche des types de Lever</h1>
  <p>La fiche est remplie avec ce que Topo a aujourd'hui. Corrige, ajoute, retire. Ce que tu changes est gardé sur cet appareil. À la fin : « Copier ma réponse », puis colle-la dans la fiche n° 168 de l'Atelier (✎ Écrire…).</p>
  <p>Une <b>liste</b> appartient à sa catégorie. Sorte « Choix » : écris les choix séparés par des virgules. Sorte « Nombre » ou « Texte » : on tape la valeur sur le terrain. Pour chaque <b>type</b>, coche les listes que Topo doit demander.</p>
  <p>Couleur : si une liste « donne la couleur du point » (Nature, pour les réseaux) et que le type la demande, le point prend la <b>couleur du choix</b> (EU rouge, EC bleu…), pas celle du type. La couleur du type ne sert que s'il ne demande pas cette liste.</p>
  <div id="categories"></div>
  <button type="button" class="plus" id="plus-categorie">＋ Catégorie</button>
  <div class="categorie"><h2 style="margin-top:0">Remarques libres</h2><textarea id="remarques" rows="4" placeholder="Tout ce que la fiche ne permet pas de dire"></textarea></div>
  <div class="categorie"><h2 style="margin-top:0">Ma réponse (si « Copier » ne marche pas : tout sélectionner ici, puis copier)</h2><textarea id="texte" readonly></textarea>
    <p style="margin-top:8px"><button type="button" id="depart">↺ Remettre la fiche de départ</button> <span id="confirmer" hidden>Tout ce que tu as changé sera perdu. <button type="button" id="depart-oui">Oui, remettre</button> <button type="button" id="depart-non">Non</button></span></p></div>
</div>
<div class="pied"><button type="button" class="principal" id="copier">Copier ma réponse</button><span id="etat" role="status"></span></div>
<script>
const DEPART = ${JSON.stringify({ categories, remarques: '' })};
const FORMES = ${JSON.stringify(formes)};
const CLE = 'fiche-types-lever-168';
let fiche;
try { fiche = JSON.parse(localStorage.getItem(CLE)) || null; } catch { fiche = null; }
if (!fiche || !Array.isArray(fiche.categories)) fiche = structuredClone(DEPART);
// Fiche commencée avant le 10.12 : les listes « Nature » reçoivent leurs couleurs de départ (rien d'autre ne change).
for (const c of fiche.categories) for (const l of c.listes) if (l.donneCouleur === undefined) { const d = DEPART.categories.find((x) => x.cle === c.cle)?.listes.find((x) => x.nom === l.nom); l.donneCouleur = Boolean(d?.donneCouleur); l.couleurs = { ...(d?.couleurs ?? {}) }; }
const choixDe = (l) => String(l.valeurs ?? '').split(',').map((v) => v.trim()).filter(Boolean);
const e = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const zone = document.querySelector('#categories');
function garder() {
  try { localStorage.setItem(CLE, JSON.stringify(fiche)); } catch { /* pas de mémoire : la fiche marche quand même */ }
  document.querySelector('#texte').value = 'FICHE TYPES n° 168 ' + JSON.stringify(fiche);
}
function dessiner() {
  zone.innerHTML = fiche.categories.map((c, i) => \`<section class="categorie" style="margin-bottom:18px">
    <div class="tete"><input type="text" id="c\${i}-nom" data-c="\${i}" data-champ="nom" value="\${e(c.nom)}" aria-label="Nom de la catégorie"><button type="button" class="croix" data-retirer-categorie="\${i}" style="padding:8px 12px">✕ Retirer la catégorie</button></div>
    <h2>Listes de la catégorie</h2>
    \${c.listes.map((l, j) => \`<div class="liste">
      <input type="text" id="c\${i}-l\${j}-nom" data-c="\${i}" data-l="\${j}" data-champ="nom" value="\${e(l.nom)}" aria-label="Nom de la liste">
      <select id="c\${i}-l\${j}-sorte" data-c="\${i}" data-l="\${j}" data-champ="sorte" aria-label="Sorte de liste">\${[['choix', 'Choix'], ['nombre', 'Nombre'], ['texte', 'Texte']].map(([v, n]) => \`<option value="\${v}" \${l.sorte === v ? 'selected' : ''}>\${n}</option>\`).join('')}</select>
      <input type="text" class="valeurs" id="c\${i}-l\${j}-valeurs" data-c="\${i}" data-l="\${j}" data-champ="valeurs" value="\${e(l.valeurs)}" placeholder="\${l.sorte === 'choix' ? 'Choix séparés par des virgules' : 'Valeur tapée sur le terrain'}" \${l.sorte === 'choix' ? '' : 'disabled'} aria-label="Choix de la liste">
      <button type="button" class="croix" data-retirer-liste="\${i}:\${j}" aria-label="Retirer la liste \${e(l.nom)}">✕</button></div>
      \${l.sorte === 'choix' ? \`<div class="couleurs-liste"><label><input type="checkbox" id="c\${i}-l\${j}-donne" data-c="\${i}" data-l="\${j}" data-donne="1" \${l.donneCouleur ? 'checked' : ''}> « \${e(l.nom)} » donne la couleur du point</label>\${l.donneCouleur ? choixDe(l).map((v, n) => \`<label><input type="color" id="c\${i}-l\${j}-coul\${n}" data-c="\${i}" data-l="\${j}" data-couleur-de="\${e(v)}" value="\${e(l.couleurs?.[v] ?? '#6b7280')}">\${e(v)}</label>\`).join('') : ''}</div>\` : ''}\`).join('')}
    <button type="button" class="plus" data-plus-liste="\${i}">＋ Liste</button>
    <h2>Types</h2>
    <div class="types">\${c.types.map((t, k) => \`<div class="type" style="--c: \${c.listes.some((l) => l.sorte === 'choix' && l.donneCouleur && t.listes.includes(l.nom)) ? 'var(--trait)' : e(t.couleur)}">
      <div class="rang"><input type="text" class="abr" id="c\${i}-t\${k}-abr" data-c="\${i}" data-t="\${k}" data-champ="abr" value="\${e(t.abr)}" maxlength="6" aria-label="Abréviation"><input type="text" id="c\${i}-t\${k}-nom" data-c="\${i}" data-t="\${k}" data-champ="nom" value="\${e(t.nom)}" aria-label="Nom du type"><button type="button" class="croix" style="flex:0 0 36px" data-retirer-type="\${i}:\${k}" aria-label="Retirer le type \${e(t.nom)}">✕</button></div>
      <div class="rang">
        <label class="champ">Point ou ligne<select id="c\${i}-t\${k}-role" data-c="\${i}" data-t="\${k}" data-champ="role"><option value="point" \${t.role === 'point' ? 'selected' : ''}>Point</option><option value="ligne" \${t.role === 'ligne' ? 'selected' : ''}>Ligne</option></select></label>
        <label class="champ">Logo sur le plan<select id="c\${i}-t\${k}-forme" data-c="\${i}" data-t="\${k}" data-champ="forme">\${FORMES.map(([v, n]) => \`<option value="\${v}" \${t.forme === v ? 'selected' : ''}>\${e(n)}</option>\`).join('')}<option value="autre" \${t.forme === 'autre' ? 'selected' : ''}>Autre (le dire en remarque)</option></select></label>
        \${(() => { const d = c.listes.find((l) => l.sorte === 'choix' && l.donneCouleur && t.listes.includes(l.nom)); return d ? \`<span class="champ" style="flex:0 0 78px"><span>Couleur</span><span class="selon">selon \${e(d.nom)}</span></span>\` : \`<label class="champ" style="flex:0 0 50px">Couleur<input type="color" id="c\${i}-t\${k}-couleur" data-c="\${i}" data-t="\${k}" data-champ="couleur" value="\${e(t.couleur)}"></label>\`; })()}
      </div>
      <div class="cases" role="group" aria-label="Listes demandées">\${c.listes.map((l, j) => \`<label><input type="checkbox" id="c\${i}-t\${k}-case\${j}" data-c="\${i}" data-t="\${k}" data-case="\${e(l.nom)}" \${t.listes.includes(l.nom) ? 'checked' : ''}>\${e(l.nom)}</label>\`).join('') || '<span style="color:var(--doux);font-size:14px">Aucune liste dans cette catégorie</span>'}</div>
      \${t.listes.includes('Levé sur') ? \`<label class="champ">Choix de « Levé sur » pour ce type<input type="text" id="c\${i}-t\${k}-levesur" data-c="\${i}" data-t="\${k}" data-champ="leveSur" value="\${e(t.leveSur)}" placeholder="ex. Tampon, FE"></label>\` : ''}
    </div>\`).join('')}</div>
    <p style="margin-top:10px"><button type="button" class="plus" data-plus-type="\${i}">＋ Type dans \${e(c.nom)}</button></p>
  </section>\`).join('');
  document.querySelector('#remarques').value = fiche.remarques ?? '';
  garder();
}
function cible(d) {
  const c = fiche.categories[Number(d.c)];
  return d.t !== undefined ? c.types[Number(d.t)] : d.l !== undefined ? c.listes[Number(d.l)] : c;
}
zone.addEventListener('change', (ev) => {
  const d = ev.target.dataset;
  if (d.case !== undefined) {
    const t = cible(d);
    t.listes = ev.target.checked ? [...new Set([...t.listes, d.case])] : t.listes.filter((n) => n !== d.case);
    return dessiner();
  }
  if (d.donne !== undefined) { const l = cible(d); l.donneCouleur = ev.target.checked; l.couleurs ??= {}; return dessiner(); }
  if (d.couleurDe !== undefined) { const l = cible(d); l.couleurs = { ...(l.couleurs ?? {}), [d.couleurDe]: ev.target.value }; return dessiner(); }
  if (!d.champ) return;
  const objet = cible(d);
  const avant = objet[d.champ];
  objet[d.champ] = ev.target.value.trim();
  // Une liste renommée garde ses coches dans les types de la catégorie.
  if (d.l !== undefined && d.champ === 'nom') for (const t of fiche.categories[Number(d.c)].types) t.listes = t.listes.map((n) => (n === avant ? objet.nom : n));
  dessiner();
});
zone.addEventListener('click', (ev) => {
  const d = ev.target.closest('button')?.dataset;
  if (!d) return;
  if (d.plusListe !== undefined) fiche.categories[Number(d.plusListe)].listes.push({ nom: 'Nouvelle liste', sorte: 'choix', valeurs: '', donneCouleur: false, couleurs: {} });
  else if (d.plusType !== undefined) fiche.categories[Number(d.plusType)].types.push({ abr: '', nom: 'Nouveau type', role: 'point', couleur: '#6b7280', forme: 'rond', listes: [], leveSur: '' });
  else if (d.retirerListe) { const [i, j] = d.retirerListe.split(':').map(Number); const [l] = fiche.categories[i].listes.splice(j, 1); for (const t of fiche.categories[i].types) t.listes = t.listes.filter((n) => n !== l.nom); }
  else if (d.retirerType) { const [i, k] = d.retirerType.split(':').map(Number); fiche.categories[i].types.splice(k, 1); }
  else if (d.retirerCategorie !== undefined) { const c = fiche.categories[Number(d.retirerCategorie)]; if (c.types.length) { document.querySelector('#etat').textContent = 'Retire d\\'abord les types de « ' + c.nom + ' ».'; return; } fiche.categories.splice(Number(d.retirerCategorie), 1); }
  else return;
  dessiner();
});
document.querySelector('#plus-categorie').addEventListener('click', () => { fiche.categories.push({ cle: 'nouvelle-' + Date.now(), nom: 'Nouvelle catégorie', listes: [{ nom: 'Remarque', sorte: 'texte', valeurs: '' }], types: [] }); dessiner(); });
document.querySelector('#remarques').addEventListener('input', (ev) => { fiche.remarques = ev.target.value; garder(); });
document.querySelector('#copier').addEventListener('click', async () => {
  garder();
  const etat = document.querySelector('#etat');
  try { await navigator.clipboard.writeText(document.querySelector('#texte').value); etat.textContent = '✓ Copié : colle-la dans la fiche n° 168 de l\\'Atelier.'; }
  catch { const z = document.querySelector('#texte'); z.focus(); z.select(); etat.textContent = 'Copie refusée ici : le texte est sélectionné en bas de page, copie-le à la main.'; }
});
document.querySelector('#depart').addEventListener('click', () => { document.querySelector('#confirmer').hidden = false; });
document.querySelector('#depart-non').addEventListener('click', () => { document.querySelector('#confirmer').hidden = true; });
document.querySelector('#depart-oui').addEventListener('click', () => { fiche = structuredClone(DEPART); document.querySelector('#confirmer').hidden = true; dessiner(); });
dessiner();
</script></body></html>
`;
const dossier = process.argv[2] ?? '.';
mkdirSync(dossier, { recursive: true });
writeFileSync(join(dossier, 'index.html'), html);
console.log('écrit', join(dossier, 'index.html'), html.length, 'caractères ;', categories.map((c) => `${c.nom} ${c.types.length}`).join(', '));
