// La liste de courses se range toute seule (Elisa, 3 déc. : « au lieu de fromage râpe, mettre fromage râpé et fusionner tout ») : une
// ligne mal écrite prend le bon nom, deux lignes du même article n'en font plus qu'une, leurs quantités ajoutées.
//
// L'essai international du 1er janv. y a trouvé trois façons de perdre des articles :
// • on ne corrige que ses propres lignes : un téléphone en espagnol lisait « Pan » (une poêle, écrite en anglais par un proche) comme du
//   pain, et le renommait pour toute la maison ; chacun écrit dans sa langue, et son téléphone la connaît ;
// • on retire la ligne en trop d'abord, et seul le téléphone qui l'a vraiment retirée change la quantité : deux téléphones ouverts en
//   même temps (ou un réseau lent, entre les deux écritures) pouvaient la compter deux fois ;
// • deux noms qu'on ne sait pas lire ne sont pas « le même » (orthographe.ts).
import { additionner, corrigerArticle, ecrireArticle, lireArticle, memeArticle } from './courses'

export type LigneCourse = { id: string; title: string; created_by?: string | null }
export type Rangement =
  | { quoi: 'renommer'; id: string; titre: string; marque: string }
  | { quoi: 'fusionner'; /** celle qu'on garde */ id: string; titre: string; /** celle qui s'en va */ retirer: string; marque: string }

/** Ce qu'il y a à faire sur cette liste. `faits` : les lignes déjà rangées une fois (leur marque), qu'on ne reprend pas. */
export function rangerCourses(lignes: readonly LigneCourse[], moi: string, faits: ReadonlySet<string> = new Set()): Rangement[] {
  const gardees: { id: string; nom: string; qte: string }[] = [], ops: Rangement[] = []
  for (const i of lignes) {
    const a = lireArticle(i.title), marque = `${i.id}:${i.title}`
    const double = gardees.find((g) => memeArticle(g.nom, a.nom))
    if (double) {
      if (faits.has(marque)) continue
      double.qte = additionner(double.qte || '1', a.qte || '1') ?? double.qte
      ops.push({ quoi: 'fusionner', id: double.id, titre: ecrireArticle({ nom: double.nom, qte: double.qte }), retirer: i.id, marque })
      continue
    }
    const bon = !i.created_by || i.created_by === moi ? corrigerArticle(a.nom) : a.nom
    gardees.push({ id: i.id, nom: bon, qte: a.qte })
    if (bon !== a.nom && !faits.has(marque)) ops.push({ quoi: 'renommer', id: i.id, titre: ecrireArticle({ nom: bon, qte: a.qte }), marque })
  }
  return ops
}

/** Les écrit, l'une après l'autre. `retirer` répond vrai quand c'est ce téléphone qui a retiré la ligne. */
export async function appliquerRangement(ops: readonly Rangement[], api: { renommer(id: string, titre: string): Promise<unknown>; retirer(id: string): Promise<boolean> }): Promise<void> {
  for (const op of ops) {
    if (op.quoi === 'renommer') await api.renommer(op.id, op.titre)
    else if (await api.retirer(op.retirer)) await api.renommer(op.id, op.titre)
  }
}
