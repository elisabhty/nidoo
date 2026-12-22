// Des tâches qui reviennent (Elisa, 22 déc.) : « Sortir les poubelles tous les lundis », on coche, et elle revient toute
// seule le lundi suivant. C'est la base qui écrit la suivante (20261222120000_taches_repetees.sql), pour que cocher depuis
// le widget ou depuis l'iPhone d'un proche marche pareil ; ici, les mêmes règles, pour l'affichage et la démo.
import type { FamEvent, ListItem, Repete } from './types'
import { isoDe } from './moisGrille'
import { rythme } from './util'

const jourDe = (iso: string) => {
  const [a, m, j] = iso.split('-').map(Number)
  return new Date(a, m - 1, j)
}
const PAS: Partial<Record<Repete, number>> = { jour: 1, semaine: 7, '2semaines': 14 }
const joursEntre = (a: string, b: string) => {
  const n = (iso: string) => { const d = jourDe(iso); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000 }
  return n(b) - n(a)
}

/** La prochaine fois : le premier jour du rythme après l'échéance et après aujourd'hui (faite en avance : la suivante ; en
 *  retard de trois semaines : pas trois fois de suite). Les mois se comptent depuis l'origine : « le 31 » tombe le 28
 *  février, puis revient au 31 mars. La même règle que private.tache_prochaine. */
export function prochaineFois(repete: Repete, origine: string, echeance: string, aujourdhui = isoDe(new Date())): string {
  const apres = echeance > aujourdhui ? echeance : aujourdhui
  const o = jourDe(origine)
  const pas = PAS[repete]
  if (pas) {
    const n = pas * (Math.max(0, Math.trunc(joursEntre(origine, apres) / pas)) + 1)
    return isoDe(new Date(o.getFullYear(), o.getMonth(), o.getDate() + n))
  }
  const a = jourDe(apres)
  const ans = a.getFullYear() - o.getFullYear()
  const mois = repete === 'mois' ? 1 : 12
  for (let n = Math.max(1, repete === 'mois' ? ans * 12 + a.getMonth() - o.getMonth() : ans); ; n++) {
    const premier = new Date(o.getFullYear(), o.getMonth() + n * mois, 1)
    const dernier = new Date(premier.getFullYear(), premier.getMonth() + 1, 0).getDate()
    const d = isoDe(new Date(premier.getFullYear(), premier.getMonth(), Math.min(o.getDate(), dernier)))
    if (d > apres) return d
  }
}

type Fois = Pick<ListItem, 'id' | 'kind' | 'done' | 'repete' | 'serie' | 'echeance'>

/** Elle attend son jour : cochée la dernière fois, la suivante est déjà écrite, mais elle n'est pas encore à faire. (La
 *  toute première, celle qu'on vient d'écrire pour lundi, reste dans la liste avec sa date, comme n'importe quelle tâche.) */
export const dort = (t: Fois, aujourdhui = isoDe(new Date())): boolean =>
  t.kind === 'tache' && !t.done && !!t.serie && !!t.repete && !!t.echeance && t.echeance > aujourdhui

/** Les tâches à faire en ce moment : ni cochées, ni en train d'attendre leur jour. */
export const tachesAFaire = <T extends Fois>(items: readonly T[], aujourdhui = isoDe(new Date())): T[] =>
  items.filter((t) => t.kind === 'tache' && !t.done && !dort(t, aujourdhui))

/** Pour un événement : une tâche qui revient n'y compte qu'une fois (celle à faire, sinon la dernière faite), pas la
 *  suivante qui attend déjà la semaine d'après. */
export function uneParSerie<T extends Fois>(items: readonly T[], aujourdhui = isoDe(new Date())): T[] {
  const eveillees = items.filter((t) => !dort(t, aujourdhui))
  const cle = (t: T) => t.serie ?? t.id
  const ouvertes = new Set(eveillees.filter((t) => !t.done).map(cle))
  return eveillees.filter((t) => !t.done || !ouvertes.has(cle(t)))
}

/** « Tous les lundis », « Un lundi sur deux », « Tous les mois, le 5 », « Tous les ans, le 5 mars ». */
export function rythmeTache(repete: Repete, jour: string): string {
  const d = jourDe(jour)
  if (repete === 'annee') return `Tous les ans, le ${d.getDate() === 1 ? '1er' : d.getDate()} ${d.toLocaleDateString('fr-FR', { month: 'long' })}`
  return rythme({ starts_at: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).toISOString(), yearly: false, repete } as Pick<FamEvent, 'starts_at' | 'yearly' | 'repete'>, d) ?? ''
}

/** Une fois cochée, quand la revoit-on : « revient demain », « revient lundi », « revient le 5 janvier ». */
export function revientDit(t: Pick<ListItem, 'repete' | 'repete_origine' | 'echeance'>, aujourdhui = isoDe(new Date())): string | null {
  if (!t.repete || !t.echeance) return null
  return `revient ${jourDit(prochaineFois(t.repete, t.repete_origine ?? t.echeance, t.echeance, aujourdhui), aujourdhui)}`
}

/** « demain », « lundi », « lundi prochain », « le 5 janvier ». */
export function jourDit(quand: string, aujourdhui = isoDe(new Date())): string {
  const n = joursEntre(aujourdhui, quand)
  const d = jourDe(quand)
  if (n === 1) return 'demain'
  if (n < 7) return d.toLocaleDateString('fr-FR', { weekday: 'long' })
  if (n === 7) return `${d.toLocaleDateString('fr-FR', { weekday: 'long' })} prochain`
  return `le ${d.getDate() === 1 ? '1er' : d.getDate()} ${d.toLocaleDateString('fr-FR', { month: 'long' })}`
}
