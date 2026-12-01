// Liste de départ des utilisateurs (donnée par l'utilisateur le 01.12, doublons retirés). Sert au bouton
// « Ajouter la liste de départ » de Matériel › Utilisateurs : on ne remplace rien, on ajoute ceux qui manquent.
import { separerNomPrenom, abreviationPour } from './utilisateurs.js';

export const NOMS_DEPART = [
  'BORGES CORREIA Manuel Mario', 'REBOREDO Paulo Jorge', 'RIBEIRO Fernando', 'MICHEL-GROSJEAN Paul', 'SALAZAR Elisio',
  'REBOREDO BORGES Mario José', 'GAUSSET Quentin', 'MICHEL Nicolas', 'LAGIOIA Bruno', 'SANTOS Michel', 'REGADAS Joaquim',
  'CARDOSO Victor', 'VAUTRIN Thibault', 'VRANOVCI Shemsedin', 'DA COSTA SILVA Paulo Junior', 'RODRIGUES Filipe',
  'RODRIGUEZ José-Luis', 'DE MATOS Stephan', 'PEREIRA MONTEIRO Paulo Antonio', 'ALMEIDA DA SILVA Daniel',
  'DI CAPRIO Guiseppe', 'MAERKI Didier', 'MAIRE Alan', 'BETTELINI Cedric', 'VUILLERMET Thomas', 'LE BIHAN Thomas',
  'GENTILE Luigi', 'MOURA Antonio', 'DE SOUSA FERNANDES Marco André', 'TEIXEIRA CARVALHO Rui', 'MONTEIRO MESQUITA Jose',
  'FERREIRA DE MOURA Ivan', 'GUERIN Cedric', 'VILLAVERDE Jose', 'TEIXEIRA MARQUES Carlos Alberto', 'DE ALMEIDA Joaquim',
  'PINTO MONTEIRO José', 'FROSSARD Fabrice', 'GAMEIRO Leonel', 'BOLE Tanguy', 'SCULO Nicolas',
];

/** Utilisateurs de départ { id, nom, prenom, abreviation, dossiers: null, projets: [] }. */
export function utilisateursDeDepart() {
  return NOMS_DEPART.map((texte, i) => {
    const { nom, prenom } = separerNomPrenom(texte);
    return { id: `util-depart-${i + 1}`, nom, prenom, abreviation: abreviationPour(nom, prenom), dossiers: null, projets: [] };
  });
}

/** Ajoute à `liste` les personnes de départ qui n'y sont pas déjà (même nom + prénom, majuscules ignorées). */
export function ajouterDepart(liste) {
  const cle = (u) => `${u.nom} ${u.prenom}`.trim().toLowerCase();
  const deja = new Set((liste ?? []).map(cle));
  return [...(liste ?? []), ...utilisateursDeDepart().filter((u) => !deja.has(cle(u)))];
}
