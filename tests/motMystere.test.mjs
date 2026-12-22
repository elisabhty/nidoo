import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'

const s = readFileSync('src/components/motmystere.tsx', 'utf8')

test('mot mystère : les lettres restent en place jusqu’à leur révélation (Elisa, 22 déc.)', () => {
  // la grille rendue par l'essai s'affiche avant d'effacer la saisie, et la même case se retourne (une clé stable)
  const v = s.indexOf('const valide')
  assert.ok(v > 0 && s.indexOf('setApres(await api.motProposer', v) < s.indexOf("setSaisie('')", v))
  assert.ok(!/key=\{enCours \?/.test(s))
})
test('mot mystère : le mien ou celui d’un proche, tout attend que les lettres se soient retournées', () => {
  assert.match(s, /const enRevelation = revelation !== null \|\| n > vus\.current/)
  assert.ok(s.indexOf('setRevelation(rang)') < s.indexOf('setFete(true)'))
  assert.match(s, /lacher\.current = retenirEnvols\(\)/)
})

test('mot mystère, tous ensemble : de 6 étoiles au premier essai à 1 au dernier', async () => {
  const { loadTs } = await import('./loadTs.mjs')
  const { etoilesDuMot } = await loadTs('src/lib/parties.ts')
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(etoilesDuMot), [6, 5, 4, 3, 2, 1])
  const sql = readFileSync('supabase/migrations/20261222233000_mot_ensemble.sql', 'utf8')
  assert.match(sql, /private\.award\(p_family, me, 'mot', 7 - n\)/) // n : le nombre d'essais, celui-ci compris
})

test('mot mystère, tous ensemble : chacun son tour, et un absent ne bloque jamais la partie', async () => {
  const { loadTs } = await import('./loadTs.mjs')
  const { tourDuMot, grilleDuJour, motFini } = await loadTs('src/lib/parties.ts')
  const t = Date.parse('2026-12-23T10:00:00Z')
  const g = (x) => ({ day: '2026-12-23', mots: ['PLAGE'], motifs: ['00000'], auteurs: ['moi'], trouve: false, etoiles: 0, solution: null, reprise: '2026-12-23T11:00:00Z', ...x })
  assert.equal(tourDuMot(null, 'moi', 3, t), 'moi', 'la grille vide : tout le monde peut commencer')
  assert.equal(tourDuMot(g(), 'moi', 2, t), 'autres')
  assert.equal(tourDuMot(g(), 'lui', 2, t), 'moi')
  assert.equal(tourDuMot(g(), 'moi', 2, t + 3600001), 'moi', 'personne n’a joué pendant une heure')
  assert.equal(tourDuMot(g(), 'moi', 1, t), 'moi', 'seul dans la maison')
  assert.equal(tourDuMot(g({ trouve: true }), 'lui', 2, t), 'fini')
  assert.equal(motFini(g({ mots: Array(6).fill('PLAGE') })), true)
  assert.equal(grilleDuJour(g(), '2026-12-24'), null, 'la grille d’hier ne compte plus')
})

test('mot mystère : ce que dit un essai refusé', async () => {
  const { loadTs } = await import('./loadTs.mjs')
  const { errorText } = await loadTs('src/lib/util.ts')
  assert.match(errorText(new Error('MOT_PAS_TON_TOUR')), /Laisse la main/)
  assert.match(errorText(new Error('MOT_GRILLE_CHANGEE')), /vient de jouer/)
})

test('mot mystère : le bravo suit le nombre d’essais, et le prochain mot arrive à minuit, heure de Paris', async () => {
  const { loadTs } = await import('./loadTs.mjs')
  const { motBravo, motPresque, msAvantMot, texteAvantMot } = await loadTs('src/lib/parties.ts')
  assert.equal(motBravo(1), 'Du premier coup, incroyable !')
  assert.equal(motBravo(6), 'Vous avez trouvé le mot au dernier essai !')
  assert.equal(motBravo(6, true), 'Tu as trouvé le mot au dernier essai !')
  assert.match(motPresque(['01000', '22220']), /une lettre/)
  assert.doesNotMatch(motPresque(['01000', '22200']), /une lettre/)
  assert.equal(msAvantMot(new Date('2026-12-22T22:18:00Z')), 42 * 60000) // 23 h 18 à Paris
  assert.equal(texteAvantMot(42 * 60000), 'dans 42 min')
  assert.equal(texteAvantMot(185 * 60000), 'dans 3 h 05')
  assert.equal(texteAvantMot(120 * 60000), 'dans 2 h')
  assert.equal(texteAvantMot(20000), 'dans une minute')
})
