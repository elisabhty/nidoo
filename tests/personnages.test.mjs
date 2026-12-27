import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { bordsDePeau, lueurDeLaPeau, nouvellePeau, remelanger, teindreCheveux, rgb2lab, lab2rgb, amplitude } = await loadTs('src/lib/teinture.ts')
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
  teindreCheveux(d, m, W, H, { vers: BLEU, cheveux: [14, 1, 2], ySep: 30 })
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

test('un serre-tête garde sa couleur, et son bord se mêle à la nouvelle (Elisa, 25 déc. : « qu’on voit aucun défaut »)', () => {
  const { d, m, W, H } = tete()
  const jaune = lab2rgb(78, 8, 60), noir = lab2rgb(14, 1, 2)
  for (let x = 10; x < 30; x++)
    for (let y = 10; y < 14; y++) {
      const i = (y * W + x) * 4, bord = y === 13
      for (let c = 0; c < 3; c++) d[i + c] = bord ? (jaune[c] + noir[c]) / 2 : jaune[c]
      // le masque le dit : 50, un bijou ; et la moitié de cheveux de son bord
      m[i + 1] = bord ? 128 : 0
      m[i + 2] = 50
    }
  teindreCheveux(d, m, W, H, { vers: BLEU, cheveux: [14, 1, 2], ySep: 30 })
  const milieu = (11 * W + 20) * 4, bord = (13 * W + 20) * 4, bleu = lab2rgb(...BLEU)
  assert.deepEqual([d[milieu], d[milieu + 1], d[milieu + 2]], jaune, 'le serre-tête est resté jaune')
  for (let c = 0; c < 3; c++) assert.ok(Math.abs(d[bord + c] - (jaune[c] + bleu[c]) / 2) < 34, `son bord, canal ${c} : ${d[bord + c]}`)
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
      if (placeDe(n) === 'V') assert.ok(existsSync(new URL(`tenue/${n}-d.webp`, ART)), `le fond du col : tenue/${n}-d.webp`)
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
  const rose = CHEVEUX.find((c) => c.label === 'Rose')
  assert.ok(rose.lab[1] > 24 && rose.ombre[1] > 24 && rose.lab[2] > 0)
})

test('la pointe d’une frange : sa part de cheveux se teint, sa part de front reste la même', () => {
  const { d, m, W, H } = tete()
  const noir = lab2rgb(14, 1, 2), peau = lab2rgb(76, 12, 28), bleu = lab2rgb(...BLEU)
  const poser = (x, y, part) => { const i = (y * W + x) * 4; for (let c = 0; c < 3; c++) d[i + c] = noir[c] * part + peau[c] * (1 - part); m[i] = Math.round(255 * (1 - part)); m[i + 1] = Math.round(255 * part); return i }
  const pointe = poser(20, 20, 0.5), sourcil = poser(24, 26, 1)
  m[sourcil + 1] = 0
  m[sourcil + 2] = 85
  teindreCheveux(d, m, W, H, { vers: BLEU, cheveux: [14, 1, 2], ySep: 30 })
  for (let c = 0; c < 3; c++) assert.ok(Math.abs(d[pointe + c] - (bleu[c] + peau[c]) / 2) < 34, `canal ${c} : ${d[pointe + c]} pour ${Math.round((bleu[c] + peau[c]) / 2)}`)
  assert.ok(Math.abs(d[sourcil] - noir[0]) <= 1 && Math.abs(d[sourcil + 2] - noir[2]) <= 1, 'le sourcil n’a pas bougé')
})

const CLAIRE = [78, 12, 28], FONCEE = [24, 13, 15]
/** Une joue claire (à gauche, x < 10), une autre matière (à droite), et entre elles un pixel moitié-moitié. `zone` : ce que le masque en dit. */
function joue(autre, zone) {
  const W = 24, H = 14, d0 = new Uint8ClampedArray(W * H * 4), m = new Uint8ClampedArray(W * H * 4), p = lab2rgb(...CLAIRE)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4
    for (let c = 0; c < 3; c++) d0[i + c] = x < 10 ? p[c] : x === 10 ? (p[c] + autre[c]) / 2 : autre[c]
    d0[i + 3] = m[i + 3] = 255
    m[i] = x < 10 ? 255 : x === 10 ? 128 : 0
    if (x >= 10 && zone === 'cheveux') m[i + 1] = x === 10 ? 127 : 255
    if (x >= 10 && typeof zone === 'number') m[i + 2] = zone
  }
  return { d0, m, W, H, milieu: (6 * W + 10) * 4 }
}

