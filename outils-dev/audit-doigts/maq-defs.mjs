// Maquettes : la vraie appli + du CSS (agrandir) ou un panneau ajouté (liste / fenêtre).
const ENTETE_A = `
.entete { height: 124px !important; min-height: 124px !important; align-items: flex-start !important; padding-top: 5px !important; box-sizing: border-box !important; }
.pastille-entete:not([hidden]), .bouton-mode { min-height: 54px !important; min-width: 58px !important; font-size: 1.05rem !important; justify-content: center !important; }
.entete-texte { min-height: 54px !important; }
.bandeaux-recepteur { height: 60px !important; }
.bouton-recepteur-entete { height: 124px !important; width: 124px !important; }
.bouton-recepteur-entete svg { width: 96px !important; height: 96px !important; }
`;
const PLAN_A = `
#plan .puce { min-height: 56px !important; min-width: 64px !important; font-size: 1.05rem !important; }
.plan-cadre button:not(.puce) { min-width: 56px !important; min-height: 56px !important; }
.languette-menu, .languette-bandeau { width: 56px !important; }
.partie-appli, .partie-sous { min-height: 60px !important; }
`;
const COMMUN_A = PLAN_A;
const popup = (titre, items, { colonnes = 3, pied = '' } = {}) => `
(() => { const f = document.createElement('div'); f.className = '__maq';
f.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.4);display:flex;align-items:center;justify-content:center;font-family:inherit';
f.innerHTML = '<div style="background:#fff;border-radius:18px;padding:18px 18px 16px;width:${colonnes === 1 ? 520 : 700}px;box-shadow:0 20px 60px rgba(0,0,0,.35)">'
 + '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px"><b style="font-size:1.25rem">${titre}</b><span style="width:60px;height:60px;border-radius:14px;background:#e5e7eb;display:flex;align-items:center;justify-content:center;font-size:1.6rem;font-weight:700">✕</span></div>'
 + '<div style="display:grid;grid-template-columns:repeat(${colonnes},1fr);gap:10px">'
 + ${JSON.stringify(items)}.map((t, i) => '<div style="min-height:${colonnes === 1 ? 62 : 68}px;border-radius:14px;border:2px solid ' + (t[2] ? '#f59e0b' : '#cbd5e1') + ';background:' + (t[2] ? '#fef3c7' : '#f8fafc') + ';display:flex;flex-direction:column;justify-content:center;padding:6px 16px;' + (${colonnes} === 1 ? '' : 'align-items:center;text-align:center') + '"><b style="font-size:1.12rem">' + t[0] + '</b>' + (t[1] ? '<span style="color:#475569;font-size:.9rem">' + t[1] + '</span>' : '') + '</div>').join('')
 + '</div>${pied}</div>';
document.body.appendChild(f); })();`;

