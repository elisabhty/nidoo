import { test, mock } from 'node:test'
import { readFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const { textePreparatifs, progressionParEvenement } = await loadTs('src/lib/lienTaches.ts', { sansReact: true })
const { motDuRepas } = await loadTs('src/lib/joursAccueil.ts')
const { homeStories } = await loadTs('src/lib/homeStories.ts')

test('« 1 préparatif restant » au lieu de « 0/1 préparatif » (Elisa, 25 déc.)', () => {
  assert.equal(textePreparatifs({ faites: 0, total: 1 }), '1 préparatif restant')
  assert.equal(textePreparatifs({ faites: 1, total: 3 }), '2 préparatifs restants')
  assert.equal(textePreparatifs({ faites: 1, total: 1 }), 'Tout est prêt')
  const t = (id, done, event_id = 'e') => ({ id, kind: 'tache', title: id, done, event_id, created_at: '2026-12-25T10:00:00Z' })
  const p = progressionParEvenement([t('a', true), t('b', false), t('c', false), t('d', false, null)])
  assert.equal(textePreparatifs(p.get('e')), '2 préparatifs restants')
})

test('un repas dont le nom ne le dit pas est annoncé à côté de son heure', () => {
  const e = (title, kind = 'repas', plus = {}) => ({ title, kind, all_day: false, starts_at: '2026-12-26T19:00:00Z', ...plus })
  const a = (h, m = 0) => new Date(2026, 11, 26, h, m)
  assert.equal(motDuRepas(e('Suis-je'), a(20)), 'Dîner')
  assert.equal(motDuRepas(e('Chez Sushi Shop'), a(12, 30)), 'Déjeuner')
  assert.equal(motDuRepas(e('Chez Mamie'), a(16)), 'Repas')
  assert.equal(motDuRepas(e('Chez Mamie', 'repas', { all_day: true }), a(0)), 'Repas')
  // il le dit déjà : on ne se répète pas ; et les autres catégories ont leur image
  for (const nom of ['Dîner chez Papa', 'Déjeuner de Noël', 'Raclette', 'Resto avec Léa', 'Goûter d’anniversaire', 'Brunch', 'Soirée crêpes']) assert.equal(motDuRepas(e(nom), a(20)), '', nom)
  assert.equal(motDuRepas(e('Marché de Noël de la Villette', 'sortie'), a(20)), '')
})

test('un lieu qui porte le nom de l’événement : sa ville, pas deux fois le même nom', () => {
  const now = new Date(2026, 11, 25, 20), at = new Date(2026, 11, 26, 20)
  const dit = (title, lieu) => homeStories({ members: [{ id: 'moi', display_name: 'Elisa' }], moments: [] }, 'moi', { e: { id: 'e', title, kind: 'repas', starts_at: at.toISOString(), all_day: false, yearly: false, lieu }, at }, now)[0]
  assert.equal(dit('Suis-je', 'Suis-je\nIki, Japon').detail, 'Iki, Japon')
  assert.equal(dit('Marché de Noël de la Villette', 'Marché de Noël de la Villette\n211 avenue Jean Jaurès, 75019 Paris').detail, 'Paris')
  assert.equal(dit('Dîner', 'Chez Papa').detail, 'Chez Papa')
  assert.equal(dit('Chez Papa', 'Chez Papa').precis, false)
})

test('la synchro : une lecture rapide ne montre rien, une longue se montre, une ratée se dit et se retente', async () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    const { suivreSynchro, lireSynchro, LENTE, TROP_LONGUE, ESSAIS } = await loadTs('src/lib/synchro.ts', { sansReact: true })
    const tour = async () => { for (let i = 0; i < 8; i++) await Promise.resolve() }
    // au départ, on ne sait encore rien : l'agenda ne doit pas dire « Rien de prévu »
    assert.deepEqual(lireSynchro(), { fraiche: false, lente: false, echec: false })
    let finir, rater
    const lecture = () => new Promise((o, n) => { finir = o; rater = n })
    let p = suivreSynchro(lecture, () => true)
    mock.timers.tick(LENTE - 1); assert.equal(lireSynchro().lente, false)
    mock.timers.tick(1); assert.equal(lireSynchro().lente, true)
    // le réseau ne répond plus : on arrête de faire patienter
    mock.timers.tick(TROP_LONGUE - LENTE); assert.deepEqual(lireSynchro(), { fraiche: false, lente: false, echec: true })
    finir(); await p
    assert.deepEqual(lireSynchro(), { fraiche: true, lente: false, echec: false })
    // ratée : elle se retente trois fois, puis attend qu'on touche « Réessayer » ou que le réseau revienne
    let n = 0
    const casse = async () => { n++; throw new Error('réseau') }
    await assert.rejects(suivreSynchro(casse, () => true)); assert.equal(lireSynchro().echec, true)
    for (const t of ESSAIS) { mock.timers.tick(t); await tour() }
    mock.timers.tick(600_000); await tour()
    assert.equal(n, 1 + ESSAIS.length)
    assert.equal(lireSynchro().fraiche, true, 'ce qu’on voyait reste affiché')
    // sans rien à montrer, l'écran d'erreur a son propre bouton : pas d'essai caché
    n = 0; await assert.rejects(suivreSynchro(casse, () => false)); mock.timers.tick(600_000); await tour(); assert.equal(n, 1)
    void rater
  } finally {
    mock.timers.reset()
  }
})


test('la carte d’accueil distingue le passé du futur, même sans album ou préparatif', async () => {
  const source = await readFile(new URL('../src/components/agendaAccueil.tsx', import.meta.url), 'utf8')
  assert.match(source, /toutPasse \? 'Aujourd’hui' : 'À venir'/)
  assert.match(source, /d\.lignes\.filter\(\(y\) => !y\.part\)/)
  assert.match(source, /y\.passe \? <BadgePasse \/> : p && <ResteAPreparer/)
  assert.match(source, /passe=\{journeePassee\(d\)\}/)
  assert.match(source, />Passé<\/span>/)
  assert.match(source, /Voir tout/)
})
