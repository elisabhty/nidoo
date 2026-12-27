// Quelles images des gestes l'iPhone doit avoir (lib/posesGestes.tsx les dessine, lib/widgets.tsx les envoie, le widget
// « Câlins et bisous » et l'île dynamique les montrent). Les noms sont ceux que Swift lit (Persos.pose, Gestes.swift).
import type { PoseGeste } from './posesGestes'
import { prochaineScene, SCENES_PAR_GESTE, sceneDe } from './scenesRegles'
import type { Member, Thought, ThoughtKind } from './types'

/** `pose` : ce qu'on dessine ; `nom` : son nom pour le widget (« bisoua » : c'est moi qui l'embrasse) ; `cle` : le proche
 *  dont le fichier porte l'identifiant. */
export type PoseVoulue = { pose: PoseGeste | 'scene'; nom: string; cle: string; de: Member; a?: Member; /** laquelle, si c'en est une (lib/scenesVivantes.ts) */ scene?: { k: ThoughtKind; n: number } }

export const cleDePose = (p: Pick<PoseVoulue, 'nom' | 'cle'>) => `${p.nom}-${p.cle}`

/** Les gestes qui n'ont qu'un personnage à l'image : la même sert avec tout le monde. La pancarte et la lettre (scène 0) sont
 *  dessinées par le widget lui-même, autour de celui qui les tient (« tient »). */
const SEUL: Partial<Record<ThoughtKind, readonly number[]>> = { coeur: [1], courage: [2], mot: [1, 2] }
const tenue = (k: ThoughtKind, n: number) => n === 0 && (k === 'courage' || k === 'mot')
/** Le nom de l'image d'une scène : « bisou1 » (il m'embrasse), « bisou1a » (c'est moi) ; un câlin est le même dans les deux
 *  sens. (Scenes.nom, ios/App/Partage/GesteDirect.swift.) */
export const nomDeScene = (k: ThoughtKind, n: number, deMoi: boolean) => (tenue(k, n) ? 'tient' : `${k}${n}${deMoi && k !== 'calin' && !SEUL[k]?.includes(n) ? 'a' : ''}`)

/** Une coque qui connaît les scènes (elle sait `scenes`) : chaque scène de chaque geste, avec chacun. Un petit mot ne part pas
 *  du widget : seulement ceux qu'on reçoit. */
export function scenesVoulues(membres: readonly Member[], moi: string): PoseVoulue[] {
  const je = membres.find((m) => m.id === moi)
  if (!je || membres.length < 2) return []
  const genres = Object.keys(SCENES_PAR_GESTE) as ThoughtKind[]
  const toutes = (de: Member, a: Member, deMoi: boolean): PoseVoulue[] => genres.flatMap((k) => Array.from({ length: SCENES_PAR_GESTE[k] }, (_, n): PoseVoulue => {
    const nom = nomDeScene(k, n, deMoi), seul = tenue(k, n) || !!SEUL[k]?.includes(n)
    return { pose: tenue(k, n) ? 'tient' : 'scene', nom, cle: (seul ? de : deMoi ? a : de).id, de, a: seul ? undefined : a, ...(tenue(k, n) ? {} : { scene: { k, n } }) }
  })).filter((p) => !(deMoi && p.scene?.k === 'mot'))
  const vues = new Set<string>()
  return membres.filter((m) => m.id !== moi).flatMap((m) => [...toutes(m, je, false), ...toutes(je, m, true)]).filter((p) => !vues.has(cleDePose(p)) && vues.add(cleDePose(p)))
}

