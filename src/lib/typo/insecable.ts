// En français, « : », « ; », « ? », « ! » et « » » sont précédés d'une espace, et l'iPhone coupe volontiers la ligne là :
// un deux-points se retrouve seul au début de la suivante (Elisa, 25 déc. : « formatage bizarre »). Ici, cette espace
// devient insécable dans tout ce qui s'affiche ; on continue d'écrire les textes avec une espace ordinaire.
// De même « 18 h », « 18 h 30 », « 26 décembre » (Elisa, 27 déc. : « à 18 / h, à la sortie de l'école ») ; et le dernier mot
// d'une phrase, quand il est court : il ne reste pas seul sur sa ligne (c'est ce que faisait « text-wrap: pretty », mais
// l'iPhone coupait alors toutes les autres lignes trop tôt).
const MOIS = 'janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre'
const SIGNE = new RegExp(` [:;?!»]|« |-(?:là|bas)\\b|\\d h\\b|(?:\\d|1er) (?:${MOIS})\\b`)
const HEURE = /(\d) h (?=\d\d\b)/g, DATE = new RegExp(`(\\d|1er) (?=(?:${MOIS})\\b)`, 'g')
const PHRASE = 22, FIN = /^([\s\S]*[^\s\u00a0]) ([^\s\u00a0]{1,9}(?:\u00a0[:;?!»]|[.…!?»]){1,2}\s*)$/
export const insecable = (s: string) => (SIGNE.test(s) ? s.replace(/ (?=[:;?!»])/g, '\u00a0').replace(/« /g, '«\u00a0').replace(HEURE, '$1\u00a0h\u00a0').replace(/(\d) h\b/g, '$1\u00a0h').replace(/ à (?=\d{1,2}\u00a0h)/g, ' à\u00a0').replace(/(\p{L})-(?=(?:là|bas)(?!\p{L}))/gu, '$1\u2060-\u2060').replace(DATE, '$1\u00a0') : s)
/** Une phrase entière : ses deux derniers mots restent ensemble. */
const finir = (s: string) => { const m = s.length >= PHRASE ? FIN.exec(s) : null; return m ? `${m[1]}\u00a0${m[2]}` : s }

/** Ce qui n'est pas du texte à lire, ou ce que la personne est en train d'écrire. */
const SAUF = new Set<unknown>(['style', 'script', 'textarea', 'option', 'title'])
type Props = { children?: unknown } | null
export function soigner<P>(type: unknown, props: P): P {
  const c = (props as Props)?.children
  if (typeof c === 'string') { if (SAUF.has(type)) return props; const s = finir(insecable(c)); return s === c ? props : { ...props, children: s } }
  if (!Array.isArray(c) || SAUF.has(type)) return props
  let change = false
  const l = c.map((x) => { if (typeof x !== 'string') return x; const s = finir(insecable(x)); if (s !== x) change = true; return s })
  return change ? { ...props, children: l } : props
}
