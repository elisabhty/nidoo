// Quelles images des gestes l'iPhone doit avoir (lib/posesGestes.tsx les dessine, lib/widgets.tsx les envoie, le widget
// « Câlins et bisous » et l'île dynamique les montrent). Les noms sont ceux que Swift lit (Persos.pose, Gestes.swift).
import type { PoseGeste } from './posesGestes'
import type { Member } from './types'

/** `pose` : ce qu'on dessine ; `nom` : son nom pour le widget (« bisoua » : c'est moi qui l'embrasse) ; `cle` : le proche
 *  dont le fichier porte l'identifiant. */
export type PoseVoulue = { pose: PoseGeste; nom: string; cle: string; de: Member; a?: Member }

export const cleDePose = (p: Pick<PoseVoulue, 'nom' | 'cle'>) => `${p.nom}-${p.cle}`

/** Avec chacun : le câlin, son bisou, le mien ; de chacun (moi compris) : il pense à toi, il sourit, il tient une pancarte. */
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
 *  dernier en tête). */
export function posesAFaire(voulues: readonly PoseVoulue[], faits: Readonly<Record<string, string>>, signature: (p: PoseVoulue) => string, recents: readonly string[]): PoseVoulue[] {
  const rang = (p: PoseVoulue) => {
    const i = recents.indexOf(p.cle)
    return i < 0 ? recents.length + 1 : i
  }
  return voulues
    .filter((p) => faits[cleDePose(p)] !== signature(p))
    .map((p, i) => ({ p, i }))
    .sort((x, y) => rang(x.p) - rang(y.p) || x.i - y.i)
    .map((x) => x.p)
}

/** Les images de mes autres maisons, déjà dessinées : l'iPhone les garde aussi, sinon en y revenant leurs widgets n'avaient
 *  plus de visages. `listes` : ce que lib/widgets.tsx a noté (« bustes.<maison> », « poses.<maison> »). */
export function imagesDesAutres(listes: Readonly<Record<string, string | null>>, maison: string): string[] {
  return Object.entries(listes).flatMap(([cle, texte]) => {
    const [, sorte, laquelle] = /^(bustes|poses)\.(.+)$/.exec(cle) ?? []
    if (!sorte || laquelle === maison) return []
    try {
      const noms = Object.keys(JSON.parse(texte ?? '{}') as Record<string, string>)
      return sorte === 'bustes' ? noms.flatMap((id) => [id, `pied-${id}`]) : noms
    } catch {
      return []
    }
  })
}
