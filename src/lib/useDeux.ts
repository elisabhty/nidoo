// Les enfants de la maison reliés à leur autre maison : une seule lecture pour l'accueil, la maison et les pages, gardée sur
// ce téléphone (sans réseau, on sait quand même chez qui il dort). Relue au retour dans l'appli, et souvent quand une page
// de l'enfant est ouverte.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { compterDeux, estPrive, fuseauDeux, gardeDe, nomsDe, pourMesYeux, type ActionDeux, type Deux, type FicheEnfant } from './deuxMaisons'
import { ouQuand } from './deuxMots'
import { instantA } from './fuseau'
import { fuseauConnu } from './heureLa'
import { passages, type Passage } from './garde'
import { useHome } from './store'
import { cleAttenteDeux, cleDeux as cle } from './deuxCopie'
import { direDeux } from './deuxDirect'
import { planifierRappelsMaisons } from './rappelsMaisons'
import { elideDe } from './elision'
import { garderDeux } from '../langues/nomsDeux'

type Etat = { liste: Deux[]; /** la base connaît les deux maisons */ possible: boolean; /** les enfants dont un autre parent de la maison garde le planning pour lui : rien n'en est montré */ caches: string[] }
const cachesDe = (l: Deux[] | null) => (l ?? []).filter((x) => !pourMesYeux([x]).length).map((x) => x.enfant ?? '')
const etats = new Map<string, Etat>()
const ecoutes = new Set<() => void>()
const poser = (k: string, e: Etat) => {
  garderDeux(e.liste)
  const avant = etats.get(k)
  if (avant && avant.possible === e.possible && avant.caches.join() === e.caches.join() && JSON.stringify(avant.liste) === JSON.stringify(e.liste)) return
  etats.set(k, e)
  try { if (e.liste.length) localStorage.setItem(k, JSON.stringify(e.liste)); else localStorage.removeItem(k) } catch { /* plein */ }
  direDeux()
  for (const f of ecoutes) f()
}
const lectures = new Map<string, { t: number; p: Promise<void> }>()

/** Papa vient de répondre à une invitation depuis son Nidoo : tant que l'autre n'a pas confirmé, on va voir souvent, et son
 *  accueil lui redonne son code. */
export type AttenteDeux = { t: number; jeton: string; de: string; noms: string; enfants: Record<string, string | null> }
const lireAttente = (a: string): AttenteDeux | null => { try { const x = JSON.parse(localStorage.getItem(a) ?? 'null') as AttenteDeux | null; return x?.jeton && Date.now() - x.t < 7 * 864e5 ? x : null } catch { return null } }
const poserAttente = (a: string, x: AttenteDeux | null) => { try { if (x) localStorage.setItem(a, JSON.stringify(x)); else localStorage.removeItem(a) } catch { /* privé */ } for (const f of ecoutes) f() }

