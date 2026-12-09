import { ouvrir, points, SORTIE, mesurer, gnss, boutons, photo } from './base.mjs';
const { nav, page } = await ouvrir({ dsf: 2 });
const pause = (ms = 600) => page.waitForTimeout(ms);
const etape = async (nom, f) => { try { await f(); } catch (e) { console.log('!! RATE', nom, e.message.split('\n')[0].slice(0, 160)); await photo(page, 'rate-' + nom); await boutons(page); } };
const menu = async () => { const b = page.locator('.partie-appli[data-nav="appli"]'); if (await b.count() && await b.isVisible()) { await b.click(); await pause(); } };
const ouvrirAppli = async (a) => { await page.locator(`.tuile-appli[data-appli="${a}"]`).click(); await pause(900); };
const d1 = async (n) => { const d = page.locator('dialog[open]'); if (await d.count()) console.log('DIALOG', n, (await d.first().innerText()).replace(/\s+/g, ' ').slice(0, 200)); };

const E0 = 2500000, N0 = 1117000;
const L = ['0', 'LWPOLYLINE', '8', 'CANA', '62', '1', '38', '399.5', '90', '4', '70', '0'];
for (const [x, y] of [[0, -6], [30, -6], [60, 4], [90, 4]]) L.push('10', String(E0 + x), '20', String(N0 + y));
const DXF = ['0', 'SECTION', '2', 'ENTITIES', ...L, '0', 'ENDSEC', '0', 'EOF'].join('\r\n');

const { lirePlanDxf } = await import('../../src/topo/dxf-plan.js');
const { creerProjet, ecrireFichierProjet } = await import('../../src/projet/projet.js');
{ const { plan } = lirePlanDxf(DXF, 'Plan cana'); const projet = creerProjet('Chantier essai');
  projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-04T10:00:00Z', ...plan, couleur: null, dejaCale: true }];
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'essai.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) }); await pause(1200); }
await points(page); await pause(500); await gnss(page, 12, 4); await pause(300);

await etape('menu', async () => {
  await mesurer(page, 'menu-1');
  await page.evaluate(() => { const z = document.querySelector('.zone-tuiles-applis'); z.scrollTop = z.scrollHeight; }); await pause(300);
  await mesurer(page, 'menu-2');
  await page.evaluate(() => { document.querySelector('.zone-tuiles-applis').scrollTop = 0; });
});
await etape('lever', async () => {
  await ouvrirAppli('lever');
  await mesurer(page, 'lever-1');
  await page.locator('.bouton-nature[data-valeur="stock"]').click(); await pause();
  await mesurer(page, 'clavier-1');
  await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click(); await pause();
  for (const [x, y] of [[12, 4], [16, 5], [15, 9]]) { await gnss(page, x, y); await page.locator('[data-nav="action"][data-cle="prendre"]').click(); await pause(700); }
  await mesurer(page, 'lever-2');
  await page.locator('text=contour · 3 pt(s)').first().click().catch(() => console.log('ligne du levé pas ouverte')); await pause(); await mesurer(page, 'lever-5');
  await page.locator('.fleche-levee-bande').click(); await pause(); await mesurer(page, 'lever-3');
  await page.locator('dialog[open]').getByRole('button', { name: 'Annuler' }).click().catch(() => page.keyboard.press('Escape')); await pause(300);
});
await etape('lever-chantier', async () => {
  await page.locator('.petit-bouton-levee', { hasText: '+' }).click(); await pause();
  await photo(page, 'lc0'); await boutons(page);
  await page.locator('.bouton-nature[data-valeur="chantier"]').click(); await pause();
  const d = page.locator('dialog[open]'); if (await d.count()) { await d.getByRole('button', { name: 'OK' }).first().click(); await pause(); }
  await mesurer(page, 'lever-4');
});


const toucherPoint = async (nom) => { const pos = await page.evaluate((n) => { const t = [...document.querySelectorAll('#plan svg text')].find((x) => x.textContent.trim() === n); const r = t.getBoundingClientRect(); return [r.x, r.y]; }, nom); await page.mouse.click(pos[0] - 4, pos[1] + 22); await pause(800); };
await etape('implanter2', async () => {
  await menu();
  await ouvrirAppli('implanter');
  await mesurer(page, 'imp-1');
  await page.locator('.bouton-outil-accroche', { hasText: 'Liste' }).click(); await pause(); await d1('liste imp'); await mesurer(page, 'imp-9'); await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); await page.locator('.bouton-accroche', { hasText: 'Point' }).first().click().catch(() => {}); await pause();
  await toucherPoint('2');
  await mesurer(page, 'imp-2');
  await page.locator('.bouton-enreg-bande').click(); await pause(900); await gnss(page, 17, 2); await pause(500);
  await mesurer(page, 'imp-3'); await boutons(page);
});
await etape('implanter-liste', async () => {
  await page.locator('.partie-sous').click(); await pause(); await mesurer(page, 'imp-4'); await boutons(page); await d1('sous');
});

