// Ce qu'une partie a vraiment rapporté à la maison (23 déc.). La carte de fin annonçait toujours « +2 étoiles » : faux à
// partir de la sixième victoire du jour (la base plafonne), et « +1 » à Moitié-moitié, qui en rapporte deux. Le nombre se
// lit maintenant dans le journal des étoiles (star_log) : l'étoile y est notée au moment même où la partie se termine.
import { PANDA, type DessinState, type TourState } from './parties'
import { GAINS, type Geste } from './etoilesDuJour'
import type { Game, Partie, StarEntry } from './types'

type Ligne = Pick<StarEntry, 'member_id' | 'reason' | 'amount' | 'created_at'>
const jour = (iso: string) => new Date(iso).toISOString().slice(0, 10)

/** Les étoiles reçues : un nombre, 0 si le plafond du jour était atteint, null si on ne peut pas le savoir (partie ancienne,
 *  journal pas encore à jour) ; dans ce cas la carte n'annonce rien. */
export function gainRecu(raison: Geste, recompenses: readonly string[], fin: string, journal: readonly Ligne[]): number | null {
  if (!recompenses.length) return null
  const t = Date.parse(fin)
  const lignes = journal.filter((s) => s.reason === raison && !!s.member_id && recompenses.includes(s.member_id))
  const recues = lignes.filter((s) => Math.abs(Date.parse(s.created_at) - t) < 2000)
  const plein = (id: string) => lignes.filter((s) => s.member_id === id && jour(s.created_at) === jour(fin) && Date.parse(s.created_at) < t).length >= GAINS[raison].max
  const sans = recompenses.filter((id) => !recues.some((s) => s.member_id === id))
  return sans.every(plein) ? recues.reduce((n, s) => n + s.amount, 0) : null
}

export function gainDeDuel(g: Game, journal: readonly Ligne[]): number | null {
  if (g.status !== 'fini' || !g.winner || g.state.abandon) return null
  return gainRecu('partie', [g.winner], g.updated_at, journal)
}

export function gainDePartie(p: Partie, journal: readonly Ligne[]): number | null {
  if (p.status !== 'fini' || (p.state as { abandon?: boolean }).abandon) return null
  if (p.kind === 'bataille') return p.winner ? gainRecu('partie', [p.winner], p.updated_at, journal) : null
  if (p.kind === 'tour') return gainRecu('tour', p.players.filter((x) => x !== PANDA && x !== (p.state as TourState).perdant), p.updated_at, journal)
  if (p.kind === 'moitie') return gainRecu('moitie', p.players, p.updated_at, journal)
  if (p.kind === 'dessin') {
    // une étoile par mot trouvé, tout au long de la partie : on ne les annonce que si on les retrouve toutes
    const trouves = (p.state as DessinState).trouves
    const n = journal.filter((s) => s.reason === 'trouve' && !!s.member_id && p.players.includes(s.member_id) && Date.parse(s.created_at) >= Date.parse(p.created_at) && Date.parse(s.created_at) <= Date.parse(p.updated_at) + 2000).length
    return trouves && n === trouves ? n : null
  }
  return null
}

/** Les victoires du jour de chacun, au même jeu et entre les mêmes joueurs (la partie qui finit comprise). */
export function victoiresDuJour(finies: readonly { kind: string; status: string; winner: string | null; updated_at: string; joueurs: readonly string[] }[], ici: { kind: string; updated_at: string; joueurs: readonly string[] }): Record<string, number> {
  const cle = (l: readonly string[]) => [...l].sort().join()
  const memeJour = new Date(ici.updated_at).toDateString()
  const n: Record<string, number> = Object.fromEntries(ici.joueurs.map((x) => [x, 0]))
  for (const x of finies)
    if (x.kind === ici.kind && x.status === 'fini' && x.winner && x.winner in n && cle(x.joueurs) === cle(ici.joueurs) && new Date(x.updated_at).toDateString() === memeJour && x.updated_at <= ici.updated_at) n[x.winner] += 1
  return n
}

type Finie = { kind: string; status: string; winner: string | null; updated_at: string; joueurs: readonly string[] }
/** Les victoires d'affilée de quelqu'un, au même jeu et contre la même personne : jusqu'à la partie qui vient de finir (comprise),
 *  ou, pendant une partie, jusqu'à la dernière finie. Une défaite ou une égalité l'arrête. */
export function victoiresDAffilee(finies: readonly Finie[], qui: string, ici: { kind: string; status: string; updated_at: string; joueurs: readonly string[] }): number {
  if (ici.joueurs.length !== 2) return 0
  const cle = [...ici.joueurs].sort().join()
  const avant = finies
    .filter((x) => x.kind === ici.kind && x.status === 'fini' && [...x.joueurs].sort().join() === cle && (ici.status !== 'fini' || x.updated_at <= ici.updated_at))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  const fin = avant.findIndex((x) => x.winner !== qui)
  return fin < 0 ? avant.length : fin
}
