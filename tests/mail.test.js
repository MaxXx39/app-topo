// 0.433.0 (n° 86) : objet et message des mails envoyés depuis Topo.
import { describe, it, expect } from 'vitest';
import { contenuDuMail, contenuDuNomFichier } from '../src/topo/mail.js';

const maintenant = new Date(2026, 11, 5, 14, 32);

describe('mail', () => {
  it('contenu lu dans le nom du fichier', () => {
    expect(contenuDuNomFichier('10203_points_2026-12-05.pdf', '10203')).toEqual({ contenu: 'Points', date: '05.12.2026' });
    expect(contenuDuNomFichier('10_203_Gland_plan_chantier_2026-12-01.dxf', '10 203 Gland')).toEqual({ contenu: 'Plan chantier', date: '01.12.2026' });
    expect(contenuDuNomFichier('rapport.pdf', '')).toEqual({ contenu: 'Rapport', date: null });
  });
  it('objet et message complets', () => {
    const m = contenuDuMail({ nomFichier: '10203_points_2026-12-05.pdf', affaire: '10203', projet: 'Gravière Nord', utilisateur: 'GOYARD Maxime', abreviation: 'MGO', appareil: 'Tablette 7', maintenant });
    expect(m.objet).toBe('10203 · Gravière Nord · Points du 05.12.2026');
    expect(m.message).toBe('Affaire : 10203\nProjet : Gravière Nord\nFichier joint : 10203_points_2026-12-05.pdf\n\nGOYARD Maxime (MGO)\nEnvoyé depuis Tablette 7 le 05.12.2026 à 14:32');
  });
  it('sans affaire ni utilisateur ni nom d\'appareil', () => {
    const m = contenuDuMail({ nomFichier: 'Essai_controle_2026-12-05.csv', projet: 'Essai', prefixe: 'Essai', article: '12', maintenant });
    expect(m.objet).toBe('Essai · Controle du 05.12.2026');
    expect(m.message).toBe('Projet : Essai\nFichier joint : Essai_controle_2026-12-05.csv\n\nEnvoyé depuis l\'article 12 le 05.12.2026 à 14:32');
  });
});
