import { describe, it, expect } from 'vitest';
import {
  ajouterJours, calendrier, jourOuvre, ajouterOuvres, ecartOuvres, dureeOuvres, calculerPlanning, finDuPlanning, suivantesDe,
  lireMsProjectXml, lireCsvPlanning, lireDate, importerTaches, estDateIso, aujourdhuiIso,
} from '../src/topo/planning.js';

// Lundi 07.12.2026 … vendredi 11.12.2026 ; vendredi 25.12.2026 = Noël.
describe('Planning : jours ouvrés', () => {
  it('dates et jours ouvrés (lundi à vendredi)', () => {
    expect(ajouterJours('2026-12-31', 1)).toBe('2027-01-01');
    expect(estDateIso('2026-02-30')).toBe(false);
    expect(estDateIso('2026-12-09')).toBe(true);
    expect(aujourdhuiIso(new Date(2026, 11, 9, 23, 30))).toBe('2026-12-09');
    expect(jourOuvre('2026-12-12')).toBe('2026-12-14'); // samedi → lundi
    expect(ajouterOuvres('2026-12-10', 2)).toBe('2026-12-14'); // jeudi + 2 = lundi
    expect(ecartOuvres('2026-12-11', '2026-12-14')).toBe(1);
    expect(ecartOuvres('2026-12-14', '2026-12-11')).toBe(-1);
    expect(dureeOuvres('2026-12-07', '2026-12-11')).toBe(5);
  });
  it('samedi travaillé et jours fériés', () => {
    const avecSamedi = calendrier({ samedi: true });
    expect(jourOuvre('2026-12-12', avecSamedi)).toBe('2026-12-12');
    const noel = calendrier({ feries: [{ date: '2026-12-25', nom: 'Noël' }] });
    expect(ajouterOuvres('2026-12-24', 1, noel)).toBe('2026-12-28');
  });
});

describe('Planning : calcul', () => {
  const base = () => [
    { id: 'c1', nom: 'Terrassement', chapitre: true },
    { id: 'a', nom: 'Décapage', duree: 3, debut: '2026-12-07', apres: null, pct: 0 },
    { id: 'b', nom: 'Fouille', duree: 2, apres: 'a', pct: 0 },
    { id: 'c2', nom: 'Gros œuvre', chapitre: true },
    { id: 'c', nom: 'Radier', duree: 4, apres: 'b', pct: 0 },
  ];
  it('dates prévues enchaînées et chapitres', () => {
    const r = calculerPlanning(base(), { aujourdhui: '2026-12-07' });
    expect(r.get('a')).toMatchObject({ ps: '2026-12-07', pe: '2026-12-09', etat: 'encours', retard: 0 });
    expect(r.get('b')).toMatchObject({ ps: '2026-12-10', pe: '2026-12-11', etat: 'avenir' });
    expect(r.get('c')).toMatchObject({ ps: '2026-12-14', pe: '2026-12-17' });
    expect(r.get('c1')).toMatchObject({ ps: '2026-12-07', pe: '2026-12-11', chapitre: true });
    expect(r.get('c2')).toMatchObject({ ps: '2026-12-14', pe: '2026-12-17' });
  });
  it('retard : une tâche à moitié faite décale les suivantes', () => {
    const t = base();
    t[1].pct = 50; // décapage à 50 % le jeudi 10 : il reste 2 jours → fin vendredi 11
    const r = calculerPlanning(t, { aujourdhui: '2026-12-10' });
    expect(r.get('a')).toMatchObject({ e: '2026-12-11', etat: 'retard', retard: 2 });
    expect(r.get('b')).toMatchObject({ s: '2026-12-14', e: '2026-12-15', retard: 2, etat: 'retard' });
    expect(r.get('c').retard).toBe(2);
    expect(finDuPlanning(r)).toMatchObject({ pe: '2026-12-17', e: '2026-12-21', ecart: 2 });
  });
  it('« ne pas décaler » garde les suivantes à leur place', () => {
    const t = base();
    t[1].pct = 50;
    t[1].decalerSuivantes = false;
    const r = calculerPlanning(t, { aujourdhui: '2026-12-10' });
    expect(r.get('b')).toMatchObject({ s: '2026-12-10', e: '2026-12-11', retard: 0 });
  });
  it('tâche finie avec ses vraies dates, avancement du chapitre pondéré', () => {
    const t = base();
    Object.assign(t[1], { pct: 100, reelDebut: '2026-12-07', reelFin: '2026-12-08' });
    const r = calculerPlanning(t, { aujourdhui: '2026-12-09' });
    expect(r.get('a')).toMatchObject({ s: '2026-12-07', e: '2026-12-08', etat: 'fait', retard: -1 });
    expect(r.get('c1').pct).toBeCloseTo(60, 6); // 3 j faits sur 5
  });
  it('une boucle « après » ne bloque pas le calcul', () => {
    const r = calculerPlanning([{ id: 'x', duree: 1, apres: 'y' }, { id: 'y', duree: 1, apres: 'x' }], { aujourdhui: '2026-12-07' });
    expect(r.size).toBe(2);
  });
  it('suivantes d\'une tâche', () => {
    expect(suivantesDe(base(), 'a').sort()).toEqual(['b', 'c']);
  });
});

describe('Planning : import', () => {
  it('MS Project XML : chapitres, durées, liens', () => {
    const xml = `<Project><Tasks>
      <Task><UID>0</UID><Name>Projet</Name><Summary>1</Summary></Task>
      <Task><UID>1</UID><Name>Terrassement</Name><Summary>1</Summary><Start>2026-12-07T08:00:00</Start></Task>
      <Task><UID>2</UID><Name>Décapage &amp; tri</Name><Summary>0</Summary><Start>2026-12-07T08:00:00</Start><Finish>2026-12-09T17:00:00</Finish><Duration>PT24H0M0S</Duration></Task>
      <Task><UID>3</UID><Name>Fouille</Name><Start>2026-12-10T08:00:00</Start><Finish>2026-12-11T17:00:00</Finish><Duration>PT16H0M0S</Duration><PercentComplete>20</PercentComplete><PredecessorLink><PredecessorUID>2</PredecessorUID><Type>1</Type></PredecessorLink></Task>
    </Tasks></Project>`;
    const lues = lireMsProjectXml(xml);
    expect(lues.map((l) => [l.nom, l.chapitre, l.duree])).toEqual([['Terrassement', true, 1], ['Décapage & tri', false, 3], ['Fouille', false, 2]]);
    let n = 0;
    const t = importerTaches(lues, () => `t${++n}`);
    expect(t[2]).toMatchObject({ apres: 't2', pct: 20, debut: '2026-12-10' });
  });
  it('CSV d\'Excel (point-virgule, dates suisses)', () => {
    const csv = 'Tâche;Début;Fin;Durée\nTerrassement;;;\nDécapage;07.12.2026;09.12.2026;\nFouille;10.12.2026;;2\n';
    const lues = lireCsvPlanning(csv);
    expect(lues.map((l) => [l.nom, l.chapitre, l.debut, l.duree])).toEqual([
      ['Terrassement', true, '', 1], ['Décapage', false, '2026-12-07', 3], ['Fouille', false, '2026-12-10', 2],
    ]);
    expect(lireDate('9/12/26')).toBe('2026-12-09');
    expect(lireDate('rien')).toBe('');
  });
});
