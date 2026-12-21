import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

const { AMBIANCES_DIRECT, LONGUEURS, demarrer, manches, pourcentages, suivanteDansPartie, prochaine, texteCarte } = await loadTs('src/lib/soireesDirect.ts')
const { CHOSES } = await loadTs('src/lib/jeuxSoiree.ts')
const { THEMES_QDN, QDN_MANCHES, texteQdn, questionsAuHasard, themeDeQuestion } = await loadTs('src/lib/parties.ts')
const { tirerCartes } = await loadTs('src/lib/tirageJeux.ts')

function distinctes(liste) {
  assert.equal(new Set(liste).size, liste.length, JSON.stringify(liste.slice(0, 4)))
}

function texte(s, max, min = 3) {
  assert.equal(typeof s, 'string')
  assert.equal(s, s.trim().replace(/\s+/gu, ' '))
  assert.ok(s.length >= min && s.length <= max, s)
}

test('Chaque jeu propose au moins trois thèmes de 30 cartes distinctes, dans le format de soiree_contenu_ok', () => {
  const contenu = new Set()
  assert.equal(Object.keys(AMBIANCES_DIRECT).length, 10)
  for (const [jeu, themes] of Object.entries(AMBIANCES_DIRECT)) {
    assert.ok(themes.length >= 3, jeu)
    distinctes(themes.map((t) => t.cle))
    distinctes(themes.map((t) => t.label))
    for (const { cle, label, emoji } of themes) {
      texte(cle, 20)
      assert.ok(label && emoji)
      const cartes = manches(jeu, cle)
      assert.ok(cartes.length >= 30, jeu + ' ' + cle)
      for (const [i, c] of cartes.entries()) {
        assert.equal(c.n, i)
        assert.equal(c.amb, cle)
        if (!['classe', 'dilemme', 'trio'].includes(jeu)) texte(c.q, 160)
        if (jeu === 'classe') texte(c.titre, 60)
        if (['avoues', 'connait', 'probable'].includes(jeu)) assert.match(c.q, / \?$/)
        if (jeu === 'probable') assert.match(c.q, /^\p{Ll}/u)
        const limites = { roles: 50, classe: 100, trio: 60, dilemme: 100 }
        if (jeu in limites) {
          const valeurs = jeu === 'roles' ? c.roles : c.items
          assert.equal(valeurs.length, jeu === 'dilemme' ? 2 : 3)
          distinctes(valeurs)
          for (const v of valeurs) {
            texte(v, limites[jeu], 2)
            if (jeu === 'trio') assert.ok(CHOSES.get(v)?.emoji, v)
          }
        }
        // Un trio ou un classement réordonné reste la même carte.
        const empreinte = (c.q ?? [...c.items].sort().join('|')).toLowerCase().replace(/[^\p{L}\d|]/gu, '')
        assert.ok(!contenu.has(empreinte), c.q ?? c.items.join(', '))
        contenu.add(empreinte)
      }
    }
  }
})

test('Un salon peut parcourir 10, 15, 20 et 30 manches sans doublon et termine au bon tour', () => {
  assert.deepEqual(LONGUEURS, [10, 15, 20, 30])
  for (const [jeu, themes] of Object.entries(AMBIANCES_DIRECT)) {
    for (const { cle } of themes) {
      const liste = manches(jeu, cle)
      for (const total of LONGUEURS) {
        let c = demarrer(jeu, cle, total)
        const ids = [...c.tirage]
        distinctes(ids)
        assert.equal(ids.length, total)
        for (let k = 0; k < total; k++) {
          assert.deepEqual(c, { ...liste[ids[k]], tirage: ids, total, k })
          assert.ok(Buffer.byteLength(JSON.stringify(c)) < 1300) // marge pour la vedette et le format jsonb
          c = suivanteDansPartie(jeu, JSON.parse(JSON.stringify(c)))
        }
        assert.equal(c, null)
      }
    }
  }
})

test('La pioche finit son cycle, même avec des longueurs de parties différentes', () => {
  const suite = [10, 10, 10, 20, 15, 10, 15, 30, 30].map((n) => tirerCartes('variable', 30, n))
  for (const partie of suite) distinctes(partie)
  const cartes = suite.flat()
  for (let i = 0; i < cartes.length; i += 30) distinctes(cartes.slice(i, i + 30))
  for (let i = 1; i < cartes.length; i++) assert.notEqual(cartes[i], cartes[i - 1])
  distinctes(tirerCartes('autre', 30, 40))
})

test('La pioche est une file consommée dans l’ordre, remélangée seulement à épuisement', () => {
  // carte par carte : une permutation complète, puis un nouveau tour sans répétition d'affilée
  const uneParUne = Array.from({ length: 30 }, () => tirerCartes('file', 30, 1)[0])
  distinctes(uneParUne)
  const suite = Array.from({ length: 30 }, () => tirerCartes('file', 30, 1)[0])
  distinctes(suite)
  assert.notEqual(suite[0], uneParUne.at(-1))
  // une partie qui chevauche deux tours : pas de doublon, et la file continue ensuite sans revoir ses cartes
  tirerCartes('chevauche', 30, 25)
  const partie = tirerCartes('chevauche', 30, 10)
  distinctes(partie)
  const apres = tirerCartes('chevauche', 30, 20)
  distinctes([...partie.slice(5), ...apres])
})

