// Objet et message des mails envoyés depuis Topo (0.433.0, réponse du 05.12 à la demande n° 86).
// Objet : « affaire · projet · contenu du JJ.MM.AAAA » (ex. « 10203 · Gravière Nord · Points du 05.12.2026 »).
// Message : affaire, projet, fichier joint ; puis l'utilisateur (NOM Prénom (abréviation)) ; puis « Envoyé depuis <appareil>
// le JJ.MM.AAAA à HH:MM ». Ce qui manque (pas d'affaire, pas d'utilisateur…) est simplement laissé de côté.

const deux = (n) => String(n).padStart(2, '0');

/**
 * Ce que le fichier contient, lu dans son nom « affaire_contenu_date.ext » (voir outils/nom-fichier.js) :
 * { contenu (« Points », '' s'il n'y a rien d'autre), date (« 05.12.2026 » ou null) }. affaire : le début du nom à enlever.
 */
export function contenuDuNomFichier(nomFichier, affaire = '') {
  let base = String(nomFichier ?? '').replace(/\.[a-z0-9]{1,5}$/i, '');
  let date = null;
  const finDate = base.match(/_?(\d{4})-(\d{2})-(\d{2})$/);
  if (finDate) {
    date = `${finDate[3]}.${finDate[2]}.${finDate[1]}`;
    base = base.slice(0, finDate.index);
  }
  const debut = String(affaire ?? '').trim().replace(/[\\/:*?"<>|\s]+/g, '_').replace(/^_+|_+$/g, '');
  if (debut && base.toLowerCase().startsWith(`${debut.toLowerCase()}_`)) base = base.slice(debut.length + 1);
  else if (debut && base.toLowerCase() === debut.toLowerCase()) base = '';
  const contenu = base.replace(/_+/g, ' ').trim();
  return { contenu: contenu ? contenu[0].toUpperCase() + contenu.slice(1) : '', date };
}

/**
 * { objet, message } du mail. nomFichier : le fichier joint ; affaire, projet : n° d'affaire et nom du projet ;
 * prefixe : le début du nom du fichier (l'affaire, ou le nom du projet sans affaire) ; utilisateur : « GOYARD Maxime » ;
 * abreviation : « MGO » ; appareil : nom de la tablette ; article : n° du parc ; maintenant : Date.
 */
export function contenuDuMail({ nomFichier, affaire = '', projet = '', prefixe = affaire, utilisateur = '', abreviation = '', appareil = '', article = '', maintenant = new Date() }) {
  const t = (v) => String(v ?? '').trim();
  const jour = `${deux(maintenant.getDate())}.${deux(maintenant.getMonth() + 1)}.${maintenant.getFullYear()}`;
  const { contenu, date } = contenuDuNomFichier(nomFichier, prefixe);
  const quoi = contenu ? `${contenu} du ${date ?? jour}` : nomFichier;
  const objet = [t(affaire), t(projet), quoi].filter(Boolean).join(' · ');
  const haut = [];
  if (t(affaire)) haut.push(`Affaire : ${t(affaire)}`);
  if (t(projet)) haut.push(`Projet : ${t(projet)}`);
  haut.push(`Fichier joint : ${nomFichier}`);
  const bas = [];
  if (t(utilisateur) || t(abreviation)) bas.push([t(utilisateur), t(abreviation) ? `(${t(abreviation)})` : ''].filter(Boolean).join(' '));
  const ou = t(appareil) || (t(article) ? `l'article ${t(article)}` : 'Topo');
  bas.push(`Envoyé depuis ${ou} le ${jour} à ${deux(maintenant.getHours())}:${deux(maintenant.getMinutes())}`);
  return { objet, message: [...haut, '', ...bas].join('\n') };
}
