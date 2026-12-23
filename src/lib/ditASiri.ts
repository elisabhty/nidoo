// Ce que Siri a gardé (src/lib/siri.ts) → ce qu'il reste à écrire dans la liste. À part : rien ici ne touche à l'iPhone.
import { comprendre, ecrireArticle, lireArticle, memeArticle } from './courses'
import type { ListItem } from './types'

export type DitASiri = { id: string; titre: string; genre: 'course' | 'tache'; famille: string }

/** Ce qu'il reste à écrire, et ce qui est réglé d'avance (déjà dans la liste). Les mots d'une autre maison attendent la leur. */
export function aAjouter(dits: DitASiri[], famille: string, liste: Pick<ListItem, 'kind' | 'title' | 'done'>[]): { ecrire: { ids: string[]; genre: 'course' | 'tache'; titre: string }[]; regles: string[] } {
  const ecrire: { ids: string[]; genre: 'course' | 'tache'; titre: string }[] = []
  const regles: string[] = []
  for (const d of dits) {
    if (d.famille && d.famille !== famille) continue
    const brut = d.titre.trim()
    if (!brut) {
      regles.push(d.id)
      continue
    }
    const titre = d.genre === 'course' ? ecrireArticle(comprendre(brut)) : brut.slice(0, 80)
    const pareil = (t: string) => (d.genre === 'course' ? memeArticle(lireArticle(t).nom, lireArticle(titre).nom) : t.toLowerCase() === titre.toLowerCase())
    if (liste.some((i) => i.kind === d.genre && !i.done && pareil(i.title))) {
      regles.push(d.id)
      continue
    }
    const deja = ecrire.find((e) => e.genre === d.genre && pareil(e.titre))
    if (deja) deja.ids.push(d.id)
    else ecrire.push({ ids: [d.id], genre: d.genre, titre })
  }
  return { ecrire, regles }
}