test('La pioche honore l’ancien historique (cartes déjà vues) stocké sur l’appareil', () => {
  const stockage = new Map([['nidoo.jeux.v2.ancien.30', JSON.stringify([3, 1, 4, 0, 2])]])
  globalThis.localStorage = {
    getItem: (k) => stockage.get(k) ?? null,
    setItem: (k, v) => stockage.set(k, v),
  }
  try {
    const reste = tirerCartes('ancien', 30, 25)
    distinctes([...[3, 1, 4, 0, 2], ...reste])
    // le format stocké devient la file complète et sa position
    const lu = JSON.parse(stockage.get('nidoo.jeux.v2.ancien.30'))
    assert.equal(lu.file.length, 30)
    assert.equal(lu.pos, 30)
    const nouveauTour = tirerCartes('ancien', 30, 10)
    distinctes(nouveauTour)
    assert.notEqual(nouveauTour[0], reste.at(-1))
  } finally {
    delete globalThis.localStorage
  }
})

test('Les pourcentages des verdicts totalisent 100 (plus grand reste)', () => {
  assert.deepEqual(pourcentages([1, 1, 1]), [34, 33, 33])
  assert.deepEqual(pourcentages([2, 1]), [67, 33])
  assert.deepEqual(pourcentages([1, 0, 2]), [33, 0, 67])
  assert.deepEqual(pourcentages([0, 0]), [0, 0])
  for (const voix of [[3, 3, 1], [5, 2, 2, 1], [1, 2, 3, 4, 5, 6]]) {
    assert.equal(pourcentages(voix).reduce((t, n) => t + n, 0), 100)
  }
})

test('Les anciennes parties sans thème et les longues pioches restent jouables', () => {
  for (const [jeu, amb, n] of [['dilemme', 'tout', 35], ['trio', 'tout', 11], ['probable', 'classique', 34], ['probable', 'famille', 31]]) {
    assert.equal(suivanteDansPartie(jeu, { amb, total: 2, k: 0, tirage: [0, n] }).n, n)
    assert.ok(AMBIANCES_DIRECT[jeu].some((t) => t.cle === prochaine(jeu, null, amb).amb))
  }
})

test('Qui de nous garde les anciennes questions et tire huit numéros du thème choisi, y compris en revanche', () => {
  assert.equal(texteQdn(0), 'mange le plus')
  assert.equal(texteQdn(59), 'serait le premier à sauter en parachute')
  assert.equal(texteQdn('aime les fraises'), 'aime les fraises')
  assert.equal(texteQdn(undefined), '…')
  assert.equal(QDN_MANCHES, 8)
  assert.ok(THEMES_QDN.length >= 3)
  distinctes(THEMES_QDN.map((t) => t.cle))
  distinctes(THEMES_QDN.flatMap((t) => t.cartes))
  for (const t of THEMES_QDN) {
    assert.ok(t.cartes.length >= 30)
    for (const [i, s] of t.cartes.entries()) {
      const id = t.debut + i
      assert.ok(id >= 60 && id <= 299)
      texte(s, 80)
      assert.doesNotMatch(s, /\?|^qui de nous/i)
      assert.equal(texteQdn(id), s)
      assert.equal(themeDeQuestion(id), t)
    }
    const ids = questionsAuHasard(QDN_MANCHES, t)
    assert.equal(ids.length, 8)
    for (let i = 0; i < 3; i++) {
      const suite = questionsAuHasard(QDN_MANCHES, themeDeQuestion(ids.at(-1)))
      distinctes(suite)
      ids.push(...suite)
    }
    distinctes(ids.slice(0, 30))
    for (const id of ids) assert.equal(themeDeQuestion(id), t)
  }
})

test('Le thème Couple est distinct des sélections familiales, y compris au moment de rejouer', () => {
  for (const [jeu, themes] of Object.entries(AMBIANCES_DIRECT)) {
    assert.equal(themes.filter((t) => t.cle === 'couple').length, 1, jeu)
    assert.notEqual(prochaine(jeu, null).amb, 'couple')
    const partie = demarrer(jeu, 'couple', 30)
    assert.equal(partie.tirage.length, 30)
    assert.equal(suivanteDansPartie(jeu, partie).amb, 'couple')
    if (jeu === 'dilemme' || jeu === 'trio') {
      const couples = new Set(manches(jeu, 'couple').map((c) => c.items.join('|')))
      assert.ok(manches(jeu, 'tout').every((c) => !couples.has(c.items.join('|'))))
    }
  }
  const theme = THEMES_QDN.find((t) => t.cle === 'couple')
  assert.equal(theme.debut, 150)
  assert.equal(themeDeQuestion(149).cle, 'liens')
  assert.ok(questionsAuHasard().every((id) => themeDeQuestion(id) !== theme))
  assert.ok(questionsAuHasard(8, theme).every((id) => themeDeQuestion(id) === theme))
})

test('Les guillemets et la ponctuation restent attachés sur les petits écrans', () => {
  assert.equal(texteCarte('dire « allez, un dernier » ?'), 'dire «\u00a0allez, un dernier\u00a0»\u00a0?')
  assert.equal(texteCarte('Encore 1 % !'), 'Encore 1\u00a0%\u00a0!')
  assert.equal(texteCarte('Avec 20 €'), 'Avec 20\u00a0€')
  assert.equal(texteCarte(), '')
})
