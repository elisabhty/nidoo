// Donne à l'iPhone la déco de « Notre maison » : lesquelles, et quand, c'est dans decos.ts.
import { decosDuWidget } from './decos'
import { enBase64 } from './documentALire'
import { pont, pontSait } from './pont'

let donnee: string | null = null

type Fete = { jour: string; maison: string }
const CLE = 'nidoo.fetes'
/** Les anniversaires de chaque maison : l'appli n'en a qu'une d'ouverte, l'iPhone les montre toutes. */
function noter(maison: string, jours: string[], toutes: readonly string[]): Fete[] {
  let l: Record<string, string[]> = {}
  try { l = JSON.parse(localStorage.getItem(CLE) ?? '{}') ?? {} } catch { /* rien de gardé */ }
  l = Object.fromEntries(Object.entries({ ...l, [maison]: jours }).filter(([k, v]) => (k === maison || toutes.includes(k)) && Array.isArray(v)))
  try { localStorage.setItem(CLE, JSON.stringify(l)) } catch { /* tant pis */ }
  return Object.entries(l).flatMap(([m, v]) => v.map((jour) => ({ jour, maison: m }))).sort((a, b) => (a.jour + a.maison < b.jour + b.maison ? -1 : 1))
}

/** L'iPhone dit quelles images lui manquent : elles ne partent qu'une fois. `sud` : la maison est au sud de l'équateur. */
export async function donnerDeco(sud: boolean, deposer: (f: () => Promise<unknown>) => Promise<unknown>, fete?: { maison: string; jours: string[]; toutes: readonly string[] }): Promise<void> {
  if (!pont || !pontSait('deco')) return
  const jours = fete ? noter(fete.maison, fete.jours, fete.toutes) : []
  const ecrire = (f: Fete[]) => JSON.stringify(decosDuWidget(new Date(), sud, f))
  let json = ecrire(jours)
  if (json === donnee) return
  let manquent: string[] = []
  // une coque d'avant ne sait pas de quelle maison est la fête : avec plusieurs maisons, elle décorerait aussi les autres
  if (jours.length && (fete?.toutes.length ?? 0) > 1 && !pontSait('decoParMaison')) json = ecrire([])
  if (json === donnee) return
  await deposer(async () => { manquent = (await pont!.deco({ json })).manquent })
  if (manquent.length) {
    const images: Record<string, string> = {}
    for (const n of manquent) {
      const r = await fetch(`./art/decos/${n}.webp`)
      if (!r.ok) return
      images[n] = await enBase64(await r.blob())
    }
    await deposer(async () => { manquent = (await pont!.deco({ json, images })).manquent })
  }
  if (!manquent.length) donnee = json
}
