import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'
// « Annuler » et son anneau, partout (Elisa, 17 déc.) : retiré à l'écran tout de suite, pour de bon une fois l'anneau vide
const { retirerPlusTard, reprendre, retraits, toutConclure, REPENTIR } = await loadTs('src/lib/repentirs.ts', { sansReact: true })
const rien = () => new Promise((ok) => setImmediate(ok))
// elle n'est oubliée qu'un instant après : la liste s'est redessinée sans elle, sinon elle réapparaissait une image
const oubliee = async (t) => {
  await rien()
  t.mock.timers.tick(200)
  await rien()
}

test('sans « Annuler » : retiré une seule fois, quand l’anneau est vide', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const fait = []
  retirerPlusTard({ cle: 'a', faire: () => fait.push('a') })
  assert.equal(retraits().get('a').phase, 'attend')
  t.mock.timers.tick(REPENTIR - 1)
  assert.deepEqual(fait, [])
  t.mock.timers.tick(1)
  assert.deepEqual(fait, ['a'])
  await rien()
  assert.equal(retraits().get('a').phase, 'part', 'encore repliée tant que la liste ne s’est pas redessinée')
  await oubliee(t)
  assert.equal(retraits().has('a'), false)
  assert.equal(reprendre('a'), false, 'trop tard')
})

test('« Annuler » : rien n’est retiré, ce qui avait bougé revient', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const vu = []
  retirerPlusTard({ cle: 'b', faire: () => vu.push('retiré'), annule: () => vu.push('remis') })
  assert.equal(reprendre('b'), true)
  t.mock.timers.tick(REPENTIR * 2)
  await rien()
  assert.deepEqual(vu, ['remis'])
  assert.equal(retraits().size, 0)
})

test('pendant l’enregistrement, la ligne se replie et ne s’annule plus', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let finir
  retirerPlusTard({ cle: 'c', faire: () => new Promise((ok) => (finir = ok)) })
  t.mock.timers.tick(REPENTIR)
  assert.equal(retraits().get('c').phase, 'part')
  assert.equal(reprendre('c'), false)
  finir()
  await oubliee(t)
  assert.equal(retraits().has('c'), false)
})

test('deux lots de suite : le premier part, le second a son anneau à lui', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const fait = []
  retirerPlusTard({ cle: 'lot', faire: async () => fait.push(1) })
  const premier = retraits().get('lot').n
  retirerPlusTard({ cle: 'lot', faire: async () => fait.push(2) })
  await rien()
  assert.deepEqual(fait, [1])
  assert.equal(retraits().get('lot').phase, 'attend', 'la fin du premier n’efface pas le second')
  assert.notEqual(retraits().get('lot').n, premier)
  t.mock.timers.tick(REPENTIR)
  await rien()
  assert.deepEqual(fait, [1, 2])
  await oubliee(t)
})

test('on quitte l’appli : tout ce qui attendait est retiré, une erreur n’arrête pas le reste', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const fait = []
  retirerPlusTard({ cle: 'x', faire: async () => { throw new Error('réseau') } })
  retirerPlusTard({ cle: 'y', faire: () => fait.push('y') })
  toutConclure()
  await rien()
  assert.deepEqual(fait, ['y'])
  await oubliee(t)
  assert.equal(retraits().size, 0)
  t.mock.timers.tick(REPENTIR)
  assert.deepEqual(fait, ['y'])
})
