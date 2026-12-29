import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

// Les personnages et les compagnons qui bougent (Elisa, 25 déc. 2026) : leurs gestes et la découpe en membres.
const { gesteDe, gestesDe, HUMEURS } = await loadTs('src/lib/gestesPersos.ts')
const { gesteAnimal, HABITUDES } = await loadTs('src/lib/gestesAnimaux.ts')
const { MEMBRES_ANIMAUX } = await loadTs('src/lib/membresAnimaux.ts')
const { suivant, transformation } = await loadTs('src/lib/animer.ts')
const { demembrer, LW, LH } = await loadTs('src/lib/membres.ts')
const { MOODS } = await loadTs('src/lib/data.ts', { sansReact: true })

const NOMS = ['coucou', 'joie', 'danse', 'rire', 'applaudit', 'courage', 'regarde', 'reflechit', 'etire', 'soupire', 'essuie', 'impatient', 'gazouille', 'saute', 'calin', 'bisou', 'coeur', 'marche']
const auRepos = ([, a, x = 0, y = 0, sx = 1, sy = 1]) => a === 0 && x === 0 && y === 0 && sx === 1 && sy === 1

function verifier(nom, mv, bornes) {
  assert.ok(mv.duree >= 400 && mv.duree <= 5000, `${nom} : durée ${mv.duree}`)
  for (const [partie, cles] of Object.entries(mv.pistes)) {
    const ou = `${nom}, ${partie}`
    assert.equal(cles[0][0], 0, ou)
    assert.equal(cles.at(-1)[0], 1, ou)
    // le temps avance toujours (sinon le navigateur refuse le geste)
    for (let i = 1; i < cles.length; i++) assert.ok(cles[i][0] > cles[i - 1][0], `${ou} : le temps recule à la clé ${i}`)
    // une boucle finit comme elle commence ; les autres partent du repos et y reviennent
    if (mv.boucle) assert.deepEqual(cles[0].slice(1), cles.at(-1).slice(1), ou)
    else assert.ok(auRepos(cles[0]) && auRepos(cles.at(-1)), `${ou} : pas au repos`)
    const max = bornes[partie] ?? bornes.autre
    for (const [, a, x = 0, y = 0, sx = 1, sy = 1] of cles) {
      assert.ok(Math.abs(a) <= max, `${ou} : ${a}°`)
      assert.ok(Math.abs(x) <= 12 && y >= -20 && y <= 8, `${ou} : décalage ${x}, ${y}`)
      assert.ok(sx > 0.5 && sx < 1.6 && sy > 0.4 && sy < 1.6, `${ou} : taille ${sx}, ${sy}`)
    }
  }
  for (const [a, b, oeil] of mv.yeux ?? []) assert.ok(a > 0 && b > a && b < 1 && ['dort', 'rit'].includes(oeil), `${nom} : yeux`)
}

test('chaque geste d’un personnage part du repos et y revient, des deux côtés', () => {
  for (const nom of NOMS) for (const c of [1, -1]) verifier(nom, gesteDe(nom, c), { brasG: 170, brasD: 170, jambeG: 40, jambeD: 40, autre: 16 })
})

test('à chaque humeur et à chaque âge ses gestes, le jour comme la nuit', () => {
  for (const m of [null, ...MOODS.map((x) => x.key)])
    for (const age of [0, 1, 2, 3])
      for (const nuit of [false, true]) {
        const l = gestesDe(m, age, nuit)
        assert.ok(l.length >= 3, `${m} ${age}`)
        for (const g of l) assert.ok(NOMS.includes(g), g)
      }
  // triste ou malade, il ne saute pas de joie
  for (const m of ['triste', 'chagrin', 'malade', 'fatigue']) assert.ok(!HUMEURS[m].some((g) => ['joie', 'danse', 'applaudit', 'rire'].includes(g)), m)
  // un bébé triste non plus
  assert.ok(!gestesDe('triste', 3, false).includes('gazouille'))
})

test('chaque compagnon a ses gestes, avec des membres qu’il a vraiment', () => {
  assert.deepEqual(Object.keys(HABITUDES).sort(), Object.keys(MEMBRES_ANIMAUX).sort())
  for (const [espece, liste] of Object.entries(HABITUDES)) {
    const M = MEMBRES_ANIMAUX[espece]
    for (const nom of new Set([...liste, 'mange', 'content', 'remue']))
      for (const c of [1, -1]) {
        const mv = gesteAnimal(nom, c, espece)
        verifier(`${espece} ${nom}`, mv, { aileG: 75, aileD: 75, queue: 30, oreilleG: 25, oreilleD: 25, autre: 14 })
        assert.ok(Object.keys(mv.pistes).some((p) => p === 'corps' || M[p]), `${espece} ne peut pas faire « ${nom} »`)
      }
    for (const p of ['corps', 'tete', 'dort', 'rit', 'pull']) assert.ok(M[p], `${espece} : ${p}`)
    for (const f of [espece, `${espece}-pull`]) assert.ok(existsSync(`public/art/vie/${f}.webp`), f)
    // les oreilles vont par deux, les ailes aussi
    assert.equal(!!M.oreilleG, !!M.oreilleD, espece)
    assert.equal(!!M.aileG, !!M.aileD, espece)
  }
})

