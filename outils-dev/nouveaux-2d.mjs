// Outil pour Claude (0.422.0, demande n° 98) : met dans la bibliothèque livrée (symboles-base.json) les nouveaux 2D choisis
// par l'utilisateur le 03.12 sur les planches : plan2D 'nouveau' = le 2D en traits tiré du modèle 3D réaliste ;
// 'nouveau+texte' = pareil, avec le texte de l'ancien bloc ; 'bloc' = rien ne change. Les grues ('les-deux') sont à part.
// Les engins sont tirés avec le jaune de la bibliothèque (#f5c518) : les couleurs de l'entreprise s'appliquent comme avant.
// Tourelle (pelles) : ses primitives sont mises à la fin et « pivote.depuis » les désigne (elle tourne sur le plan).
// Usage : node --import ./outils-dev/charger-json.mjs outils-dev/nouveaux-2d.mjs            
import { readFileSync, writeFileSync } from 'node:fs';

// les modèles dessinent des images dans un <canvas> : sans navigateur, un faux canvas suffit (seules les formes comptent)
const faux = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : faux), apply: () => faux, set: () => true });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, getContext: () => faux, toDataURL: () => '' }) };
const { MODELES_REALISTES } = await import('../src/vue3d/realiste/index.js');
const { primitivesDuModele, boitePrimitives } = await import('../src/vue3d/realiste/plan-2d.js');
const { versTsl } = await import('../src/topo/couleur-bloc.js');

const chemin = new URL('../src/plans-chantier/symboles-base.json', import.meta.url);
const base = JSON.parse(readFileSync(chemin, 'utf8')); // on peut le relancer : même résultat (l'ancien 2D est dans git, avant la 0.422.0)
const JAUNE = '#f5c518';

/** Primitives des maillages choisis (garder(mesh) vrai), les autres mis de côté le temps du calcul. */
function primitivesDe(objet, garder) {
  const caches = [];
  objet.traverse((o) => { if (o.isMesh && !garder(o) && o.userData.plan !== false) { o.userData.plan = false; caches.push(o); } });
  const p = primitivesDuModele(objet);
  for (const o of caches) delete o.userData.plan;
  return p;
}
const dansTourelle = (o) => { for (let p = o; p; p = p.parent) if (p.userData?.tourelle) return true; return false; };

const JAUNES = ['#f5c518', '#f3cd6b', '#f6dc7a'];
/** Jaune vif (teinte 40–56°) ou orangé (30–40° : l'orange de la bibliothèque) → le jaune de la bibliothèque le plus proche en clarté ; les autres couleurs ne changent pas. */
function jauneConnu(k) {
  const t = versTsl(k);
  if (!t || t.s < 0.55 || t.l < 0.3 || t.l > 0.8) return k;
  if (t.h >= 30 && t.h < 40) return '#f2a20c'; // orangé (bennes) → l'orange de la bibliothèque
  if (t.h < 40 || t.h > 56) return k;
  return JAUNES.reduce((a, b) => (Math.abs(versTsl(b).l - t.l) < Math.abs(versTsl(a).l - t.l) ? b : a));
}

let n = 0;
for (const m of MODELES_REALISTES) {
  if (m.plan2D !== 'nouveau' && m.plan2D !== 'nouveau+texte') continue;
  const i = base.symboles.findIndex((s) => `base:${s.nom}` === m.cle || s.cle === m.cle);
  if (i < 0) { console.log(`pas dans la bibliothèque : ${m.cle}`); continue; }
  const s = base.symboles[i];
  const engin = ['Engins', 'Véhicules'].includes(s.categorie); // les bennes gardent leur orange (comme sur les planches)
  // 0.472.0 (n° 148) : les toupies restent blanches à bande bleue (décision du 01.12), jamais en jaune de l'entreprise.
  const couleurPropre = /toupie/i.test(s.nom);
  const objet = m.creer(engin && !couleurPropre ? { couleur: JAUNE } : {});
  let aTourelle = false, centre = null;
  objet.updateMatrixWorld(true);
  objet.traverse((o) => { if (o.userData?.tourelle) { aTourelle = true; const v = o.getWorldPosition(o.position.clone()); centre = [Math.round(v.x * 1000) / 1000, Math.round(-v.z * 1000) / 1000]; } });
  let prims, pivote = s.pivote;
  if (aTourelle && s.pivote) {
    const bas = primitivesDe(objet, (o) => !dansTourelle(o)), haut = primitivesDe(objet, dansTourelle);
    prims = [...bas, ...haut];
    pivote = { ...s.pivote, depuis: bas.length, centre }; // centre de rotation de la tourelle du modèle 3D
    delete pivote.indices;
  } else prims = primitivesDuModele(objet);
  // les jaunes ombrés du modèle → les jaunes que la bibliothèque sait passer aux couleurs de l'entreprise
  if (engin || /^benne/i.test(s.nom)) for (const p of prims) if (p.g === 'h') p.k = jauneConnu(p.k);
  if (m.plan2D === 'nouveau+texte') prims.push(...s.primitives.filter((p) => p.g === 't'));
  const neuf = { ...s, primitives: prims, plan2D: 'nouveau' }; // la boîte reste celle du bloc (vraies dimensions : un conteneur reste 6,04 × 2,47 m)
  if (pivote) neuf.pivote = pivote;
  base.symboles[i] = neuf;
  const b = boitePrimitives(prims), a = s.boite;
  console.log(`${s.nom} : ${prims.length} primitives, ${(b[2] - b[0]).toFixed(2)} × ${(b[3] - b[1]).toFixed(2)} m (ancien ${(a[2] - a[0]).toFixed(2)} × ${(a[3] - a[1]).toFixed(2)} m)${pivote ? ` · tourelle dès ${pivote.depuis}, centre ${pivote.centre} (avant ${s.pivote?.centre})` : ''}`);
  n++;
}
writeFileSync(chemin, JSON.stringify(base));
console.log(`${n} blocs avec le nouveau 2D`);
