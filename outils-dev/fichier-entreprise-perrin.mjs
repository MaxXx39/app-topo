// Fabrique le fichier entreprise Perrin (0.406.0, demande n° 42) : logos Perrin (par défaut), Natalini, Ronchi, couleurs
// Perrin (jaune des engins, bennes orange, toupies bleues) et sous-dossiers de départ d'avant (PERRIN1, PERRIN2, GEOPERRIN).
// Sans listes partagées : l'importer ne remplace aucune liste. À importer une fois dans Réglages › Entreprise.
// Lancer : node outils-dev/fichier-entreprise-perrin.mjs <fichier de sortie .json>
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fichierEntreprise, COULEURS_PERRIN } from '../src/topo/entreprise.js';
import { SOUS_DOSSIERS_PERRIN } from '../src/topo/sous-dossiers.js';

const ici = (nom) => fileURLToPath(new URL(`./entreprise-perrin/${nom}`, import.meta.url));
const image = (nom) => `data:image/jpeg;base64,${readFileSync(ici(nom)).toString('base64')}`;

const entreprise = {
  nom: 'Perrin',
  adresse: { rue: '', npaVille: '', telephone: '', mail: '', site: '' }, // à remplir dans Réglages › Entreprise
  logos: [
    { id: 'perrin', nom: 'Perrin', image: image('logo-perrin.jpg') },
    { id: 'natalini', nom: 'Natalini', image: image('logo-natalini.jpg') },
    { id: 'ronchi', nom: 'Ronchi', image: image('logo-ronchi.jpg') },
  ],
  logoDefaut: 'perrin',
  couleurs: { ...COULEURS_PERRIN },
  sousDossiers: SOUS_DOSSIERS_PERRIN,
};
const sortie = process.argv[2] ?? 'Perrin_entreprise.json';
writeFileSync(sortie, JSON.stringify(fichierEntreprise(entreprise, {}), null, 1));
console.log(`Fichier entreprise Perrin écrit : ${sortie}`);
