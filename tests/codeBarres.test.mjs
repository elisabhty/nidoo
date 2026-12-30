// Le code-barres d'un article, lu dans l'image (Elisa, 27 déc. : « tester ») : à plat, debout, dans un rayon sombre, mise au point ratée.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
import { build } from 'esbuild'
// (avec ZXing dedans : loadTs le laisse dehors)
const r = await build({ entryPoints: [resolve('src/lib/codeBarres.ts')], bundle: true, write: false, format: 'esm', platform: 'node' })
const { codeDansPixels, codeValide } = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'))

const L = '0001101 0011001 0010011 0111101 0100011 0110001 0101111 0111011 0110111 0001011'.split(' '), G = '0100111 0110011 0011011 0100001 0011101 0111001 0000101 0010001 0001001 0010111'.split(' ')
const D = L.map((x) => [...x].map((b) => 1 - b).join('')), P = 'LLLLLL LLGLGG LLGGLG LLGGGL LGLLGG LGGLLG LGGGLL LGLGLG LGLGGL LGGLGL'.split(' ')
const barres = (c) => '101' + [...c.slice(1, 7)].map((x, i) => (P[c[0]][i] === 'L' ? L : G)[x]).join('') + '01010' + [...c.slice(7)].map((x) => D[x]).join('') + '101'
/** L'étiquette au milieu d'un emballage, puis ce que l'appareil en fait : la lumière, le flou, le grain. */
function photo(code, { module = 3, lumiere = 1, flou = 0, grain = 3, debout = false, motif } = {}) {
  const b = motif ?? barres(code), l = 540, h = 540, g = new Float32Array(l * h).fill(90), x0 = Math.round((l - b.length * module) / 2)
  for (let y = 190; y < 350; y++) for (let x = x0 - 11 * module; x < x0 + (b.length + 11) * module; x++) { const i = Math.floor((x - x0) / module); g[y * l + x] = b[i] === '1' ? 25 : 250 }
  let v = g
  for (let n = 0; n < flou; n++) { const o = v.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < l - 1; x++) { const i = y * l + x; o[i] = (v[i] * 2 + v[i - 1] + v[i + 1]) / 4 } v = o }
  let s = 7; const hasard = () => { let t = 0; for (let k = 0; k < 6; k++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; t += (s >>> 8) / 2 ** 24 } return (t - 3) * 1.41 }
  const px = new Uint8ClampedArray(l * h * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) { const k = (debout ? x * l + (l - 1 - y) : y * l + x) * 4, n = v[y * l + x] * lumiere + hasard() * grain; px[k] = px[k + 1] = px[k + 2] = n; px[k + 3] = 255 }
  return [px, l, h]
}
/** ce que la caméra finit par lire, en six images */
const camera = (p) => { for (let t = 0; t < 6; t++) { const c = codeDansPixels(...p, false, t); if (c) return c } return null }

test('à plat, debout, un livre', () => {
  assert.ok(codeValide('3017620422003') && !codeValide('3017620422004'))
  assert.equal(camera(photo('3017620422003')), '3017620422003')
  assert.equal(camera(photo('3017620422003', { debout: true })), '3017620422003')
  assert.equal(camera(photo('9782070612758', { module: 2 })), '9782070612758')
})
test('dans un rayon sombre, plein de grain', () => {
  assert.equal(camera(photo('5702016617382', { lumiere: 0.24, grain: 12 })), '5702016617382')
  assert.equal(camera(photo('5702016617382', { lumiere: 0.24, grain: 12, debout: true })), '5702016617382')
})
test('mise au point ratée : la caméra, puis une photo', () => {
  const p = photo('3017620422003', { flou: 4 })
  assert.equal(camera(p), '3017620422003')
  assert.equal(codeDansPixels(...p, true), '3017620422003')
  // vraiment trop floue : rien, plutôt qu'un autre article (une lecture seule donnait 3460223226712, dont la clé est bonne)
  for (const flou of [5, 6, 8]) assert.ok([null, '3017620422003'].includes(codeDansPixels(...photo('3017620422003', { flou, module: 4 }), true)), `flou ${flou}`)
})
test('rien à lire : rien', () => {
  assert.equal(camera([new Uint8ClampedArray(300 * 300 * 4).fill(130), 300, 300]), null)
})

// Le chiffre de contrôle est encodé dans la parité des six chiffres centraux, non dans une septième barre.
const paritesUPC = [
  [0x38, 0x34, 0x32, 0x31, 0x2c, 0x26, 0x23, 0x2a, 0x29, 0x25],
  [0x07, 0x0b, 0x0d, 0x0e, 0x13, 0x19, 0x1c, 0x15, 0x16, 0x1a],
]
const upce = code => {
  const p = paritesUPC[Number(code[0])][Number(code[7])]
  return '101' + [...code.slice(1, 7)].map((c, i) => (p & (1 << (5 - i)) ? G : L)[c]).join('') + '010101'
}
test('UPC-E : les quatre formes de compression donnent le vrai UPC-A, pas un EAN-8', () => {
  const cas = [
    ['04210007', '042000001007'], ['01234565', '012345000065'],
    ['01234531', '012300000451'], ['11234540', '112340000050'],
  ]
  for (const [compact, complet] of cas) {
    const motif = upce(compact)
    assert.equal(camera(photo(compact, { motif })), complet)
    assert.equal(codeDansPixels(...photo(compact, { motif }), true), complet)
    assert.equal(camera(photo(compact, { motif, debout: true, lumiere: .28 })), complet)
  }
})
test('un UPC-E à clé fausse ou incomplet n’invente pas un article', () => {
  const faux = '04210008'
  assert.equal(camera(photo(faux, { motif: upce(faux) })), null)
  assert.equal(codeDansPixels(...photo(faux, { motif: upce(faux) }), true), null)
  const coupe = upce('04210007').slice(0, -6)
  assert.equal(camera(photo('04210007', { motif: coupe })), null)
})