test('la peau change sans garder un liseré de l’ancienne : contre des cheveux, un sourcil, une monture, le bord se remêle', () => {
  const peau = nouvellePeau(CLAIRE, FONCEE), fonce = lab2rgb(...FONCEE), brun = lab2rgb(18, 6, 10)
  for (const [zone, avant, apres] of [['cheveux', brun, lab2rgb(52, 34, 46)], [85, brun, brun], [50, lab2rgb(66, 14, 60), lab2rgb(66, 14, 60)]]) {
    const { d0, m, W, H, milieu } = joue(avant, zone), d = d0.slice()
    for (let k = 0; k < W * H; k++) for (let c = 0; c < 3; c++) if (k % W !== 10) d[k * 4 + c] = k % W < 10 ? fonce[c] : apres[c]
    remelanger(d, d0, m, W, H, CLAIRE, peau, 2)
    for (let c = 0; c < 3; c++) assert.ok(Math.abs(d[milieu + c] - (fonce[c] + apres[c]) / 2) < 14, `${zone}, canal ${c} : ${d[milieu + c]} pour ${Math.round((fonce[c] + apres[c]) / 2)}`)
  }
})

test('entre deux mèches, loin de toute peau, le front suit quand même (Elisa, 25 déc. : une ligne coupait la frange)', () => {
  const { d0, m, W, H } = joue(lab2rgb(12, 1, 2), 'cheveux'), brun = lab2rgb(12, 1, 2), p = lab2rgb(...CLAIRE)
  const fente = (3 * W + 22) * 4
  for (let c = 0; c < 3; c++) d0[fente + c] = p[c] * 0.8 + brun[c] * 0.2
  m[fente] = 204
  m[fente + 1] = 51
  const d = d0.slice()
  remelanger(d, d0, m, W, H, CLAIRE, nouvellePeau(CLAIRE, FONCEE), 2)
  assert.ok(d[fente] < d0[fente] * 0.55, `la peau de la fente est restée claire (${d[fente]} pour ${d0[fente]})`)
})

test('même peau, mêmes cheveux : pas un pixel ne bouge', () => {
  const { d0, m, W, H } = joue(lab2rgb(18, 6, 10), 'cheveux'), d = d0.slice()
  remelanger(d, d0, m, W, H, CLAIRE, null, 0)
  bordsDePeau(d, d0, m, W, H)
  lueurDeLaPeau(d, d0, m, W, H, CLAIRE, CLAIRE)
  assert.deepEqual([...d], [...d0])
})

test('contre une manche, que le masque ne connaît pas, la peau se remêle à la couleur d’à côté', () => {
  const rouge = lab2rgb(44, 58, 34), fonce = lab2rgb(...FONCEE), { d0, m, W, H, milieu } = joue(rouge, null)
  for (let y = 0; y < H; y++) m[(y * W + 10) * 4] = 255
  const d = d0.slice()
  for (let k = 0; k < W * H; k++) for (let c = 0; c < 3; c++) if (k % W < 10) d[k * 4 + c] = fonce[c]
  bordsDePeau(d, d0, m, W, H)
  for (let c = 0; c < 3; c++) assert.ok(Math.abs(d[milieu + c] - (fonce[c] + rouge[c]) / 2) < 26, `canal ${c} : ${d[milieu + c]}`)
})

test('les nouvelles figurines arrivent à la fin : le numéro enregistré dans chaque profil garde son personnage', () => {
  // (`k` d'un avatar : la place dans PERSOS, plus un)
  for (const [k, id] of [[1, 'f01'], [26, 'h02'], [81, 'fi7'], [82, 'gi7'], [83, 'fi8'], [84, 'fa7'], [85, 'f20'],
    [86, 'f21'], [87, 'h20'], [90, 'gi8'], [93, 'b7'], [94, 'fi10'], [98, 'b8'], [101, 'gm9'], [102, 'h21'], [103, 'h22'], [104, 'gm10'], [105, 'h23']]) assert.equal(PERSOS[k - 1]?.id, id, `k${k}`)
})

test('chaque figurine a toutes ses images : petite, grande, zones, calques, visage sans yeux', () => {
  const la = new Set(readdirSync('public/art/persos')), hd = new Set(readdirSync('public/art/persos/hd'))
  for (const { id } of PERSOS) {
    assert.ok(la.has(`${id}.webp`) && la.has(`${id}-m.webp`), id)
    for (const s of ['', '-m', '-c', '-f']) assert.ok(hd.has(`${id}${s}.webp`), id + s)
    assert.ok(TENUES[id], `${id} : sa tenue`)
  }
})