test('jamais deux fois le même geste de suite (sauf s’il n’y en a qu’un)', () => {
  for (let i = 0; i <= 20; i++) assert.notEqual(suivant(['a', 'b', 'c'], 'b', i / 20), 'b')
  assert.equal(suivant(['a'], 'a', 0.5), 'a')
  assert.equal(suivant(['a', 'b'], null, 0), 'a')
  assert.equal(suivant(['a', 'b'], null, 1), 'b')
})

test('l’angle s’inverse de l’autre côté, le reste non', () => {
  assert.equal(transformation([0.5, 30, 1, -2, 1.1, 0.9], 1), 'translate(1%, -2%) rotate(30deg) scale(1.1, 0.9)')
  assert.equal(transformation([0.5, 30, 1, -2, 1.1, 0.9], -1), 'translate(1%, -2%) rotate(-30deg) scale(1.1, 0.9)')
})

// ───── la découpe, sur une petite poupée dessinée ici : une tête ronde, un pull, deux manches le long du corps, deux mains, un
// pantalon
function poupee() {
  const vide = () => new Uint8ClampedArray(LW * LH * 4)
  const poser = (d, x, y, [r, g, b]) => {
    const i = (y * LW + x) * 4
    d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255
  }
  const forme = (d, dedans, c) => {
    for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) if (dedans(x, y)) poser(d, x, y, typeof c === 'function' ? c(x, y) : c)
  }
  const PEAU = [224, 172, 130], PULL = [70, 110, 190], PLI = [40, 62, 110], JEAN = [60, 70, 110], ENTRE = [30, 36, 60]
  const dessous = vide(), dessus = vide(), tete = vide()
  forme(dessous, (x, y) => y > 540 && y < 830 && x > 222 && x < 378 && !(y > 600 && Math.abs(x - 300) < 3), (x, y) => (Math.abs(x - 300) < 6 && y > 590 ? ENTRE : JEAN))
  forme(dessus, (x, y) => y > 372 && y < 570 && x > 222 && x < 378, PULL)
  // les manches, collées au corps : un pli sombre les en sépare
  for (const s of [-1, 1]) {
    const bord = (y) => 300 + s * (79 + Math.min(20, Math.max(0, (y - 400) * 0.1)))
    forme(dessus, (x, y) => y > 380 && y < 590 && s * (x - bord(y)) >= -1 && s * (x - bord(y)) < 44 - Math.max(0, 400 - y) * 0.9, (x, y) => (s * (x - bord(y)) < 3 && y > 410 ? PLI : PULL))
    forme(dessus, (x, y) => ((x - (300 + s * 120)) / 20) ** 2 + ((y - 606) / 24) ** 2 < 1 && y >= 590, PEAU)
  }
  forme(tete, (x, y) => ((x - 300) / 130) ** 2 + ((y - 240) / 128) ** 2 < 1, PEAU)
  const estPeau = (d) => (k) => d[k * 4 + 3] > 0 && d[k * 4] > 200
  return {
    fond: null, dessous, jupe: null, dessus, echarpe: null, tete,
    peau: estPeau(dessus), cheveux: () => false,
    poignets: [[180, 592, 40], [420, 592, 40]], plis: null, combinaison: false,
    menton: 366, milieu: 300, hanches: 560, jambesNues: null,
    yeux: [250, 250, 350, 250, 18], visage: estPeau(tete), lunettes: false,
  }
}
const aplatir = (d, m) => {
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const i = (y * m.w + x) * 4, j = ((y + m.y) * LW + x + m.x) * 4, a = m.d[i + 3] / 255
    if (a > 0) for (let q = 0; q < 3; q++) d[j + q] = m.d[i + q] * a + d[j + q] * (1 - a)
  }
}