/** Celles qu'on verra d'abord : la dernière attention de chacun, puis la prochaine de chaque genre, dans les deux sens. */
export function scenesPressees(gestes: readonly Thought[], membres: readonly Member[], moi: string): string[] {
  const autres = membres.filter((m) => m.id !== moi), genres = Object.keys(SCENES_PAR_GESTE) as ThoughtKind[]
  const recues = gestes.filter((t) => t.to_member === moi).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 8)
  const ordre = [...new Set(recues.map((t) => t.from_member)), ...autres.map((m) => m.id)]
  const cle = (k: ThoughtKind, n: number, lui: string, deMoi: boolean) => {
    const nom = nomDeScene(k, n, deMoi)
    return `${nom}-${deMoi && (tenue(k, n) || SEUL[k]?.includes(n)) ? moi : lui}`
  }
  return [...new Set([
    ...recues.map((t) => cle(t.kind, sceneDe(t), t.from_member, false)),
    ...[...new Set(ordre)].flatMap((lui) => genres.flatMap((k) => [cle(k, prochaineScene(gestes, lui, moi, k), lui, false), ...(k === 'mot' ? [] : [cle(k, prochaineScene(gestes, moi, lui, k), lui, true)])])),
  ])]
}

/** Pour une coque d'avant : avec chacun, le câlin, son bisou, le mien ; de chacun (moi compris), il pense à toi, il sourit, il
 *  tient une pancarte. */
export function posesVoulues(membres: readonly Member[], moi: string): PoseVoulue[] {
  const je = membres.find((m) => m.id === moi)
  if (!je || membres.length < 2) return []
  const seules = (m: Member): PoseVoulue[] => (['pense', 'joie', 'tient'] as const).map((pose) => ({ pose, nom: pose, cle: m.id, de: m }))
  return [
    ...seules(je),
    ...membres.filter((m) => m.id !== moi).flatMap((m): PoseVoulue[] => [
      { pose: 'calin', nom: 'calin', cle: m.id, de: m, a: je },
      { pose: 'bisou', nom: 'bisou', cle: m.id, de: m, a: je },
      { pose: 'bisou', nom: 'bisoua', cle: m.id, de: je, a: m },
      ...seules(m),
    ]),
  ]
}

/** Celles qui manquent ou dont un personnage a changé ; d'abord avec ceux qui m'ont envoyé un geste récemment (`recents`, le
 *  dernier en tête) ; avant tout, les `pressees`. */
export function posesAFaire(voulues: readonly PoseVoulue[], faits: Readonly<Record<string, string>>, signature: (p: PoseVoulue) => string, recents: readonly string[], pressees: readonly string[] = []): PoseVoulue[] {
  const rang = (p: PoseVoulue) => {
    const j = pressees.indexOf(cleDePose(p)), i = recents.indexOf(p.cle)
    return j >= 0 ? j - pressees.length : i < 0 ? recents.length + 1 : i
  }
  return voulues
    .filter((p) => faits[cleDePose(p)] !== signature(p))
    .map((p, i) => ({ p, i }))
    .sort((x, y) => rang(x.p) - rang(y.p) || x.i - y.i)
    .map((x) => x.p)
}

/** Les images d'un proche : son buste, son personnage en pied, et lui qui fait coucou (sans son avant-bras, puis l'avant-bras). */
export const imagesDe = (id: string) => [id, `pied-${id}`, `coucou-${id}`, `main-${id}`]

/** Les images de mes autres maisons, déjà dessinées : l'iPhone les garde aussi, sinon en y revenant leurs widgets n'avaient
 *  plus de visages. `listes` : ce que lib/widgets.tsx a noté (« bustes.<maison> », « poses.<maison> »). */
export function imagesDesAutres(listes: Readonly<Record<string, string | null>>, maison: string): string[] {
  return Object.entries(listes).flatMap(([cle, texte]) => {
    const [, sorte, laquelle] = /^(bustes|poses)\.(.+)$/.exec(cle) ?? []
    if (!sorte || laquelle === maison) return []
    try {
      const noms = Object.keys(JSON.parse(texte ?? '{}') as Record<string, string>)
      return sorte === 'bustes' ? noms.flatMap(imagesDe) : noms
    } catch {
      return []
    }
  })
}
