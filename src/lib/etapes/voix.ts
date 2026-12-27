// La voix du mode cuisine (Elisa, 2 déc.) : un texte prêt à être dit par l'iPhone. Les heures (« 1h30 » : « 1 heure
// 30 ») et les fractions (« 1½ » : « 1 et demi »), qu'il lit mal telles quelles ; les espaces insécables, qu'il bute.

/** [le signe, seul (« ½ citron »), après un chiffre (« 1½ »)] */
const FRACTIONS: [string, string, string][] = [
  ['½', 'un demi', 'et demi'],
  ['¼', 'un quart', 'et quart'],
  ['¾', 'trois quarts', 'et trois quarts'],
  ['⅓', 'un tiers', 'et un tiers'],
  ['⅔', 'deux tiers', 'et deux tiers'],
]

export function pourLaVoix(texte: string): string {
  let t = texte
    .replace(/[  ]/g, ' ')
    .replace(/(\d+)h(\d{2})/g, '$1 heure $2')
    .replace(/(\d+)h\b/g, '$1 heures')
  for (const [signe, seul, apres] of FRACTIONS) t = t.replace(new RegExp(`(\\d)${signe}`, 'g'), `$1 ${apres}`).replace(new RegExp(signe, 'g'), seul)
  return t
}

/** Les quantités d'une étape, dites après elle : « Il te faut : Steak, 6 ; Frites, 1 kg. » (« 6 pièces » se dit « 6 »). */
export function dosesDites(lignes: { nom: string; besoin: string }[], dire: (t: string) => string = (t) => t): string {
  const doses = lignes.filter((l) => l.besoin)
  return doses.length ? ` ${dire('Il te faut :')} ${doses.map((l) => `${dire(l.nom)}, ${dire(l.besoin.replace(/\spièces?$/, ''))}`).join(' ; ')}.` : ''
}
