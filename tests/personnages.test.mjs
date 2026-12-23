import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { bordsDePeau, teindreCheveux, rgb2lab, lab2rgb, amplitude } = await loadTs('src/lib/teinture.ts')
const { PERSOS, accPlace, accTop, menton } = await loadTs('src/lib/persos.ts')
const { TENUES } = await loadTs('src/lib/tenues.ts')
const { poseDe, porteDe, cleHabille, LW, LH } = await loadTs('src/lib/habille.ts')
const { COUTURE } = await loadTs('src/lib/couture.ts')
const { ACCESSORIES, PLACES, placeDe, lookOf, mettre, mettreTenue, portes, encodeLook } = await loadTs('src/lib/look.ts')
const { SHOP, LOOKS, looksPour } = await loadTs('src/lib/data.ts')

// Une tête en miniature : 40 × 40, des cheveux noirs en haut (lignes 4 à 19), de la peau claire dessous (20 à 35),
// du vide autour. Le bord extérieur des cheveux est mêlé au fond blanc d'origine, comme sur les vraies figurines.
function tete() {
  const W = 40, H = 40
  const d = new Uint8ClampedArray(W * H * 4), m = new Uint8ClampedArray(W * H * 4)
  const peau = lab2rgb(76, 12, 28)
  for (let y = 4; y < 36; y++)
    for (let x = 6; x < 34; x++) {
      const i = (y * W + x) * 4
      const cheveux = y < 20
      // un relief de feutrine : des cheveux entre L 9 et L 21, quelques reflets
      const [r, g, b] = cheveux ? lab2rgb(14 + ((x * 7 + y * 3) % 9) - 4 + (x % 11 === 0 ? 10 : 0), 1, 2) : peau
      const bord = cheveux && (y === 4 || x === 6 || x === 33)
      d[i] = bord ? (r + 255) / 2 : r
      d[i + 1] = bord ? (g + 255) / 2 : g
      d[i + 2] = bord ? (b + 255) / 2 : b
      d[i + 3] = 255
      m[i] = cheveux ? 0 : 255
      m[i + 1] = cheveux ? 255 : 0
      m[i + 3] = 255
    }
  return { d, m, W, H }
}
const BLEU = [44, 6, -36]

test('des cheveux noirs passés au bleu : bleus partout, jamais de liseré blanc au bord, la peau intacte', () => {
  const { d, m, W, H } = tete()
  const avant = new Uint8ClampedArray(d)
  teindreCheveux(d, m, W, H, { vers: BLEU, cheveux: [14, 1, 2], peau: [76, 12, 28], ySep: 30, barbe: false })
  const amp = amplitude(BLEU[0])
  let pire = 0
  for (let y = 4; y < 20; y++)
    for (let x = 6; x < 34; x++) {
      const i = (y * W + x) * 4
      const [L, , b] = rgb2lab(d[i], d[i + 1], d[i + 2])
      assert.ok(b < -18, `le pixel ${x},${y} n'est pas bleu (b = ${b.toFixed(1)})`)
      // jamais plus clair que la couleur et ses reflets (avant : le relief était multiplié, le bord partait au blanc)
      assert.ok(L <= BLEU[0] + amp.haut * 1.4 + 2, `le pixel ${x},${y} est trop clair (L = ${L.toFixed(1)})`)
      if (y === 4 || x === 6 || x === 33) pire = Math.max(pire, L)
    }
  assert.ok(pire <= BLEU[0] + amp.haut * 0.3 + 3, `le bord de la silhouette est trop clair (L = ${pire.toFixed(1)})`)
  for (let y = 23; y < 36; y++)
    for (let x = 6; x < 34; x++) {
      const i = (y * W + x) * 4
      assert.deepEqual([d[i], d[i + 1], d[i + 2]], [avant[i], avant[i + 1], avant[i + 2]], `la peau a changé en ${x},${y}`)
    }
})

test('un serre-tête coloré dans des cheveux sans couleur garde la sienne', () => {
  const { d, m, W, H } = tete()
  const jaune = lab2rgb(78, 8, 60)
  for (let x = 10; x < 30; x++)
    for (let y = 10; y < 13; y++) {
      const i = (y * W + x) * 4
      d[i] = jaune[0]
      d[i + 1] = jaune[1]
      d[i + 2] = jaune[2]
    }
  teindreCheveux(d, m, W, H, { vers: BLEU, cheveux: [14, 1, 2], peau: [76, 12, 28], ySep: 30, barbe: false })
  const i = (11 * W + 20) * 4
  assert.ok(rgb2lab(d[i], d[i + 1], d[i + 2])[2] > 40, 'le serre-tête est resté jaune')
})

