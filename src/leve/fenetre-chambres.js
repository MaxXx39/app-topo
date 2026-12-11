// Fenêtre « Chambres » (0.517.0, demande n° 185, Expert) : la fiche d'une chambre (ses arrivées et ses sorties) ou la
// liste de toutes les chambres du levé, une après l'autre, avec le même tableau. Depuis une ligne : raccorder la
// sortie / l'arrivée à une autre chambre (liste, ou en touchant le plan), poser une pièce (Y, coude, té, réduction)
// sur le tuyau, détacher. En bas : exports (tableau CSV pour Excel, PDF).
import { echapper } from '../outils/echapper.js';
import { formaterNombre } from '../topo/format.js';

const nombre = (v, d = 3) => (Number.isFinite(v) ? (d === 3 ? formaterNombre(v) : v.toFixed(d)) : '—');

/** Les pièces posées d'un tuyau : « Coude 45° · FE ≈ 410.520 » (≈ = FE calculé sur le tuyau, pente régulière), avec ✕. */
function htmlPieces(tuyau, lectureSeule) {
  return (tuyau.pieces ?? []).map((p) => `<span class="piece-tuyau">${echapper(p.texte)}${p.fe != null ? ` · FE ${p.feCalcule ? '≈ ' : ''}${nombre(p.fe)}` : ''}${p.profondeur != null ? ` · prof. ${p.profondeurCalculee ? '≈ ' : ''}${p.profondeur.toFixed(2)}` : ''}${lectureSeule ? '' : `<button type="button" data-action="retirer-piece" data-tuyau="${tuyau.id}" data-piece="${p.id}" aria-label="Retirer la pièce">✕</button>`}</span>`).join('');
}

/** 0.520.0 (n° 188) : les tuyaux qui ne touchent aucune chambre (grille → té, té → bout de tuyau…). */
function htmlAutresTuyaux(tuyaux, lectureSeule) {
  const autres = tuyaux.filter((t) => !t.deChambre);
  if (!autres.length) return '';
  return `<section class="fiche-chambre autres-tuyaux"><h3>Autres tuyaux <span>· sans chambre</span></h3>
    ${autres.map((t) => `<p class="resume-chambre"><b>${echapper(t.de)} → ${echapper(t.a)}</b>${t.texte ? ` · ${echapper(t.texte)}` : ''}${htmlPieces(t, lectureSeule)}
      ${lectureSeule ? '' : `<button type="button" class="bouton-lien" data-action="detacher" data-tuyau="${t.id}">Détacher</button>`}</p>`).join('')}</section>`;
}

/** Le tableau d'une chambre. libres : [{ nom, court, chambre, sens }] (arrivées / sorties pas encore raccordées). */
function htmlChambre(ch, { libres, tuyaux, lectureSeule }) {
  const forme = ch.forme === 'rect' ? 'carrée' : `ronde${ch.diametre ? ` Ø ${ch.diametre.toFixed(2)}` : ''}`;
  const photos = `${ch.photos} photo${ch.photos > 1 ? 's' : ''} (${ch.photosNord} Nord)`;
  const lignes = ch.raccords.map((r) => {
    const tuyau = r.tuyau ? tuyaux.find((t) => t.id === r.tuyau) : null;
    // Une sortie va à une arrivée ; un départ (fourreaux, tuyau simple : 0.519.0) va à un autre départ.
    const possibles = libres.filter((l) => (r.sens === 'depart' ? l.sens === 'depart' : l.sens !== 'depart' && l.sens !== r.sens) && l.chambre !== ch.nom);
    let lien;
    if (tuyau) {
      lien = `<b>${echapper(r.vers ? `${r.vers.chambre} ${r.vers.court}`.trim() : '?')}</b>${tuyau.texte ? ` · ${echapper(tuyau.texte)}` : ''}${htmlPieces(tuyau, lectureSeule)}
        ${lectureSeule ? '' : `<button type="button" class="bouton-lien" data-action="poser-piece">＋ Pièce</button>
        <button type="button" class="bouton-lien" data-action="detacher" data-tuyau="${tuyau.id}">Détacher</button>`}`;
    } else if (lectureSeule) lien = '<em>pas encore raccordée</em>';
    else {
      lien = `<select data-action="lier" data-nom="${echapper(r.nom)}" aria-label="Raccorder ${echapper(r.court)} à"><option value="">Raccorder à…</option>${possibles.map((l) => `<option value="${echapper(l.nom)}">${echapper(`${l.chambre} ${l.court}`)}</option>`).join('')}</select>
        <button type="button" class="bouton-lien" data-action="raccorder-plan" data-nom="${echapper(r.nom)}">sur le plan</button>`;
    }
    return `<tr><th>${r.sens === 'sortie' ? 'Sort.' : r.sens === 'depart' ? 'Dép.' : 'Arr.'}${r.principale ? ' ★' : ''}</th><td><b>${echapper(r.court)}</b></td><td>${r.fourreaux?.length ? echapper(r.fourreaux.map((f) => `${f.nombre}${f.gaine ? ` × ${f.gaine}` : ''}`).join(' + ')) : r.diametre ?? '—'}</td><td>${echapper(r.materiau || '—')}</td>
      <td>${nombre(r.profondeur, 2)}</td><td>${nombre(r.fe)}${r.chute ? `<small> · chute${r.hauteurChute != null ? ` ${r.hauteurChute.toFixed(2)}` : ''}</small>` : ''}</td><td class="lien-chambre">${lien}</td></tr>`;
  }).join('');
  return `<section class="fiche-chambre" data-chambre="${echapper(ch.nom)}">
      <h3><button type="button" class="bouton-lien" data-action="voir" data-nom="${echapper(ch.nom)}" title="Montrer sur le plan">${echapper(ch.nom)}</button> <span>· Chambre ${echapper(forme)}${ch.nature ? ` · ${echapper(ch.nature)}` : ''}</span></h3>
      <p class="resume-chambre">Tampon ${nombre(ch.tampon)} · profondeur ${nombre(ch.profondeur, 2)} · FE ${nombre(ch.fe)} · <span class="${ch.photosNord ? '' : 'manque-nord'}">${photos}</span></p>
      ${ch.raccords.length ? `<table class="table-chambre"><thead><tr><th></th><th>Point</th><th>Ø</th><th>Mat.</th><th>Prof.</th><th>FE</th><th>Vient de / va à</th></tr></thead><tbody>${lignes}</tbody></table>` : '<p class="resume-chambre"><em>Aucune arrivée ni sortie levée</em></p>'}
    </section>`;
}

