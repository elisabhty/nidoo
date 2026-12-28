// La forme des photos du Fil (Elisa, 28 déc.) : une photo en hauteur se voit en grand, et le Fil ne saute pas pour autant.
// Chaque téléphone retient la largeur et la hauteur des photos déjà vues : leur place est réservée, à la bonne taille, avant
// même que le lien privé ou l'image n'arrive. Rien d'autre n'est gardé que le nom du fichier et ses deux mesures.
export type Forme = readonly [largeur: number, hauteur: number]

const CLE = 'nidoo.formes'
const AU_PLUS = 400

/** Le nom du fichier : le même pour le chemin (« maison/abc.jpg ») et pour ses liens privés, qui changent (« …/abc.jpg?token=… »). */
export function nomDePhoto(adresse: string | null | undefined): string | null {
  if (!adresse || /^(data|blob):/.test(adresse)) return null
  return adresse.split(/[?#]/)[0].split('/').pop() || null
}

export const formeValable = (f: unknown): f is Forme =>
  Array.isArray(f) && f.length === 2 && f.every((n) => Number.isFinite(n) && n > 0)

/** On ajoute à la fin ; au-delà de la limite, les plus anciennes s'en vont. */
export function avecForme(formes: ReadonlyMap<string, Forme>, nom: string, f: Forme, auPlus = AU_PLUS): Map<string, Forme> {
  const suite = new Map(formes)
  suite.delete(nom)
  suite.set(nom, f)
  while (suite.size > auPlus) suite.delete(suite.keys().next().value!)
  return suite
}

let formes: Map<string, Forme> | null = null
function lues(): Map<string, Forme> {
  if (formes) return formes
  try {
    const l: unknown = JSON.parse(localStorage.getItem(CLE) ?? '[]')
    formes = new Map((Array.isArray(l) ? l : []).filter((x): x is [string, Forme] => Array.isArray(x) && typeof x[0] === 'string' && formeValable(x[1])))
  } catch {
    formes = new Map()
  }
  return formes
}

export function formeDe(adresse: string | null | undefined): Forme | null {
  const nom = nomDePhoto(adresse)
  return (nom && lues().get(nom)) || null
}

let ecriture = 0
export function retenirForme(adresse: string | null | undefined, f: Forme) {
  const nom = nomDePhoto(adresse)
  if (!nom || !formeValable(f)) return
  const deja = lues().get(nom)
  if (deja && deja[0] === f[0] && deja[1] === f[1]) return
  formes = avecForme(lues(), nom, f)
  // (plusieurs photos arrivent ensemble : une seule écriture)
  window.clearTimeout(ecriture)
  ecriture = window.setTimeout(() => {
    try {
      localStorage.setItem(CLE, JSON.stringify([...lues()]))
    } catch {
      /* plus de place : le Fil marche pareil, sans mémoire */
    }
  }, 400)
}
