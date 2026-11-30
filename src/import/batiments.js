// Téléchargement des bâtiments swisstopo (swissBUILDINGS3D, tuiles 3D, 30.11) : on lit l'index (tileset.json),
// on descend vers les petites tuiles .b3dm qui touchent le cercle, on les télécharge et on décompresse
// leur forme 3D (bibliothèque draco3d, chargée seulement au premier import, ~330 Ko).
// Calculs : topo/tuiles3d.js (coordonnées, tuiles) et topo/batiments.js (emprise, cube).
import { zoneDesTuiles, contenusDuTileset, lireB3dm, matriceDuNoeud, sommetEnMn95 } from '../topo/tuiles3d.js';
import { versWgs84Approche } from '../topo/swisstopo.js';

export const INDEX_BATIMENTS = 'https://3d.geo.admin.ch/ch.swisstopo.swissbuildings3d.3d/v1/tileset.json';
export const TUILES_MAX = 150; // au-delà, la zone est trop grande pour l'appareil
const EN_PARALLELE = 6;

let decodeurPret = null;

/** Décodeur Draco (WebAssembly), chargé la première fois. */
export function chargerDecodeurDraco() {
  if (!decodeurPret) {
    decodeurPret = (async () => {
      const [{ default: fabrique }, { default: urlWasm }] = await Promise.all([import('draco3d/draco_decoder_nodejs.js'), import('draco3d/draco_decoder.wasm?url')]);
      const wasmBinary = await (await fetch(urlWasm)).arrayBuffer();
      return fabrique({ wasmBinary });
    })().catch((erreur) => {
      decodeurPret = null;
      throw new Error(`lecteur de formes 3D pas chargé (${erreur.message})`);
    });
  }
  return decodeurPret;
}

/** Fait « en parallèle » les tâches (fonctions asynchrones) : au plus `n` en même temps. Garde l'ordre des résultats. */
async function enParallele(taches, n, quandFini = () => {}) {
  const resultats = new Array(taches.length);
  let suivant = 0;
  let finies = 0;
  await Promise.all(Array.from({ length: Math.min(n, taches.length) }, async () => {
    while (suivant < taches.length) {
      const i = suivant++;
      resultats[i] = await taches[i]();
      quandFini(++finies, taches.length);
    }
  }));
  return resultats;
}

/** fetch avec un message clair en cas d'échec. */
async function demander(chercher, adresse) {
  let reponse;
  try {
    reponse = await chercher(adresse);
  } catch {
    throw new Error('swisstopo injoignable (réseau ?)');
  }
  if (!reponse.ok) throw new Error(`swisstopo a répondu « erreur ${reponse.status} »`);
  return reponse;
}

/** Normalise l'identifiant d'un bâtiment : sans accolades, en majuscules. */
const uuidNet = (u) => String(u ?? '').replace(/[{}]/g, '').toUpperCase();

/**
 * Lit une tuile .b3dm (octets) : une forme par bâtiment, sommets déjà en MN95.
 * Renvoie { formes: [{ sommets (E, N, Z…), triangles, uuid, type, hauteurService, jeu ('2' ou '3' : swissBUILDINGS3D 2.0 ou 3.0) }], ignorees (formes pas lisibles) }.
 * decodeur : module Draco déjà chargé (voir chargerDecodeurDraco).
 */
