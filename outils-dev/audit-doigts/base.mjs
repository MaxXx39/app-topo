import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
export const SORTIE = '/tmp/audit-doigts/';
const PONT = readFileSync(new URL('../../windows/Topo/pont-windows.js', import.meta.url), 'utf8');
export const E0 = 2500000, N0 = 1117000;
export const etat = (est, nord) => ({ connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est, nord, altitude: 400 } });
export async function ouvrir({ mode = 'expert', l = 1113, h = 696, dsf = 1 } = {}) {
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: l, height: h }, deviceScaleFactor: dsf, hasTouch: true, baseURL: 'http://localhost:4173/app-topo/' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('ERREUR PAGE', e.message));
  await page.route((url) => url.hostname !== 'localhost', (r) => r.abort());
  await page.addInitScript((m) => { if (!localStorage.getItem('topo-reglages')) localStorage.setItem('topo-reglages', JSON.stringify({ mode: m })); }, mode);
  await page.addInitScript(({ code }) => {
    window.__messagesWindows = [];
    window.chrome = { webview: { postMessage: (m) => window.__messagesWindows.push(m), addEventListener() {} } };
    new Function(code.replace('/*DEPART*/ {}', JSON.stringify({ bureau: false, version: 'essai' })))();
  }, { code: PONT });
  await page.goto('./');
  await page.locator('.tuile-appli').first().waitFor();
  return { nav, page };
}
export async function points(page) {
  const txt = ['1\t2500000.000\t1117000.000\t400.000', '2\t2500020.000\t1117000.000\t399.800', '3\t2500040.000\t1117000.000\t399.600', '4\t2500020.000\t1117010.000\t401.000', '5\t2500010.000\t1117015.000\t401.200'].join('\r\n');
  await page.locator('input[data-champ="fichier-points"]').setInputFiles({ name: 'cana.txt', mimeType: 'text/plain', buffer: Buffer.from(txt) });
  await page.locator('dialog[open] button', { hasText: 'Liste de points' }).click();
  await page.keyboard.press('Escape');
}

