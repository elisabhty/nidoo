// Les phrases de l'arrivée qui dépendent de ce qu'on sait : le jour, et qui attend dans la maison.
const NB = '\u00a0'

/** « Marie t'attend, avec 2 autres personnes et Flocon. » */
export function quiAttend(personnes: number, de: string, compagnon: string | null): string {
  const n = Math.max(1, personnes)
  if (de) {
    const avec = [n > 1 ? (n === 2 ? 'une autre personne' : `${n - 1}${NB}autres personnes`) : '', compagnon ?? ''].filter(Boolean).join(' et ')
    return `${de} t’attend${avec ? `, avec ${avec}` : ''}.`
  }
  const qui = [n === 1 ? 'Une personne' : `${n}${NB}personnes`, compagnon ?? ''].filter(Boolean)
  return `${qui.join(' et ')} ${n > 1 || compagnon ? 't’attendent' : 't’attend'}.`
}

/** Ce que Mochi répond à une date : il compte les jours, et ne se laisse pas surprendre. */
export function motAnniversaire(jour: number, mois: number, nomMois: string, maintenant = new Date()): string {
  const auj = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate())
  const an = auj.getFullYear()
  const bissextile = (a: number) => new Date(a, 1, 29).getMonth() === 1
  // un 29 février se fête le 28 les autres années
  const date = (a: number) => new Date(a, mois - 1, mois === 2 && jour === 29 && !bissextile(a) ? 28 : jour)
  const prochain = date(an) < auj ? date(an + 1) : date(an)
  const dans = Math.round((prochain.getTime() - auj.getTime()) / 86400e3)
  if (dans === 0) return 'C’est aujourd’hui ? Joyeux anniversaire !'
  if (dans === 1) return 'Mais c’est demain ! Je préviens la maison !'
  if (dans <= 60) return `Plus que ${dans} jours, on a hâte !`
  return `Le ${jour === 1 ? '1er' : jour} ${nomMois} ? Noté, je n’oublierai pas !`
}