/**
 * Ouvre la fenêtre. lire() → { chambres (chambresDuLeve), tuyaux: [{ id, de, a, texte, deChambre, pieces: [{ id, texte, fe, feCalcule }] }], nomLeve } relu après chaque
 * changement ; seule : nom de la chambre à montrer seule (sinon toutes) ; lectureSeule ; actions : lier(nom, nomAutre),
 * detacher(idTuyau), poserPiece() (en touchant un tuyau du plan, 0.520.0), retirerPiece(idTuyau, idPiece), raccorderSurPlan(nom ou null),
 * voir(nom), csv(), pdf(). Une action qui renvoie un texte = refus (montré dans la fenêtre).
 */
export function ouvrirFenetreChambres({ lire, seule = null, lectureSeule = false, actions }) {
  document.querySelector('dialog.fenetre-chambres')?.remove();
  const fenetre = document.createElement('dialog');
  fenetre.className = 'fenetre-choix fenetre-chambres';
  let montree = seule;
  let refus = '';
  const dessiner = () => {
    const { chambres, tuyaux, nomLeve } = lire();
    const libres = chambres.flatMap((ch) => ch.raccords.filter((r) => !r.tuyau).map((r) => ({ nom: r.nom, court: r.court, chambre: ch.nom, sens: r.sens })));
    const liste = montree ? chambres.filter((ch) => ch.nom === montree) : chambres;
    fenetre.innerHTML = `
      <h2>${montree ? 'Chambre' : `Chambres (${chambres.length})`} <span class="sous-titre-chambres">${echapper(nomLeve ?? '')}</span></h2>
      ${refus ? `<p class="refus-chambres" role="alert">⚠ ${echapper(refus)}</p>` : ''}
      <div class="liste-chambres">${liste.length ? liste.map((ch) => htmlChambre(ch, { libres, tuyaux, lectureSeule })).join('') : '<p><em>Aucune chambre dans ce levé</em></p>'}${montree ? '' : htmlAutresTuyaux(tuyaux, lectureSeule)}</div>
      <div class="ligne-outils">
        ${montree && chambres.length > 1 ? '<button type="button" class="bouton-secondaire" data-action="toutes">Toutes les chambres</button>' : ''}
        ${lectureSeule ? '' : '<button type="button" class="bouton-secondaire" data-action="raccorder-plan" data-nom="">Raccorder sur le plan</button>'}
        ${lectureSeule || !tuyaux.length ? '' : '<button type="button" class="bouton-secondaire" data-action="poser-piece">Poser une pièce</button>'}
        <button type="button" class="bouton-secondaire" data-action="csv">Tableau (CSV)</button>
        <button type="button" class="bouton-secondaire" data-action="pdf">PDF</button>
        <button type="button" class="bouton" data-action="fermer">Fermer</button>
      </div>`;
  };
  const faire = (resultat) => {
    refus = typeof resultat === 'string' ? resultat : '';
    dessiner();
  };
  fenetre.addEventListener('click', (evenement) => {
    const bouton = evenement.target.closest('button[data-action]');
    if (!bouton) return;
    const { action, nom, tuyau, piece } = bouton.dataset;
    if (action === 'fermer') fenetre.close();
    else if (action === 'toutes') {
      montree = null;
      faire();
    } else if (action === 'csv') actions.csv();
    else if (action === 'pdf') actions.pdf();
    else if (action === 'voir') {
      fenetre.close();
      actions.voir(nom);
    } else if (action === 'raccorder-plan') {
      fenetre.close();
      actions.raccorderSurPlan(nom || null);
    } else if (action === 'poser-piece') {
      fenetre.close();
      actions.poserPiece();
    } else if (action === 'detacher') faire(actions.detacher(tuyau));
    else if (action === 'retirer-piece') faire(actions.retirerPiece(tuyau, piece));
  });
  fenetre.addEventListener('change', (evenement) => {
    const liste = evenement.target.closest('select[data-action]');
    if (!liste || !liste.value) return;
    if (liste.dataset.action === 'lier') faire(actions.lier(liste.dataset.nom, liste.value));
  });
  fenetre.addEventListener('close', () => fenetre.remove());
  dessiner();
  document.body.append(fenetre);
  fenetre.showModal();
  return fenetre;
}
