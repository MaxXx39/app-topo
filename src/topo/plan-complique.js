// Plan DXF / DWG « compliqué » (demande du 02.12, Atelier « Import DWG/DXF compliqué ») : plutôt que de mal le montrer,
// Topo prévient et conseille de le nettoyer avant dans AutoCAD. Critères choisis par l'utilisateur : objets que Topo ne
// sait pas lire (masques, images…) et très gros plan. Les calques verrouillés ne comptent pas (décision du 02.12).

/** Au-delà de ce nombre d'objets, le plan est « très gros » (lent, surtout sur une tablette). */
export const OBJETS_MAX_CONSEILLES = 100000;

// Noms en français des objets AutoCAD que Topo ne lit pas (les autres gardent leur nom AutoCAD).
const NOMS_OBJETS = {
  WIPEOUT: 'masque(s) (WIPEOUT)',
  IMAGE: 'image(s)',
  OLE2FRAME: 'objet(s) OLE (Excel, Word…)',
  PDFUNDERLAY: 'PDF attaché(s)',
  DWFUNDERLAY: 'DWF attaché(s)',
  DGNUNDERLAY: 'DGN attaché(s)',
  REGION: 'région(s)',
  '3DSOLID': 'solide(s) 3D',
  BODY: 'corps 3D',
  MESH: 'maillage(s)',
  ACAD_TABLE: 'tableau(x)',
};

/** Nombre avec espaces des milliers (205600 → « 205 600 »). */
const milliers = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/**
 * Problèmes d'un plan lu (lirePlanDxf) : [texte, …] ; vide si le plan est simple.
 * compte.objets = objets lus ; compte.ignores = { TYPE: nombre } des objets pas lus.
 */
export function difficultesDuPlan(plan) {
  const compte = plan?.compte ?? {};
  const raisons = [];
  const ignores = Object.entries(compte.ignores ?? {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  if (ignores.length) {
    const liste = ignores.map(([type, n]) => `${milliers(n)} ${NOMS_OBJETS[type] ?? type}`).join(', ');
    raisons.push(`Objets que Topo ne sait pas lire : ${liste}. Ils manqueront sur le plan (un masque ne cachera rien).`);
  }
  if ((compte.objets ?? 0) > OBJETS_MAX_CONSEILLES) {
    raisons.push(`Très gros plan : ${milliers(compte.objets)} objets (plus de ${milliers(OBJETS_MAX_CONSEILLES)}) : lent, surtout sur une tablette.`);
  }
  return raisons;
}
