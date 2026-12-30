import type { Morceau } from './texte'

/** Le détail d'une facture peut se trouver entre la couverture et ses dernières pages. On garde le vrai texte
 * de toutes les pages déjà lues, puis on recherche le total manquant. Seules les pages sans texte passent à l'OCR. */
export async function pagesDeDepense(
  nombre: number, prioritaires: readonly number[], texteSeul: boolean,
  texte: (n: number) => Promise<Morceau[] | null>, image: (n: number) => Promise<Morceau[]>,
  suffisant: (mots: readonly Morceau[]) => boolean,
): Promise<Morceau[] | null> {
  const mots: Morceau[] = [], vues = new Set<number>(), sansTexte: number[] = []
  const ordonnes = () => [...mots].sort((a, b) => (a.page ?? 0) - (b.page ?? 0))
  const lire = async (n: number) => {
    vues.add(n)
    const lus = await texte(n)
    if (lus) mots.push(...lus)
    else sansTexte.push(n)
  }
  for (const n of prioritaires) await lire(n)
  if (suffisant(ordonnes())) return ordonnes()
  // Le vrai texte ne coûte pas une lecture d'image : chercher dans toutes les pages intermédiaires.
  for (let n = 1; n <= nombre; n++) if (!vues.has(n)) {
    await lire(n)
    if (suffisant(ordonnes())) return ordonnes()
  }
  // Un PDF constitué uniquement d'images se lit d'abord avec le lecteur natif s'il est disponible.
  if (texteSeul && !mots.length) return null
  let erreur: unknown
  // Au plus douze pages d'images, pour ne pas saturer un vieux téléphone. Si rien ne le dit, le total reste à saisir.
  for (const n of sansTexte.slice(0, 12)) {
    try { mots.push(...await image(n)) } catch (e) { erreur = e }
    if (suffisant(ordonnes())) return ordonnes()
  }
  if (!mots.length && erreur) throw erreur
  return ordonnes()
}
