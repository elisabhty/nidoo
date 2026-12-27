import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { idees, choisir, trajet, voieLibre, profondeur, pourUnCalin } = await loadTs('src/lib/vieMaison.ts')
const { SPOTS, COIN, JARDIN, couloir } = await loadTs('src/lib/placesMaison.ts')
const { sortieA, papillonA, trot, envie, ou } = await loadTs('src/lib/vieLibre.ts')
const CLIPS = JSON.parse(readFileSync('src/lib/clipsCompagnon.json', 'utf8'))
const OMBRES = JSON.parse(readFileSync('src/lib/ombresCompagnon.json', 'utf8'))

const qui = (id, x, o = {}) => ({ id, x, y: 2, k: 1, ou: 'jardin', moi: false, petit: false, bebe: false, triste: false, retenu: false, ...o })
const famille = [qui('moi', 11, { moi: true }), qui('leo', 24, { petit: true }), qui('papa', 47, { ou: 'porte', y: 16 }), qui('lea', 58, { ou: 'fenetre', y: 27 }), qui('mamie', 89, { retenu: true }), qui('lou', 76, { bebe: true, petit: true })]

test('à l’accueil, chacun bouge à son tour, petits et grands', () => {
  const l = idees(famille, { x: 67, large: 10 }, 35.5)
  const vus = {}
  let avant = null
  for (let n = 0; n < 4000; n++) {
    const i = choisir(l, avant, (n * 0.6180339887) % 1)
    if (avant) assert.ok(i.quoi !== avant.quoi || i.qui !== avant.qui, 'deux fois la même chose de suite')
    vus[i.qui] = (vus[i.qui] ?? 0) + 1
    avant = i
  }
  for (const id of ['moi', 'leo', 'papa']) assert.ok(vus[id] > 500, `${id} ne bouge presque pas : ${vus[id]}`)
  // un bébé ne va que vers l'animal
  assert.ok(l.filter((i) => i.qui === 'lou').every((i) => i.quoi === 'caresse') && vus.lou > 200)
  // celle qui a une attention pour moi reste là où on la touche ; à la fenêtre, on ne traverse pas le jardin
  for (const id of ['mamie', 'lea']) assert.equal(vus[id], undefined)
})

test('personne ne sort du décor, ni ne se pose sur quelqu’un', () => {
  for (const i of idees(famille, { x: 67, large: 10 }, 35.5)) {
    if (i.quoi === 'danse') continue
    assert.ok(i.vers.x >= 9 && i.vers.x <= 91, `${i.quoi} : ${i.vers.x}`)
    if (i.quoi === 'signe') { assert.equal(trajet(famille.find((f) => f.id === i.qui), i.vers), 0); continue } // de sa place
    const autre = famille.find((f) => f.id === i.avec)
    if (autre && i.quoi === 'visite') assert.ok(Math.abs(autre.x - i.vers.x) > 7, `${i.qui} sur ${i.avec}`)
    const t = trajet(famille.find((f) => f.id === i.qui), i.vers)
    assert.ok(t === 0 || (t >= 0.6 && t <= 4.4))
  }
})

// ── personne ne traverse personne (Elisa, 27 déc. : « je veux pas qu'ils soient comme des fantômes à se marcher dessus »)
const S = 16 / 11 / 1.7, MAISONS = { maison: [47, 0.487, 0.885, [[0.261, 0.8], [0.712, 0.8]]], chalet: [49, 0.433, 0.856, [[0.667, 0.744]]], appartement: [33, 0, 0, [[0.399, 0.585], [0.676, 0.585]]] }
const objets = [{ x: COIN.x, y: 3, l: 8.5 }, { x: SPOTS.boite.x, y: SPOTS.boite.bottom, l: 6.5 }]
/** la famille à sa place, comme sur l'accueil (House.tsx, arrange) */
const chezEux = (m, n) => {
  const [w, px, py, f] = MAISONS[m], hw = w * S, fen = n <= 3 ? 0 : Math.min(f.length, n - 2), porte = n > 3 && px && n - fen >= 3 ? 1 : 0, g = Math.min(4, n - fen - porte)
  const la = (x, y) => ({ x: 50 + (x - 0.5) * hw, y: 15 + (1 - y) * hw * 1.7 })
  return [
    ...JARDIN[g].map((p, i) => qui(i ? `j${i}` : 'moi', p.x, { ...p, moi: !i, petit: i === 1, h: 36 })),
    ...(porte ? [qui('porte', 0, { ...la(px, py), k: 0.8, ou: 'porte', h: 36 })] : []),
    ...f.slice(0, fen).map(([x, y], i) => qui(`f${i}`, 0, { ...la(x, y), ou: 'fenetre' })),
  ]
}

