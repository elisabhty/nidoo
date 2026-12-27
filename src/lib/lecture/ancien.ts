// Les iPhone d'avant iOS 16.4 ne savent pas regarder en arrière dans un texte (« (?<=…) », « (?<!…) ») : sans ce fichier, lire un lien, une
// photo ou un document n'y marchait pas du tout (Elisa, 27 déc. : « les fonctions IA »). Les autres téléphones n'en font rien.
// Un petit moteur d'expressions, qui ne sert qu'à celles-là : tout le reste garde celui du téléphone. À importer en tête de chaque fichier
// de ce dossier qui regarde en arrière (tests/vieuxIphone.test.mjs le vérifie).

type Suite = (i: number) => number // la suite du texte à reconnaître : où elle finit, ou -1
type Pas = (i: number, k: Suite) => number
type Noeud = { m: Pas; /** un seul caractère : on compte sans s'empiler */ un?: (i: number) => number; min: number; max: number }

const LOIN = 80 // « les points de suspension d'avant » : on ne remonte pas plus loin que ça

function moteur(N: RegExpConstructor, source: string, flags: string) {
  const u = flags.includes('u'), I = flags.includes('i'), M = flags.includes('m')
  const drapeaux = `${u ? 'u' : ''}${I ? 'i' : ''}${flags.includes('s') ? 's' : ''}`
  let p = 0, groupes = 0, t = '', prises: (number | undefined)[] = []
  const noms: Record<string, number> = {}
  const totalNommes = /\(\?<[A-Za-z_$]/.test(source)
  const pas = (i: number) => { const c = t.charCodeAt(i); return u && c >= 0xd800 && c < 0xdc00 && i + 1 < t.length && (t.charCodeAt(i + 1) & 0xfc00) === 0xdc00 ? 2 : 1 }
  const mot = (i: number) => i >= 0 && i < t.length && /\w/.test(t[i])

  /** Un caractère d'une classe (« [a-z] », « \p{L} », « a ») : la question est posée au moteur du téléphone, une fois par caractère. */
  const classe = (src: string): Noeud => {
    const r = new N(`^(?:${src})$`, drapeaux), connu = new Map<string, boolean>()
    const un = (i: number) => {
      if (i >= t.length) return -1
      const n = pas(i), c = n === 1 ? t[i] : t.slice(i, i + n)
      let oui = connu.get(c)
      if (oui === undefined) connu.set(c, (oui = r.test(c)))
      return oui ? i + n : -1
    }
    return { un, m: (i, k) => { const f = un(i); return f < 0 ? -1 : k(f) }, min: 1, max: u ? 2 : 1 }
  }

  function choix(): Noeud {
    const l = [ligne()]
    while (source[p] === '|') { p++; l.push(ligne()) }
    if (l.length === 1) return l[0]
    return { m: (i, k) => { for (const n of l) { const f = n.m(i, k); if (f >= 0) return f } return -1 }, min: Math.min(...l.map((n) => n.min)), max: Math.max(...l.map((n) => n.max)) }
  }
  function ligne(): Noeud {
    const l: Noeud[] = []
    while (p < source.length && source[p] !== '|' && source[p] !== ')') l.push(repete(atome()))
    if (l.length === 1) return l[0]
    const m = l.reduceRight<Pas>((suite, n) => (i, k) => n.m(i, (j) => suite(j, k)), (i, k) => k(i))
    return { m, min: l.reduce((a, n) => a + n.min, 0), max: l.reduce((a, n) => a + n.max, 0) }
  }
  function atome(): Noeud & { de?: number; a?: number } {
    const c = source[p]
    if (c === '^') { p++; return { m: (i, k) => (i === 0 || (M && /[\n\r\u2028\u2029]/.test(t[i - 1])) ? k(i) : -1), min: 0, max: 0 } }
    if (c === '$') { p++; return { m: (i, k) => (i === t.length || (M && /[\n\r\u2028\u2029]/.test(t[i])) ? k(i) : -1), min: 0, max: 0 } }
    if (c === '(') return groupe()
    if (c === '[') {
      const d = p++
      while (source[p] !== ']') p += source[p] === '\\' ? 2 : 1
      p++
      return classe(source.slice(d, p))
    }
    if (c === '\\') {
      const d = p, s = source[p + 1]
      if (s === 'b' || s === 'B') { p += 2; return { m: (i, k) => ((mot(i - 1) !== mot(i)) === (s === 'b') ? k(i) : -1), min: 0, max: 0 } }
      if (/[1-9]/.test(s)) {
        p += 2
        while (/\d/.test(source[p] ?? '')) p++
        const g = Number(source.slice(d + 1, p))
        return renvoi(() => g)
      }
      if (s === 'k' && totalNommes) { const f = source.indexOf('>', p), nom = source.slice(p + 3, f); p = f + 1; return renvoi(() => noms[nom]) }
      if ((s === 'p' || s === 'P' || s === 'u') && source[p + 2] === '{') p = source.indexOf('}', p) + 1
      else if (s === 'u') p += /^\\u[\da-fA-F]{4}/.test(source.slice(p)) ? 6 : 2
      else if (s === 'x') p += /^\\x[\da-fA-F]{2}/.test(source.slice(p)) ? 4 : 2
      else if (s === 'c') p += 3
      else p += 2
      // une paire écrite « \uD83C\uDF70 »
      if (u && /^\\u[dD][89abAB]/.test(source.slice(d, p)) && /^\\u[dD][c-fC-F]/.test(source.slice(p))) p += 6
      return classe(source.slice(d, p))
    }
    const cp = source.codePointAt(p)!, n = u && cp > 0xffff ? 2 : 1, d = p
    p += n
    const x = source.slice(d, p)
    return classe(/[\\^$.*+?()[\]{}|/]/.test(x) && x !== '.' ? `\\${x}` : x)
  }
  const renvoi = (de: () => number): Noeud => ({
    m: (i, k) => {
      const g = de(), a = prises[g * 2], b = prises[g * 2 + 1]
      if (a === undefined || b === undefined) return k(i)
      const s = t.slice(a, b), v = t.slice(i, i + s.length)
      return v === s || (I && v.toLowerCase() === s.toLowerCase()) ? k(i + s.length) : -1
    },
    min: 0, max: Infinity,
  })
  const FIN: Suite = (i) => i
  function groupe(): Noeud & { de?: number; a?: number } {
    const de = groupes + 1
    let sorte = '('
    p++
    for (const s of ['?:', '?=', '?!', '?<=', '?<!']) if (source.startsWith(s, p)) { sorte = s; p += s.length; break }
    let g = 0
    if (sorte === '(') {
      g = ++groupes
      const nom = /^\?<([^>=!][^>]*)>/.exec(source.slice(p))
      if (nom) { noms[nom[1]] = g; p += nom[0].length }
    }
    const n = choix()
    p++ // la parenthèse
    const a = groupes
    if (sorte === '?:') return { m: n.m, min: n.min, max: n.max, de, a }
    if (sorte === '?=' || sorte === '?!') {
      return { m: (i, k) => { const avant = prises.slice(), f = n.m(i, FIN); if (sorte === '?!') { prises = avant; return f < 0 ? k(i) : -1 } if (f < 0) return -1; const r = k(i); if (r < 0) prises = avant; return r }, min: 0, max: 0, de, a }
    }
    if (sorte === '?<=' || sorte === '?<!') {
      const max = Math.min(n.max, LOIN)
      const la = (i: number) => {
        for (let d = n.min; d <= max && i - d >= 0; d++) {
          const j = i - d
          // au milieu d'un caractère double : pas un début
          if (u && j > 0 && (t.charCodeAt(j) & 0xfc00) === 0xdc00 && (t.charCodeAt(j - 1) & 0xfc00) === 0xd800) continue
          if (n.m(j, (f) => (f === i ? f : -1)) >= 0) return true
        }
        return false
      }
      return { m: (i, k) => { const avant = prises.slice(), oui = la(i); if (oui === (sorte === '?<!')) { prises = avant; return -1 } return k(i) }, min: 0, max: 0, de, a }
    }
    return {
      m: (i, k) => {
        const x = prises[g * 2], y = prises[g * 2 + 1]
        const r = n.m(i, (f) => { const x2 = prises[g * 2], y2 = prises[g * 2 + 1]; prises[g * 2] = i; prises[g * 2 + 1] = f; const s = k(f); if (s < 0) { prises[g * 2] = x2; prises[g * 2 + 1] = y2 } return s })
        if (r < 0) { prises[g * 2] = x; prises[g * 2 + 1] = y }
        return r
      },
      min: n.min, max: n.max, de, a,
    }
  }
  function repete(n: Noeud & { de?: number; a?: number }): Noeud {
    const q = /^(?:[*+?]|\{(\d+)(?:(,)(\d*))?\})(\??)/.exec(source.slice(p))
    if (!q) return n
    p += q[0].length
    const s = q[0][0], min = s === '*' || s === '?' ? 0 : s === '+' ? 1 : Number(q[1]), max = s === '*' || s === '+' ? Infinity : s === '?' ? 1 : q[2] ? (q[3] ? Number(q[3]) : Infinity) : Number(q[1]), doux = !!q[4]
    const tailles = { min: n.min * min, max: n.max === 0 || max === 0 ? 0 : n.max * max }
    const { un } = n
    if (un) {
      if (doux) return { ...tailles, m: (i, k) => { let j = i, c = 0; while (c < min) { j = un(j); if (j < 0) return -1; c++ } for (;;) { const f = k(j); if (f >= 0) return f; if (c >= max) return -1; j = un(j); if (j < 0) return -1; c++ } } }
      return { ...tailles, m: (i, k) => { const ou = [i]; while (ou.length <= max) { const j = un(ou[ou.length - 1]); if (j < 0) break; ou.push(j) } for (let c = ou.length - 1; c >= min; c--) { const f = k(ou[c]); if (f >= 0) return f } return -1 } }
    }
    const { de = 1, a = 0 } = n
    const tour = (i: number, c: number, k: Suite): number => {
      const encore = () => {
        if (c >= max) return -1
        const avant = a >= de ? prises.slice(de * 2, a * 2 + 2) : null
        // les groupes d'un tour ne gardent pas ce que le tour d'avant avait pris
        for (let g = de * 2; g < a * 2 + 2; g++) prises[g] = undefined
        const f = n.m(i, (j) => (j === i && c >= min ? -1 : tour(j, c + 1, k)))
        if (f < 0 && avant) for (let g = 0; g < avant.length; g++) prises[de * 2 + g] = avant[g]
        return f
      }
      if (c < min) return encore()
      if (doux) { const f = k(i); return f >= 0 ? f : encore() }
      const f = encore()
      return f >= 0 ? f : k(i)
    }
    return { ...tailles, m: (i, k) => tour(i, 0, k) }
  }

  const tout = choix()
  if (p < source.length) throw new SyntaxError(`Invalid regular expression: /${source}/`)
  return (texte: string, depuis: number, colle: boolean): RegExpExecArray | null => {
    t = texte
    for (let i = depuis; i <= t.length; i += i < t.length ? pas(i) : 1) {
      prises = []
      const f = tout.m(i, FIN)
      if (f >= 0) {
        const r = [t.slice(i, f)] as unknown as RegExpExecArray
        for (let g = 1; g <= groupes; g++) { const a = prises[g * 2], b = prises[g * 2 + 1]; (r as unknown as (string | undefined)[])[g] = a === undefined || b === undefined ? undefined : t.slice(a, b) }
        r.index = i
        r.input = texte
        r.groups = Object.keys(noms).length ? Object.fromEntries(Object.entries(noms).map(([n, g]) => [n, r[g]])) : undefined
        return r
      }
      if (colle) return null
    }
    return null
  }
}

/** Le RegExp du téléphone, qui sait en plus regarder en arrière. */
export function quiRegardeEnArriere(N: RegExpConstructor, force = false): RegExpConstructor {
  const sources = new WeakMap<object, string>()
  const faire = (motif: unknown, flags?: string): RegExp => {
    const objet = typeof motif === 'object' && motif !== null, deja = objet ? sources.get(motif) : undefined
    if (deja === undefined) {
      try { if (!force || !/\(\?<[=!]/.test(String(objet ? (motif as RegExp).source : motif))) return new N(motif as string, flags) } catch (e) {
        if (typeof motif !== 'string' || !/\(\?<[=!]/.test(motif)) throw e
      }
    }
    const source = deja ?? String(objet ? (motif as RegExp).source : motif), f = flags ?? (objet ? (motif as RegExp).flags : '')
    const r = new N('(?:)', f), chercher = moteur(N, source, f), suivi = f.includes('g') || f.includes('y')
    sources.set(r, source)
    const exec = (x: string) => {
      const texte = String(x), de = suivi ? r.lastIndex : 0, m = de > texte.length ? null : chercher(texte, de, f.includes('y'))
      if (suivi) r.lastIndex = m ? m.index + m[0].length : 0
      return m
    }
    return Object.defineProperties(r, { exec: { value: exec }, source: { value: source }, constructor: { value: avecEux } })
  }
  const avecEux: RegExpConstructor = new Proxy(N, { construct: (_, [m, f]) => faire(m, f), apply: (_, __, [m, f]) => faire(m, f) })
  return avecEux
}

/** Ce téléphone sait-il déjà ? (iOS 16.4 et plus, tous les ordinateurs) */
const sait = (() => { try { return !!new RegExp('(?<=a)b') } catch { return false } })()
if (!sait) globalThis.RegExp = quiRegardeEnArriere(globalThis.RegExp)
