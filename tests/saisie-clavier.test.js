import { describe, it, expect } from 'vitest';
import { touchePave, tamponComplet, tamponFinal, PAVE, PAVE_NUMERO, PAVE_TEXTE, COUCHES_TEXTE, veutDesChiffres, champSaisissable, typeDeClavier, toucheMaj, majApresLettre } from '../src/topo/saisie-clavier.js';

describe('clavier de Topo : pavé de chiffres', () => {
  const taper = (touches, depart = '', remplace = false) => touches.reduce((s, t) => touchePave(s.tampon, t, s.remplace), { tampon: depart, remplace });
  it('chiffres, point et signe', () => {
    expect(taper(['1', '2', '.', '5']).tampon).toBe('12.5');
    expect(taper(['.', '5']).tampon).toBe('0.5');
    expect(taper(['-', '.', '5']).tampon).toBe('-0.5');
    expect(taper(['1', '.', '2', '.', '3']).tampon).toBe('1.23'); // un seul point
    expect(taper(['0', '0', '7']).tampon).toBe('7');
    expect(taper(['5', '-']).tampon).toBe('-5');
    expect(taper(['-', '5', '-']).tampon).toBe('5');
  });
  it('le 1er chiffre remplace la valeur d\'avant, ⌫ l\'efface d\'un coup', () => {
    expect(taper(['7'], '123.4', true).tampon).toBe('7');
    expect(taper(['⌫'], '123.4', true).tampon).toBe('');
    expect(taper(['⌫'], '123.4').tampon).toBe('123.');
  });
  it('nombre complet et valeur finale', () => {
    expect(tamponComplet('12.5')).toBe(true);
    expect(tamponComplet('1.')).toBe(false);
    expect(tamponComplet('-')).toBe(false);
    expect(tamponFinal('1.')).toBe('1');
    expect(tamponFinal('-')).toBe('');
    expect(tamponFinal('-0.5')).toBe('-0.5');
  });
  it('longueur limitée', () => {
    expect(taper(Array(30).fill('1')).tampon).toHaveLength(14);
  });
});

describe('clavier de Topo : dispositions', () => {
  it('chaque touche a un texte et une valeur', () => {
    for (const ligne of [...PAVE, ...PAVE_NUMERO, ...PAVE_TEXTE, ...COUCHES_TEXTE.lettres, ...COUCHES_TEXTE.symboles]) for (const k of ligne) { expect(k.t).toBeTruthy(); expect(k.v).toBeTruthy(); }
  });
  it('AZERTY : les 26 lettres, une seule fois', () => {
    const lettres = COUCHES_TEXTE.lettres.flat().map((k) => k.v).filter((v) => /^[a-z]$/.test(v));
    expect(new Set(lettres).size).toBe(26);
    expect(lettres).toHaveLength(26);
  });
  it('quels champs', () => {
    expect(veutDesChiffres('number', '')).toBe(true);
    expect(veutDesChiffres('text', 'decimal')).toBe(true);
    expect(veutDesChiffres('text', '')).toBe(false);
    expect(champSaisissable({ tagName: 'INPUT', type: 'text' })).toBe(true);
    expect(champSaisissable({ tagName: 'INPUT', type: 'checkbox' })).toBe(false);
    expect(champSaisissable({ tagName: 'INPUT', type: 'text', readOnly: true })).toBe(false);
    expect(champSaisissable({ tagName: 'TEXTAREA' })).toBe(true);
    expect(champSaisissable({ tagName: 'DIV' })).toBe(false);
  });
});

describe('clavier de Topo : 0.384.0', () => {
  it('chiffres à part (pavé à droite), Ø, Calc', () => {
    expect(COUCHES_TEXTE.lettres.flat().some((k) => /^[0-9]$/.test(k.v))).toBe(false);
    expect(PAVE_TEXTE.flat().map((k) => k.v).filter((v) => /^[0-9]$/.test(v))).toHaveLength(10);
    expect(COUCHES_TEXTE.lettres.flat().some((k) => k.v === 'Ø')).toBe(true);
    expect(PAVE.flat().some((k) => k.v === 'calc')).toBe(true);
    expect(PAVE_NUMERO.flat().some((k) => k.v === 'calc')).toBe(false);
    expect(PAVE_NUMERO.flat().some((k) => k.v === '/')).toBe(true); // 0.540.0 : Ø gaine 80/92, pente 5/4
  });
  it('quel clavier', () => {
    expect(typeDeClavier('text', '', 'numero')).toBe('numero');
    expect(typeDeClavier('text', 'text', 'chiffres')).toBe('pave');
    expect(typeDeClavier('number', '', '')).toBe('pave');
    expect(typeDeClavier('text', '', '')).toBe('texte');
  });
  it('⇧ : une fois, verrouillé par deux appuis rapides', () => {
    expect(toucheMaj('non')).toBe('une');
    expect(toucheMaj('une', 200)).toBe('verrou');
    expect(toucheMaj('une', 2000)).toBe('non');
    expect(toucheMaj('verrou', 100)).toBe('non');
    expect(majApresLettre('une')).toBe('non');
    expect(majApresLettre('verrou')).toBe('verrou');
  });
});

describe('clavier en page complète (0.541.0, n° 204)', () => {
  it('OK prend le nom de l\'action, « Suivant ▶ » avant lui s\'il y a une case après', async () => {
    const { touchesDuFormulaire, PAVE, COUCHES_TEXTE } = await import('../src/topo/saisie-clavier.js');
    const bas = touchesDuFormulaire(PAVE, { action: 'Ajouter', suivant: true }).at(-1);
    expect(bas.map((k) => k.v)).toEqual(['0', '.', 'suivant', 'ok']);
    expect(bas.at(-1).t).toBe('Ajouter');
    expect(touchesDuFormulaire(PAVE, { action: 'OK' }).at(-1).map((k) => k.v)).toEqual(['0', '.', 'ok']);
    const lettres = touchesDuFormulaire(COUCHES_TEXTE.lettres, { action: 'Ajouter', suivant: true });
    expect(lettres).toHaveLength(5); // une ligne en plus pour Suivant et l'action
    expect(lettres.at(-1).map((k) => k.t)).toEqual(['Suivant ▶', 'Ajouter']);
    expect(lettres.at(-2).some((k) => k.v === 'ok')).toBe(false);
    expect(touchesDuFormulaire(COUCHES_TEXTE.lettres, { action: 'OK' })).toHaveLength(4); // case seule : comme avant
    expect(PAVE.at(-1).at(-1).t).toBe('OK'); // l'original ne change pas
  });
  it('nom de l\'action d\'un bouton', async () => {
    const { nomAction } = await import('../src/topo/saisie-clavier.js');
    expect(nomAction('+ Ajouter le point')).toBe('Ajouter le point');
    expect(nomAction(' OK ')).toBe('OK');
    expect(nomAction('Enreg.')).toBe('Enreg.');
    expect(nomAction('Créer')).toBe('Créer');
    expect(nomAction('Liste')).toBe('');
    expect(nomAction('Okapi')).toBe('');
  });
});
