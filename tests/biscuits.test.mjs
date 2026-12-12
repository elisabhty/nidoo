import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const {
  BILLETS, carnetBiscuits, cleBiscuit, cleCarnet, decompteBiscuit, dernierBiscuit,
  messageBiscuit, msAvantMinuit, ouvrirBiscuit, preparerBoite, serieBiscuits, texteFilBiscuit,
} = await loadTs('src/lib/biscuits.ts')

function stockage(t) {
  const origine = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const donnees = new Map()
  const local = {
    getItem: cle => donnees.get(cle) ?? null,
    setItem: (cle, valeur) => donnees.set(cle, valeur),
  }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: local })
  t.after(() => {
    if (origine) Object.defineProperty(globalThis, 'localStorage', origine)
    else delete globalThis.localStorage
  })
  return local
}

test('les six biscuits ont chacun un billet distinct, différent du dernier lu', () => {
  assert.equal(BILLETS.length, 24)
  assert.equal(new Set(BILLETS.map(b => b.texte)).size, 24)
  for (const [dernier, billet] of BILLETS.entries()) {
    assert.equal(new Set(billet.numeros).size, 3)
    const boite = preparerBoite(dernier)
    assert.equal(boite.length, 6)
    assert.equal(new Set(boite).size, 6)
    assert.ok(boite.every(i => i !== dernier && BILLETS[i]))
  }
})

test('le premier billet du jour est conservé par membre et un autre peut être ouvert le lendemain', t => {
  const local = stockage(t)
  const jour = '2026-12-31'
  const premier = ouvrirBiscuit('lou', 5, 23, jour)
  assert.deepEqual(premier, { date: jour, biscuitIndex: 5, fortuneIndex: 23 })
  assert.deepEqual(JSON.parse(local.getItem('nidoo_fortune_cookie_lou')), premier)
  assert.deepEqual(ouvrirBiscuit('lou', 0, 0, jour), premier)
  assert.equal(dernierBiscuit('lea'), null)
  assert.equal(ouvrirBiscuit('lea', 3, 10, jour).fortuneIndex, 10)
  assert.deepEqual(dernierBiscuit('lou'), premier)
  assert.equal(ouvrirBiscuit('lou', 0, 0, '2027-01-01').fortuneIndex, 0)
  assert.equal(dernierBiscuit('lou').date, '2027-01-01')
})

test('une sauvegarde corrompue ne bloque pas la boîte', t => {
  const local = stockage(t)
  const valide = { date: '2026-12-12', biscuitIndex: 0, fortuneIndex: 2 }
  for (const entree of [
    '{', 'null', '{}', ...[{ date: null }, { date: 'hier' }, { biscuitIndex: 6 }, { biscuitIndex: -1 },
      { biscuitIndex: '1' }, { fortuneIndex: -1 }, { fortuneIndex: 24 }, { fortuneIndex: 0.1 }]
      .map(champs => JSON.stringify({ ...valide, ...champs })),
  ]) {
    local.setItem(cleBiscuit('lou'), entree)
    assert.equal(dernierBiscuit('lou'), null)
  }
  assert.deepEqual(ouvrirBiscuit('lou', 0, 2, valide.date), valide)
})

test('la boîte fonctionne en mémoire si le navigateur bloque le stockage', t => {
  const local = stockage(t)
  local.getItem = local.setItem = () => { throw new Error('Accès refusé') }
  const billet = ouvrirBiscuit('prive', 1, 14)
  assert.deepEqual(dernierBiscuit('prive'), billet)
  assert.deepEqual(ouvrirBiscuit('prive', 3, 2), billet)
})

test('le décompte va au prochain minuit local, même aux changements d’heure', t => {
  const tz = process.env.TZ
  t.after(() => {
    if (tz === undefined) delete process.env.TZ
    else process.env.TZ = tz
  })
  process.env.TZ = 'Europe/Paris'
  assert.equal(decompteBiscuit(new Date(2026, 11, 31, 23, 59, 59, 999)), '00 h 00 min 01 s')
  assert.equal(decompteBiscuit(new Date(2027, 0, 1)), '24 h 00 min 00 s')
  assert.equal(msAvantMinuit(new Date(2026, 2, 29)), 23 * 3600000)
  assert.equal(msAvantMinuit(new Date(2026, 9, 25)), 25 * 3600000)
})

test('le partage reprend le billet, les numéros et le prénom s’il est renseigné', () => {
  assert.equal(messageBiscuit(BILLETS[0], 'Lou'),
    '🥠 Biscuit du jour NIDOO (Lou) · Douceur\n« Une petite attention aujourd’hui va illuminer toute la soirée à la maison. »\nNuméros porte-bonheur · 7 · 14 · 28')
  assert.ok(!messageBiscuit(BILLETS[0]).includes('('))
})

test('le carnet garde chaque message découvert une seule fois, et les jours ouverts', t => {
  const local = stockage(t)
  ouvrirBiscuit('noa', 1, 4, '2026-12-10')
  ouvrirBiscuit('noa', 2, 9, '2026-12-11')
  ouvrirBiscuit('noa', 0, 4, '2026-12-12')
  ouvrirBiscuit('noa', 5, 7, '2026-12-12')
  assert.deepEqual(carnetBiscuits('noa'), { vus: [4, 9], jours: ['2026-12-10', '2026-12-11', '2026-12-12'] })
  local.setItem(cleCarnet('noa'), '{"vus":[3,"x",99],"jours":["hier","2026-12-01"]}')
  assert.deepEqual(carnetBiscuits('noa'), { vus: [3, 4], jours: ['2026-12-01', '2026-12-12'] })
})

test('un biscuit ouvert avant le carnet compte dans le carnet', t => {
  const local = stockage(t)
  local.setItem(cleBiscuit('ana'), JSON.stringify({ date: '2026-12-05', biscuitIndex: 2, fortuneIndex: 11 }))
  assert.deepEqual(carnetBiscuits('ana'), { vus: [11], jours: ['2026-12-05'] })
})

test('la série compte les jours d’affilée, et tient jusqu’au soir du lendemain', () => {
  const jours = ['2026-12-28', '2026-12-30', '2026-12-31', '2027-01-01']
  assert.equal(serieBiscuits(jours, '2027-01-01'), 3)
  assert.equal(serieBiscuits(jours, '2027-01-02'), 3)
  assert.equal(serieBiscuits(jours, '2027-01-03'), 0)
  assert.equal(serieBiscuits([], '2027-01-03'), 0)
  assert.equal(serieBiscuits(['2026-02-28', '2026-03-01'], '2026-03-01'), 2)
})

test('le fil reçoit le billet sans les numéros', () => {
  const texte = texteFilBiscuit(BILLETS[2])
  assert.ok(texte.startsWith('🥠 Mon biscuit porte-bonheur · Joie\n« Un fou rire'))
  assert.ok(!texte.includes('33'))
})