// ---- Mesure des zones à toucher ----
export let MM = 150.8 / 1113; export const reglerLargeur = (l) => { MM = 150.8 / l; }; // tablette 7" 16:10 : 150,8 mm de large pour 1113 points de l'appli
export async function mesurer(page, nom, { dsf2 = true } = {}) {
  await page.evaluate(() => { const m = document.querySelector('#message-flottant'); if (m) m.hidden = true; });
  const liste = await page.evaluate((MM) => {
    const SEL = 'button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [onclick], [tabindex]:not([tabindex="-1"]), label';
    const vus = new Set(); const sortie = [];
    const L = innerWidth, H = innerHeight;
    const tous = [...document.querySelectorAll('body *')];
    const candidats = [];
    for (const e of tous) {
      if (e.closest('.__audit')) continue;
      const st = getComputedStyle(e);
      if (st.visibility === 'hidden' || st.display === 'none' || st.pointerEvents === 'none') continue;
      let ok = e.matches(SEL);
      if (!ok && st.cursor === 'pointer') { const p = e.parentElement; ok = !p || getComputedStyle(p).cursor !== 'pointer'; }
      if (!ok) continue;
      if (e.tagName === 'LABEL' && !(e.querySelector('input,select') || e.htmlFor)) continue;
      if (e.closest('svg') && !e.closest('button')) continue;
      candidats.push(e);
    }
    for (const e of candidats) {
      // garder le plus haut élément interactif (bouton plutôt que son contenu ; label plutôt que sa case)
      const parent = candidats.find((c) => c !== e && c.contains(e));
      const vraiControle = e.matches('button, a[href], select, textarea, [role=button], input') && !(parent && parent.tagName === 'LABEL') && !(parent && parent.matches('button, a[href]'));
      if (parent && !vraiControle) continue;
      let opaque = true; for (let a = e; a && a !== document.body; a = a.parentElement) if (+getComputedStyle(a).opacity < 0.05) opaque = false;
      if (!opaque) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      if (r.right < 2 || r.bottom < 2 || r.left > L - 2 || r.top > H - 2) continue;
      const cx = Math.min(L - 1, Math.max(0, r.left + r.width / 2)), cy = Math.min(H - 1, Math.max(0, r.top + r.height / 2));
      const dessus = document.elementFromPoint(cx, cy);
      if (!dessus || !(e.contains(dessus) || dessus.contains(e))) continue;
      if (dessus !== e && !e.contains(dessus) && (dessus === document.body || dessus === document.documentElement)) continue;
      const petit = Math.min(r.width, r.height);
      const texte = (e.innerText || e.getAttribute('aria-label') || e.title || e.value || e.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 40);
      sortie.push({ x: Math.round(r.left), y: Math.round(r.top), l: Math.round(r.width), h: Math.round(r.height), mm: +(petit * MM).toFixed(1), lmm: +(r.width * MM).toFixed(1), hmm: +(r.height * MM).toFixed(1), texte, balise: e.tagName.toLowerCase(), classe: (e.className && e.className.baseVal === undefined ? e.className : '').toString().slice(0, 60), aria: e.getAttribute('aria-label') || e.title || '' });
    }
    return sortie;
  }, MM);
  // Cadres : rouge < 6 mm, orange 6 à 7,5 mm
  await page.evaluate((liste) => {
    const c = document.createElement('div'); c.className = '__audit'; c.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none';
    let n = 0;
    for (const b of liste) {
      const rouge = b.mm < 6, orange = !rouge && b.mm < 7.5;
      if (!rouge && !orange) continue;
      const d = document.createElement('div');
      d.style.cssText = `position:absolute;left:${b.x - 2}px;top:${b.y - 2}px;width:${b.l + 4}px;height:${b.h + 4}px;box-sizing:border-box;border:${rouge ? '2.5px solid #e11d48' : '2px dashed #f59e0b'};border-radius:6px;`;
      c.appendChild(d);
      if (rouge) {
        b.n = ++n;
        const e = document.createElement('div'); e.textContent = String(b.n);
        const ex = Math.max(0, Math.min(innerWidth - 16, b.x - 8)), ey = Math.max(0, b.y - 9);
        e.style.cssText = `position:absolute;left:${ex}px;top:${ey}px;min-width:15px;height:15px;padding:0 2px;box-sizing:border-box;background:#e11d48;color:#fff;font:700 10px/15px system-ui,sans-serif;text-align:center;border-radius:8px;box-shadow:0 0 0 1px #fff`;
        c.appendChild(e);
      }
    }
    const dd = [...document.querySelectorAll('dialog[open]')].filter((d) => d.matches(':modal')); (dd.length ? dd[dd.length - 1] : document.body).appendChild(c);
    window.__numeros = liste.map((b) => b.n || 0);
  }, liste);
  const numeros = await page.evaluate(() => window.__numeros);
  liste.forEach((b, i) => { if (numeros[i]) b.n = numeros[i]; });
  await page.screenshot({ path: SORTIE + nom + '.png' });
  await page.evaluate(() => document.querySelectorAll('.__audit').forEach((x) => x.remove()));
  await page.screenshot({ path: SORTIE + nom + '-nu.png' });
  const { writeFileSync } = await import('node:fs');
  writeFileSync(SORTIE + nom + '.json', JSON.stringify(liste, null, 1));
  const rouges = liste.filter((b) => b.mm < 6), oranges = liste.filter((b) => b.mm >= 6 && b.mm < 7.5);
  console.log(`== ${nom} : ${liste.length} zones, ${rouges.length} rouges, ${oranges.length} oranges`);
  for (const b of rouges) console.log(`  ${b.n}. ${b.lmm}×${b.hmm} mm (${b.l}×${b.h}) <${b.balise}.${b.classe.split(' ')[0]}> « ${b.texte || b.aria} »`);
  return liste;
}
export const gnss = (page, x, y) => page.evaluate((e) => { window.recevoirEtatRecepteur(e); const p = JSON.stringify({ ok: true, point: { est: e.position.est, nord: e.position.nord, altitude: e.position.altitude, precisionH: 0.01, precisionV: 0.01, qualite: 4, ageCorrections: 1, nbSatellites: 22 } }); window.AppliAndroid.prendrePoint = () => p; }, etat(E0 + x, N0 + y));
export const boutons = async (page) => console.log((await page.evaluate(() => [...document.querySelectorAll('button, .bouton-nature, [role=button]')].filter(b => !b.closest('.clavier-topo') && b.offsetParent && b.getBoundingClientRect().width && b.getBoundingClientRect().top < innerHeight).map(b => (b.innerText || b.title || b.getAttribute('aria-label') || '?').trim().replace(/\s+/g, ' ').slice(0, 25) + '[' + (b.className + '').split(' ')[0] + ']'))).join(' | '));
export const photo = (page, n) => page.screenshot({ path: SORTIE + 'x-' + n + '.png' });
