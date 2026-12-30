import type { Attente } from './index'

// Une cuisson courte peut être chronométrée sans devenir un temps de repos dans le planning.
export function cuissonCourte(texte: string): Attente | null {
  const m = /\b(?:laisse(?: encore)? (?:cuire|mijoter|frémir|réduire)|fais(?:-le|-la|-les)? (?:cuire|revenir|dorer|griller|frire)|cuis|enfourne|poursuis la cuisson)\b[^0-9.;:!?]{0,80}?(\s+(?:pendant\s+)?(?:environ\s+|encore\s+|au moins\s+)?(([1-4])\s*min(?:utes?)?)\b)/i.exec(texte)
  if (!m || /^\s*(?:de (?:moins|plus)|par (?:livre|kilo|100)|[à–-]\s*\d)/i.test(texte.slice(m.index + m[0].length))) return null
  return { minutes: Number(m[3]), libelle: m[2], sans: texte.replace(m[0], m[0].slice(0, -m[1].length)), genre: 'cuit' }
}