test('une figurine se découpe en deux bras, deux jambes, un buste et une tête, et se recompose à l’identique', async () => {
  const e = poupee()
  const avant = new Float32Array(LW * LH * 4).fill(200)
  for (const c of [e.dessous, e.dessus, e.tete]) aplatir(avant, { x: 0, y: 0, w: LW, h: LH, d: c })
  const m = await demembrer(e)
  for (const n of ['brasG', 'brasD', 'jambeG', 'jambeD', 'buste', 'tete', 'dort', 'rit']) assert.ok(m[n], `il manque ${n}`)
  // les bras tournent autour des épaules, chacun de son côté, et portent la main
  assert.ok(m.brasG.px < 260 && m.brasD.px > 340 && m.brasG.py < 480 && m.brasD.py < 480, 'épaules')
  assert.ok(m.brasG.y + m.brasG.h > 620 && m.brasD.y + m.brasD.h > 620, 'mains')
  assert.ok(m.brasG.x + m.brasG.w < 270 && m.brasD.x > 330, 'les bras n’emportent pas le corps')
  // les jambes tournent autour des hanches
  assert.ok(m.jambeG.px < 300 && m.jambeD.px > 300 && Math.abs(m.jambeG.py - 560) < 90, 'hanches')
  // remis en place, dans l'ordre où l'appli les dessine : le même dessin
  const apres = new Float32Array(LW * LH * 4).fill(200)
  for (const n of ['jambeG', 'jambeD', 'fond', 'bassin', 'buste', 'brasG', 'brasD', 'echarpe', 'tete']) if (m[n]) aplatir(apres, m[n])
  let ecart = 0
  for (let k = 0; k < LW * LH; k++) ecart += Math.abs(avant[k * 4] - apres[k * 4]) + Math.abs(avant[k * 4 + 1] - apres[k * 4 + 1]) + Math.abs(avant[k * 4 + 2] - apres[k * 4 + 2])
  ecart /= LW * LH * 3
  assert.ok(ecart < 1.5, `écart moyen ${ecart.toFixed(2)} sur 255`)
})

test('bras levé, la manche ne garde pas l’ombre de la robe qu’elle touchait (Elisa, 25 déc. : « qu’on voit aucun défaut »)', async () => {
  const e = poupee()
  // une manche blanche contre une robe bordeaux : à la couture, quatre pixels d'ombre bordeaux
  const x0 = (y) => 300 - (79 + Math.min(20, Math.max(0, (y - 400) * 0.1)))
  const blanc = (x, y) => y > 380 && y < 590 && x <= x0(y) + 1 && x > 120
  for (let y = 372; y < 590; y++)
    for (let x = 100; x < 300; x++) {
      const i = (y * LW + x) * 4
      if (!e.dessus[i + 3]) continue
      const c = blanc(x, y) ? (x > x0(y) - 4 ? [96, 28, 40] : [240, 236, 230]) : [140, 40, 60]
      for (let q = 0; q < 3; q++) e.dessus[i + q] = c[q]
    }
  const pli = (y) => x0(y)
  e.plis = [pli, (y) => 600 - pli(y)]
  const m = await demembrer(e)
  assert.ok(m.brasG, 'son bras')
  let rouges = 0, vus = 0
  for (let y = 470; y < 575; y++)
    for (let x = m.brasG.x; x < m.brasG.x + m.brasG.w; x++) {
      const i = ((y - m.brasG.y) * m.brasG.w + x - m.brasG.x) * 4
      if (m.brasG.d[i + 3] < 128) continue
      vus++
      if (m.brasG.d[i] - m.brasG.d[i + 1] > 40) rouges++
    }
  assert.ok(vus > 2000, 'la manche est là')
  assert.ok(rouges < vus * 0.01, `${rouges} pixels bordeaux sur la manche blanche`)
})

test('derrière la main, un bas large reste entier : une mini-jupe ne devient pas un rectangle', async () => {
  const e = poupee()
  // une mini-jupe évasée, qui finit sous la main ; ses jambes nues dessous
  const jupe = new Uint8ClampedArray(LW * LH * 4)
  const large = (y) => 78 + (y - 540) * 0.35
  for (let y = 540; y < 640; y++) for (let x = 0; x < LW; x++) if (Math.abs(x - 300) < large(y)) { const i = (y * LW + x) * 4; jupe[i] = jupe[i + 1] = jupe[i + 2] = 30; jupe[i + 3] = 255 }
  e.jupe = jupe
  e.jambesNues = 632
  e.unTenant = false
  const m = await demembrer(e)
  const b = m.bassin
  const bord = (y) => { for (let x = 0; x < b.w; x++) if (b.d[((y - b.y) * b.w + x) * 4 + 3] > 128) return b.x + x; return -1 }
  for (const y of [604, 616, 632]) assert.ok(Math.abs(bord(y) - (300 - large(y))) < 4, `à la ligne ${y}, son bord est en ${bord(y)}, pas en ${(300 - large(y)).toFixed(0)}`)
})

test('sur iPhone, les lunettes suivent la carrure ; la main posée sur le cœur passe devant le voile (Elisa, 29 déc.)', () => {
  const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
  // getScreenCTM oublie l'élargissement de la figurine sur iPhone : la place se calcule depuis la boîte du dessin
  assert.doesNotMatch(lire('src/lib/bustes.ts'), /getScreenCTM\(/)
  const scenes = lire('src/lib/scenesVivantes.ts')
  assert.equal(scenes.match(/surLeCoeur = mainAuCoeur\(/g).length, 4)
})
