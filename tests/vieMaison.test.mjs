import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { idees, choisir, trajet, chemin, profondeur } = await loadTs('src/lib/vieMaison.ts')
const { sortieA, papillonA, trot, envie, ou } = await loadTs('src/lib/vieLibre.ts')
const CLIPS = JSON.parse(readFileSync('src/lib/clipsCompagnon.json', 'utf8'))
const OMBRES = JSON.parse(readFileSync('src/lib/ombresCompagnon.json', 'utf8'))

const qui = (id, x, o = {}) => ({ id, x, y: 2, k: 1, ou: 'jardin', moi: false, petit: false, bebe: false, triste: false, retenu: false, ...o })
const famille = [qui('moi', 11, { moi: true }), qui('leo', 24, { petit: true }), qui('papa', 47, { ou: 'porte', y: 16 }), qui('lea', 58, { ou: 'fenetre', y: 27 }), qui('mamie', 89, { retenu: true }), qui('lou', 76, { bebe: true, petit: true })]

test('à l’accueil, chacun bouge à son tour, petits et grands', () => {
  const l = idees(famille, { x: 63 }, 35.5)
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
  for (const i of idees(famille, { x: 63 }, 35.5)) {
    if (i.quoi === 'danse') continue
    assert.ok(i.vers.x >= 9 && i.vers.x <= 91, `${i.quoi} : ${i.vers.x}`)
    const autre = famille.find((f) => f.id === i.avec)
    if (autre && i.quoi === 'visite') assert.ok(Math.abs(autre.x - i.vers.x) > 7, `${i.qui} sur ${i.avec}`)
    const t = trajet(famille.find((f) => f.id === i.qui), i.vers)
    assert.ok(t >= 0.6 && t <= 4.4)
  }
})

test('on ne marche sur personne : le trajet contourne par derrière, le rang suit les pieds', () => {
  const lieu = (x, y = 3) => ({ x, y, k: 1 })
  // ligne droite libre : pas de détour
  assert.deepEqual(chemin(lieu(18), lieu(41), [lieu(78), lieu(89)]), [])
  // quelqu'un sur le chemin, vers la droite : couloir du devant, derrière lui, rang 6
  const via = chemin(lieu(18), lieu(70), [lieu(41), lieu(82)])
  assert.equal(via.length, 2)
  assert.ok(via.every((v) => v.y === 10.5 && v.z === 6 && v.k < 1))
  // vers la gauche : couloir du fond, rang 5, deux qui se croisent ne se traversent pas
  const retour = chemin(lieu(70), lieu(18), [lieu(41)])
  assert.ok(retour.every((v) => v.y === 14 && v.z === 5))
  // tout le chemin contourné reste à distance de celui qui est arrêté là
  const points = [lieu(18), ...via, lieu(70)]
  for (let n = 1; n < points.length; n++) for (let t = 0; t <= 1; t += 0.02) {
    const x = points[n - 1].x + (points[n].x - points[n - 1].x) * t, y = points[n - 1].y + (points[n].y - points[n - 1].y) * t
    assert.ok(Math.hypot((x - 41) / 8.5, (y - 3) / 6) >= 1, `sur lui à ${x.toFixed(1)}, ${y.toFixed(1)}`)
  }
  // le détour prend le temps de le marcher, à la même allure
  assert.ok(trajet(lieu(18), lieu(70), false, via) > trajet(lieu(18), lieu(70)))
  // plus bas à l'écran, plus devant ; le jardin devant le couloir, le couloir devant la porte
  assert.ok(profondeur(1.5) > profondeur(3) && profondeur(3) > profondeur(10.5) && profondeur(10.5) > profondeur(21))
  // et c'est bien branché : les étapes du détour et le rang des pieds arrivent à l'écran
  assert.match(readFileSync('src/components/House.tsx', 'utf8'), /etapes=\{bouge \? \(m!\.etape === 'retour' \? m!\.viaRetour : m!\.via\)/)
  assert.match(readFileSync('src/components/House.tsx', 'utf8'), /zIndex: m\?\.voulu && m\.etape !== 'retour' \? 10 : isFrom \? 9 : profondeur\(pos\.y\)/)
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
