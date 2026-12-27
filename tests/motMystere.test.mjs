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
  assert.ok(s.indexOf('setRevelation(rang)') < s.indexOf('setJoie(rang)'))
  // le mot trouvé se fête dans la page, jamais sur un écran qui la recouvre (Elisa, 23 déc.)
  assert.ok(s.indexOf('setJoie(rang)') < s.indexOf('bravo(lignes.current?.children[rang])'))
  assert.doesNotMatch(s, /VictoirePanda/)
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

test('mot mystère, sur l’accueil : qui a commencé, à qui le tour, et le nombre d’essais (Elisa, 23 déc.)', async () => {
  const { loadTs } = await import('./loadTs.mjs')
  const { motCarteTexte, motEssaisTexte, motJoueursVus } = await loadTs('src/lib/parties.ts')
  const t = (x) => motCarteTexte({ n: 1, seul: false, premier: 'Jules', tour: 'moi', ...x }).replace(/\u00A0/g, ' ')
  assert.equal(t({ n: 0 }), 'Qui va commencer ?')
  assert.equal(t({}), 'Jules a commencé, à ton tour !')
  assert.equal(t({ n: 2, tour: 'autres' }), 'Tu as joué, au tour des autres', 'une seule personne lit la carte : « les autres », ce n’est pas elle (Elisa, 25 déc.)')
  assert.equal(t({ premier: 'moi', tour: 'autres', tourDe: 'de Jules' }), 'Tu as commencé, au tour de Jules')
  assert.equal(t({ premier: 'moi', tour: 'autres' }), 'Tu as commencé, au tour des autres')
  assert.equal(t({ premier: 'moi', jeViensDeJouer: true }), 'Tu as commencé, à toi de rejouer !')
  assert.equal(t({ n: 2, tour: 'autres', tourDe: 'de Jules', sonTour: true }), 'Jules a commencé, c’est son tour')
  assert.equal(t({ n: 0, seul: true }), 'À toi de deviner')
  assert.deepEqual([0, 1, 2, 5].map((n) => motEssaisTexte(n)), ['6 essais', '1 essai sur 6', '2 essais sur 6', 'Dernier essai'])
  assert.equal(motEssaisTexte(5, true), '5 essais sur 6', 'trouvé au cinquième : ce n’est plus le dernier essai')
  assert.equal(motEssaisTexte(6, true), '6 essais sur 6')
  assert.deepEqual(motJoueursVus([]), [])
  assert.deepEqual(motJoueursVus(['a', 'a']), ['a'])
  assert.deepEqual(motJoueursVus(['a', 'b', 'c', 'a']), ['a', 'c'], 'celui qui a commencé, puis la dernière autre personne')
})
test('mot mystère : les règles disent les mots d’Elisa', () => {
  for (const x of ['Un mot par jour, à', 'Moins vous utilisez d’essais, plus vous gagnez d’étoiles pour votre maison.', 'La lettre est à la bonne place.', 'La lettre est dans le mot, mais ailleurs.', 'La lettre ne fait pas partie du mot.']) assert.ok(s.includes(x), x)
})
test('mot mystère : la légende est au milieu, entre la grille et le clavier (Elisa, 23 déc.)', () => {
  const zone = s.indexOf('<div ref={zone}'), grille = s.indexOf('data-sans-place=""'), legende = s.indexOf('minHeight: LEGENDE_MIN }}'), clavier = s.indexOf('CLAVIERS[langue].map')
  assert.ok(zone > 0 && zone < grille && grille < legende && legende < clavier)
  assert.match(s, /grid w-full place-items-center/)
  assert.match(s, /z\.clientHeight - LEGENDE_MIN/, 'la grille lui garde sa place')
})
test('mot mystère : à dix, qui a trouvé et qui vient de jouer restent devant, les autres se regroupent (Elisa, 23 déc.)', async () => {
  const { loadTs } = await import('./loadTs.mjs')
  const { motEquipe } = await loadTs('src/lib/parties.ts')
  const dix = ['moi', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j']
  assert.deepEqual(motEquipe(dix.slice(0, 5), [], undefined, 5), { devant: ['moi', 'b', 'c', 'd', 'e'], autres: [] }, 'à cinq, tout le monde, dans l’ordre de la maison')
  assert.deepEqual(motEquipe(dix, ['h', 'd', 'j', 'h'], 'h', 5), { devant: ['moi', 'h', 'j', 'd'], autres: ['b', 'c', 'e', 'f', 'g', 'i'] })
  assert.deepEqual(motEquipe(dix, ['h', 'd', 'j'], undefined, 5).devant, ['moi', 'j', 'd', 'h'], 'le dernier qui a joué juste après moi')
  assert.deepEqual(motEquipe(dix, ['moi'], 'moi', 5).devant, ['moi', 'b', 'c', 'd'])
  assert.equal(motEquipe(dix, ['parti'], undefined, 5).devant.includes('parti'), false, 'quelqu’un qui a quitté la maison')
  const tous = motEquipe(dix, ['h', 'd', 'j', 'c', 'b', 'e'], undefined, 5)
  assert.equal(new Set([...tous.devant, ...tous.autres]).size, 10, 'personne ne manque')
})

test('mot mystère, dans la langue de la maison (Elisa, 27 déc.) : 220 mots par langue, qu’on peut tous taper', async () => {
  const { loadTs } = await import('./loadTs.mjs')
  const { CLAVIERS, MOTS_DEMO, langueDuMot } = await loadTs('src/lib/parties.ts')
  const sql = readFileSync('supabase/migrations/20261227110000_mot_langues.sql', 'utf8')
  const listes = Object.fromEntries([...sql.matchAll(/\('(\w\w)', '([A-Z ]+)'\)/g)].map((m) => [m[1], m[2].split(' ')]))
  assert.deepEqual(Object.keys(listes).sort(), ['de', 'en', 'es', 'it', 'pt'])
  for (const [l, mots] of Object.entries(listes)) {
    assert.equal(mots.length, 220, l)
    assert.equal(new Set(mots).size, 220, l)
    for (const m of [...mots, ...MOTS_DEMO[l]]) assert.match(m, /^[A-Z]{5}$/, `${l} ${m}`)
  }
  for (const [l, r] of Object.entries(CLAVIERS)) {
    assert.equal(new Set(r.join('')).size, 26, l)
    assert.equal(MOTS_DEMO[l].length, 20, l)
  }
  // la grille commencée garde sa langue ; vide, c'est celle de la maison ; une maison d'avant : le français
  assert.equal(langueDuMot({ mots: ['PLAYA'], langue: 'es' }, { langue: 'it' }), 'es')
  assert.equal(langueDuMot({ mots: [], langue: 'fr' }, { langue: 'it' }), 'it')
  assert.equal(langueDuMot(null, null), 'fr')
  // la langue suit les réglages : rien à choisir dans le jeu (Elisa, 27 déc. : « pas besoin de plus sur la page »), et changer
  // de langue se redit à la base, même en revenant à la première
  assert.doesNotMatch(s, /Langue du mot|motChoisirLangue/)
  assert.match(readFileSync('src/lib/supabaseBackend.ts', 'utf8'), /motDit\.get\(fid\) === l/)
  // le mot trouvé ne se traduit pas (« Savon » n'est pas « Soap »)
  assert.match(s, /translate="no">\{grille\.solution\}/)
  assert.match(readFileSync('src/components/defis.tsx', 'utf8'), /coche=\{trouve\} telQuel/)
})
