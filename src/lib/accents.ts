// Les accents qui manquent dans ce qu'on importe d'une vidéo TikTok ou Instagram (Elisa, 21 déc. : « Marche de Noel de
// La Villette » au lieu de « Marché de Noël de la Villette »). La lecture du lien les rétablit déjà ; ce filet rattrape
// les mots les plus courants quand elle ne l'a pas fait (une ancienne lecture, une panne). Seulement des mots sans
// ambiguïté : « marche » (on marche) ou « cote » (une cote) restent tels quels, sauf dans « Marché de Noël ».

const MOTS: Record<string, string> = {
  noel: 'noël', chateau: 'château', chateaux: 'châteaux', musee: 'musée', musees: 'musées', theatre: 'théâtre',
  eglise: 'église', foret: 'forêt', creperie: 'crêperie', patisserie: 'pâtisserie', fete: 'fête', fetes: 'fêtes',
  elysees: 'élysées', opera: 'opéra', cafe: 'café', cafes: 'cafés', etoile: 'étoile', chatelet: 'châtelet',
  republique: 'république', ile: 'île', iles: 'îles', lumiere: 'lumière', lumieres: 'lumières', hotel: 'hôtel',
  ecole: 'école', cinema: 'cinéma', mediatheque: 'médiathèque', bibliotheque: 'bibliothèque', metro: 'métro',
  jaures: 'jaurès', ete: 'été', marche: 'marche', boulangerie: 'boulangerie', brasserie: 'brasserie',
  epicerie: 'épicerie', fromagerie: 'fromagerie', degustation: 'dégustation', marches: 'marchés', galettes: 'galettes',
  creperies: 'crêperies', pres: 'prés', geant: 'géant', geante: 'géante', feerie: 'féerie', feerique: 'féerique',
}
// « ete » et « pres » n'ont pas de sens seuls : on ne les touche que dans les expressions connues
const SEULS_EN_EXPRESSION = new Set(['ete', 'pres', 'marche', 'marches'])

const EXPRESSIONS: [RegExp, string][] = [
  [/\bmarch[eé]s? de no[eë]l\b/giu, 'marché de noël'],
  [/\bvillage de no[eë]l\b/giu, 'village de noël'],
  [/\bsaint[- ]germain[- ]des[- ]pres\b/giu, 'saint-germain-des-prés'],
  [/\bchamps[- ][eé]lys[eé]es\b/giu, 'champs-élysées'],
  [/\bcet ete\b/giu, 'cet été'],
]

/** La casse du mot d'origine, sur le mot accentué : « NOEL » → « NOËL », « Noel » → « Noël », « noel » → « noël ». */
function memeCasse(origine: string, accentue: string): string {
  if (origine === origine.toUpperCase() && origine !== origine.toLowerCase()) return accentue.toUpperCase()
  return accentue
    .split(/(\s+|-)/)
    .map((m, i) => {
      // le mot d'origine au même rang (les séparateurs comptent aussi)
      const o = origine.split(/(\s+|-)/)[i] ?? ''
      return o && o[0] === o[0].toUpperCase() && o[0] !== o[0].toLowerCase() ? m.charAt(0).toUpperCase() + m.slice(1) : m
    })
    .join('')
}

/** Les accents courants rétablis, la casse gardée. */
export function accentuer(texte: string): string {
  if (!texte) return texte
  let t = texte
  for (const [re, juste] of EXPRESSIONS) t = t.replace(re, (m) => memeCasse(m, juste))
  return t.replace(/\p{L}+/gu, (mot) => {
    const bas = mot.toLowerCase()
    const juste = MOTS[bas]
    if (!juste || juste === bas || SEULS_EN_EXPRESSION.has(bas)) return mot
    return memeCasse(mot, juste)
  })
}
