// Les étapes et les astuces des recettes dans la langue des réglages (Elisa, 27 déc. : « Pareil pour étapes recettes »).
import assert from 'node:assert/strict'
import test, { after } from 'node:test'
import { parole } from './langueNode.mjs'
import { loadTs } from './loadTs.mjs'
import { lignesRecettes } from '../scripts/langues-dico.mjs'

const { avantDeCuisiner, dureeDite, dureeEnLignes, dureeVue, etapeDite, etapeSans, morceaux } = await import('../src/langues/cuisine.ts')
const { preparationDe } = await loadTs('src/lib/etapes/index.ts')
const { astucesPour } = await loadTs('src/lib/etapes/astuces.ts')
const { LES_RECETTES } = await loadTs('src/lib/recettes.ts')
const LANGUES = ['en', 'es', 'pt', 'it', 'de']
const preps = LES_RECETTES.map((r) => ({ r, p: preparationDe(r.id) })).filter((x) => x.p)
const parler = (l) => parole.changerLangue(l)
after(() => parler('fr'))

const cle = (t) => t.replace(/[\s\u00a0\u202f]+/g, ' ').replace(/’/g, "'").trim()
const DUREES = /\d+(?:h(?:\d{2})?|\smin)?\sà\s\d+(?:h(?:\d{2})?|\smin)\b|\d+(?:h(?:\d{2})?|\smin)\b|\d+\s°C/g

test('chaque étape et chaque astuce est écrite dans les cinq langues, avec les mêmes durées et la même chaleur', () => {
  const L = new Map(lignesRecettes().map((c) => [c[0], c.slice(1)]))
  const connus = new Set()
  const voir = (t, r) => {
    const c = L.get(cle(t))
    assert.ok(c, `${r.nom} : ${t}`)
    connus.add(cle(t))
    assert.equal(c.length, 5, t)
    // (« les 20 dernières minutes » se dit « the last 20 min » : la durée d'un côté, son nombre de l'autre)
    const tient = (a, b) => (a.match(DUREES) ?? []).every((d) => b.includes(d) || new RegExp(`\\b${parseInt(d)}\\b`).test(b.replace(DUREES, ' ')))
    c.forEach((x, i) => {
      assert.ok(x.trim(), `${LANGUES[i]} : ${t}`)
      assert.ok(tient(x, cle(t)) && tient(cle(t), x), `${LANGUES[i]} : ${t} → ${x}`)
    })
  }
  for (const { r, p } of preps) {
    p.etapes.forEach((e) => voir(e, r))
    astucesPour(r.id, p.etapes).forEach((a) => voir(a.texte, r))
  }
  assert.ok(connus.size > 1300)
  assert.deepEqual([...L.keys()].filter((k) => !connus.has(k)), []) // rien de trop
})

test('une étape d’attente sait se dire sans sa durée', async () => {
  for (const l of LANGUES) {
    await parler(l)
    for (const { r, p } of preps)
      p.etapes.forEach((e, i) => {
        const a = p.attentes[i]
        // (la même règle que la fiche : une vraie pause, seule, d'au moins un quart d'heure)
        if (!a || a.minutes < 15 || p.ensemble[i] || p.ensemble[i + 1] || a.sans.length > 70) return
        const s = etapeSans(e, a.sans)
        assert.ok(s && s !== a.sans, `${l} ${r.nom} : ${e} → ${s}`)
        assert.doesNotMatch(s, /[[\]]|\s[.,;]|\s{2}/, `${l} : ${e} → ${s}`)
        // (« … toutes les 20 min » reste : ce n'est pas la durée du minuteur)
        if (!/\d\s(?:min|h)|\dh/.test(a.sans)) assert.doesNotMatch(s, /\d+\s(?:h|min|Std\.|Min\.)(?=\W|$)/, `${l} : ${e} → ${s}`)
        assert.match(s, /^[\p{Lu}¡¿]/u, `${l} : ${s}`)
      })
  }
})

test('les durées se disent comme dans la langue, une fourchette aussi', async () => {
  const attendu = {
    en: ['1 h 30 min', '1 h 30 min to 2 h', '10 to 12 min', '200 °C', '1 to 2 h'],
    es: ['1 h 30 min', '1 h 30 min a 2 h', '10 a 12 min', '200 °C', '1 a 2 h'],
    pt: ['1 h 30 min', '1 h 30 min a 2 h', '10 a 12 min', '200 °C', '1 a 2 h'],
    it: ['1 h 30 min', '1 h 30 min-2 h', '10-12 min', '200 °C', '1-2 h'],
    de: ['1 Std. 30 Min.', '1 Std. 30 Min. bis 2 Std.', '10 bis 12 Min.', '200 °C', '1 bis 2 Std.'],
  }
  const lu = (t) => dureeDite(t).replace(/\u00a0/g, ' ')
  for (const l of LANGUES) {
    await parler(l)
    assert.deepEqual(['1h30', '1h30 à 2h', '10 à 12 min', '200 °C', '1 à 2h'].map(lu), attendu[l], l)
  }
  await parler('en')
  assert.equal(dureeDite('1h30', true), '1 hour 30 minutes')
  await parler('de')
  assert.equal(dureeDite('10 à 12 min', true), '10 bis 12 Minuten')
  assert.equal(dureeEnLignes('1h15').replace(/\u00a0/g, ' '), '1 Std.\n15 Min.')
  assert.equal(avantDeCuisiner('Pâtes bolognaise'), 'Bevor du anfängst, leg deine Zutaten bereit für Nudeln Bolognese.')
  assert.equal(avantDeCuisiner('Le gratin de Mamie Jo'), 'Bevor du anfängst, leg deine Zutaten bereit für Le gratin de Mamie Jo.')
  await parler('it')
  assert.equal(dureeEnLignes('2h à 2h30').replace(/\u00a0/g, ' '), '2 h-\n2 h 30 min')
  assert.equal(dureeEnLignes('10 à 12 min').replace(/\u00a0/g, ' '), '10-12 min')
  await parler('fr')
  assert.equal(dureeDite('1h30 à 2h'), '1h30 à 2h')
  assert.equal(dureeVue(90), '1h30')
})

test('une étape dite : ni crochet, ni reste de français dans ses durées ; en français ou écrite par la famille, elle ne change pas', async () => {
  for (const l of LANGUES) {
    await parler(l)
    for (const { p } of preps)
      for (const e of p.etapes) {
        const t = etapeDite(e)
        assert.doesNotMatch(t, /[[\]]|\d+h\d|\d\sà\s\d|(?:Std|Min)\.\./, `${l} : ${t}`)
        assert.equal(morceaux(e).map((x) => x.t).join(''), t, `${l} : ${e}`)
      }
    assert.equal(etapeDite('Verse le lait de mamie.'), 'Verse le lait de mamie.')
    assert.equal(morceaux('Verse le lait de mamie.'), null)
  }
  await parler('fr')
  assert.equal(morceaux(preps[0].p.etapes[0]), null)
  assert.equal(etapeDite(preps[0].p.etapes[0]), preps[0].p.etapes[0])
})
