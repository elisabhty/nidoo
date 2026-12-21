// On ne conserve que les numéros tirés sur cet appareil, jamais les réponses ni les joueurs.
// La pioche est une file complète : on la consomme dans l'ordre, et on ne la remélange qu'une fois épuisée,
// donc aucune carte ne revient avant que tout le thème soit passé (même si une partie chevauche deux tours).
type File = { file: number[]; pos: number }
const memoire = new Map<string, File>()
// les thèmes dont l'écriture a échoué : le stockage y est périmé, seule la mémoire fait foi
const sansStockage = new Set<string>()

function melanger(cartes: number[]) {
  for (let i = cartes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[cartes[i], cartes[j]] = [cartes[j], cartes[i]]
  }
  return cartes
}

const valide = (ids: unknown, taille: number): ids is number[] =>
  Array.isArray(ids) && ids.length <= taille && new Set(ids).size === ids.length &&
  ids.every((i) => Number.isInteger(i) && i >= 0 && i < taille)

/** Épuiser le thème avant de revoir une carte, même si une partie chevauche deux tours de pioche. */
export function tirerCartes(theme: string, taille: number, nombre: number): number[] {
  const cle = `nidoo.jeux.v2.${theme}.${taille}`
  const toutes = Array.from({ length: taille }, (_, i) => i)
  const n = Math.min(taille, Math.max(0, nombre))
  if (!n) return []
  let etat: File | null = null
  try {
    if (sansStockage.has(cle)) throw new Error('stockage périmé')
    const brut = localStorage.getItem(cle)
    const lu: unknown = brut && JSON.parse(brut)
    if (Array.isArray(lu) && valide(lu, taille)) {
      // Ancien format : les cartes déjà vues, dans l'ordre du tirage. Elles ouvrent la file (déjà consommées),
      // le reste du thème suit, mélangé : l'historique existant reste honoré.
      etat = { file: [...lu, ...melanger(toutes.filter((i) => !lu.includes(i)))], pos: lu.length }
    } else if (lu && typeof lu === 'object') {
      const { file, pos } = lu as Partial<File>
      if (valide(file, taille) && file.length === taille && Number.isInteger(pos) && pos! >= 0 && pos! <= taille) {
        etat = { file: [...file], pos: pos! }
      }
    }
  } catch { /* Stockage privé ou illisible, la session suffit. */ }
  if (!etat) {
    const garde = memoire.get(cle)
    etat = garde && garde.file.length === taille ? { file: [...garde.file], pos: garde.pos } : { file: melanger([...toutes]), pos: 0 }
  }

  const tirage: number[] = []
  while (tirage.length < n) {
    if (etat.pos >= taille) {
      // Nouveau tour : file remélangée entière. Les cartes déjà dans cette partie passent en fin de file
      // (pas de doublon dans la partie) ; à partie neuve, la dernière carte du tour précédent aussi
      // (pas deux fois la même d'affilée).
      const derniere: number = etat.file[taille - 1]
      const differees = new Set<number>(tirage.length ? tirage : [derniere])
      const melangee = melanger([...toutes])
      etat = { file: [...melangee.filter((i) => !differees.has(i)), ...melangee.filter((i) => differees.has(i))], pos: 0 }
    }
    const prendre = Math.min(n - tirage.length, taille - etat.pos)
    tirage.push(...etat.file.slice(etat.pos, etat.pos + prendre))
    etat.pos += prendre
  }
  memoire.set(cle, { file: [...etat.file], pos: etat.pos })
  try { localStorage.setItem(cle, JSON.stringify(etat)) } catch { sansStockage.add(cle) }
  return tirage
}
