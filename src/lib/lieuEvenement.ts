// Le lieu d'un événement en trois parties (Elisa, 3 déc. : « la recherche d'adresse peut faire perdre les
// informations complémentaires ») : un nom (« Chez Mamie »), une adresse (cherchée dans la liste), un complément
// (résidence, étage, appartement). Gardés dans la même colonne qu'avant, une partie par ligne ; un lieu d'une seule
// ligne (tous les anciens) se lit comme avant. Sans adresse ni lieu enregistré, pas d'itinéraire : on ne sait pas où
// c'est.

export type LieuSaisi = { nom: string; adresse: string; complement: string }
export const LIEU_VIDE: LieuSaisi = { nom: '', adresse: '', complement: '' }

const propre = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim()

/** Le texte à garder : rien → null ; une seule partie, l'adresse ou le nom → une ligne (comme avant). */
export function composerLieu(l: LieuSaisi): string | null {
  const nom = propre(l.nom)
  const adresse = propre(l.adresse)
  const complement = propre(l.complement)
  if (!nom && !adresse && !complement) return null
  if (!complement && (!nom || !adresse)) return nom || adresse
  return `${nom}\n${adresse}\n${complement}`.replace(/\n+$/, '').slice(0, 200)
}

/** Les trois parties d'un lieu gardé. Une ligne : c'est l'adresse (ou un nom, ou une de nos adresses, comme avant). */
export function lireLieu(texte: string | null | undefined): LieuSaisi {
  const t = (texte ?? '').trim()
  if (!t) return { ...LIEU_VIDE }
  if (!t.includes('\n')) return { nom: '', adresse: t, complement: '' }
  const [nom = '', adresse = '', complement = ''] = t.split('\n').map(propre)
  return { nom, adresse, complement }
}

/** Le lieu sur une ligne (le calendrier, le partage, une notification) : « Chez Mamie, 3 rue des Lilas, Annecy, Bât. B ». */
export function lieuUneLigne(texte: string | null | undefined): string {
  const l = lireLieu(texte)
  const adresseRedit = l.nom && l.adresse && l.adresse.toLowerCase().startsWith(l.nom.toLowerCase())
  return [adresseRedit ? '' : l.nom, l.adresse, l.complement].filter(Boolean).join(', ')
}

/** Le lieu en court (une liste, l'écran verrouillé) : son nom, sinon le début de l'adresse. */
export function lieuCourt(texte: string | null | undefined): string {
  const l = lireLieu(texte)
  return l.nom || l.adresse.split(',')[0].trim() || l.complement
}

const plat = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

/** La ville d'une adresse (« …, 77127 Lieusaint » → « Lieusaint ») ; '' si on ne la trouve pas. */
export function villeDe(adresse: string): string {
  const parts = adresse.split(',').map((x) => x.trim()).filter(Boolean)
  if (parts.length < 2) return ''
  const ville = parts[parts.length - 1].replace(/\b\d{4,5}\b/g, '').replace(/\s+/g, ' ').trim()
  return /^(france|belgique|suisse)$/i.test(ville) && parts.length > 2 ? villeDe(parts.slice(0, -1).join(', ')) : ville
}

/** Dans une liste, une adresse trop longue (deux ou trois lignes de violet sous le titre) se dit par sa ville : la
 *  fiche donne l'adresse entière, et un toucher ouvre l'itinéraire (Elisa, 19 déc. : « trop de couleur »). */
export function lieuDansListe(texte: string, max = 34): string {
  return texte.length > max ? villeDe(texte) || texte : texte
}

/** Le lieu écrit sous le titre de l'événement. Quand il porte le même nom (« Gulli Parc Carré Sénart »), la suite de
 *  son adresse, plus utile que le nom écrit deux fois ; '' quand il n'y a rien de plus à dire. */
export function lieuSousTitre(texte: string | null | undefined, titre: string): string {
  const court = lieuCourt(texte)
  if (!court || plat(court) !== plat(titre)) return court
  const l = lireLieu(texte)
  const [debut, ...suite] = l.adresse.split(',')
  return (plat(debut) === plat(titre) ? suite.join(',') : l.adresse).trim() || l.complement
}
