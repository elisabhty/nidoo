import type { Attente } from './index'

/** Les étapes originales restent lisibles même hors ligne, avant la traduction de l'iPhone.
 *  Une durée explicite d'un geste anglais doit donc aussi donner un minuteur. La borne basse
 *  d'une fourchette permet de vérifier tôt ; un temps « per side » reste le temps d'un côté. */
export function attenteAnglaise(texte: string): Attente | null {
  const v = /\b(?:air[- ]?fry|boil|simmer|cook|bake|roast|sear|fry|grill|steam|chill|refrigerate|rest|prove|proof|let\s+(?:it\s+)?(?:rise|rest)|return\b[^.!?;]{0,40}\bto\s+(?:the\s+)?(?:pan|pot|sauce|oven))\b/i.exec(texte)
  if (!v) return null
  const apres = texte.slice(v.index)
  const d = /\b(\d+)(?:\s*[-–—]\s*\d+|\s+to\s+\d+)?\s*(minutes?|mins?|hours?|hrs?)\b/i.exec(apres)
  if (!d || d.index > 100 || /[.!?;]/.test(apres.slice(0, d.index)) || /^\s*(?:less|more)\s+than|^\s*per\s+(?:lb|pound|kg|kilo|100)/i.test(apres.slice(d.index + d[0].length))) return null
  const minutes = Number(d[1]) * (/^h/i.test(d[2]) ? 60 : 1)
  if (!minutes || minutes > 1440) return null
  const t = apres.slice(0, d.index + d[0].length).toLowerCase()
  const genre: Attente['genre'] = /chill|refrigerate/.test(t) ? 'frais' : /\brest\b/.test(t) ? 'repos' : /\b(?:rise|proof|prove)\b/.test(t) ? 'leve' : /air[- ]?fry|bake|roast|oven|°c/.test(t) ? 'four' : /simmer/.test(t) ? 'mijote' : 'cuit'
  const i = v.index + d.index, avant = texte.slice(0, i).replace(/\s+(?:for\s+)?(?:about\s+|around\s+|another\s+|at least\s+)?$/i, '')
  const sans = (avant + texte.slice(i + d[0].length)).replace(/\s+([,.])/g, '$1')
  return { minutes, libelle: d[0], sans, genre }
}

// Une cuisson courte peut être chronométrée sans devenir un temps de repos dans le planning.
export function cuissonCourte(texte: string): Attente | null {
  const en = attenteAnglaise(texte)
  if (en && en.minutes < 5) return en
  const m = /\b(?:laisse(?: encore)? (?:cuire|mijoter|frémir|réduire)|fais(?:-le|-la|-les)? (?:cuire|revenir|dorer|griller|frire)|cuis|enfourne|poursuis la cuisson)\b[^0-9.;:!?]{0,80}?(\s+(?:pendant\s+)?(?:environ\s+|encore\s+|au moins\s+)?(([1-4])\s*min(?:utes?)?)\b)/i.exec(texte)
  if (!m || /^\s*(?:de (?:moins|plus)|par (?:livre|kilo|100)|[à–-]\s*\d)/i.test(texte.slice(m.index + m[0].length))) return null
  return { minutes: Number(m[3]), libelle: m[2], sans: texte.replace(m[0], m[0].slice(0, -m[1].length)), genre: 'cuit' }
}
