import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { CATALOGUE, widgetsDe, taillesTexte, catalogueDe } = await loadTs('src/lib/catalogueWidgets.ts')

test('les 17 widgets de l’appli iPhone, chacun sur l’écran d’accueil ou l’écran verrouillé', () => {
  assert.equal(CATALOGUE.length, 17)
  assert.equal(new Set(CATALOGUE.map((w) => w.kind)).size, 17)
  for (const w of CATALOGUE) assert.ok(w.tailles.length > 0 || w.verrouille, w.kind)
})

test('le filtre par taille', () => {
  assert.equal(widgetsDe('tous').length, 17)
  assert.deepEqual(widgetsDe('petit').map((w) => w.nom), ['Notre maison', 'Câlins et bisous', 'Photos et dessins', 'Mon humeur', 'Nos nuits', 'Ses deux maisons', 'Urgences', 'Prochaines dates', 'Budget', 'Budget du mois', 'Mochi et le budget', 'Repas de la semaine', 'Notre compagnon'])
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

test('plus personne sur une carte : ni widget, ni bouton « en route », ni suivi en arrière-plan (Elisa, 25 déc.)', () => {
  const lire = (d) => readdirSync(d).filter((f) => f.endsWith('.swift')).map((f) => readFileSync(`${d}/${f}`, 'utf8')).join('\n')
  assert.ok(!/NidooOuEst|CarteProches|PrevenirEnRoute|import MapKit/.test(lire('ios/App/NidooWidgets')))
  assert.ok(!/startMonitoring|allowsBackgroundLocationUpdates|requestAlwaysAuthorization|widget_position/.test(lire('ios/App/App')))
  const plist = readFileSync('ios/App/App/Info.plist', 'utf8')
  assert.ok(!/NSLocationAlways/.test(plist))
  assert.ok(/NSLocationWhenInUseUsageDescription/.test(plist), 'l’adresse à dire aux secours')
})

test('« Repas de la semaine » : son image dans le widget, et le chemin qui ouvre l’onglet Repas', async () => {
  const images = new Set(readdirSync('ios/App/NidooWidgets/Assets.xcassets').map((f) => f.replace('.imageset', '')))
  assert.ok(images.has('picto-repas'))
  const { demandeDuChemin } = await loadTs('src/lib/demandes.ts', { sansReact: true })
  assert.deepEqual(demandeDuChemin('repas'), { seg: 'repas' })
  assert.deepEqual(demandeDuChemin('repas/2026-12-21'), { seg: 'repas', jour: '2026-12-21' })
})
test('chaque taille a sa démonstration : le vrai widget, pris sur un iPhone', async () => {
  const s = readFileSync(new URL('../src/components/catalogueWidgets.tsx', import.meta.url), 'utf8')
  const { demoDuWidget, DEMOS, planDe } = await loadTs('src/lib/demos.ts')
  for (const w of CATALOGUE) for (const t of w.tailles) {
    const nom = demoDuWidget(w.kind, t)
    assert.ok(nom, `${w.kind} ${t}`)
    assert.equal(DEMOS[nom].format, t === 'petit' ? 'widget-petit' : 'widget')
    for (const id of DEMOS[nom].etapes[0].plans) assert.ok(existsSync(new URL(`../public/${planDe(nom, id).img}`, import.meta.url)), `${nom} ${id}`)
  }
  // une seule fenêtre : la fiche et la marche à suivre sont des étapes de la même feuille
  assert.equal([...s.matchAll(/<Sheet\b/g)].length, 1)
})

test('écran verrouillé, selon la version installée, sans modifier le catalogue partagé', () => {
  for (const recente of [true, false, true]) {
    const tous = catalogueDe('tous', recente)
    const verrou = catalogueDe('verrouille', recente)
    assert.equal(tous.length, 17)
    assert.equal(verrou.length, recente ? 10 : 6)
    assert.deepEqual(tous.filter((w) => w.verrouille), verrou)
    assert.ok(!verrou.some((w) => w.kind === 'NidooDeux'))
    assert.deepEqual(tous.map((w) => w.tailles), CATALOGUE.map((w) => w.tailles))
  }
})

test('les formats du catalogue correspondent exactement aux tailles activées dans WidgetKit', () => {
  const dossier = 'ios/App/NidooWidgets'
  const swift = readdirSync(dossier).filter((f) => f.endsWith('.swift')).map((f) => readFileSync(dossier + '/' + f, 'utf8')).join('\n')
  const formats = new Map([...swift.matchAll(/Configuration\(kind: "(Nidoo\w+)"[^]*?\.supportedFamilies\(\[([^\]]+)\]/g)].map(([, kind, tailles]) => [kind, tailles]))
  assert.equal(formats.size, CATALOGUE.length)
  for (const w of CATALOGUE) {
    const tailles = formats.get(w.kind)
    assert.ok(tailles, w.kind)
    assert.equal(tailles.includes('.accessory'), !!w.verrouille, w.kind)
    for (const [taille, famille] of Object.entries({ petit: '.systemSmall', moyen: '.systemMedium', grand: '.systemLarge' })) {
      assert.equal(tailles.includes(famille), w.tailles.includes(taille), w.kind + ' ' + taille)
    }
  }
})


test('la version petite des repas n’est proposée que si l’extension l’a', () => {
  assert.ok(catalogueDe('petit', true, true).some(w => w.kind === 'NidooRepas'))
  assert.ok(!catalogueDe('petit', true, false).some(w => w.kind === 'NidooRepas'))
  assert.deepEqual(catalogueDe('tous', true, false).find(w => w.kind === 'NidooRepas').tailles, ['moyen'])
})
