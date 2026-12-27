// Qui est à table à chaque repas (lib/tablee.ts), avec ce que l'appli sait déjà : les préférences de cuisine, l'âge de chacun, et
// le planning de garde que ce parent a le droit de voir.
import { useMemo } from 'react'
import { agesDe, prefsSelonFamille, type PrefsCuisine } from './cuisine'
import { isoJour, plusJours } from './cours'
import type { Creneau } from './menus'
import { absentsAu, agesSans, type Absent } from './tablee'
import { useDeux } from './useDeux'

export type Tablee = {
  /** les préférences, avec le nombre de convives de la maison */ prefs: PrefsCuisine
  /** la maison au complet */ tous: number[]
  /** ceux qui sont là à ce repas */ ages: (c: Creneau) => number[]
  absents: (c: Creneau) => Absent[]
  /** les repas des jours qui viennent où l'on n'est pas au complet (pour Siri) : « 2026-12-28|soir » → les âges */ aVenir: (du: Date, jours: number) => { repas: Record<string, number[]>; prive: boolean }
}
export function useTablee(brutes: PrefsCuisine, convives: { m: { id: string }; age: number }[]): Tablee {
  const { liste } = useDeux()
  return useMemo(() => {
    const tousAges = convives.map((c) => c.age)
    const prefs = prefsSelonFamille(brutes, tousAges)
    const tous = prefs.fait ? agesDe(prefs) : tousAges
    const membres = convives.map((c) => ({ id: c.m.id, age: c.age })), grands = tousAges.filter((a) => a <= 1).length
    const relies = liste.filter((x) => x.enfant && x.rythme)
    const absents = (c: Creneau) => (relies.length ? absentsAu(relies, c, membres) : [])
    const ages = (c: Creneau) => { const a = absents(c); return a.length ? agesSans(tous, a, grands) : tous }
    const aVenir = (du: Date, jours: number) => {
      const repas: Record<string, number[]> = {}
      let prive = false
      if (relies.length) for (let i = 0; i < jours; i++) for (const r of ['midi', 'soir'] as const) {
        const c = { jour: isoJour(plusJours(du, i)), repas: r }, l = ages(c)
        if (l.length !== tous.length) { repas[`${c.jour}|${r}`] = l; prive ||= absents(c).some((x) => x.prive) }
      }
      return { repas, prive }
    }
    return { prefs, tous, ages, absents, aVenir }
  }, [brutes, convives, liste])
}

/** « Noé est chez Papa » ; plusieurs : « Noé et Léa sont chez Papa ». */
export function direAbsents(l: Absent[]): string {
  const chez = new Map<string, string[]>()
  for (const x of l) chez.set(x.chez, [...(chez.get(x.chez) ?? []), x.prenom])
  const et = (n: string[]) => (n.length > 1 ? `${n.slice(0, -1).join(', ')} et ${n[n.length - 1]}` : n[0])
  return [...chez].map(([c, n]) => `${et(n)} ${n.length > 1 ? 'sont' : 'est'} chez ${c}`).join(', ')
}
