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
