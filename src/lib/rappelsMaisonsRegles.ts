// Les rappels d'un enfant qui a deux maisons (Elisa, 25 déc. : des notifications pour « les gardes alternées, les changements de
// garde ») : la veille au soir, il arrive ou il part ; et une semaine avant, qui commence les vacances. Des jours, pas des comptes à
// rebours ; ni « échange » ni « garde » : ce sont des enfants. Sans le téléphone : testé à part (tests/rappelsMaisons.test.mjs).
import { fuseauDeux, gardeDe, nomsDe, type Deux } from './deuxMaisons'
import { fuseauConnu, iciPour } from './heureLa'
import { fuseauDici } from './nuits'
import { ouQuand, soitIci } from './deuxMots'
import { direDate, jourDe, moities, nuit, passages, plus, type Passage } from './garde'

export type RappelMaison = { at: Date; titre: string; texte: string; enfant: string }
/** La veille, en début de soirée : le temps de préparer un sac ; avant la question du jour, à 19 h. */
const SOIR = [18, 30] as const
const AU_PLUS = 12
const leSoirDu = (j: string) => new Date(+j.slice(0, 4), +j.slice(5, 7) - 1, +j.slice(8, 10), SOIR[0], SOIR[1])

/** Seulement pour le parent qui décide : même montré à toute la maison, le planning ne sonne pas chez les autres. */
export function rappelsDesMaisons(liste: readonly Deux[], maintenant = new Date()): RappelMaison[] {
  const res: RappelMaison[] = [], ici = jourDe(maintenant)
  const relais = new Map<string, { x: Deux; p: Passage; tous: Deux[] }>(), conges = new Map<string, { x: Deux; tous: Deux[]; at: Date; nom: string; chezMoi: boolean; suite: Passage | undefined }>()
  for (const x of liste) {
    const g = gardeDe(x)
    if (!g || !x.enfant || !x.decide) continue
    for (const p of passages(g, plus(ici, 1), plus(ici, 60))) {
      const k = [p.jour, p.heure, p.lieu, p.vers === x.cote, x.autre].join('|'), deja = relais.get(k)
      if (deja) deja.tous.push(x); else relais.set(k, { x, p, tous: [x] })
    }
    for (const v of g.vacances) {
      const m = moities(g, v)
      if (!m || m.du <= ici) continue
      const chezMoi = nuit(g, m.du) === x.cote, k = [m.du, chezMoi, x.autre].join('|'), deja = conges.get(k)
      if (deja) deja.tous.push(x)
      else conges.set(k, { x, tous: [x], at: leSoirDu(plus(m.du, -7)), nom: v.nom, chezMoi, suite: passages(g, plus(m.du, 1), m.reprise)[0] })
    }
  }
  for (const { x, p, tous } of relais.values()) {
    const arrive = p.vers === x.cote, nt = tous.length > 1, noms = nomsDe(tous.map((y) => y.fiche))
    const quand = ouQuand(p, x.rythme!, { moi: x.cote, autre: x.autre }).replace(`, chez ${x.autre}`, '')
    // le relais se fait dans un autre pays : la veille d'ici, et son heure d'ici aussi
    const z = fuseauDeux(x), ici = fuseauDici(), jour = fuseauConnu(z) && fuseauConnu(ici) ? iciPour(p.jour, p.heure, z, ici).jour : p.jour, la = soitIci(p, z, ici), soit = la ? `${la[0].toUpperCase()}${la.slice(1)}.` : ''
    res.push({
      at: leSoirDu(plus(jour, -1)), enfant: x.enfant!,
      titre: arrive ? `${noms} ${nt ? 'arrivent' : 'arrive'} demain` : `${noms} ${nt ? 'partent' : 'part'} demain chez ${x.autre}`,
      texte: [p.motif === 'echange' ? `Comme convenu, rendez-vous à ${quand}.` : `Rendez-vous à ${quand}.`, soit, p.motif === 'echange' || arrive ? '' : nt ? 'Pense à préparer les sacs ce soir.' : 'Pense à préparer son sac ce soir.'].filter(Boolean).join(' '),
    })
  }
  for (const { x, tous, at, nom, chezMoi, suite } of conges.values()) {
    const nt = tous.length > 1, noms = nomsDe(tous.map((y) => y.fiche)), v = nom.trim() ? `${nom.trim()[0].toUpperCase()}${nom.trim().slice(1)}` : 'Les vacances'
    const apres = !suite ? '' : chezMoi ? `, puis ${nt ? 'rejoignent' : 'rejoint'} ${x.autre} le ${direDate(suite.jour)}` : ` et te ${nt ? 'rejoignent' : 'rejoint'} le ${direDate(suite.jour)}`
    res.push({ at, enfant: x.enfant!, titre: `${v} dans une semaine`, texte: `${noms} ${nt ? 'commencent' : 'commence'} les vacances ${chezMoi ? 'chez toi' : `chez ${x.autre}`}${apres}.` })
  }
  return res.filter((r) => r.at > maintenant).sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, AU_PLUS)
}