await etape('implanter-ligne', async () => {
  await page.getByRole('button', { name: 'Ligne', exact: true }).click(); await pause();
  await mesurer(page, 'imp-5');
  const cadre = await page.locator('#plan .plan-cadre').boundingBox();
  let choisie = false;
  await page.locator('button[title="Tout voir"], button[aria-label="Tout voir"]').first().click().catch(() => {}); await pause();
  for (let y = cadre.y + 120; y < cadre.y + cadre.height - 30 && !choisie; y += 5) { await page.mouse.click(cadre.x + cadre.width * 0.62, y); choisie = (await page.locator('.carte-choix-plan').count()) > 0; }
  console.log('ligne choisie', choisie);
  await mesurer(page, 'imp-6');
  await page.locator('.relais-implanter').first().click(); await pause(); await gnss(page, 20, -3); await pause();
  await mesurer(page, 'imp-7');
  await page.locator('.languette-bandeau').click(); await pause(); await mesurer(page, 'imp-8');
  await page.locator('.languette-bandeau').click(); await pause();
});
await etape('controle', async () => {
  await menu(); await ouvrirAppli('controle'); await d1('controle');
  await mesurer(page, 'ctrl-1');
  const txtC = ['PC1\t2500012.005\t1117004.004\t400.008', 'PC2\t2500030.000\t1117008.000\t400.500'].join('\r\n');
  await page.locator('input[data-champ="fichier-controle"]').first().setInputFiles({ name: 'controle.txt', mimeType: 'text/plain', buffer: Buffer.from(txtC) }); await pause(1000);
  await d1('ctrl'); await photo(page, 'ctrl-a'); await boutons(page);
  await gnss(page, 12, 4); await pause();
  await mesurer(page, 'ctrl-2');
  await page.getByText('PC1', { exact: true }).first().click(); await pause(900); await d1('pc1'); await mesurer(page, 'ctrl-3'); await boutons(page);
  await page.locator('.bouton-retour[title*="Réglages"], .bouton-retour[aria-label*="tol"]').first().click().catch(() => console.log('roue contrôle pas trouvée')); await pause(); await d1('roue'); await mesurer(page, 'pave-1'); await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); await pause();
});
await etape('mesure', async () => {
  await menu(); await ouvrirAppli('mesure'); await d1('mesure');
  await page.locator('button[title="Tout voir"], button[aria-label="Tout voir"]').first().click().catch(() => {}); await pause();
  for (const n of ['1', '3', '5']) await toucherPoint(n).catch((e) => console.log('point', n, 'pas touché'));
  await mesurer(page, 'mes-1'); await boutons(page);
  await page.locator('.languette-mesure').click(); await pause(); await mesurer(page, 'mes-2');
  await page.locator('.languette-mesure').click(); await pause();
});
await etape('reglages', async () => {
  await menu(); await page.locator('.bouton-pied-applis', { hasText: 'Réglages' }).click(); await pause(900); await d1('reglages');
  const onglets = await page.locator('.onglet-reglages').allInnerTexts();
  for (let i = 0; i < onglets.length; i++) {
    await page.locator('.onglet-reglages').nth(i).click(); await pause();
    const d = page.locator('dialog[open]'); if (await d.count() > 1 || (await d.count() && !(await d.first().innerText()).includes('RÉGLAGES'))) { await d1('reg ' + onglets[i]); await photo(page, 'reg-dialog-' + i); await page.keyboard.press('Escape'); await pause(); }
    await photo(page, 'reg-onglet-' + i);
    console.log(await page.evaluate(() => [...document.querySelectorAll('dialog[open] *, .page-reglages, .page-reglages *')].filter(e => e.scrollHeight > e.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(e).overflowY)).map(e => e.tagName + '.' + e.className + ' ' + e.scrollHeight + '/' + e.clientHeight)));
    const [haut, vue] = await page.evaluate(() => { const z = [...document.querySelectorAll('.page-reglages')].find((e) => e.clientHeight > 0); window.__z = z; if (!z) return [1, 1000]; z.scrollTop = 0; return [z.scrollHeight, z.clientHeight]; });
    let k = 0;
    for (let y = 0; (y < haut - vue + 100 || k === 0) && k < 6; y += Math.max(120, vue - 40)) { await page.evaluate((v) => { if (window.__z) window.__z.scrollTop = v; }, y); await pause(250); await mesurer(page, `reg-${i + 1}-${++k}`); }
    console.log('onglet', onglets[i], haut, vue, k);
  }
});
await etape('annotation', async () => {
  await page.locator('.retour-reglages').click().catch(() => {}); await pause();
  await menu(); await ouvrirAppli('annotation'); await d1('annotation');
  await mesurer(page, 'ann-1');
  await page.locator('.bouton-bande-mesure', { hasText: 'GNSS' }).click(); await pause(900); await d1('ann gnss'); await mesurer(page, 'ann-2'); await boutons(page);
  await page.locator('.bouton-engrenage-annotation').click(); await pause(); await d1('ann roue'); await mesurer(page, 'ann-3');  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
});
await nav.close();
