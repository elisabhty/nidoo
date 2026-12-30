// Les grands moments de l'accueil, avec Panda en vidéo (Elisa, 6 déc. : « Ok pour l'anniversaire d'un proche. Ok pour
// le proche qui rejoint la maison ») : un à la fois, une seule fois chacun, après l'étoile du jour.
//  - l'anniversaire du jour (le mien, ou celui d'un proche) : Panda souffle les bougies ;
//  - je viens d'arriver dans une maison qui existait déjà : Panda me fait un câlin de bienvenue ;
//  - un proche vient d'arriver dans la maison : Panda lui fait un câlin, et je peux lui faire un bisou.

import type { FamEvent, Member } from './types'
import { nextOccurrence, todayKey } from './util'

export type SceneAccueil =
  | { k: 'anniv-moi'; cle: string }
  | { k: 'anniv'; cle: string; nom: string; m?: Member }
  | { k: 'bienvenue'; cle: string }
  | { k: 'arrivee'; cle: string; m: Member }

/** Arrivé depuis moins de 3 jours : passé ce délai, on ne fête plus une arrivée. */
const RECENT = 3 * 86400e3

export function anniversaireAccueil(me: Member, members: Member[], events: FamEvent[], monMmjj: string | null, maintenant = new Date()) {
  const jour = todayKey(maintenant)

  // l'anniversaire : le mien d'abord, sinon celui d'un proche (de l'agenda, chaque année)
  const others = members.filter((m) => m.id !== me.id)
  const duJour = events.filter((e) => e.kind === 'anniversaire' && todayKey(nextOccurrence({ ...e, yearly: true }, true, maintenant)) === jour)
  const leMien = (monMmjj && monMmjj === jour.slice(5)) || duJour.some((e) => e.members?.length === 1 && e.members[0] === me.id)
  if (leMien) return { k: 'anniv-moi' as const, cle: `anniv:${jour}:moi` }
  for (const e of duJour) {
    const m = others.find((o) => e.members?.includes(o.id)) ?? others.find((o) => e.title.toLowerCase().includes(o.display_name.toLowerCase()))
    if (e.members?.includes(me.id) && !m) continue
    const nom = m?.display_name ?? e.title.replace(/^anniversaire\s+(de\s+|d['’])?/i, '').trim()
    if (!nom) continue
    return { k: 'anniv' as const, cle: `anniv:${jour}:${e.id}`, nom, m }
  }
  return null
}

export function sceneAccueil({
  me,
  members,
  events,
  monMmjj,
  vues,
  maintenant = new Date(),
}: {
  me: Member
  members: Member[]
  events: FamEvent[]
  /** mon anniversaire, retenu sur ce téléphone (« mm-jj ») */
  monMmjj: string | null
  /** les moments déjà montrés */
  vues: (cle: string) => boolean
  maintenant?: Date
}): SceneAccueil | null {
  const scenes: SceneAccueil[] = []
  const anniversaire = anniversaireAccueil(me, members, events, monMmjj, maintenant)
  if (anniversaire) scenes.push(anniversaire)
  const others = members.filter((m) => m.id !== me.id)

  // arrivées : seulement les proches qui ont un téléphone (pas un enfant ajouté par un proche)
  const t = (m: Member) => Date.parse(m.joined_at)
  const recent = (m: Member) => maintenant.getTime() - t(m) < RECENT
  const avecTel = others.filter((m) => !!m.user_id)
  // moi, arrivé dans une maison qui existait déjà (pas celui qui vient de la créer)
  if (recent(me) && avecTel.some((m) => t(m) < t(me) - 60e3)) scenes.push({ k: 'bienvenue', cle: `bienvenue:${me.id}` })
  // un proche arrivé après moi, il y a peu
  // (sauf si c'est moi qui viens de l'accepter : je l'ai déjà vu à ce moment-là)
  for (const m of avecTel.filter((m) => recent(m) && t(m) > t(me) + 60e3 && !vues(`accueilli:${m.display_name}`)).sort((a, b) => t(b) - t(a)))
    scenes.push({ k: 'arrivee', cle: `arrivee:${m.id}`, m })

  return scenes.find((s) => !vues(s.cle)) ?? null
}

// déjà montrés : gardés sur ce téléphone ; un seul moment par lancement de l'appli
const CLE = (cle: string) => `nidoo.scene.${cle}`
let montre = false
export function sceneVue(cle: string): boolean {
  try {
    return !!localStorage.getItem(CLE(cle))
  } catch {
    return false
  }
}
export function marquerScene(cle: string) {
  montre = true
  try {
    localStorage.setItem(CLE(cle), '1')
  } catch {
    /* tant pis : il ne reviendra pas avant le prochain lancement */
  }
}
export const momentDejaMontre = () => montre
