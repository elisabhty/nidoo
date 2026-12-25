import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { cielDe } = await loadTs('src/lib/soleil.ts')

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1])

/** La page qui s'ouvre, avec ce que le téléphone a gardé, à cet instant. */
function ouvrir({ garde = {}, session = {}, t, largeur = 390 }) {
  const style = {}, dataset = {}
  const coffre = (o) => ({ getItem: (k) => o[k] ?? null, setItem: (k, v) => { o[k] = String(v) } })
  class Horloge extends Date { static now() { return t } }
  const document = { documentElement: { dataset, style: { setProperty: (k, v) => { style[k] = v } } } }
  new Function('document', 'localStorage', 'sessionStorage', 'Date', 'innerWidth', scripts.join('\n;'))(document, coffre(garde), coffre(session), Horloge, largeur)
  return { nuit: 'nuit' in dataset, premiere: 'premiere' in dataset, deja: style['--deja'], session }
}

test('l’écran de chargement sait s’il fait nuit, exactement comme l’accueil (Elisa, 25 déc. : « ça fait bizarre la transition »)', () => {
  for (const [lat, lon] of [[48.9, 2.3], [43.3, 5.4], [-21.1, 55.5], [14.6, -61], [69.6, 18.9], [-22.3, 166.4]])
    for (let j = 0; j < 365; j += 5)
      for (let m = 0; m < 1440; m += 20) {
        const t = Date.UTC(2026, 0, 1 + j, 0, m)
        const { nuit } = ouvrir({ garde: { 'nidoo.maison': 'x', 'nidoo.ciel': `${lat.toFixed(1)},${lon.toFixed(1)}` }, t })
        assert.equal(nuit, cielDe(new Date(t), { lat, lon }) === 'nuit', `${lat},${lon} le ${new Date(t).toISOString()}`)
      }
  // rien de gardé encore : Paris ; un fuseau inconnu : la montre
  const soir = Date.parse('2026-12-25T18:31:00+01:00'), midi = Date.parse('2026-12-25T12:00:00+01:00')
  assert.ok(ouvrir({ garde: { 'nidoo.maison': 'x' }, t: soir }).nuit)
  assert.ok(!ouvrir({ garde: { 'nidoo.maison': 'x' }, t: midi }).nuit)
  for (const h of [0, 5, 6, 12, 20, 21, 23]) {
    const d = new Date(2026, 5, 10, h)
    assert.equal(ouvrir({ garde: { 'nidoo.maison': 'x', 'nidoo.ciel': 'montre' }, t: d.getTime() }).nuit, cielDe(d, null) === 'nuit', `${h} h`)
  }
})

test('sur grand écran, l’appli est dans un cadre : la fenêtre ne passe pas à la nuit', () => {
  assert.ok(!ouvrir({ garde: { 'nidoo.maison': 'x' }, t: Date.parse('2026-12-25T18:31:00+01:00'), largeur: 1280 }).nuit)
})

test('une mise à jour posée au lancement recharge la page : la nuit déjà tombée ne retombe pas', () => {
  const t = Date.parse('2026-12-25T18:31:00+01:00'), garde = { 'nidoo.maison': 'x' }, session = {}
  assert.equal(ouvrir({ garde, session, t }).deja, '0ms')
  assert.equal(ouvrir({ garde, session, t: t + 1400 }).deja, '-1400ms')
  assert.equal(ouvrir({ garde, session, t: t + 60000 }).deja, '0ms', 'rouverte bien plus tard : un vrai lancement')
})

test('la première ouverture garde le ciel du film, même la nuit', () => {
  const o = ouvrir({ t: Date.parse('2026-12-25T18:31:00+01:00') })
  assert.ok(o.premiere && !o.nuit)
})

test('la maison est gardée à chaque chargement : sinon chaque lancement se croit le premier', () => {
  const store = readFileSync(new URL('../src/lib/store.tsx', import.meta.url), 'utf8')
  assert.match(store, /if \(wanted\) localStorage\.setItem\(LAST, wanted\)/)
})
