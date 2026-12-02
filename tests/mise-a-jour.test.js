import { describe, it, expect } from 'vitest';
import { versionDuTitre, estPlusRecente, versionPubliee, apkPublie, exePublie, exeBureauPublie, sourceMiseAJour, fabricationDuTitre, miseAJourDisponible, EDITION_TEST } from '../src/outils/mise-a-jour.js';

describe('mise à jour de l\'APK', () => {
  it('lit la version dans le titre de la release', () => {
    expect(versionDuTitre('APK Android - dernière version (0.119.0, n° 412, main)')).toBe('0.119.0');
    expect(versionDuTitre('APK Android - dernière version (0.118.3, n° 12, claude/x)')).toBe('0.118.3');
    expect(versionDuTitre('sans numéro')).toBe(null);
  });

  it('compare les versions chiffre par chiffre', () => {
    expect(estPlusRecente('0.119.0', '0.118.3')).toBe(true);
    expect(estPlusRecente('0.118.10', '0.118.9')).toBe(true);
    expect(estPlusRecente('0.118.3', '0.118.3')).toBe(false);
    expect(estPlusRecente('0.117.9', '0.118.0')).toBe(false);
    expect(estPlusRecente(null, '0.118.0')).toBe(false);
  });

  it('renvoie null sans réseau, la version sinon', async () => {
    expect(await versionPubliee(async () => { throw new Error('hors ligne'); })).toBe(null);
    const lire = async () => ({ ok: true, json: async () => ({ name: 'APK Android - dernière version (0.120.1, n° 5, main)' }) });
    expect(await versionPubliee(lire)).toBe('0.120.1');
  });

  it('donne le lien du fichier qui porte le numéro de version, sinon le lien fixe', async () => {
    const avec = async () => ({ ok: true, json: async () => ({ name: 'APK (0.120.1, n° 5, main)', assets: [{ name: 'Topo.apk', browser_download_url: 'https://x/Topo.apk' }, { name: 'Topo-0.120.1.apk', browser_download_url: 'https://x/Topo-0.120.1.apk' }] }) });
    expect(await apkPublie(avec, false)).toEqual({ version: '0.120.1', fabrication: 5, adresse: 'https://x/Topo-0.120.1.apk' });
    const sans = async () => ({ ok: true, json: async () => ({ name: 'APK (0.120.1, n° 5, main)', assets: [] }) });
    expect((await apkPublie(sans, false)).adresse).toMatch(/Topo\.apk$/);
  });

  it('Topo Tablette : lit la release « windows-derniere-version » et donne le TopoTablette-<version>.exe', async () => {
    const adresses = [];
    const avec = async (adresse) => {
      adresses.push(adresse);
      return { ok: true, json: async () => ({ name: 'Windows - dernière version (0.277.0, n° 3, main)', assets: [{ name: 'Topo.exe', browser_download_url: 'https://x/Topo.exe' }, { name: 'Topo-0.277.0.exe', browser_download_url: 'https://x/Topo-0.277.0.exe' }, { name: 'TopoTablette-0.277.0.exe', browser_download_url: 'https://x/TopoTablette-0.277.0.exe' }] }) };
    };
    expect(await exePublie(avec, false)).toEqual({ version: '0.277.0', fabrication: 3, adresse: 'https://x/TopoTablette-0.277.0.exe' });
    expect(adresses[0]).toMatch(/windows-derniere-version$/);
    const sans = async () => ({ ok: true, json: async () => ({ name: 'Windows (0.277.0, n° 3, main)', assets: [] }) });
    expect((await exePublie(sans, false)).adresse).toMatch(/windows-derniere-version\/TopoTablette\.exe$/);
  });

  it('Topo Bureau (0.277.0) : release « bureau-derniere-version », TopoBureau-<version>.exe', async () => {
    const adresses = [];
    const avec = async (adresse) => {
      adresses.push(adresse);
      return { ok: true, json: async () => ({ name: 'Topo Bureau - dernière version (0.277.0, n° 4, main)', assets: [{ name: 'TopoBureau-0.277.0.exe', browser_download_url: 'https://x/TopoBureau-0.277.0.exe' }] }) };
    };
    expect(await exeBureauPublie(avec, false)).toEqual({ version: '0.277.0', fabrication: 4, adresse: 'https://x/TopoBureau-0.277.0.exe' });
    expect(adresses[0]).toMatch(/bureau-derniere-version$/);
    const sans = async () => ({ ok: true, json: async () => ({ name: 'Topo Bureau (0.277.0)', assets: [] }) });
    expect((await exeBureauPublie(sans, false)).adresse).toMatch(/bureau-derniere-version\/TopoBureau\.exe$/);
  });

  // 0.387.0 : versions de test (Topo Android Test, Topo Tablette Windows Test, Topo Bureau Test).
  it('sait si elle est une version de test (TOPO_TEST=1 à la fabrication)', () => {
    expect(EDITION_TEST).toBe(process.env.TOPO_TEST === '1');
  });

  it('une version de test cherche ses mises à jour dans les releases de test, la vraie dans les siennes', () => {
    expect(sourceMiseAJour('apk', true)).toEqual({ release: 'https://api.github.com/repos/MaxXx39/app-topo/releases/tags/apk-test', prefixe: 'TopoTest', extension: 'apk', fixe: 'https://github.com/MaxXx39/app-topo/releases/download/apk-test/TopoTest.apk' });
    expect(sourceMiseAJour('tablette', true).fixe).toMatch(/windows-test\/TopoTabletteTest\.exe$/);
    expect(sourceMiseAJour('bureau', true).fixe).toMatch(/windows-test\/TopoBureauTest\.exe$/);
    expect(sourceMiseAJour('apk', false).fixe).toMatch(/apk-derniere-version\/Topo\.apk$/);
    expect(sourceMiseAJour('tablette', false).fixe).toMatch(/windows-derniere-version\/TopoTablette\.exe$/);
    expect(sourceMiseAJour('bureau', false).fixe).toMatch(/bureau-derniere-version\/TopoBureau\.exe$/);
  });

  it('Topo Android Test : release « apk-test », fichier TopoTest-<version>.apk', async () => {
    const adresses = [];
    const lire = async (adresse) => {
      adresses.push(adresse);
      return { ok: true, json: async () => ({ name: 'Topo Android Test (0.385.0, n° 950, ccr-x)', assets: [{ name: 'TopoTest-0.385.0.apk', browser_download_url: 'https://x/TopoTest-0.385.0.apk' }] }) };
    };
    expect(await apkPublie(lire, true)).toEqual({ version: '0.385.0', fabrication: 950, adresse: 'https://x/TopoTest-0.385.0.apk' });
    expect(adresses[0]).toMatch(/tags\/apk-test$/);
  });

  it('lit le numéro de fabrication dans le titre', () => {
    expect(fabricationDuTitre('Topo Android Test (0.385.0, n° 950, ccr-x)')).toBe(950);
    expect(fabricationDuTitre('Topo Bureau (0.277.0)')).toBe(null);
  });

  it('propose la mise à jour : version plus récente ; en test, aussi la même version fabriquée plus tard', () => {
    expect(miseAJourDisponible({ version: '0.386.0', fabrication: 1 }, '0.385.0', 900, false)).toBe(true);
    expect(miseAJourDisponible({ version: '0.385.0', fabrication: 960 }, '0.385.0', 950, false)).toBe(false);
    expect(miseAJourDisponible({ version: '0.385.0', fabrication: 960 }, '0.385.0', 950, true)).toBe(true);
    expect(miseAJourDisponible({ version: '0.385.0', fabrication: 950 }, '0.385.0', 950, true)).toBe(false);
    expect(miseAJourDisponible({ version: '0.385.0', fabrication: 960 }, '0.385.0', 0, true)).toBe(false);
    expect(miseAJourDisponible({ version: '0.384.0', fabrication: 999 }, '0.385.0', 950, true)).toBe(false);
    expect(miseAJourDisponible(null, '0.385.0', 950, true)).toBe(false);
  });
});
