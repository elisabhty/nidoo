import assert from 'node:assert/strict'
import test from 'node:test'
import { loadTs } from './loadTs.mjs'

// Une feuille s'ouvre sur tout l'écran, jamais dans la liste d'où elle vient (Elisa, 15 déc. : « Modifier le cadeau »,
// « Quelle liste ? » et « Comment ça marche ? » coupées au milieu de la Wishlist)
const { cadreHorsDefilement } = await loadTs('src/lib/cadreFeuille.ts')
const bloc = (nom, style = {}, ...classes) => ({ nom, style: { position: 'static', overflowY: 'visible', ...style }, classList: { contains: (c) => classes.includes(c) }, parentElement: null })
/** Où se pose une feuille ouverte au fond de ces blocs (du plus grand au plus petit) ; null : là où elle est. */
function poser(...blocs) {
  const tout = [bloc('body'), ...blocs, bloc('ancre')]
  tout.forEach((b, i) => (b.parentElement = tout[i - 1] ?? null))
  return cadreHorsDefilement(tout.at(-1), (b) => b.style, tout[0])?.nom ?? null
}
const ecran = () => bloc('ecran', { position: 'absolute' })
const zone = (s = {}) => bloc('zone', { overflowY: 'auto', ...s })
const R = { position: 'relative' }

test('une liste en « relative » ne retient pas la feuille', () => {
  assert.equal(poser(ecran(), zone(), bloc('liste', R)), 'ecran')
  assert.equal(poser(ecran(), zone(R), bloc('liste', R), bloc('rangee')), 'ecran')
})

test('une liste en train de bouger non plus', () => {
  for (const s of [{ transform: 'matrix(1, 0, 0, 1, 12, 0)' }, { translate: '12px' }, { willChange: 'transform' }, { filter: 'blur(2px)' }, { contain: 'paint' }]) assert.equal(poser(ecran(), zone(), bloc('liste', s)), 'ecran')
  assert.equal(poser(ecran(), zone(), bloc('liste', { transform: 'none', filter: 'none', willChange: 'auto', contain: 'none' })), null)
})

test('la feuille sort de la zone qui défile, même verrouillée', () => {
  assert.equal(poser(ecran(), zone(R)), 'ecran')
  assert.equal(poser(ecran(), bloc('zone', R, 'nidoo-scroll-verrouille')), 'ecran')
  assert.equal(poser(ecran(), zone(R), bloc('entre', R), bloc('rangee', { overflowY: 'auto' }), bloc('carte', R)), 'ecran')
  assert.equal(poser(bloc('cadre', R), zone(), bloc('liste', R)), 'cadre')
})

test('une page ouverte par-dessus l’écran garde ses feuilles', () => {
  assert.equal(poser(ecran(), zone(R), bloc('page', { position: 'fixed' })), null)
  assert.equal(poser(ecran(), zone(R), bloc('page', { position: 'absolute' }), bloc('entete', R)), null)
  assert.equal(poser(ecran()), null)
})

test('une feuille ouverte en même temps que celle du dessous attend qu’elle soit posée (Elisa, 27 déc. : « Les allergies de… » dans « En cas d’urgence »)', async () => {
  const { readFileSync } = await import('node:fs')
  const lire = (f) => readFileSync(new URL(`../src/components/${f}`, import.meta.url), 'utf8')
  const feuille = lire('ui.tsx').match(/export function Sheet\(props[\s\S]*?\n}\n/)[0]
  assert.match(feuille, /useState\(\(\) => !cadreParent \|\| !!cadreParent\(\)\)/)
  assert.match(feuille, /if \(hors === undefined \|\| !prete\) return/)
  // depuis les repas : une seule feuille, qui enregistre elle-même
  const depuisLesRepas = lire('allergies.tsx').match(/export function AllergiesParPersonne[\s\S]*?\n}\n/)[0]
  assert.match(depuisLesRepas, /<AllergiesDeSheet /)
  assert.doesNotMatch(depuisLesRepas, /UrgenceSheet/)
})
