import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const { devant, nomsEnsemble, nomsGroupe, quiParticipe, colonnesEgales, ecartQuiDepasse } = await loadTs('src/lib/personnes.ts')
const P = ['Elisa', 'Steeve', 'Manman', 'Papi', 'Léa', 'Tom', 'Jade', 'Noé', 'Zoé', 'Ali'].map((display_name, i) => ({ id: `m${i}`, display_name }))
const ids = (...n) => n.map((i) => `m${i}`)

test('qui compte passe devant, sans perdre ni doubler personne', () => {
  assert.deepEqual(devant(P, 'm3', 'm0', 'm3', 'inconnu', null).map((m) => m.id), ids(3, 0, 1, 2, 4, 5, 6, 7, 8, 9))
  assert.deepEqual(devant([], 'm1'), [])
})

test('les prénoms : tous jusqu’à trois, puis deux et le nombre des autres', () => {
  assert.equal(nomsEnsemble([]), '')
  assert.equal(nomsEnsemble(['Toi']), 'Toi')
  assert.equal(nomsEnsemble(['Toi', 'Papi', 'Léa']), 'Toi, Papi et Léa')
  assert.equal(nomsEnsemble(['Toi', 'Papi', 'Léa', 'Tom']), 'Toi, Papi et 2 autres')
  assert.equal(nomsEnsemble(P.map((m) => m.display_name)), 'Elisa, Steeve et 8 autres')
})

test('l’étiquette d’un groupe sur la carte dit toujours combien ils sont', () => {
  assert.equal(nomsGroupe(['Moi', 'Papi']), 'Moi et Papi')
  assert.equal(nomsGroupe(['Moi', 'Alexandre', 'Léa']), 'Moi, Alexandre +1')
  assert.equal(nomsGroupe(['Jean-Philippe', 'Anne-Sophie', 'Léa']), 'Jean-Philippe +2')
})

test('qui participe : une phrase courte, à trois comme à dix', () => {
  assert.equal(quiParticipe(P, [], 'm0'), 'Tous les membres de la maison')
  assert.equal(quiParticipe(P, null, 'm0'), 'Tous les membres de la maison')
  assert.equal(quiParticipe(P, P.map((m) => m.id), 'm0'), 'Tous les membres de la maison')
  assert.equal(quiParticipe(P, ids(0), 'm0'), 'Toi')
  assert.equal(quiParticipe(P, ids(1), 'm0'), 'Steeve')
  // moi d'abord, même quand je suis plus loin dans la maison
  assert.equal(quiParticipe(P, ids(1, 2, 3), 'm3'), 'Toi, Steeve et Manman')
  assert.equal(quiParticipe(P, ids(0, 1, 2, 3), 'm0'), 'Toi, Steeve, Manman et Papi')
  assert.equal(quiParticipe(P, ids(0, 1, 2, 3, 4), 'm0'), 'Toi, Steeve et 3 autres')
  // presque tout le monde : on dit qui n'y est pas, soi-même à la fin
  assert.equal(quiParticipe(P, ids(1, 2, 4, 5, 6, 7, 8, 9), 'm0'), 'Tout le monde sauf Papi et toi')
  assert.equal(quiParticipe(P, ids(0, 1, 2, 4, 5, 6, 7, 8, 9), 'm0'), 'Tout le monde sauf Papi')
  // petite maison : on nomme ceux qui viennent
  assert.equal(quiParticipe(P.slice(0, 4), ids(0, 1, 2), 'm0'), 'Toi, Steeve et Manman')
})

test('toute la famille à l’écran, sur des rangées égales', () => {
  assert.deepEqual([1, 2, 5, 6, 7, 10, 12, 13].map((n) => colonnesEgales(n, 5)), [1, 2, 5, 3, 4, 5, 4, 5])
  assert.equal(colonnesEgales(12, 6.4), 6)
  for (let n = 1; n <= 13; n++) for (let max = 1; max <= 7; max++) {
    const c = colonnesEgales(n, max)
    assert.ok(c >= 1 && c <= max && Math.ceil(n / c) === Math.ceil(n / max), `${n} sur ${max} : ${c}`)
  }
})

test('une rangée qui défile laisse toujours voir la moitié de la suivante', () => {
  const part = (w, visible, g) => {
    let x = 0
    for (const l of w) {
      if (x + l > visible) return Math.max(0, (visible - x) / l)
      x += l + g
    }
    return 1
  }
  // tout tient : l'écart prévu
  assert.equal(ecartQuiDepasse([62, 62, 62], 398, 12, 16), 12)
  // la Wishlist d'une famille de onze : cinq têtes pile, la sixième juste après le bord
  const w = [62, 84, 62, 62, 66, 62, 74, 62, 62, 64, 70]
  assert.ok(part(w, 398, 12) < 0.2)
  const g = ecartQuiDepasse(w, 398, 12, 16)
  assert.ok(part(w, 398, g) >= 0.45 && part(w, 398, g) <= 0.8, `écart ${g}`)
  // toutes les largeurs d'iPhone, de 6 à 12 personnes : jamais une tête posée juste au bord
  for (const ecran of [304, 359, 374, 377, 386, 398, 414]) for (const ecart of [4, 8, 12, 16]) for (let n = 6; n <= 12; n++) {
    const l = Array.from({ length: n }, (_, i) => 62 + ((i * 7) % 5) * 6)
    const e = ecartQuiDepasse(l, ecran, ecart, 16)
    assert.ok(e >= 2 && e <= ecart + 14)
    const tient = l.reduce((t, x) => t + x, 0) + e * (n - 1) <= ecran - 16 + 0.5
    const p = part(l, ecran, e)
    assert.ok(tient || (p >= 0.4 && p <= 0.85), `${n} personnes, ${ecran} px, écart ${ecart} → ${e} : ${p.toFixed(2)}`)
  }
})

test('les rangées de personnes passent toutes par la même rangée', () => {
  const lire = (f) => readFileSync(new URL(`../src/components/${f}.tsx`, import.meta.url), 'utf8')
  for (const [f, nom] of [['Envies', 'Choisir la liste d’un proche'], ['cours', 'De qui voir l’emploi du temps'], ['ouEst', 'Aller vers'], ['choixQui', 'Pour qui'], ['choixAcces', 'Avec qui'], ['recettes', 'Qui mange'], ['sheets', 'Personne concernée']])
    assert.match(lire(f), new RegExp(`<Rangee [^>]*(?:>[^<]*)?[^<]*aria-label="${nom}"`), f)
  // celles où l'on vient voir ou cocher plusieurs personnes : tout le monde à l'écran
  assert.match(lire('sheets'), /<ToutesLesTetes n=\{state\.members\.length \+ 1\}[^\n]*Les personnes concernées/)
  assert.match(lire('defis'), /<ToutesLesTetes n=\{places\.length\}/)
})

test('à dix joueurs, une carte de jeu n’est plus coupée sous la bulle', () => {
  const s = readFileSync(new URL('../src/components/jeuxDirect.tsx', import.meta.url), 'utf8')
  assert.match(s, /nombreux \? 'grow' : 'max-h-\[720px\] min-h-fit grow'/)
  assert.match(s, /nombreux\s*\? <JouerRolesNombreux/)
})
