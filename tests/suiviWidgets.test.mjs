import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'
const { ouverturesWidgets, imagesManquantes, fileWidgets, jourWidget, prochainJour } = await loadTs('src/lib/suiviWidgets.ts')

test('une ouverture iOS annoncée puis relue ne rouvre pas la page, même si le pont répond tard', async () => {
  const vues = []
  let t = 0
  const w = ouverturesWidgets(c => vues.push(c), async () => ({ chemin: 'agenda' }), () => t)
  w.recevoir('agenda')
  t = 1200
  await w.relire(null, 'agenda')
  w.recevoir('courses')
  w.recevoir('courses')
  w.recevoir('agenda')
  t += 900
  w.recevoir('agenda')
  assert.deepEqual(vues, ['agenda', 'courses', 'agenda', 'agenda'])
})

test('au démarrage le widget touché passe avant la page mémorisée, sinon le rechargement la retrouve', async () => {
  const vues = []
  for (const chemin of ['budget/maison/photo', undefined]) {
    const w = ouverturesWidgets(c => vues.push(c), async () => ({ chemin }))
    await w.relire('repas')
    await w.relire('repas')
  }
  assert.deepEqual(vues, ['budget/maison/photo', 'repas'])
})

test('une lecture en retard ne renvoie pas vers le premier widget, un nouveau toucher reste pris en compte', async () => {
  const vues = []
  let finir
  const w = ouverturesWidgets(c => vues.push(c), () => new Promise(ok => { finir = ok }))
  const avant = w.relire('agenda')
  w.recevoir('courses')
  finir({ chemin: 'repas' })
  await avant
  const apres = w.relire(null, 'courses')
  finir({ chemin: 'budget' })
  await apres
  assert.deepEqual(vues, ['courses', 'budget'])
})

test('les anciennes images ne reviennent pas après la purge ou un changement de maison', async () => {
  const ecrire = fileWidgets()
  const gestes = []
  let actif = true, finir
  const une = ecrire(() => actif, () => new Promise(ok => { finir = () => { gestes.push('ancienne'); ok() } }))
  await Promise.resolve()
  const deux = ecrire(() => actif, async () => gestes.push('annulée'))
  actif = false
  const purge = ecrire(() => true, async () => gestes.push('purge'))
  const suivante = ecrire(() => true, async () => gestes.push('nouvelle'))
  assert.deepEqual(gestes, [])
  finir()
  await Promise.all([une, deux, purge, suivante])
  assert.deepEqual(gestes, ['ancienne', 'purge', 'nouvelle'])
})

test('une écriture ratée ne bloque pas la suivante', async () => {
  const ecrire = fileWidgets()
  await assert.rejects(ecrire(() => true, async () => { throw Error('disque') }))
  assert.equal(await ecrire(() => true, async () => 1), 1)
})

test('le portrait et le coucou ont chacun besoin des deux fichiers, sans tout redessiner quand la liste est indisponible', () => {
  const fichiers = new Set(['a', 'pied-a', 'coucou-a', 'main-a'])
  for (const coucou of [true, false]) {
    assert.equal(imagesManquantes(fichiers, 'a', coucou), false)
    assert.equal(imagesManquantes(null, 'a', coucou), false)
    for (const f of fichiers) {
      const trou = new Set(fichiers)
      trou.delete(f)
      assert.equal(imagesManquantes(trou, 'a', coucou), coucou === ['coucou-a', 'main-a'].includes(f))
    }
  }
})

test('à minuit local, au changement de mois ou de fuseau, le widget relit le bon jour', () => {
  const a = new Date(2026, 11, 31, 23, 59, 59)
  const b = new Date(2027, 0, 1)
  assert.equal(prochainJour(a), 4000)
  assert.notEqual(jourWidget(a, 'Europe/Paris'), jourWidget(b, 'Europe/Paris'))
  assert.notEqual(jourWidget(b, 'Europe/Paris'), jourWidget(b, 'Asia/Tokyo'))
  assert.equal(jourWidget(b, 'Europe/Paris'), jourWidget(new Date(2027, 0, 1, 21), 'Europe/Paris'))
})

const { cibleBudgetWidget } = await loadTs('src/lib/suiviWidgets.ts')
test('un widget ne redirige jamais une dépense privée vers le budget de la maison', () => {
  for (const noter of ['photo', 'saisir']) {
    const demande = { budget: 'vacances', noter }
    assert.equal(cibleBudgetWidget(demande, null, null, false), 'attente')
    for (const etat of [{}, { autres: [] }, { autres: [{ id: 'vacances', range: '2026-12-27' }] }]) {
      assert.equal(cibleBudgetWidget(demande, etat, null, false), 'relire')
      assert.equal(cibleBudgetWidget(demande, etat, null, true), 'indisponible')
    }
    assert.equal(cibleBudgetWidget({ noter }, {}, null, true), 'indisponible')
  }
})
test('on ouvre le bon budget avant de lancer le scanner ou la saisie', () => {
  const etat = { autres: [{ id: 'vacances' }, { id: 'noel', range: '2026-12-25' }] }
  for (const [budget, depart] of [[null, 'vacances'], ['vacances', null]]) {
    const d = { budget, noter: 'photo' }
    assert.equal(cibleBudgetWidget(d, etat, depart, false), 'changer')
    assert.equal(cibleBudgetWidget(d, etat, budget, true), 'pret')
  }
  assert.equal(cibleBudgetWidget({ budget: 'noel' }, etat, 'noel', false), 'pret')
  assert.equal(cibleBudgetWidget({}, etat, 'vacances', false), 'pret')
})