test('la voie est libre, ou on reste à sa place', () => {
  const de = (x, y = 3) => ({ x, y, k: 1 }), la = [qui('a', 41, { y: 3 }), qui('b', 82, { y: 3 })]
  assert.ok(voieLibre(de(18), de(31), 36, la))
  // quelqu'un sur le chemin, devant ou derrière : non, et même s'il est sur le pas de la porte
  assert.ok(!voieLibre(de(18), de(70), 36, la) && !voieLibre(de(18), de(34), 36, la))
  assert.ok(!voieLibre(de(18), de(60), 36, [qui('p', 47, { ou: 'porte', y: 24, k: 0.8 })]))
  // un bout de jardin déjà pris : non ; le voisin derrière soi ne gêne pas
  assert.ok(!voieLibre(de(18), de(60), 36, [], [[50, 80]]) && voieLibre(de(82), de(91), 36, [qui('v', 73.6)]))
  assert.ok(voieLibre(de(82), de(60), 36, [qui('v', 90.6)]))
  // en marchant, toujours devant les fenêtres (rang 5), jamais derrière la vitre
  for (let y = 0; y <= 17; y += 0.5) assert.ok(profondeur(y) >= 6)
  const maison = readFileSync('src/components/House.tsx', 'utf8')
  assert.match(maison, /Math\.max\(bouge \? 6 : 0, profondeur\(pos\.y\)\)/)
  // une attention jouée en direct ne traverse personne non plus : il l'envoie de sa place
  assert.match(maison, /const dest = but && voieLibre\(/)
  assert.equal(trajet(de(18), de(18)), 0, 'il ne marche pas sur place')
})

test('une journée entière dans chaque maison : aucun corps n’en touche un autre, et tout le monde vit', () => {
  let graine = 7
  const hasard = () => ((graine = (graine * 48271) % 2147483647) / 2147483647)
  for (const m of Object.keys(MAISONS)) for (const n of [2, 3, 4, 5, 6, 7]) {
    const gens = chezEux(m, n), { zone, arrets } = couloir({ large: 10.3, coin: true, gamelle: false, fleurs: true, gens: gens.filter((g) => g.ou === 'jardin').length })
    let x = arrets[1], avant = null
    const vus = {}, quoi = new Set()
    for (let t = 0; t < 1500; t++) {
      // un premier moment, puis un deuxième pendant ce temps-là
      const un = choisir(idees(gens, { x, large: 10.3, zone, arrets }, SPOTS.fleurs.x, [], objets), avant, hasard())
      if (!un.qui) { avant = un; continue }
      const lui = gens.find((g) => g.id === un.qui), va = un.animalVers ?? x
      const pris = [Math.min(lui.x, un.vers.x, ...(un.animalVers ? [x, va] : [])), Math.max(lui.x, un.vers.x, ...(un.animalVers ? [x, va] : []))]
      const deux = choisir(idees(gens, un.quoi === 'course' || un.animalVers ? null : { x, large: 10.3, zone, arrets, fixe: un.quoi === 'caresse' }, SPOTS.fleurs.x, [pris], objets).filter((i) => i.qui && i.qui !== un.qui && i.avec !== un.qui && i.qui !== un.avec && i.avec !== un.avec), null, hasard())
      const vont = [un, deux].filter(Boolean)
      // chaque instant, à l'aller puis au retour, et les deux moments décalés n'importe comment
      const ou = (i, k) => { const a = gens.find((g) => g.id === i.qui); return { ...a, x: a.x + (i.vers.x - a.x) * k, y: a.y + (i.vers.y - a.y) * k, k: a.k + (i.vers.k - a.k) * k } }
      for (let k = 0; k <= 1; k += 0.1) for (let q = 0; q <= 1; q += deux ? 0.1 : 2) {
        const la = vont.map((i, r) => ou(i, r ? q : k)), autres = gens.filter((g) => !vont.some((i) => i.qui === g.id))
        for (const a of la) for (const b of [...la.filter((z) => z !== a), ...autres]) {
          const l = Math.abs(a.x - b.x), h = Math.min(a.y + 36 * a.k, b.y + (b.ou === 'fenetre' ? 27 : 36 * b.k)) - Math.max(a.y, b.y)
          // (le bas d'une fenêtre, les pieds de celui qui est sur le perron : à peine)
          assert.ok(l >= 7.9 || h <= (b.ou === 'fenetre' ? 12.1 : 5.1), `${m} ${n} : ${a.id} sur ${b.id} (${un.quoi} de ${un.qui}, ${deux?.quoi} de ${deux?.qui}) à ${a.x.toFixed(1)} et ${b.x.toFixed(1)}`)
        }
        // l'animal non plus, on ne lui marche pas dessus
        for (const a of la) if (vont.every((i) => i.animalVers === undefined) && a.y < 17) assert.ok(Math.abs(a.x - x) > 8, `${m} ${n} : ${a.id} sur l'animal (${a.x.toFixed(1)}, lui ${x.toFixed(1)})`)
      }
      // il s'arrête là où on le voit : ni derrière les fleurs, ni juste sous la fenêtre de quelqu'un
      for (const i of vont) if (trajet(gens.find((g) => g.id === i.qui), i.vers) && i.quoi !== 'caresse') assert.ok(Math.abs(i.vers.x - SPOTS.fleurs.x) >= 8, `${m} ${n} : ${i.quoi} de ${i.qui} dans les fleurs`)
      for (const i of vont) if (i.quoi === 'caresse') assert.ok(gens.every((g) => g.ou !== 'fenetre' || g.y > 32 || Math.abs(g.x - i.vers.x) >= 5.5), `${m} ${n} : ${i.qui} devant la fenêtre`)
      for (const i of vont) { quoi.add(i.quoi); vus[i.qui] = (vus[i.qui] ?? 0) + 1 }
      avant = un
      x = arrets[0] + (arrets[1] - arrets[0]) * hasard()
    }
    // et ça vit : chacun a son tour, il se passe des choses différentes, et je peux aller voir l'animal
    for (const g of gens) if (g.ou !== 'fenetre') assert.ok(vus[g.id] > 100, `${m} ${n} : ${g.id} ne bouge presque pas (${vus[g.id]})`)
    assert.ok(quoi.has('caresse') && quoi.size >= 4, `${m} ${n} : ${[...quoi]}`)
    const calin = pourUnCalin(gens[0], { x: arrets[1], large: 10.3, zone, arrets }, gens, [], objets)
    assert.ok(calin && Math.abs((calin.animalVers ?? arrets[1]) - calin.vers.x) < 9, `${m} ${n} : je ne peux pas lui faire de câlin`)
  }
})

test('il court après l’animal sans jamais le rattraper', () => {
  const petit = (x) => qui('leo', x, { y: 1.5, petit: true, h: 30 }), animal = { x: 62, large: 10.3, zone: [40, 69], arrets: [61.5, 69] }
  for (const x of [18.6, 78, 82]) {
    const c = idees([petit(x), qui('moi', x < 50 ? 82 : 18.6, { moi: true })], animal, null).find((i) => i.quoi === 'course')
    assert.ok(c, `depuis ${x}`)
    // l'animal reste devant, du même côté
    assert.ok((c.animalVers - c.vers.x) * c.cote > 9 && (c.animalVers - animal.x) * c.cote > 2, `depuis ${x} : ${c.vers.x} et ${c.animalVers}`)
  }
})

test('seul, ou sans animal, il se passe encore quelque chose', () => {
  const l = idees([qui('moi', 13, { moi: true })], null, 35.5)
  assert.ok(l.length && l.every((i) => i.quoi === 'fleurs'))
  assert.equal(idees([qui('moi', 13, { moi: true })], null, null).length, 0)
  assert.equal(choisir([], null, 0.5), null)
  // quelqu'un qui n'a pas le moral ne danse pas : on va le voir
  const deux = idees([qui('a', 13), qui('b', 87, { triste: true })], null, null)
  assert.ok(!deux.some((i) => i.quoi === 'danse') && deux.some((i) => i.avec === 'b'))
})

test('le compagnon se promène dans sa zone et reste où il s’est arrêté', () => {
  for (const e of Object.keys(CLIPS)) for (const sens of [1, -1]) for (const [zone, ampleur] of [[[-0.5, 0.5], 1], [[-1.7, 0.5], 2.2]]) for (const [de, vers] of [[0, 0.4], [0.5, -0.5], [-0.5, 0.1]]) {
    const s = { de, vers, sens, ampleur, zone }, fin = CLIPS[e].images / CLIPS[e].fps
    assert.ok(Math.abs(sortieA(e, s, 0) - de) < 1e-9 && Math.abs(sortieA(e, s, fin) - vers) < 1e-9, e)
    let avant = null
    for (let t = 0; t <= fin; t += 1 / 30) {
      const x = sortieA(e, s, t)
      assert.ok(x > zone[0] - 0.13 && x < zone[1] + 0.13, `${e} sort de sa zone : ${x}`)
      const p = papillonA(e, s, t)
      assert.ok(p.o >= 0 && p.o <= 1)
      if (avant) assert.ok(Math.abs(p.x - avant.x) < 0.3 && Math.abs(x - avant.lui) < 0.16, `${e} saute à ${t.toFixed(2)}`)
      avant = { x: p.x, lui: x }
    }
    assert.ok(papillonA(e, s, fin).o < 0.01, 'le papillon est parti')
  }
})

test('il trotte par bonds, sans déraper, et se pose', () => {
  const t = trot(0, 0.5)
  assert.ok(t.duree > 0.5 && t.duree < 1.5)
  assert.deepEqual([t.poses[0].x, t.poses[0].y], [0, 0])
  assert.ok(Math.abs(t.poses.at(-1).x - 0.5) < 1e-9 && t.poses.at(-1).y === 0 && t.poses.at(-1).sx === 1)
  for (let i = 1; i < t.poses.length; i++) assert.ok(t.poses[i].x >= t.poses[i - 1].x - 1e-9)
  for (let h = 0; h < 1; h += 0.01) for (const de of [-0.5, 0, 0.5]) { const x = ou(de, [-0.5, 0.5], h); assert.ok(x >= -0.5 - 1e-9 && x <= 0.5 + 1e-9 && Math.abs(x - de) > 0.27) }
  assert.notEqual(envie('papillon', 0.99), 'papillon')
})

test('son ombre est mesurée pour chaque compagnon, sur toute sa vidéo', () => {
  for (const [e, c] of Object.entries(CLIPS)) {
    assert.ok(OMBRES[e].length >= Math.floor((c.images / c.fps) * 10), e)
    assert.ok(OMBRES[e].every((o) => o.length === 4 && o.every(Number.isFinite)), e)
    assert.ok(Math.max(...OMBRES[e].map((o) => o[3])) > 0.3, `${e} ne saute pas`)
  }
})

test('l’âge du personnage : 0 est un adulte, 3 un bébé (lus à l’envers, les parents restaient cloués sur place)', () => {
  const look = readFileSync('src/lib/look.ts', 'utf8')
  assert.match(look, /AGES = \['Adulte', 'Ado', 'Enfant', 'Bébé'\]/)
  assert.match(readFileSync('src/components/House.tsx', 'utf8'), /petit: a >= 2, bebe: a === 3/)
})