test('chaque figurine a sa tenue, et ses repères tiennent debout', () => {
  for (const p of PERSOS) {
    const t = TENUES[p.id]
    assert.ok(t, `pas de tenue pour ${p.id}`)
    assert.ok(t.om <= t.oh + 1e-6, `${p.id} : l'ourlet remonte plus bas qu'il ne descend`)
    assert.ok(t.oh > menton(p) + 0.08 && t.oh < t.ct, `${p.id} : ourlet du haut hors du corps (${t.oh})`)
    assert.ok(t.ct > 0.8 && t.ct < 0.98, `${p.id} : haut des chaussures ${t.ct}`)
  }
})

test('un chapeau ne dépasse jamais du cadre de la cabine d’essayage', () => {
  // la cabine laisse 0,165 de la hauteur de la figurine au-dessus d'elle (voir centre.tsx)
  for (const p of PERSOS)
    for (const acc of ['bonnet', 'casquette', 'paille', 'fleurs', 'couronne', 'noeud']) {
      const pl = accPlace(p, acc)
      assert.ok(pl, `${acc} sur ${p.id}`)
      assert.ok(accTop(pl) > -0.16, `${acc} dépasse trop sur ${p.id} (${accTop(pl).toFixed(3)})`)
    }
})

const ART = new URL('../public/art/', import.meta.url)
const SUR_LE_CORPS = ['H', 'R', 'V', 'B', 'S']

test('chaque figurine a ses calques en haute définition, et le corps de la poupée lui va', () => {
  for (const p of PERSOS) {
    for (const f of ['', '-m', '-c']) assert.ok(existsSync(new URL(`persos/hd/${p.id}${f}.webp`, ART)), `${p.id}${f}.webp`)
    const q = poseDe(p)
    assert.ok(Math.abs(q.menton - menton(p)) < 0.02, `${p.id} : le col ne suit pas son menton`)
    assert.ok(q.ourlet > q.menton + 0.08 && q.ourlet < q.pied - 0.12, `${p.id} : ourlet ${q.ourlet}`)
    assert.ok(q.sx > 0.7 && q.sx < 1.6 && q.sp > 0.6 && q.sp < 1.7, `${p.id} : carrure ${q.sx}, pieds ${q.sp}`)
    assert.ok(q.cx > 0.4 && q.cx < 0.6 && q.px > 0.4 && q.px < 0.6, `${p.id} : centré`)
  }
})

test('tout ce qui se porte a son dessin porté, sa photo en boutique et son prix', () => {
  for (const [place, noms] of Object.entries(PLACES))
    for (const n of noms) {
      assert.ok(ACCESSORIES.includes(n), n)
      const it = SHOP.find((i) => i.key === `mode:${n}`)
      assert.ok(it && it.cost > 0, `${n} n'est pas en boutique`)
      assert.ok(existsSync(new URL(`${it.art}.webp`, ART)), `${it.art}.webp`)
      if (!SUR_LE_CORPS.includes(place)) continue
      const c = COUTURE[n]
      assert.ok(c, `${n} : pas de dessin porté`)
      assert.ok(c[0] >= 0 && c[1] >= 0 && c[2] <= LW && c[3] <= LH && c[2] > c[0] && c[3] > c[1], `${n} : ${c}`)
      assert.ok(existsSync(new URL(`tenue/${n}.webp`, ART)), `tenue/${n}.webp`)
      if (c[4]) assert.ok(existsSync(new URL(`tenue/${n}-p.webp`, ART)), `tenue/${n}-p.webp`)
    }
})