export function useDeux(souvent = false) {
  const { state, api, reload } = useHome()
  const k = cle(state.family.id, state.me.id), fid = state.family.id, ka = cleAttenteDeux(fid, state.me.id)
  const [, rendre] = useState(0)
  useEffect(() => { const f = () => rendre((n) => n + 1); ecoutes.add(f); return () => void ecoutes.delete(f) }, [])
  if (!etats.has(k)) {
    let copie: Deux[] = []
    try { copie = (JSON.parse(localStorage.getItem(k) ?? '[]') as Deux[]) ?? [] } catch { /* illisible */ }
    if (Array.isArray(copie)) garderDeux(copie)
    etats.set(k, { liste: Array.isArray(copie) ? pourMesYeux(copie) : [], possible: copie.length > 0, caches: [] })
  }
  const lire = useCallback(async () => {
    try {
      const brut = await api.deuxMaisons(fid), l = brut && pourMesYeux(brut)
      const avant = etats.get(k)?.liste ?? []
      poser(k, { liste: l ?? [], possible: l !== null, caches: cachesDe(brut) })
      void planifierRappelsMaisons(fid, l ?? [])
      if (l?.some((x) => x.cote === 'b' && !avant.some((z) => z.id === x.id)) && lireAttente(ka)) poserAttente(ka, null)
      // l'enfant arrivé dans ma maison (l'autre parent vient de confirmer), ou sa fiche changée en face
      if (l?.some((x) => { const y = avant.find((z) => z.id === x.id); return (!y && x.cote === 'b') || (y && JSON.stringify(y.fiche) !== JSON.stringify(x.fiche)) })) void reload().catch(() => undefined)
      // (les vacances ne se remplacent plus toutes seules : un planning validé garde ses dates, l'autre parent accepte les nouvelles, 28 déc.)
    } catch { /* pas de réseau : la copie reste */ }
  }, [api, fid, k, ka, reload])
  // l'accueil, la maison et la page lisent la même chose : une seule demande pour tous
  const relire = useCallback((tout_de_suite = false) => {
    // (un âge négatif : l'heure du téléphone a reculé, on relit)
    const d = lectures.get(k), age = d ? Date.now() - d.t : -1
    if (d && !tout_de_suite && age >= 0 && age < 4000) return d.p
    const p = lire()
    lectures.set(k, { t: Date.now(), p })
    return p
  }, [k, lire])
  useEffect(() => {
    void relire()
    const retour = () => { if (document.visibilityState === 'visible') void relire() }
    document.addEventListener('visibilitychange', retour)
    // personne de relié : rien à surveiller, sauf si une confirmation est attendue ; sinon, une demande de l'autre parent se
    // voit dans la demi-minute, où qu'on soit dans l'appli (Elisa, 24 déc. : « la demande n'apparaît pas »)
    const t = window.setInterval(() => { if (souvent || Date.now() - (lireAttente(ka)?.t ?? 0) < 864e5 || (etats.get(k)?.liste.length && Date.now() - (lectures.get(k)?.t ?? 0) > 28000)) retour() }, souvent ? 12000 : 15000)
    return () => { document.removeEventListener('visibilitychange', retour); window.clearInterval(t) }
  }, [k, ka, relire, souvent])
  const agir = useCallback(async (id: string, action: ActionDeux, x: Record<string, unknown> = {}) => {
    try { await api.deuxAgir(id, fid, action, x) } finally { await relire(true) }
  }, [api, fid, relire])
  const attendre = useCallback((x: AttenteDeux | null) => poserAttente(ka, x), [ka])
  return { ...etats.get(k)!, relire, agir, attente: lireAttente(ka), attendre }
}

/** « 1 », « 2 » sur l'onglet Maison : les demandes de l'autre parent qui attendent ma réponse. */
export function useDemandesDeux(maison: string | undefined, moi: string | undefined): number {
  const [, rendre] = useState(0)
  useEffect(() => { const f = () => rendre((n) => n + 1); ecoutes.add(f); return () => void ecoutes.delete(f) }, [])
  return maison && moi ? compterDeux(etats.get(cle(maison, moi))?.liste ?? []) : 0
}

/** Une arrivée ou un départ, rangé dans l'agenda de la maison comme un rendez-vous (Elisa, 24 déc. : « Rien de prévu » alors
 *  que Noé change de maison). Des frères et sœurs qui bougent ensemble : une seule ligne. */
export type Changement = { cle: string; enfant: string; fiches: FicheEnfant[]; arrive: boolean; autre: string; jour: string; at: Date; /** « Départ de Noé chez Papa » */ titre: string; /** « 18 h, à l'école » */ detail: string; /** je suis le seul à le voir dans ma maison */ prive: boolean }
export function useChangements(du: string, au: string): Changement[] {
  const { liste } = useDeux()
  return useMemo(() => {
    const l = new Map<string, { x: Deux; p: Passage; tous: Deux[] }>()
    for (const x of liste) {
      const g = gardeDe(x)
      if (!g || !x.enfant) continue
      for (const p of passages(g, du, au)) {
        // (deux enfants, deux papas : chacun sa ligne, même si tous les deux s'appellent « Papa »)
        const k = [p.jour, p.heure, p.lieu, p.vers === x.cote, x.lien].join('|'), deja = l.get(k)
        if (deja) deja.tous.push(x); else l.set(k, { x, p, tous: [x] })
      }
    }
    return [...l].map(([cle, { x, p, tous }]) => {
      const arrive = p.vers === x.cote, noms = nomsDe(tous.map((y) => y.fiche)), v = { moi: x.cote, autre: x.autre }
      // « chez Papa » est déjà dans le titre
      const quand = ouQuand(p, x.rythme!, v).replace(`, chez ${x.autre}`, '')
      return { cle, enfant: x.enfant!, fiches: tous.map((y) => y.fiche), arrive, autre: x.autre, jour: p.jour, at: ((z) => (fuseauConnu(z) ? instantA(p.jour, p.heure, z) : new Date(`${p.jour}T${p.heure}`)))(fuseauDeux(x)), titre: arrive ? `Arrivée ${elideDe(noms)}` : `Départ ${elideDe(noms)} chez ${x.autre}`, detail: quand, prive: estPrive(x) }
    }).sort((a, b) => a.at.getTime() - b.at.getTime())
  }, [liste, du, au])
}
