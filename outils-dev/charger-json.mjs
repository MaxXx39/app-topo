// Outil pour Claude : permet à node de lire les « import x from './fichier.json' » de l'appli (comme Vite) sans
// « with { type: 'json' } ». Usage : node --import ./outils-dev/charger-json.mjs outils-dev/<outil>.mjs
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export async function load(url, ctx, suite) {
  if (url.endsWith('.json')) return suite(url, { ...ctx, importAttributes: { type: 'json' } });
  return suite(url, ctx);
}`));
