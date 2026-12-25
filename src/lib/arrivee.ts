// Les phrases de l'arrivée qui dépendent de ce qu'on sait : le jour, et qui attend dans la maison.
const NB = '\u00a0'

/** « 3 proches et Flocon t'attendent ! », « Marie t'attend, avec 2 autres proches et Flocon ! » */
export function quiAttend(personnes: number, de: string, compagnon: string | null): string {
  const n = Math.max(1, personnes)
  if (de) {
    const avec = [n > 1 ? (n === 2 ? 'un autre proche' : `${n - 1}${NB}autres proches`) : '', compagnon ?? ''].filter(Boolean).join(' et ')
    return `${de} t’attend${avec ? `, avec ${avec}` : ''}${NB}!`
  }
  const qui = [n === 1 ? 'Un proche' : `${n}${NB}proches`, compagnon ?? ''].filter(Boolean)
  return `${qui.join(' et ')} ${n > 1 || compagnon ? 't’attendent' : 't’attend'}${NB}!`
}

/** « Ta demande a été envoyée à la Famille des Tilleuls », « à « Les Martin » » : `maison`, le nom déjà mis en forme. */
export const aLaMaison = (maison: string) => (/^famille\s/i.test(maison) ? `à la ${maison}` : `à «${NB}${maison}${NB}»`)

/** « En attente depuis 3 min », « depuis ce matin », « depuis hier » : jamais des heures qui s'empilent. */
export function attenteDepuis(iso: string, maintenant = new Date()): string {
  const min = Math.floor((maintenant.getTime() - Date.parse(iso)) / 60e3)
  if (min < 1) return 'En attente depuis un instant'
  if (min < 60) return `En attente depuis ${min}${NB}min`
  const minuit = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const j = Math.round((minuit(maintenant) - minuit(new Date(iso))) / 86400e3)
  const h = new Date(iso).getHours()
  return j < 1 ? `En attente depuis ${h < 12 ? 'ce matin' : h < 18 ? 'cet après-midi' : 'ce soir'}` : j === 1 ? 'En attente depuis hier' : `En attente depuis ${j}${NB}jours`
}

/** À la porte qui s'ouvre (ses mots, Elisa, 25 déc.) : « Mamie Jo, Papa et Flocon sont là pour t'accueillir. », « Papa, Léa, Noé
 *  et 3 autres proches sont là pour t'accueillir. » */
export function quiAccueille(noms: string[], compagnon: string | null, max = 5): string {
  // « Bébé Lou » ne se coupe pas en bout de ligne
  const vus = (noms.length > max ? noms.slice(0, max - 1) : noms).map((n) => n.replace(/ /g, NB))
  const autres = noms.length - vus.length
  const qui = [...vus, ...(autres ? [`${autres}${NB}autres proches`] : []), ...(compagnon ? [compagnon] : [])]
  if (!qui.length) return 'Ta maison t’attendait.'
  const dit = qui.length === 1 ? qui[0] : `${qui.slice(0, -1).join(', ')} et ${qui[qui.length - 1]}`
  return `${dit} ${qui.length > 1 || autres ? 'sont là' : 'est là'} pour t’accueillir.`
}

/** Ceux qui sortent m'accueillir : les grands d'abord (dans l'ordre où ils sont arrivés), puis les petits sans téléphone. */
export function ordreAccueil<M extends { id: string; user_id: string | null; joined_at: string }>(membres: M[], moi: string): M[] {
  return membres.filter((m) => m.id !== moi).sort((a, b) => Number(!a.user_id) - Number(!b.user_id) || Date.parse(a.joined_at) - Date.parse(b.joined_at))
}

/** Où chacun se tient devant la maison, en % de l'île : moi au milieu, puis un de chaque côté, sur l'arrondi de l'herbe. */
export function placesAccueil(combien: number): { x: number; y: number }[] {
  const pas = combien > 5 ? 13.6 : 15.5
  return Array.from({ length: combien }, (_, i) => {
    const x = 50 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * pas
    return { x, y: 1 + 10.5 * ((x - 50) / 42) ** 2 }
  })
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