export const MAQ = {
  'menu-1': [
    { nom: 'm-menu-A', css: COMMUN_A + `
      .bouton-bandeau-projet { min-height: 56px !important; min-width: 56px !important; font-size: 1.05rem !important; }
      .puce-dossier { min-height: 52px !important; min-width: 64px !important; font-size: 1.3rem !important; }
      .bouton-partie-projet { min-height: 58px !important; }
      .bouton-pied-applis { min-height: 58px !important; }
      .coche-favori { display: none !important; }
      .bouton-liste-tuile { width: 58px !important; height: 58px !important; }` },
    { nom: 'm-entete-A', css: ENTETE_A },
    { nom: 'm-entete-B', css: PLAN_A + `.pastille-entete, .bouton-mode { display: none !important; } .bandeaux-recepteur { min-height: 56px !important; }`,
      js: `(() => { const p = document.querySelector('.pastille-dossier'); const b = document.createElement('button'); b.className = '__maq'; b.innerHTML = '☰&nbsp; Projet et listes';
        b.style.cssText = 'height:40px;padding:0 18px;border-radius:999px;border:2px solid #fff;background:#2563eb;color:#fff;font:700 1rem inherit;margin-right:8px;white-space:nowrap;align-self:center;position:relative;z-index:100000'; p.parentElement.insertBefore(b, p); })();`
        + popup('Projet et listes', [['📁 Dossier : Tout', 'changer de dossier'], ['📋 Listes : Toutes', 'listes montrées sur le plan'], ['Drive : non connecté', 'toucher pour connecter'], ['✋ Tu as la main', 'toucher pour la rendre'], ['Mode : Expert', 'Base · Intermédiaire · Expert']], { colonnes: 1 }) },
  ],
  'lever-4': [
    { nom: 'm-lever-A', css: COMMUN_A + `
      .chip-chantier { min-height: 58px !important; min-width: 104px !important; font-size: 1.05rem !important; justify-content: center !important; }
      .fleche-chantier { display: none !important; }
      .bouton-crayon-libelles { width: 58px !important; height: 58px !important; position: static !important; font-size: 1.4rem !important; }
      .nom-levee-bande { min-height: 54px !important; }
      .role-leve { min-height: 58px !important; }`,
      js: `(() => { const c = document.querySelector('.chip-chantier').parentElement; c.style.cssText += ';display:flex!important;flex-wrap:wrap!important;overflow:visible!important;gap:8px!important;max-height:none!important'; let p = c.parentElement; for (let i = 0; i < 3 && p; i++, p = p.parentElement) { p.style.overflow = 'visible'; p.style.maxHeight = 'none'; p.style.flexWrap = 'wrap'; } })();` },
    { nom: 'm-lever-B', css: COMMUN_A + `.chip-chantier, .fleche-chantier, .bouton-crayon-libelles { display: none !important; } .role-leve { min-height: 58px !important; } .nom-levee-bande { min-height: 54px !important; }`,
      js: `(() => { const c = document.querySelector('.chip-chantier').parentElement; const b = document.createElement('button'); b.className = '__maq'; b.innerHTML = '<span style="color:#64748b;font-weight:600">Libellé</span>&nbsp; <b>● Libre</b> <span style="margin-left:auto;font-size:1.3rem">▾</span>';
        b.style.cssText = 'display:flex;align-items:center;gap:8px;width:100%;min-height:60px;padding:0 18px;border-radius:14px;border:2px solid #1e293b;background:#fff;font:600 1.1rem inherit'; c.appendChild(b); c.style.display = 'block'; })();`
        + popup('Libellé du point', [['● Libre', '', 1], ['■ Chambre'], ['▣ Grille'], ['● Tuyau'], ['▲ Cap de vanne'], ['◆ Borne'], ['Câble'], ['Fourreau'], ['Bordure']], { colonnes: 3, pied: '<div style="margin-top:12px;min-height:56px;border-radius:14px;background:#f1f5f9;display:flex;align-items:center;justify-content:center;font-weight:700">⚙ Modifier la liste des libellés</div>' }) },
  ],
  'lever-5': [
    { nom: 'm-lever-C', css: COMMUN_A + `
      summary { min-height: 58px !important; display: flex !important; align-items: center !important; }
      .bouton-lien { min-height: 56px !important; min-width: 56px !important; font-size: 1.3rem !important; }
      .bouton-secondaire { min-height: 56px !important; }
      .role-leve { min-height: 58px !important; }
      .nom-levee-bande { min-height: 54px !important; } .fleche-levee-bande { width: 56px !important; height: 56px !important; }` },
  ],
  'imp-1': [
    { nom: 'm-imp-A', css: COMMUN_A + `
      body { --largeur-panneau: 214px !important; }
      .barre-accroche { width: 202px !important; }
      .barre-accroche .accroches { display: grid !important; grid-template-columns: 1fr 1fr !important; }
      .barre-accroche .bouton-accroche { height: 64px !important; }
      .bouton-outil-accroche { min-height: 58px !important; font-size: 1rem !important; }` },
    { nom: 'm-imp-B', css: COMMUN_A + `.bouton-accroche { display: none !important; } .bouton-outil-accroche { min-height: 66px !important; font-size: 1rem !important; }`,
      js: `(() => { const c = document.querySelector('.barre-accroche'); const b = document.createElement('button'); b.className = '__maq'; b.innerHTML = '<span style="font-size:.8rem;opacity:.8">Accroche</span><b style="font-size:1.05rem">◎ Point ▾</b>';
        b.style.cssText = 'display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:86px;width:100%;border-radius:12px;border:0;background:#0f172a;color:#fff;font-family:inherit;margin-bottom:8px'; c.insertBefore(b, c.firstChild); })();`
        + popup('Accroche', [['◎ Point', 'un point levé ou importé', 1], ['Sommet', 'bout d’un trait du plan'], ['Milieu', 'milieu d’un trait'], ['Sur ligne', 'le long d’un trait'], ['Croisement', 'deux traits qui se coupent'], ['Centre', 'centre d’un cercle'], ['Centre pts', 'centre de plusieurs points'], ['Manuel', 'au doigt, avec la loupe']], { colonnes: 2 }) },
  ],
  'imp-3': [
    { nom: 'm-imp-C', css: COMMUN_A + `
      .bouton-suivant, .bouton-retour { min-height: 58px !important; min-width: 64px !important; font-size: 1.05rem !important; }
      .bouton-secondaire { min-height: 58px !important; }
      .coord-h { min-height: 58px !important; display: flex !important; align-items: center !important; } .coord-h input { min-height: 54px !important; font-size: 1.2rem !important; }` },
  ],
  'imp-7': [
    { nom: 'm-imp-D', css: COMMUN_A + `
      .puce-choix { min-height: 58px !important; font-size: 1.05rem !important; }
      .bouton-retour, .bouton-inverser-ligne { min-height: 58px !important; min-width: 64px !important; }
      .bouton-secondaire { min-height: 58px !important; min-width: 64px !important; }
      .case-voir-ligne { min-height: 58px !important; padding: 0 16px !important; font-size: 1.05rem !important; } .case-voir-ligne input { width: 30px !important; height: 30px !important; }` },
  ],
  'ctrl-2': [
    { nom: 'm-ctrl-A', css: COMMUN_A + `
      .photo-point-controle { width: 58px !important; height: 58px !important; }
      .bouton-retour { min-height: 58px !important; min-width: 58px !important; }`,
      js: `console.log('CTRL', document.querySelector('.photo-point-controle').parentElement.outerHTML.slice(0, 700)); document.querySelectorAll('.photo-point-controle').forEach((p) => { const c = p.parentElement; c.style.cssText += ';min-width:250px!important;min-height:84px!important;padding-right:74px!important;position:relative!important'; p.style.cssText += ';position:absolute!important;right:10px!important;top:50%!important;transform:translateY(-50%)!important'; });` },
  ],
  'mes-1': [
    { nom: 'm-mes-A', css: COMMUN_A + `
      .colonne-gauche { padding-left: 204px !important; }
      .barre-accroche-mesure { width: 202px !important; }
      .barre-accroche-mesure .accroches { display: grid !important; grid-template-columns: 1fr 1fr !important; }
      .barre-accroche-mesure .bouton-accroche { height: 64px !important; }
      .bascule-ferme-mesure, .bascule-angles-mesure { min-height: 58px !important; font-size: 1.05rem !important; }
      .bouton-bande-mesure { min-height: 60px !important; }` },
  ],
  'ann-2': [
    { nom: 'm-ann-A', css: COMMUN_A + `
      .bouton-engrenage-annotation { width: 58px !important; height: 58px !important; font-size: 1.5rem !important; }
      .bouton-photo-gps-annotation { min-height: 58px !important; font-size: 1.05rem !important; }
      .ligne-champ-annotation, .ligne-champ-annotation input { min-height: 58px !important; font-size: 1.15rem !important; }
      .ligne-champ-annotation { flex: 1 1 0 !important; }` , js: `(() => { const p = document.querySelector('.ligne-champ-annotation').parentElement; p.style.cssText += ';display:flex!important;flex-direction:row!important;gap:8px!important;align-items:center!important'; })();` , css2: `
      .bouton-bande-mesure { min-height: 60px !important; }
      .pastille-controle { min-height: 40px !important; }` },
  ],
  'reg-1-1': [
    { nom: 'm-reg-A', css: COMMUN_A + `
      .puce-mode { min-height: 58px !important; font-size: 1.05rem !important; }
      .onglet-reglages { min-height: 58px !important; padding-left: 9px !important; padding-right: 9px !important; font-size: .95rem !important; }
      .retour-reglages { min-width: 60px !important; min-height: 58px !important; }` , js: `(() => {
  const t = [...document.querySelectorAll('*')].find((e) => e.children.length === 0 && e.textContent.trim() === 'Boutons de la tablette');
  const z = [...document.querySelectorAll('.page-reglages')].find((e) => e.clientHeight > 0);
  window.__caches = []; for (let e = z.nextElementSibling; e; e = e.nextElementSibling) { window.__caches.push(e); e.style.display = 'none'; }
  const o = [...document.querySelectorAll('.onglet-reglages')].pop(); const n = o.cloneNode(true); n.textContent = 'Tablette'; n.classList.add('__maq'); n.classList.remove('actif'); o.parentElement.appendChild(n);
  if (z) { z.style.maxHeight = 'none'; z.style.height = (innerHeight - z.getBoundingClientRect().top - 14) + 'px'; }
})();` },
  ],
};
