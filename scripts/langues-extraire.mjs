// Tous les textes français que l'appli peut afficher, lus dans le code (Elisa, 27 déc. : « traduire l'appli dans toutes les
// langues principales »). Les écrans restent écrits en français : ici on relève chaque phrase telle qu'elle s'affichera, avec
// {0}, {1}… à la place de ce qui change. « {0} article{s} » donne les deux phrases, au singulier et au pluriel, pour que chaque
// langue accorde à sa façon. src/langues/moteur.ts les retrouve au moment d'afficher.
import { parse } from '@babel/parser'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const RACINE = resolve(fileURLToPath(import.meta.url), '../..')
/** Ce qui ne s'affiche jamais : les mots que l'appli comprend (et ne dit pas), la maison d'essai, les bancs d'essai. */
export const JAMAIS = [/^lib\/lecture\//, /^lib\/(siriDemande|siriCerveau|siriMaison|siriNaturel|phrase|phraseFetes|fetes|orthographe|coursesIcones|localBackend|demos|telephone|fuseaux|siri|supabaseBackend|biscuitsCles|voixDites|tourneeIdees)\.ts$/, /^banc\.tsx$/, /^langues\//, /exemple\.ts$/, /^lib\/typo\//]
/** Lus à part : de longues listes dans un seul texte (recettes, courses, étapes…). */
export const LISTES = [/^lib\/(recettesDonnees|recettesTendances|recettesAjoutees|recettesRegimes|recettesBoissons|coursesDonnees)\.ts$/, /^lib\/etapes\//]

const PAS_DU_TEXTE = new Set(['className', 'class', 'd', 'viewBox', 'fill', 'stroke', 'src', 'href', 'id', 'type', 'key', 'style', 'role', 'name', 'inputMode', 'autoComplete', 'target', 'rel', 'transform', 'points', 'htmlFor', 'mode', 'strokeLinecap', 'strokeLinejoin', 'preserveAspectRatio', 'enterKeyHint', 'poster', 'data-visee', 'gradientTransform', 'clipPath', 'mask', 'filter', 'offset', 'stopColor', 'aria-haspopup', 'aria-live', 'aria-controls', 'aria-labelledby', 'aria-describedby', 'classe', 'ton', 'ease', 'pattern', 'sizes', 'accept', 'loading', 'decoding'])
const CSS = /(^|\s)-?(flex|grid|text-|bg-|p[xytblr]?-|m[xytblr]?-|rounded|absolute|relative|shrink-|[wh]-|items-|font-|border|opacity|anim-|translate|scale|z-|inset|top-|left-|right-|bottom-|justify|truncate|sr-only|overflow|leading-|gap-|min-|max-|shadow|transition|duration|ease|cubic|drop-|hover:|active:|motion|pointer|select-|space-|divide|outline|ring|animate|rotate|origin|sticky|fixed)/
export function humain(s) {
  const t = s.replace(/\{\d+\}/g, ' ').trim()
  // une clé de rangement (« jour.{0}.{1} », lib/widgets.tsx) n'est pas une phrase
  if (/^[a-z]+(\.\{\d+\})+$/.test(s.trim())) return false
  if (!/[a-zA-ZÀ-ÿ]{2}/.test(t) && !/^[àÀ]$/.test(t)) return false
  if (/^(https?:|\.\/|\.\.\/|data:|#|\/|nidoo:|\w+:\/\/)/.test(t) || /^[a-z0-9_\-:./@+$]+$/.test(t) && !/^[a-z]{3,}$/.test(t)) return false
  if (/^[a-z]+[A-Z]\w*$/.test(t) || /^[A-Z0-9_]{3,}$/.test(t) && !/[À-Ÿ]/.test(t) || /^[MmLlHhVvCcSsQqTtAaZz0-9\s.,-]+$/.test(t) && /\d/.test(t)) return false
  if (CSS.test(t) && !/[éèàçêô’]/.test(t)) return false
  if (/^(rgba?|hsla?|url|calc|var|linear-gradient|radial-gradient|translate|matrix|cubic-bezier)\(/.test(t) || /\d(px|ms|s|em|rem|deg)\b.*(ease|solid|linear|infinite)/.test(t) || /=>|\bselect\b.*\bfrom\b|^\(prefers|^image\/|^video\//.test(t)) return false
  return true
}
/** Le texte d'un JSX, comme React le lit : les retours à la ligne ne comptent pas. */
function texteJsx(v) {
  const l = v.split(/\r\n|\n|\r/)
  let der = 0
  l.forEach((x, i) => { if (/[^ \t]/.test(x)) der = i })
  return l.map((x, i) => { let y = x.replace(/\t/g, ' '); if (i) y = y.replace(/^ +/, ''); if (i !== l.length - 1) y = y.replace(/ +$/, ''); return y ? (i !== der ? y + ' ' : y) : '' }).join('')
}
const TROU = { trou: true }

/** Une expression, en morceaux : du texte, un trou, ou un choix (« s » ou rien). null : rien d'écrit dedans. */
function morceaux(n, src) {
  if (!n) return [TROU]
  switch (n.type) {
    case 'StringLiteral': return [n.value]
    case 'NumericLiteral': return [String(n.value)]
    case 'JSXText': { const t = texteJsx(n.value); return t ? [t] : [] }
    case 'JSXExpressionContainer': return n.expression.type === 'JSXEmptyExpression' ? [] : morceaux(n.expression, src)
    case 'TSAsExpression': case 'TSNonNullExpression': case 'ParenthesizedExpression': case 'TSSatisfiesExpression': return morceaux(n.expression, src)
    case 'NullLiteral': case 'BooleanLiteral': return []
    case 'Identifier': return n.name === 'undefined' ? [] : [TROU]
    case 'TemplateLiteral': return n.quasis.flatMap((q, i) => [q.value.cooked, ...(i < n.expressions.length ? morceaux(n.expressions[i], src) : [])])
    case 'BinaryExpression': return n.operator === '+' && ecrit(n) ? [...morceaux(n.left, src), ...morceaux(n.right, src)] : [TROU]
    case 'ConditionalExpression': {
      if (!ecrit(n.consequent) && !ecrit(n.alternate)) return [TROU]
      return [{ test: src.slice(n.test.start, n.test.end), oui: morceaux(n.consequent, src), non: morceaux(n.alternate, src) }]
    }
    case 'LogicalExpression': return n.operator === '&&' && ecrit(n.right) ? [{ test: src.slice(n.left.start, n.left.end), oui: morceaux(n.right, src), non: [] }] : [TROU]
    default: return [TROU]
  }
}
function ecrit(n) {
  if (!n) return false
  switch (n.type) {
    case 'StringLiteral': return true
    case 'TemplateLiteral': return n.quasis.some((q) => /\S/.test(q.value.cooked)) || n.expressions.some(ecrit)
    case 'BinaryExpression': return n.operator === '+' && (ecrit(n.left) || ecrit(n.right))
    case 'ConditionalExpression': return ecrit(n.consequent) || ecrit(n.alternate)
    case 'LogicalExpression': return n.operator === '&&' && ecrit(n.right)
    case 'TSAsExpression': case 'TSNonNullExpression': case 'ParenthesizedExpression': return ecrit(n.expression)
    default: return false
  }
}
/** Toutes les phrases que ces morceaux peuvent donner. Un même test (« n > 1 ») répond toujours pareil dans une phrase. */
function phrases(m, plafond = 24) {
  let l = [{ t: '', r: {} }]
  const aller = (ms, etats) => {
    for (const x of ms) {
      if (typeof x === 'string') etats = etats.map((e) => ({ ...e, t: e.t + x }))
      else if (x === TROU) etats = etats.map((e) => ({ ...e, t: e.t + '\u0000' }))
      else {
        const neuf = []
        for (const e of etats) {
          const cle = x.test.replace(/^!\s*/, ''), inverse = cle !== x.test, vu = e.r[cle]
          for (const rep of vu === undefined ? [true, false] : [vu]) neuf.push(...aller(inverse ? (rep ? x.non : x.oui) : rep ? x.oui : x.non, [{ t: e.t, r: { ...e.r, [cle]: rep } }]))
        }
        if (neuf.length > plafond) return etats.map((e) => ({ ...e, t: e.t + '\u0000' }))
        etats = neuf
      }
    }
    return etats
  }
  l = aller(m, l)
  return [...new Set(l.map((e) => normal(e.t)))]
}
export function normal(t) {
  let n = 0
  return t.replace(/[\s\u00a0\u202f]+/g, ' ').trim().replace(/'/g, '’').replace(/\u0000(?:\s*\u0000)*/g, () => `{${n++}}`)
}

export function extraire(code, nom) {
  let ast
  try { ast = parse(code, { sourceType: 'module', plugins: ['typescript', 'jsx'] }) } catch { ast = parse(code, { sourceType: 'module', plugins: ['typescript'] }) }
  const vus = new Map()
  // (« phrase » l'emporte sur « écran » : ses trous sont du texte, pas des éléments posés à côté)
  const garder = (t, genre) => { if (humain(t) && (!vus.has(t) || genre === 'phrase')) vus.set(t, genre) }
  const compose = (m, genre) => { if (m.some((x) => typeof x === 'string' ? /\S/.test(x) : x !== TROU)) for (const p of phrases(m)) if (/[a-zA-ZÀ-ÿ]/.test(p.replace(/\{\d+\}/g, ''))) garder(p, genre) }
  const v = (n, haut) => {
    if (!n || typeof n !== 'object') return
    if (Array.isArray(n)) { for (const x of n) v(x, haut); return }
    if (!n.type || /^(ImportDeclaration|ExportAllDeclaration|TSTypeAliasDeclaration|TSInterfaceDeclaration|TSTypeAnnotation|TSTypeParameterInstantiation|TSLiteralType|RegExpLiteral|SwitchCaseTest)$/.test(n.type)) return
    if (n.type === 'JSXAttribute') {
      if (PAS_DU_TEXTE.has(n.name.name) || typeof n.name.name === 'string' && /^(data-|on[A-Z])/.test(n.name.name) && n.value?.type === 'StringLiteral') { if (n.value?.type === 'JSXExpressionContainer' && /^on[A-Z]/.test(n.name.name)) v(n.value, 0); return }
      if (n.value) { const m = morceaux(n.value, code); compose(m, 'attribut'); v(n.value, 1) }
      return
    }
    if (n.type === 'JSXElement' || n.type === 'JSXFragment') {
      const m = n.children.flatMap((c) => c.type === 'JSXElement' || c.type === 'JSXFragment' ? [TROU] : morceaux(c, code))
      compose(m, 'écran')
      if (n.openingElement) v(n.openingElement.attributes, 0)
      for (const c of n.children) if (c.type !== 'JSXText') v(c, c.type === 'JSXExpressionContainer' ? 1 : 0)
      return
    }
    if (n.type === 'BinaryExpression' && /^[!=]==?$/.test(n.operator)) { for (const x of [n.left, n.right]) if (x.type !== 'StringLiteral') v(x, 0); return }
    if (n.type === 'SwitchCase') { if (n.test?.type !== 'StringLiteral') v(n.test, 0); v(n.consequent, 0); return }
    if (n.type === 'ObjectProperty') { if (n.computed) v(n.key, 0); v(n.value, 0); return }
    if (n.type === 'MemberExpression' && n.computed && n.property.type === 'StringLiteral') { v(n.object, 0); return }
    if (n.type === 'TSAsExpression') { v(n.expression, haut); return }
    if (n.type === 'CallExpression') {
      const f = n.callee.type === 'MemberExpression' ? n.callee.property.name : n.callee.name
      if (/^(includes|startsWith|endsWith|indexOf|getItem|setItem|removeItem|querySelector|querySelectorAll|getElementById|addEventListener|removeEventListener|matchMedia|closest|matches|rpc|from|select|eq|createElement|createElementNS|setAttribute|getAttribute|getPropertyValue|setProperty|test|match|import|getContext|isPluginAvailable|lazy|has|toLocaleDateString|toLocaleTimeString|toLocaleString|localeCompare|padStart|padEnd|split|join)$/.test(f ?? '')) {
        v(n.callee, 0); for (const a of n.arguments) if (a.type !== 'StringLiteral') v(a, 0); return
      }
    }
    if (n.type === 'StringLiteral') { if (!haut) garder(normal(n.value), 'texte'); else garder(normal(n.value), 'texte'); return }
    if (n.type === 'TemplateLiteral') { compose(morceaux(n, code), 'phrase'); v(n.expressions, 0); return }
    if (n.type === 'BinaryExpression' && n.operator === '+' && ecrit(n)) { compose(morceaux(n, code), 'phrase'); v(n.left, 0); v(n.right, 0); return }
    if (n.type === 'ConditionalExpression' && ecrit(n)) compose(morceaux(n, code), 'phrase')
    for (const k in n) { if (k === 'loc' || k === 'start' || k === 'end' || k === 'extra' || k === 'typeAnnotation' || k === 'typeParameters' || k === 'returnType' || k.endsWith('Comments')) continue; const x = n[k]; if (x && typeof x === 'object') v(x, 0) }
  }
  v(ast.program, 0)
  // les bouts d'une phrase déjà relevée entière (« article », « s ») ne servent à rien seuls
  return [...vus].filter(([t, g]) => !(g === 'texte' && t.length < 2)).map(([t, genre]) => ({ t, genre, f: nom }))
}

export function fichiers(dossier = resolve(RACINE, 'src')) {
  const l = []
  const w = (d) => { for (const f of readdirSync(d)) { const p = `${d}/${f}`; if (statSync(p).isDirectory()) w(p); else if (/\.tsx?$/.test(f) && !/\.d\.ts$/.test(f)) l.push(p) } }
  w(dossier)
  return l.map((p) => ({ p, nom: p.slice(dossier.length + 1) }))
}
export function tout() {
  const l = new Map()
  for (const { p, nom } of fichiers()) {
    if (JAMAIS.some((r) => r.test(nom)) || LISTES.some((r) => r.test(nom))) continue
    for (const x of extraire(readFileSync(p, 'utf8'), nom)) { const d = l.get(x.t); if (d) d.f.push(nom); else l.set(x.t, { ...x, f: [nom] }) }
  }
  return [...l.values()]
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const l = tout()
  console.log(l.length, 'textes', l.reduce((a, x) => a + x.t.split(' ').length, 0), 'mots')
  if (process.argv[2]) { const { writeFileSync } = await import('node:fs'); writeFileSync(process.argv[2], JSON.stringify(l)) }
}
