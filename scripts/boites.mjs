// À la construction : ce qui est écrit à la taille d'une boîte (« 12cqw ») est écrit une deuxième fois, en --cqw, pour les iPhone d'avant
// iOS 16, qui ne savent pas mesurer une boîte (src/lib/vieilIphone.ts la mesure pour eux). Tout est dans un « @supports not » : un iPhone
// à jour n'en lit pas une ligne.
const CQ = /(-?\d*\.?\d+)(cq[wihb])\b/g
const SANS = '(not (container-type: inline-size))'
export const enVariables = (v) => v.replace(CQ, 'calc($1 * var(--$2))')
const contient = (v) => /\dcq[wihb]\b/.test(v)
/** « entree (height < 620px) » : cette boîte-là est l'écran entier, une question sur l'écran dit la même chose. */
const surLEcran = (p) => p.replace(/^entree\s*/, '').replace(/\((width|height)\s*(<=?|>=?)\s*([\d.]+)px\)/g, (_, c, s, n) => `(${s[0] === '<' ? 'max' : 'min'}-${c}: ${s === '<' ? Number(n) - 0.02 : s === '>' ? Number(n) + 0.02 : n}px)`)

export const boites = () => ({
  postcssPlugin: 'nidoo-boites',
  OnceExit(racine, { AtRule, Rule }) {
    const dedans = (n, quoi) => { for (let p = n.parent; p; p = p.parent) if (p.type === 'atrule' && quoi(p)) return p; return null }
    const connu = (n) => dedans(n, (p) => p.name === 'container' || (p.name === 'supports' && /container-type|cq[wihb]/.test(p.params)))
    const regles = new Map(), films = new Set(), questions = []
    racine.walkAtRules('container', (a) => { if (/^entree\b/.test(a.params)) questions.push(a) })
    racine.walkDecls((d) => {
      const boite = d.prop === 'container-type' && d.value === 'size'
      if ((!boite && !contient(d.value)) || connu(d)) return
      const film = dedans(d, (p) => /keyframes$/.test(p.name))
      if (film) films.add(film)
      else regles.set(d.parent, [...(regles.get(d.parent) ?? []), boite ? { prop: 'contain', value: 'size' } : { prop: d.prop, value: enVariables(d.value), important: d.important }])
    })
    const poser = (apres, quoi) => { const a = new AtRule({ name: 'supports', params: SANS }); a.append(quoi); apres.after(a) }
    for (const [r, l] of regles) { const x = new Rule({ selector: r.selector }); l.forEach((d) => x.append(d)); poser(r, x) }
    const copie = (n) => { const x = n.clone(); x.walkDecls((d) => { d.value = enVariables(d.value) }); return x }
    for (const f of films) poser(f, copie(f))
    for (const q of questions) { const x = copie(q); x.name = 'media'; x.params = surLEcran(q.params); poser(q, x) }
  },
})
boites.postcss = true
