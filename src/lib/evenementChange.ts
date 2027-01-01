// Ce qu'on a vraiment changé dans « Modifier l'événement », depuis qu'on l'a ouvert (1er janv.). Le reste ne part pas : le même événement,
// changé entre-temps depuis un autre téléphone, le widget ou Siri, redevenait ce qu'il était avant. Son moment va ensemble (le jour, l'heure,
// la fin, le rythme, le fuseau) : un jour d'ici avec une heure de là-bas ne serait le rendez-vous de personne.
import type { FamEvent, NewEvent } from './types'
import { repeteDe } from './util'

const memes = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x))
const MOMENT = ['starts_at', 'all_day', 'ends_on', 'repete', 'yearly', 'weekly', 'fuseau'] as const

export function seulementLeChange(avant: FamEvent, p: Omit<NewEvent, 'visibilite' | 'visible_par'>): Partial<NewEvent> {
  const r: Partial<NewEvent> = { ...p }
  const memeMoment = Date.parse(p.starts_at) === Date.parse(avant.starts_at) && p.all_day === avant.all_day && (p.ends_on ?? null) === (avant.ends_on ?? null) &&
    repeteDe({ ...avant, ...p }) === repeteDe(avant) && (p.all_day || (p.fuseau ?? null) === (avant.fuseau ?? null))
  if (memeMoment) for (const k of MOMENT) delete r[k]
  for (const k of ['title', 'kind', 'sticker', 'lieu', 'visio', 'description'] as const) if (k in r && (p[k] ?? null) === (avant[k] ?? null)) delete r[k]
  if (p.members && memes(p.members, avant.members ?? [])) delete r.members
  return r
}
