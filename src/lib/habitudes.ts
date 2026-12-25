// Les petites habitudes de chacun (Elisa, 25 déc. : « on ne voit pas encore où les renseigner sur le profil » ; « développer
// les petites habitudes et les préférences de chaque proche »). Des petits riens, pas des informations de santé : à part de
// « En cas d'urgence ». Privées au départ (Elisa, 25 déc. au soir) : la personne qui les note choisit ensuite qui les voit dans la
// maison, une personne, plusieurs, ou tout le monde. On peut les confier avec la fiche d'un enfant (lib/partages.ts).
// La base : supabase/migrations/20261225191500_habitudes.sql, puis 20261225212000_habitudes_privees.sql.
import { useCallback, useEffect, useSyncExternalStore } from 'react'
import type { Acces } from './accesTaches'
import type { Backend } from './types'

export type GenreHabitude = 'coucher' | 'matin' | 'doudou' | 'calme' | 'bonheur' | 'table' | 'embete' | 'autre'
export type Habitude = { k: GenreHabitude; t: string }
export type FicheHabitudes = { membre: string; liste: Habitude[]; maj_le: string; /** qui les a notées et règle qui les voit ; null : cette personne a quitté la maison */ par: string | null; acces: Acces; /** elles existent, mais on ne les a pas partagées avec moi (dit seulement à qui s'occupe de cet enfant) */ masquee?: boolean }
/** Privées, jusqu'à ce qu'on en décide autrement. */
export const ACCES_HABITUDES: Acces = { visibilite: 'prive', visible_par: [] }
/** Sans personne de choisi, « certaines personnes » veut dire : moi seulement. */
export const propreAcces = (a: Acces): Acces => (a.visibilite === 'selection' && a.visible_par.length ? a : { visibilite: a.visibilite === 'famille' ? 'famille' : 'prive', visible_par: [] })
export const MAX_HABITUDE = 160

type Mots = { sien: string; mien: string; exemple: string }
export const HABITUDES: Record<GenreHabitude, Mots> = {
  coucher: { sien: 'Le coucher', mien: 'Le coucher', exemple: 'Au lit à 20 h, la veilleuse allumée' },
  matin: { sien: 'Le matin', mien: 'Le matin', exemple: 'Un café d’abord, on parle après' },
  doudou: { sien: 'Son doudou', mien: 'Mon doudou', exemple: 'Lapin gris, toujours avec lui' },
  calme: { sien: 'Ce qui l’apaise', mien: 'Ce qui m’apaise', exemple: 'Une histoire, une main dans le dos' },
  bonheur: { sien: 'Ses petits bonheurs', mien: 'Mes petits bonheurs', exemple: 'Les dinosaures, le chocolat chaud' },
  table: { sien: 'À table', mien: 'À table', exemple: 'La sauce toujours à part' },
  embete: { sien: 'Ce qui l’embête', mien: 'Ce qui m’embête', exemple: 'Les étiquettes qui grattent' },
  autre: { sien: 'Et aussi', mien: 'Et aussi', exemple: 'Une chanson avant de partir' },
}
const ORDRE = Object.keys(HABITUDES) as GenreHabitude[]
export const direHabitude = (k: GenreHabitude, soi = false) => (soi ? HABITUDES[k].mien : HABITUDES[k].sien)
/** Ce qu'on propose : le coucher et le doudou à un petit, le matin à un grand ; ce qui est déjà noté reste. */
export const proposees = (petit: boolean, deja: Habitude[] = []): GenreHabitude[] =>
  ORDRE.filter((k) => deja.some((h) => h.k === k) || (petit ? k !== 'matin' : k !== 'coucher' && k !== 'doudou'))
/** Sans les lignes vides, une par sujet, dans l'ordre d'une journée. */
export const propreHabitudes = (l: Habitude[]): Habitude[] =>
  ORDRE.flatMap((k) => { const t = l.find((h) => h.k === k)?.t.trim().replace(/\s+/g, ' ').slice(0, MAX_HABITUDE); return t ? [{ k, t }] : [] })
/** « Au lit à 20 h · Lapin gris, toujours avec lui » */
export const resumeHabitudes = (l: Habitude[]) => propreHabitudes(l).map((h) => h.t.replace(/[.,;]+$/, '')).join(' · ')

// ───── lues une fois par maison, relues à chaque fois qu'on ouvre une fiche ─────
const etats = new Map<string, FicheHabitudes[]>()
const ecoutes = new Map<string, Set<() => void>>()
const poser = (fid: string, l: FicheHabitudes[]) => { etats.set(fid, l); ecoutes.get(fid)?.forEach((f) => f()) }
const lire = (api: Backend, fid: string) => api.habitudes(fid).then((l) => poser(fid, l), () => undefined)

export function useHabitudes(api: Backend, fid: string) {
  const sAbonner = useCallback((f: () => void) => {
    const l = ecoutes.get(fid) ?? new Set<() => void>()
    ecoutes.set(fid, l)
    l.add(f)
    return () => void l.delete(f)
  }, [fid])
  const fiches = useSyncExternalStore(sAbonner, () => etats.get(fid))
  useEffect(() => void lire(api, fid), [api, fid])
  const garder = useCallback(async (membre: string, liste: Habitude[], acces: Acces) => { await api.garderHabitudes(membre, propreHabitudes(liste), propreAcces(acces)); await lire(api, fid) }, [api, fid])
  return { /** pas encore lues */ charge: !!fiches, de: (membre: string) => fiches?.find((x) => x.membre === membre && !x.masquee), /** elles existent, sans être partagées avec moi */ gardee: (membre: string) => fiches?.find((x) => x.membre === membre && x.masquee), garder }
}
