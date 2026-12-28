// Ce qui revient (RRULE, RFC 5545) : « tous les mardis », « un jeudi sur deux jusqu'aux vacances ». Un emploi du temps de Google Agenda,
// de WebUntis ou de Moodle n'écrit son cours qu'une fois ; sans cette règle, Nidoo n'en lisait qu'un (l'audit du 28 déc.). Tout se compte en
// jours, à l'heure de l'école : le cours de 9 h reste à 9 h quand l'heure change.

export type Jour = { a: number; m: number; j: number }
const DEUX = 86400000
const num = (d: Jour) => Math.round(Date.UTC(d.a, d.m - 1, d.j) / DEUX)
const deNum = (n: number): Jour => { const d = new Date(n * DEUX); return { a: d.getUTCFullYear(), m: d.getUTCMonth() + 1, j: d.getUTCDate() } }
/** 0 lundi … 6 dimanche */
const semaine = (n: number) => (((n + 3) % 7) + 7) % 7
const JOURS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
const longueur = (a: number, m: number) => new Date(Date.UTC(a, m, 0)).getUTCDate()
const nombres = (t: string | undefined) => (t ?? '').split(',').filter(Boolean).map(Number).filter(Number.isInteger)

/** Les jours d'un mois que la règle garde (« le 15 », « le dernier vendredi », « tous les lundis »). */
function duMois(a: number, m: number, parJour: { n: number; j: number }[], parDate: number[], defaut: number): number[] {
  const fin = longueur(a, m), un = num({ a, m, j: 1 }), tous = Array.from({ length: fin }, (_, i) => un + i)
  if (parJour.length) {
    const r = parJour.flatMap(({ n, j }) => { const l = tous.filter((x) => semaine(x) === j); return n === 0 ? l : n > 0 ? l.slice(n - 1, n) : l.slice(n, n + 1 || undefined) })
    return parDate.length ? r.filter((x) => parDate.includes(deNum(x).j)) : r
  }
  const dates = parDate.length ? parDate.map((d) => (d > 0 ? d : fin + 1 + d)) : [defaut]
  return dates.filter((d) => d >= 1 && d <= fin).map((d) => un + d - 1)
}

/** Les jours où l'événement revient, de `depuis` à `jusqua` compris. `fini(jour)` : passé la date de fin de la règle (UNTIL), à son heure. */
export function joursRepetes(regle: string, debut: Jour, depuis: Jour, jusqua: Jour, fini: (j: Jour) => boolean = () => false): Jour[] {
  const r = Object.fromEntries(regle.toUpperCase().split(';').map((x) => x.split('=') as [string, string]))
  const pas = Math.max(1, Number(r.INTERVAL) || 1), nb = Number(r.COUNT) || Infinity
  const parJour = (r.BYDAY ?? '').split(',').map((x) => /^([+-]?\d+)?(MO|TU|WE|TH|FR|SA|SU)$/.exec(x)).filter((x): x is RegExpExecArray => !!x).map((x) => ({ n: Number(x[1] ?? 0), j: JOURS.indexOf(x[2]) }))
  const parDate = nombres(r.BYMONTHDAY), parMois = nombres(r.BYMONTH), places = nombres(r.BYSETPOS)
  const d0 = num(debut), a = num(depuis), b = num(jusqua), tete = JOURS.includes(r.WKST) ? JOURS.indexOf(r.WKST) : 0
  const res: Jour[] = []
  let compte = 0
  /** Les jours de la période numéro k (0 : celle du premier). */
  const periode = (k: number): number[] | null => {
    if (r.FREQ === 'DAILY') { const n = d0 + k * pas; return (!parJour.length || parJour.some((x) => x.j === semaine(n))) && (!parMois.length || parMois.includes(deNum(n).m)) && (!parDate.length || parDate.includes(deNum(n).j)) ? [n] : [] }
    if (r.FREQ === 'WEEKLY') {
      const lundi = d0 - ((semaine(d0) - tete + 7) % 7) + k * pas * 7
      const l = (parJour.length ? parJour.map((x) => x.j) : [semaine(d0)]).map((j) => lundi + ((j - tete + 7) % 7))
      return parMois.length ? l.filter((n) => parMois.includes(deNum(n).m)) : l
    }
    if (r.FREQ === 'MONTHLY') {
      const t = debut.a * 12 + debut.m - 1 + k * pas, an = Math.floor(t / 12), mo = (t % 12) + 1
      return parMois.length && !parMois.includes(mo) ? [] : duMois(an, mo, parJour, parDate, debut.j)
    }
    if (r.FREQ === 'YEARLY') { const an = debut.a + k * pas; return (parMois.length ? parMois : [debut.m]).flatMap((mo) => duMois(an, mo, parJour, parDate, debut.j)) }
    return null
  }
  // sans nombre de fois, on saute tout de suite près de la fenêtre (un cours commencé il y a dix ans)
  const parPas = { DAILY: 1, WEEKLY: 7, MONTHLY: 31, YEARLY: 366 }[r.FREQ as 'DAILY'] ?? 0
  let k = nb === Infinity && parPas ? Math.max(0, Math.floor((a - d0) / (parPas * pas)) - 1) : 0
  for (let tours = 0; tours < 20000; tours++, k++) {
    const p = periode(k)
    if (!p) return [debut]
    let l = [...new Set(p)].sort((x, y) => x - y)
    if (places.length) l = places.map((x) => (x > 0 ? l[x - 1] : l[l.length + x])).filter((x) => x !== undefined).sort((x, y) => x - y)
    for (const n of l) {
      if (n < d0) continue
      if (++compte > nb || fini(deNum(n)) || n > b) return res
      if (n >= a) res.push(deNum(n))
    }
    // une période toute vide, loin après la fin : on s'arrête
    if (!l.length && d0 + k * pas * parPas > b + 366) return res
  }
  return res
}
