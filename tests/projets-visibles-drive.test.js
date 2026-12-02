// 0.398.0 : « Projets visibles » d'un utilisateur : les projets de l'appareil ET ceux de Google Drive (retour du 02.12, Topo Bureau).
import { describe, expect, it } from 'vitest';
import { reunirProjetsVisibles } from '../src/materiel/utilisateurs.js';

describe('projets pour la fenêtre « Projets visibles »', () => {
  it('ajoute les projets du Drive pas encore sur cet appareil (marqués drive), sans doublon', () => {
    const locaux = [{ id: 'p1', nom: '10203 Chantier A' }];
    const drive = [{ projetId: 'p1', titre: '10203 Chantier A' }, { projetId: 'p2', titre: '10500 Chantier B' }, { projetId: '', titre: 'cassé' }];
    const l = reunirProjetsVisibles(locaux, drive);
    expect(l.map((p) => p.id)).toEqual(['p1', 'p2']);
    expect(l.find((p) => p.id === 'p1').drive).toBeUndefined();
    expect(l.find((p) => p.id === 'p2')).toEqual({ id: 'p2', nom: '10500 Chantier B', drive: true });
  });

  it('sans Drive : seulement ceux de l\'appareil ; projet à plusieurs affaires = une entrée par affaire', () => {
    const l = reunirProjetsVisibles([{ id: 'p1', nom: 'X', affaires: [{ id: 'a', numero: '101' }, { id: 'b', numero: '102' }] }]);
    expect(l.map((p) => p.cleDossier)).toEqual(['p1#a', 'p1#b']);
    expect(reunirProjetsVisibles([], undefined)).toEqual([]);
  });
});
