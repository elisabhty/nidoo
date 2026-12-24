// En français, « : », « ; », « ? », « ! » et « » » sont précédés d'une espace, et l'iPhone coupe volontiers la ligne là :
// un deux-points se retrouve seul au début de la suivante (Elisa, 25 déc. : « formatage bizarre »). Ici, cette espace
// devient insécable dans tout ce qui s'affiche ; on continue d'écrire les textes avec une espace ordinaire.
const SIGNE = / [:;?!»]|« /
export const insecable = (s: string) => (SIGNE.test(s) ? s.replace(/ (?=[:;?!»])/g, '\u00a0').replace(/« /g, '«\u00a0') : s)

/** Ce qui n'est pas du texte à lire, ou ce que la personne est en train d'écrire. */
const SAUF = new Set<unknown>(['style', 'script', 'textarea', 'option', 'title'])
type Props = { children?: unknown } | null
export function soigner<P>(type: unknown, props: P): P {
  const c = (props as Props)?.children
  if (typeof c === 'string') { if (!SIGNE.test(c) || SAUF.has(type)) return props; return { ...props, children: insecable(c) } }
  if (!Array.isArray(c) || SAUF.has(type) || !c.some((x) => typeof x === 'string' && SIGNE.test(x))) return props
  return { ...props, children: c.map((x) => (typeof x === 'string' ? insecable(x) : x)) }
}
