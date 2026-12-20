import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readdirSync, readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { CATALOGUE, widgetsDe, taillesTexte } = await loadTs('src/lib/catalogueWidgets.ts')

test('les 12 widgets de l’appli iPhone, chacun sur l’écran d’accueil ou l’écran verrouillé', () => {
  assert.equal(CATALOGUE.length, 12)
  assert.equal(new Set(CATALOGUE.map((w) => w.kind)).size, 12)
  for (const w of CATALOGUE) assert.ok(w.tailles.length > 0 || w.verrouille, w.kind)
  // « Notre série » : rien que l'écran verrouillé (20 déc.)
  assert.equal(taillesTexte(CATALOGUE.find((w) => w.kind === 'NidooSerie')), 'Écran verrouillé')
})

test('le filtre par taille', () => {
  assert.equal(widgetsDe('tous').length, 12)
  assert.deepEqual(widgetsDe('petit').map((w) => w.nom), ['Notre maison', 'Notre photo', 'Mon humeur', 'Où sont mes proches ?', 'Urgences', 'Prochaines dates', 'Notre compagnon'])
  assert.ok(widgetsDe('grand').every((w) => w.tailles.includes('grand')))
  assert.equal(taillesTexte(CATALOGUE.find((w) => w.kind === 'NidooDates')), 'Petit · Moyen · Écran verrouillé')
})

test('chaque widget du catalogue existe bien dans l’appli iPhone (même « kind »)', () => {
  const dossier = 'ios/App/NidooWidgets'
  const swift = readdirSync(dossier).filter((f) => f.endsWith('.swift')).map((f) => readFileSync(`${dossier}/${f}`, 'utf8')).join('\n')
  const kinds = new Set([...swift.matchAll(/kind: "(Nidoo\w+)"/g)].map((m) => m[1]))
  for (const w of CATALOGUE) assert.ok(kinds.has(w.kind), w.kind)
})

test('plus de potager : ni widget, ni page, ni décoration (Elisa, 20 déc.)', async () => {
  assert.ok(!CATALOGUE.some((w) => /potager/i.test(`${w.kind} ${w.nom} ${w.court} ${w.long ?? ''}`)))
  const swift = readdirSync('ios/App/NidooWidgets').filter((f) => f.endsWith('.swift')).map((f) => readFileSync(`ios/App/NidooWidgets/${f}`, 'utf8')).join('\n')
  assert.ok(!/NidooPotager|VuePotager|ArroserPotager/.test(swift))
  const { DECOS, SHOP, CARE } = await loadTs('src/lib/data.ts')
  assert.ok(!DECOS.some((d) => d.key === 'potager') && !CARE.potager)
  assert.ok(!SHOP.some((x) => /graines|engrais/.test(x.key)))
})

test('« Repas de la semaine » : son image dans le widget, et le chemin qui ouvre l’onglet Repas', async () => {
  const images = new Set(readdirSync('ios/App/NidooWidgets/Assets.xcassets').map((f) => f.replace('.imageset', '')))
  assert.ok(images.has('picto-repas'))
  const { demandeDuChemin } = await loadTs('src/lib/demandes.ts', { sansReact: true })
  assert.deepEqual(demandeDuChemin('repas'), { seg: 'repas' })
  assert.deepEqual(demandeDuChemin('repas/2026-12-21'), { seg: 'repas', jour: '2026-12-21' })
})
