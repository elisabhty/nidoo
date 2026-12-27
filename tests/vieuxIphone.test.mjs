// Un iPhone d'avant iOS 16.4 ne connaît pas « (?<= » ni « (?<! » : une seule de ces écritures dans ce qui se charge au démarrage, et
// l'appli entière reste blanche (arrivé avec phrase.ts, puis avec le lecteur de tickets le 26 déc.). L'appli s'installe dès iOS 15.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readdirSync, readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

test('rien au démarrage qu’un iPhone d’avant iOS 16.4 ne sache lire', () => {
  const fichiers = readdirSync('src', { recursive: true }).filter((f) => /\.tsx?$/.test(f) && !f.startsWith('lib/lecture/'))
  assert.ok(fichiers.length > 300)
  for (const f of fichiers) for (const [i, l] of readFileSync(`src/${f}`, 'utf8').split('\n').entries()) {
    // (un commentaire peut en parler)
    if (/^\s*(?:\/\/|\*|\/\*\*)/.test(l)) continue
    assert.ok(!/\(\?<[=!]/.test(l), `src/${f}:${i + 1}`)
  }
})

test('le lecteur, chargé à la demande, regarde en arrière : il apporte son petit moteur (ancien.ts) avec lui', () => {
  for (const f of readdirSync('src/lib/lecture')) {
    const s = readFileSync(`src/lib/lecture/${f}`, 'utf8')
    if (f !== 'ancien.ts' && /\(\?<[=!]/.test(s)) assert.match(s, /^import '\.\/ancien'$/m, f)
  }
})
test('le petit moteur dit la même chose que le vrai', async () => {
  const { quiRegardeEnArriere } = await loadTs('src/lib/lecture/ancien.ts'), Petit = quiRegardeEnArriere(RegExp, true)
  const motifs = [['(?<!\\d)([01]?\\d|2[0-3])\\s?[hH:.]\\s?([0-5]\\d)?(?!\\d)', 'g'], ['(?<=[.!?])\\s+', ''], ['(?<=[\\p{L})\\d°]\\s?[.!?]+)(?<!(?:^|\\s)\\d{1,2}\\.)\\s+(?=[\\p{Lu}\\d-])', 'u'], ['[\\p{Extended_Pictographic}](?<![\\d©®™])\\uFE0F?', 'gu'], ['(?<=^|[\\s\\u2019])(le|LA)(?=\\s)(?:\\s(\\w+?))??\\s\\1?', 'gi'], ['(?<![a-z])(a{2,3}|(b)|c*)+(?!z)', 'g'], ['(?<=(?<an>\\d{4})-)(?<mois>\\d\\d)\\b', '']]
  const textes = ['À 18h30. Puis 9h ! 1. Mélanger 🍰️ le tout. La pâte la repose 12 min… 2. Cuire', 'aabaac bz cab aaa', '2026-12 et 2027-01', '©2026 👨‍👩‍👧 fini. Oui', '']
  for (const [m, f] of motifs) for (const t of textes) {
    const lire = (R) => { const g = f.includes('g') ? f : `${f}g`; return JSON.stringify([[...t.matchAll(new R(m, g))].map((x) => [x.index, ...x, x.groups]), t.split(new R(m, f)), t.replace(new R(m, f), '<$&$1>'), new R(m, f).test(t), t.search(new R(m, f)), String(new R(m, f))]) }
    assert.equal(lire(Petit), lire(RegExp), `${m} sur « ${t} »`)
  }
})


// Essayé sur un vrai iOS 16.2 (27 déc.) : « from-image » lui est inconnu, la figurine à partir d'une photo répondait toujours « Cette photo ne s'ouvre pas »
test('une photo s’ouvre toujours par ouvrirImage, qui a de quoi faire sur un vieil iPhone', () => {
  for (const f of readdirSync('src', { recursive: true }).filter((f) => /\.tsx?$/.test(f) && !/ouvrirImage\.ts$/.test(f)))
    assert.ok(!/^(?!\s*\/\/).*createImageBitmap\(/m.test(readFileSync(`src/${f}`, 'utf8')), f)
})

// ───── Avant iOS 16 : les tailles de boîte ─────
const feuilles = () => readdirSync('src', { recursive: true }).filter((f) => f.endsWith('.css')).map((f) => readFileSync(`src/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')).join('\n')
test('chaque boîte qui se mesure est connue de vieilIphone.ts', async () => {
  const { LARGES, HAUTES } = await loadTs('src/lib/vieilIphone.ts')
  let vues = 0
  for (const m of feuilles().matchAll(/([^{};]+)\{[^{}]*container(?:-type)?\s*:\s*(?:\w+\s*\/\s*)?(size|inline-size)/g)) {
    const s = m[1].trim().replace(/^@supports[^{]*$/, '').trim()
    if (s) vues++, assert.ok((m[2] === 'size' ? HAUTES : LARGES).includes(s), `${s} (${m[2]})`)
  }
  assert.ok(vues > 8, String(vues))
  // les tailles écrites dans le code passent par cq()
  for (const f of readdirSync('src', { recursive: true }).filter((f) => /\.tsx?$/.test(f) && !/vieilIphone/.test(f)))
    for (const l of readFileSync(`src/${f}`, 'utf8').split('\n')) if (/\dcq[whib]\b|\}cq[whib]\b/.test(l) && !/^\s*(\/\/|\*)/.test(l)) assert.ok(/cq\(|text-\[/.test(l), `${f} : ${l.trim().slice(0, 90)}`)
})
test('une taille de boîte se lit en variable, et le style de rechange ne touche que les vieux iPhone', async () => {
  const { cq } = await loadTs('src/lib/vieilIphone.ts'), { boites } = await import('../scripts/boites.mjs'), { default: postcss } = await import('postcss')
  assert.equal(cq('min(27cqw, 40cqh)', true), 'min(calc(27 * var(--cqw)), calc(40 * var(--cqh)))')
  assert.equal(cq('min(27cqw, 40cqh)', false), 'min(27cqw, 40cqh)')
  const css = async (t) => (await postcss([boites()]).process(t, { from: undefined })).css.replace(/\s+/g, ' ')
  assert.equal(await css('.a { width: 10cqw; color: red }'), '.a { width: 10cqw; color: red } @supports (not (container-type: inline-size)) { .a { width: calc(10 * var(--cqw)) } }')
  assert.equal(await css('.a { width: 10px }'), '.a { width: 10px }')
  assert.equal(await css('@supports (width:1cqw) { .a { width: 1cqw } }'), '@supports (width:1cqw) { .a { width: 1cqw } }')
  assert.match(await css('@container entree (height < 620px) { .a { width: 5cqh } }'), /@supports \(not [^{]*\{ ?@media \(max-height: 619\.98px\) \{ \.a \{ width: calc\(5 \* var\(--cqh\)\) \} \} \}/)
  assert.match(await css('@keyframes x { to { top: -5cqi } }'), /@supports \(not [^{]*\{ ?@keyframes x \{ to \{ top: calc\(-5 \* var\(--cqi\)\) \} \} \}/)
})
