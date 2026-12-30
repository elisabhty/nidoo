import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

const { presenceSalon, gagnantPartie } = await loadTs('src/lib/sortieJeu.ts')
const { mettreEnPause, pauseDuel, noterJeu, garderDuel, duelGarde, jeuARouvrir } = await loadTs('src/lib/repriseJeu.ts')

test('une pause volontaire reste disponible par jeu et par joueur, sans rouvrir le jeu au lancement', (t) => {
  const memoire = new Map()
  const avant = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  t.after(() => { if (avant) Object.defineProperty(globalThis, 'localStorage', avant); else delete globalThis.localStorage })
  const coffre = { getItem: k => memoire.get(k) ?? null, setItem: (k,v) => memoire.set(k,v), removeItem: k => memoire.delete(k) }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: coffre })
  const moi = { family: { id: 'm' }, me: { id: 'a' } }
  for (const jeu of ['morpion', 'puissance4', 'bataille']) {
    noterJeu({ maison: 'm', moi: 'a', jeu: 'duel:' + jeu })
    garderDuel(jeu, { trait: 2 })
    assert.equal(mettreEnPause(moi, jeu, { jeu, trait: 1 }), true)
    noterJeu(null)
    assert.equal(duelGarde(jeu), null)
    assert.equal(jeuARouvrir('m','a'), null)
    assert.equal(pauseDuel({ ...moi, me: { id: 'b' } }, jeu), null)
    assert.equal(pauseDuel({ ...moi, family: { id: 'b' } }, jeu), null)
  }
  for (const jeu of ['morpion', 'puissance4', 'bataille']) {
    assert.deepEqual(pauseDuel(moi, jeu), { jeu, trait: 1 })
    assert.equal(mettreEnPause(moi, jeu, null), true)
    assert.equal(pauseDuel(moi, jeu), null)
  }
  coffre.setItem = () => { throw Error('plein') }
  assert.equal(mettreEnPause(moi, 'morpion', {}), false)
})

test('sortie pendant la connexion et retour immédiat, un seul départ avant la nouvelle entrée', async () => {
  const appels = []
  let ouvrir
  const entree = new Promise(ok => { ouvrir = ok })
  const premier = presenceSalon('moi', () => entree, async id => appels.push('sortie ' + id))
  const a = premier.partir()
  assert.equal(a, premier.partir())
  const deuxieme = presenceSalon('moi', async () => { appels.push('retour'); return { id: 'a' } }, async () => {})
  const voisin = presenceSalon('autre', async () => ({ id: 'b' }), async () => {})
  assert.equal((await voisin.entree).id, 'b')
  assert.deepEqual(appels, [])
  ouvrir({ id: 'a' })
  await deuxieme.entree
  assert.deepEqual(appels, ['sortie a', 'retour'])
})

test('échec réseau au départ, on peut réessayer sans quitter deux fois', async () => {
  let n = 0
  const s = presenceSalon('a', async () => ({ id: 'salon' }), async () => { if (++n === 1) throw Error('réseau') })
  await assert.rejects(s.partir(), /réseau/)
  await s.partir()
  await s.partir()
  assert.equal(n, 2)
})
test('un salon jamais rejoint ne reçoit pas de départ', async () => {
  const s = presenceSalon('absent', async () => { throw Error('absent') }, async () => assert.fail())
  await s.partir()
})
test('la victoire après départ dépend du jeu et du joueur qui est parti', () => {
  const base = { players: ['a','b'], state: { abandon: true, par: 'a' }, winner: null }
  for (const kind of ['tour', 'bataille']) assert.equal(gagnantPartie({ ...base, kind }), 'b')
  for (const kind of ['dessin', 'moitie']) assert.equal(gagnantPartie({ ...base, kind, winner: 'b' }), null)
  assert.equal(gagnantPartie({ ...base, kind: 'tour', state: { perdant: 'b' } }), 'a')
  assert.equal(gagnantPartie({ ...base, kind: 'bataille', state: {}, winner: 'a' }), 'a')
})

test('le mot mystère utilise une confirmation et une croix pastel, sans changer le style BD des autres jeux', async () => {
  const { readFileSync } = await import('node:fs')
  const s = readFileSync(new URL('../src/components/sortieJeu.tsx', import.meta.url), 'utf8')
  const mot = readFileSync(new URL('../src/components/motmystere.tsx', import.meta.url), 'utf8')
  const ui = readFileSync(new URL('../src/components/ui.tsx', import.meta.url), 'utf8')
  assert.match(mot, /<PagePartie pastel/)
  assert.match(s, /pastel = false/)
  assert.match(s, /bg-\[#F9F6FF\]/)
  assert.match(s, /bg-\[#E9E0FA\]/)
  assert.match(s, /'jeu-dialogue-bouton bg-\[#fde047\]'/)
  assert.match(ui, /croixJeu === 'pastel'/)
})