test('les prix de l’appli sont ceux de la base', () => {
  const dossier = new URL('../supabase/migrations/', import.meta.url)
  const base = {}
  for (const f of readdirSync(dossier).sort())
    if (/shop_catalog/.test(readFileSync(new URL(f, dossier), 'utf8')))
      for (const m of readFileSync(new URL(f, dossier), 'utf8').matchAll(/\('(mode:\w+)',\s*(\d+)/g)) base[m[1]] = Number(m[2])
  for (const i of SHOP) if (i.key.startsWith('mode:') && i.key in base) assert.equal(i.cost, base[i.key], i.key)
  for (const i of SHOP) if (i.neuf) assert.ok(i.key in base, `${i.key} manque dans la base`)
})

test('un look de la collection se porte en entier, sans enlever le chapeau ni les lunettes', () => {
  const base = mettre(mettre(mettre(lookOf('perso:k1'), 'bonnet'), 'robe'), 'montre')
  for (const l of LOOKS) {
    assert.ok(l.pieces.length >= 2, l.nom)
    // deux pièces ne se disputent jamais la même place
    assert.equal(new Set(l.pieces.map(placeDe)).size, l.pieces.length, l.nom)
    const t = mettreTenue(base, l.pieces)
    assert.deepEqual([...portes(t)].sort(), [...l.pieces, 'bonnet', 'montre'].sort(), l.nom)
    // et il revient entier de l'avatar enregistré
    assert.deepEqual(portes(lookOf(encodeLook(t))).sort(), portes(t).sort(), l.nom)
  }
  for (const g of ['femme', 'homme', 'fille', 'garcon', 'bebe']) {
    const noms = looksPour(g).map((l) => l.nom)
    assert.ok(noms.length >= 8, g)
    assert.equal(new Set(noms).size, noms.length, `${g} : deux fois le même look`)
  }
})

test('sans rien de la boutique ni couleur changée, la figurine d’origine ; sinon une image par tenue', () => {
  const nu = lookOf('perso:k3')
  assert.equal(cleHabille({ ...nu, x: 0, y: 0, q: 0, n: 0, u: 0 }), '')
  const a = cleHabille(mettre(nu, 'polo')), b = cleHabille(mettre(nu, 'noel'))
  assert.ok(a && b && a !== b)
  // un chapeau se pose par-dessus : il ne refait pas l'image
  assert.equal(cleHabille(mettre(nu, 'bonnet')), cleHabille(nu))
  assert.equal(porteDe(mettre(nu, 'velours')).robe, 'velours')
})

test('une veste ouverte ne laisse pas de trou au-dessus des jambes (Elisa, 22 déc.) : le bout de la fermeture ne fait pas l’ourlet', () => {
  const s = readFileSync(new URL('../src/lib/habille.ts', import.meta.url), 'utf8')
  assert.match(s, /while \(y1 > y0 && v\.d\[y1\] - v\.g\[y1\] < plein \* 0\.55\) y1--/)
})

test('chaque couleur de cheveux a une ombre plus sombre et un reflet plus clair qu’elle', async () => {
  const { CHEVEUX } = await loadTs('src/lib/personnalise.ts')
  assert.equal(CHEVEUX.length, 11)
  for (const c of CHEVEUX) assert.ok(c.ombre[0] < c.lab[0] - 6 && c.reflet[0] > c.lab[0] + 6, c.label)
  // le rose reste rose : plus chaud que le violet, jamais gris
  const rose = CHEVEUX.find((c) => c.label === 'Roses')
  assert.ok(rose.lab[1] > 24 && rose.ombre[1] > 24 && rose.lab[2] > 0)
})

test('un bout de mèche oublié par le masque prend la couleur, mais pas les sourcils', () => {
  const { d, m, W, H } = tete()
  const noir = lab2rgb(14, 1, 2)
  const poser = (x, y) => { const i = (y * W + x) * 4; d[i] = noir[0]; d[i + 1] = noir[1]; d[i + 2] = noir[2]; m[i] = 0; m[i + 1] = 0; return i }
  const meche = poser(8, 24), sourcil = poser(24, 24)
  teindreCheveux(d, m, W, H, { vers: BLEU, cheveux: [14, 1, 2], peau: [76, 12, 28], ySep: 30, barbe: false, yeux: [[24, 28, 2]] })
  assert.ok(rgb2lab(d[meche], d[meche + 1], d[meche + 2])[2] < -10, 'la mèche est bleue')
  assert.deepEqual([d[sourcil], d[sourcil + 1], d[sourcil + 2]], noir, 'le sourcil n’a pas bougé')
})

test('la peau change de couleur sans garder un liseré de l’ancienne (Elisa, 23 déc.) : le bord se mélange aux nouvelles couleurs', () => {
  // une joue claire (à gauche) contre des cheveux bruns, avec un pixel moitié-moitié entre les deux
  const W = 20, H = 12, d0 = new Uint8ClampedArray(W * H * 4), m = new Uint8ClampedArray(W * H * 4)
  const peau = lab2rgb(78, 12, 28), brun = lab2rgb(18, 6, 10), foncee = lab2rgb(24, 13, 15), roux = lab2rgb(52, 34, 46)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4
    for (let c = 0; c < 3; c++) d0[i + c] = x < 10 ? peau[c] : x === 10 ? (peau[c] + brun[c]) / 2 : brun[c]
    d0[i + 3] = m[i + 3] = 255
    if (x < 10) m[i] = 255
    else m[i + 1] = 255
  }
  // la peau et les cheveux déjà passés à leurs couleurs : le pixel du milieu, rangé avec les cheveux, garde de l'ancienne joue
  const d = d0.slice()
  for (let k = 0; k < W * H; k++) {
    const x = k % W
    if (x === 10) continue
    for (let c = 0; c < 3; c++) d[k * 4 + c] = x < 10 ? foncee[c] : roux[c]
  }
  bordsDePeau(d, d0, m, W, H)
  const i = (6 * W + 10) * 4
  for (let c = 0; c < 3; c++) {
    const milieu = (foncee[c] + roux[c]) / 2
    assert.ok(Math.abs(d[i + c] - milieu) < 26, `canal ${c} : ${d[i + c]} pour ${Math.round(milieu)}`)
  }
  assert.ok(d[i] < peau[0] - 60, 'plus rien de l’ancienne joue')
})
