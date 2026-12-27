import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { peauVue, mainProche, teindreMain } = await loadTs('src/lib/mainCaresse.ts')
const { MAINS, TEINTES_MAINS } = await loadTs('src/lib/teintesMains.ts')
const { PERSOS } = await loadTs('src/lib/persos.ts')
const { peauxDe } = await loadTs('src/lib/personnalise.ts')
const { lab2rgb, rgb2lab } = await loadTs('src/lib/teinture.ts')
const { pourUnCalin } = await loadTs('src/lib/vieMaison.ts')
const ecart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

test('la main qui caresse a la couleur du visage de chacun, avec chaque peau qu’il peut choisir', () => {
  PERSOS.forEach((p, i) => {
    assert.ok(TEINTES_MAINS[p.id], `${p.id} : relancer scripts/teintes_mains.py`)
    for (const { t, lab } of peauxDe(p)) {
      const peau = peauVue(`perso:k${i + 1}${t ? `.q${t}` : ''}`), n = mainProche(peau)
      // la peau choisie se voit, un peu plus claire que sa moyenne (ses ombres comprises) : jamais une autre couleur
      assert.ok(peau[0] > lab[0] - 3 && peau[0] < lab[0] + 16, `${p.id}, peau ${t} : ${peau} pour ${lab}`)
      const d = new Uint8ClampedArray([...lab2rgb(...MAINS[n - 1]), 255])
      teindreMain(d, MAINS[n - 1], peau)
      assert.ok(ecart(rgb2lab(d[0], d[1], d[2]), peau) < 2.5, `${p.id}, peau ${t}`)
    }
  })
  // une peau caramel recevait la main brune
  const afro = PERSOS.findIndex((p) => p.id === 'f05') + 1
  assert.ok(peauVue(`perso:k${afro}`)[0] > 52)
})

test('la manche violette de la main ne change jamais de couleur', () => {
  for (const violet of [[176, 143, 205], [150, 118, 184], [198, 172, 222]]) {
    const d = new Uint8ClampedArray([...violet, 255])
    teindreMain(d, MAINS[3], [84, 9, 23])
    assert.deepEqual([...d.slice(0, 3)], violet)
  }
})

test('une fois sur deux, mon personnage vient faire le câlin, là où il ne gêne personne', () => {
  const moi = { id: 'moi', x: 13, y: 2, k: 1, ou: 'jardin', moi: true, petit: false, bebe: false, triste: false, retenu: false }
  for (const x of [13, 50, 87]) for (const animal of [{ x: 45, large: 12 }, { x: 63, large: 9 }, { x: 69, large: 14 }]) for (const pris of [null, 1, -1]) {
    const voisin = pris && { ...moi, id: 'v', x: animal.x - pris * (animal.large / 2 + 3.2) }, i = pourUnCalin({ ...moi, x }, animal, voisin ? [voisin] : [])
    // quelqu'un est déjà de ce côté-là : on ne lui passe pas dessus, ce sera la main
    if (pris === Math.sign(animal.x - x)) { assert.equal(i, null); continue }
    assert.ok(i.vers.x >= 9 && i.vers.x <= 91)
    // tout contre lui, tourné vers lui, et jamais du côté où quelqu'un le caresse déjà
    assert.equal(Math.sign(animal.x - i.vers.x), i.cote)
    assert.ok(Math.abs(animal.x - i.vers.x) < 11.5 && Math.abs(animal.x - i.vers.x) > animal.large / 2)
  }
  // quelqu'un au pied de la maison, entre eux deux : il s'arrête avant, et c'est l'animal qui vient
  const vient = pourUnCalin({ ...moi, x: 18.6 }, { x: 62, large: 10, zone: [39, 69], arrets: [61, 69] }, [{ ...moi, id: 'p', ou: 'maison', x: 47, y: 14.5, k: 0.86 }])
  assert.ok(vient.vers.x < 39 && Math.abs(vient.animalVers - vient.vers.x) < 9 && vient.animalVers >= 39)
  // il pense à moi : il reste là où on le touche, ce sera la main
  assert.equal(pourUnCalin({ ...moi, retenu: true }, { x: 60, large: 12 }), null)
  assert.equal(pourUnCalin(undefined, { x: 60, large: 12 }), null)
  // la main reste vide le temps d'être teinte : jamais une autre couleur, même un instant
  assert.doesNotMatch(readFileSync('src/components/care.tsx', 'utf8'), /art\/main-/)
})