export function formesDeLaTuile(octets, decodeur, jeu = '') {
  const tuile = lireB3dm(octets);
  const { gltf, bin, rtc, lot } = tuile;
  const groupes = new Map(); // n° de bâtiment de la tuile → { sommets, triangles }
  let ignorees = 0;
  for (const [numeroNoeud, noeud] of (gltf.nodes ?? []).entries()) {
    if (noeud.mesh == null) continue;
    const m = matriceDuNoeud(noeud);
    for (const primitive of gltf.meshes[noeud.mesh].primitives ?? []) {
      const ext = primitive.extensions?.KHR_draco_mesh_compression;
      if (!ext) {
        ignorees++;
        continue;
      }
      const vue = gltf.bufferViews[ext.bufferView];
      const donnees = bin.subarray(vue.byteOffset ?? 0, (vue.byteOffset ?? 0) + vue.byteLength);
      const tampon = new decodeur.DecoderBuffer();
      tampon.Init(new Int8Array(donnees.buffer, donnees.byteOffset, donnees.byteLength), donnees.byteLength);
      const d = new decodeur.Decoder();
      const maillage = new decodeur.Mesh();
      let face = null;
      try {
        const statut = d.DecodeBufferToMesh(tampon, maillage);
        if (!statut.ok()) throw new Error(statut.error_msg());
        const nbPoints = maillage.num_points();
        const position = new decodeur.DracoFloat32Array();
        d.GetAttributeFloatForAllPoints(maillage, d.GetAttributeByUniqueId(maillage, ext.attributes.POSITION), position);
        const lots = new decodeur.DracoFloat32Array();
        d.GetAttributeFloatForAllPoints(maillage, d.GetAttributeByUniqueId(maillage, ext.attributes._BATCHID), lots);
        face = new decodeur.DracoInt32Array();
        const enMn95 = new Map(); // point du maillage → [E, N, Z] (calculé à la demande)
        const sommet = (p) => {
          let s = enMn95.get(p);
          if (!s) {
            const r = sommetEnMn95(m, rtc, position.GetValue(p * 3), position.GetValue(p * 3 + 1), position.GetValue(p * 3 + 2));
            s = [r.est, r.nord, r.altitude];
            enMn95.set(p, s);
          }
          return s;
        };
        for (let f = 0; f < maillage.num_faces(); f++) {
          d.GetFaceFromMesh(maillage, f, face);
          const [a, b, c] = [face.GetValue(0), face.GetValue(1), face.GetValue(2)];
          const numero = Math.round(lots.GetValue(a));
          let g = groupes.get(numero);
          if (!g) {
            g = { sommets: [], triangles: [], index: new Map() };
            groupes.set(numero, g);
          }
          for (const p of [a, b, c]) {
            const cle = `${numeroNoeud}:${p}`; // un point d'un maillage donné (par nœud : sa position)
            let i = g.index.get(cle);
            if (i === undefined) {
              i = g.sommets.length / 3;
              g.sommets.push(...sommet(p));
              g.index.set(cle, i);
            }
            g.triangles.push(i);
          }
        }
        if (nbPoints === 0) ignorees++;
      } finally {
        if (face) decodeur.destroy(face);
        decodeur.destroy(maillage);
        decodeur.destroy(d);
        decodeur.destroy(tampon);
      }
    }
  }
  const formes = [...groupes].map(([numero, g]) => ({
    sommets: Float64Array.from(g.sommets),
    triangles: g.triangles,
    uuid: uuidNet(lot.UUID?.[numero]),
    type: lot.OBJEKTART?.[numero] ?? '',
    hauteurService: lot.Height?.[numero] ?? null,
    jeu,
  }));
  return { formes, ignorees };
}

/**
 * Bâtiments autour de centre { est, nord } (rayon en m) : formes de toutes les tuiles qui touchent le cercle.
 * progres(texte) : message pendant le travail. chercher : fetch (remplacé dans les tests).
 * Renvoie (promesse) { formes, tuiles, ignorees }. Erreur claire si swisstopo ne répond pas.
 */
export async function telechargerBatiments(centre, rayon, progres = () => {}, chercher = (...args) => fetch(...args), decodeur = null) {
  const zone = zoneDesTuiles(centre, rayon, versWgs84Approche);
  progres('Recherche des tuiles de bâtiments…');
  const adressesTuiles = [];
  let aLire = [INDEX_BATIMENTS];
  const lus = new Set();
  for (let niveau = 0; aLire.length > 0 && niveau < 8; niveau++) {
    const nouveaux = [];
    const lectures = await enParallele(aLire.filter((a) => !lus.has(a)).map((adresse) => async () => {
      lus.add(adresse);
      let json;
      try {
        json = await (await demander(chercher, adresse)).json();
      } catch (erreur) {
        if (/swisstopo/.test(erreur.message)) throw erreur;
        throw new Error('index des bâtiments illisible');
      }
      return { adresse, json };
    }), EN_PARALLELE);
    for (const { adresse, json } of lectures) {
      const { tuiles, sousIndex } = contenusDuTileset(json, zone);
      adressesTuiles.push(...tuiles.map((u) => new URL(u, adresse).href));
      nouveaux.push(...sousIndex.map((u) => new URL(u, adresse).href));
    }
    aLire = nouveaux;
    if (adressesTuiles.length > TUILES_MAX) throw new Error(`zone trop grande (${adressesTuiles.length} tuiles) : prends un rayon plus petit`);
  }
  if (adressesTuiles.length === 0) throw new Error('swisstopo n\'a pas de bâtiments pour cette zone');
  const D = decodeur ?? (await chargerDecodeurDraco());
  const formes = [];
  let ignorees = 0;
  await enParallele(adressesTuiles.map((adresse) => async () => {
    const octets = new Uint8Array(await (await demander(chercher, adresse)).arrayBuffer());
    const lu = formesDeLaTuile(octets, D, /\/sb(\d)_0\//.exec(adresse)?.[1] ?? '');
    formes.push(...lu.formes);
    ignorees += lu.ignorees;
  }), EN_PARALLELE, (n, total) => progres(`Téléchargement des bâtiments : tuile ${n} / ${total}…`));
  return { formes, tuiles: adressesTuiles.length, ignorees };
}
