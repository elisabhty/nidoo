// Les widgets du 28 déc. : des flèches quand tout ne tient pas (« À faire », « Sondage »), un budget au choix (« Mochi et le budget »,
// « Budget du mois »), et la déco de « Notre maison », que l'appli change sans TestFlight.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const lire = (f) => readFileSync(f, 'utf8')
const ORGA = lire('ios/App/NidooWidgets/VuesOrganisation.swift'), MOIS = lire('ios/App/NidooWidgets/VuesMois.swift'), MAISON = lire('ios/App/NidooWidgets/VuesMaison.swift')
const PLUGIN = lire('ios/App/App/NidooPlugin.swift'), DECOS_SWIFT = lire('ios/App/Partage/Decos.swift')
const { DECOS, couchesDuWidget, decoDuJour, decosDuWidget, enFete, solDeNuit } = await loadTs('src/lib/decos.ts')

test('« À faire » et « Sondage » : tout se voit sans ouvrir Nidoo', () => {
  const liste = ORGA.slice(ORGA.indexOf('struct VueAFaire'), ORGA.indexOf('private func ligne(', ORGA.indexOf('struct VueAFaire')))
  const sondage = ORGA.slice(ORGA.indexOf('struct VueSondage'), ORGA.indexOf('private func barre('))
  for (const v of [liste, sondage]) assert.ok(v.includes('FlechesPage(') && v.includes('.pageQuiGlisse(') && !v.includes('VoirPlus('))
  // la même page pour le bouton et pour le dessin, et un vote garde le numéro du choix
  assert.ok(sondage.includes('Array(s.choix.enumerated()).dropFirst(page * place)'))
  assert.match(lire('ios/App/NidooWidgets/Actions.swift'), /cle\.hasPrefix\("sondage"\) \? "NidooSondage" : "NidooAFaire"/)
  assert.match(lire('ios/App/NidooWidgets/NidooWidgetsBundle.swift'), /kind: "NidooAFaire"[\s\S]*kind: "NidooSondage"|kind: "NidooSondage"[\s\S]*kind: "NidooAFaire"/)
})

test('le budget se choisit ; sans choix, celui de la maison', () => {
  for (const k of ['NidooBudgetMois', 'NidooBudgetMochi']) assert.ok(MOIS.includes(`AppIntentConfiguration(kind: "${k}", intent: ChoixUnBudget.self`), k)
  assert.ok(MOIS.includes('l.first { $0.b.id == choisi } ?? l.first { $0.b.id == "maison" }'))
  // le mot de la base (« bien », « doucement ») ne parle que de la maison
  assert.ok(MOIS.includes('guard v.deLaMaison, let m = mois'))
})

test('les décos : chaque image existe, chaque champ est lu par le widget', () => {
  const champs = new Set([...DECOS_SWIFT.slice(0, DECOS_SWIFT.indexOf('var id: String')).matchAll(/var (\w+): (?:String|Double|Int|Bool)/g)].map((m) => m[1]))
  assert.equal(new Set(DECOS.map((d) => d.id)).size, DECOS.length)
  for (const d of DECOS) {
    for (const c of couchesDuWidget(d)) {
      assert.ok(existsSync(`public/art/decos/${c.i}.webp`), c.i)
      for (const k of Object.keys(c)) assert.ok(champs.has(k), k)
      assert.ok(['fond', 'maison', 'sol', 'devant'].includes(c.ou) && MAISON.includes(`ou: "${c.ou}"`), c.ou)
    }
    for (const c of [...d.sol, ...solDeNuit(d)]) assert.match(c, /^#[0-9A-F]{6}$/)
  }
  // rien d'oublié dans le dossier
  const vus = new Set([...DECOS, enFete(DECOS[0])].flatMap((d) => couchesDuWidget(d).map((c) => c.i)))
  assert.deepEqual(readdirSync('public/art/decos').map((f) => f.replace('.webp', '')).filter((n) => !vus.has(n)), [])
})

test('une déco chaque jour de l’année, au nord comme au sud ; les fêtes d’abord', () => {
  const le = (a, m, j, sud) => decoDuJour(new Date(a, m - 1, j, 12), sud)?.id
  for (let k = 0; k < 800; k++) for (const sud of [false, true]) assert.ok(le(2026, 12, 1 + k, sud), `${k} ${sud}`)
  const vues = new Set(Array.from({ length: 365 }, (_, k) => le(2027, 1, 1 + k)))
  assert.equal(vues.size, DECOS.length)
  assert.deepEqual([le(2026, 12, 28), le(2026, 12, 31), le(2027, 1, 1), le(2027, 1, 6), le(2027, 1, 7), le(2027, 2, 14), le(2027, 2, 15)], ['noel', 'nouvel-an', 'nouvel-an', 'noel', 'hiver', 'amour', 'hiver'])
  // Pâques 2027 : le 28 mars, et le lundi
  assert.deepEqual([le(2027, 3, 13), le(2027, 3, 14), le(2027, 3, 29), le(2027, 3, 30)], ['hiver', 'paques', 'paques', 'cerisiers'])
  // au Brésil : Noël en décembre, l'été en janvier, la neige en juillet, Halloween en octobre
  assert.deepEqual([le(2026, 12, 28, true), le(2027, 1, 8, true), le(2027, 2, 20, true), le(2027, 7, 20, true), le(2027, 10, 30, true)], ['noel', 'ete', 'plage', 'hiver', 'halloween'])
})

test('l’iPhone reçoit la suite d’avance : elle change à sa date, même si on n’ouvre pas Nidoo ce jour-là', () => {
  const l = decosDuWidget(new Date(2026, 11, 28, 12))
  // le widget prend la première qui a ce jour-là : le même choix que l'appli
  for (let k = 0; k < 55; k++) {
    const d = new Date(2026, 11, 28 + k, 12), j = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    assert.equal(l.find((x) => x.du <= j && j <= x.au)?.id, decoDuJour(d).id, j)
  }
  assert.ok(DECOS_SWIFT.includes('.first { $0.du <= j && j <= $0.au && ($0.f == nil || $0.f == maison) }'))
})

test('un anniversaire : la fête par-dessus la saison, ce jour-là, sur le widget de sa maison seulement (30 déc.)', () => {
  const l = decosDuWidget(new Date(2026, 11, 28, 12), false, [{ jour: '2027-01-12', maison: 'm1' }])
  assert.deepEqual([l[0].id, l[0].du, l[0].au, l[0].f], ['anniversaire', '2027-01-12', '2027-01-12', 'm1'])
  assert.ok(l.slice(1).every((x) => !x.f))
  // la neige de janvier reste, avec le gâteau, les ballons et les cadeaux
  const i = l[0].couches.map((c) => c.i)
  for (const n of ['noel-toit-maison', 'sapin-neige', 'gateau', 'ballons', 'cadeaux', 'g-anniversaire', 'c-confettis']) assert.ok(i.includes(n), n)
  assert.equal(decoDuJour(new Date(2027, 0, 12, 12), false, true).id, 'anniversaire')
  const plugin = PLUGIN
  assert.ok(plugin.includes('CAPPluginMethod(name: "decoParMaison"') && lire('src/lib/decoWidget.ts').includes("!pontSait('decoParMaison')"))
})

test('l’accueil et le widget lisent les mêmes décos, et les captures sont à jour (sinon : node scripts/decos_json.mjs)', () => {
  const maison = lire('src/components/House.tsx'), scene = lire('src/components/DecoMaison.tsx')
  assert.ok(maison.includes("from './DecoMaison'") && scene.includes("GUIRLANDE, SEUIL, TOIT") && lire('src/screens/Home.tsx').includes('decoDuJour('))
  // une décoration achetée garde sa place
  for (const k of ["a('arbre')", "a('balancoire')", "a('cabane')"]) assert.ok(scene.includes(k), k)
  assert.ok(maison.includes("!has('fontaine')") && maison.includes("!has('boite')"))
  execFileSync('node', ['scripts/decos_json.mjs', '--verifier'])
})

test('le pont : une coque d’avant n’est pas dérangée, et une image qui manque ne casse rien', () => {
  assert.ok(PLUGIN.includes('CAPPluginMethod(name: "deco"') && PLUGIN.includes('@objc func deco('))
  assert.ok(lire('src/lib/widgets.tsx').includes("if (pontSait('deco')) await import('./decoWidget')"))
  assert.ok(DECOS_SWIFT.includes('guard manquent.isEmpty else { return (manquent, false) }'))
})

test('l’appli n’envoie que les images qui manquent, une seule fois', async () => {
  const { build } = await import('esbuild')
  const faux = {
    './pont': "export const pont = globalThis.__pont; export const pontSait = (n) => globalThis.__sait && n === 'deco'",
    './documentALire': 'export const enBase64 = async (b) => `b64:${b}`',
    './decos': "export const decosDuWidget = () => [{ id: 'noel', couches: [{ i: 'sapin' }, { i: 'neige' }] }]",
  }
  const r = await build({
    entryPoints: ['src/lib/decoWidget.ts'], bundle: true, write: false, format: 'esm', logLevel: 'silent',
    plugins: [{ name: 'faux', setup(b) {
      b.onResolve({ filter: /^\.\// }, (a) => (faux[a.path] ? { path: a.path, namespace: 'faux' } : undefined))
      b.onLoad({ filter: /.*/, namespace: 'faux' }, (a) => ({ contents: faux[a.path] }))
    } }],
  })
  const vus = [], la = new Set(['neige']), avant = globalThis.fetch
  globalThis.__sait = true
  globalThis.__pont = { deco: async ({ images = {} }) => { vus.push(Object.keys(images)); for (const k of Object.keys(images)) la.add(k); return { manquent: ['sapin', 'neige'].filter((k) => !la.has(k)) } } }
  globalThis.fetch = async (u) => ({ ok: u === './art/decos/sapin.webp', blob: async () => u })
  try {
    const { donnerDeco } = await import(`data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text).toString('base64')}`)
    await donnerDeco(false, (f) => f())
    assert.deepEqual(vus, [[], ['sapin']])
    await donnerDeco(false, (f) => f())
    assert.equal(vus.length, 2)
  } finally {
    globalThis.fetch = avant
    delete globalThis.__pont
    delete globalThis.__sait
  }
})

test('le petit widget montre un objet devant, à côté de la famille ; l’automne est sur du vert (Elisa, 29 déc.)', () => {
  for (const d of DECOS) {
    const petit = couchesDuWidget(d).filter((c) => c.t !== 'moyen')
    const devant = petit.filter((c) => c.ou === 'devant')
    assert.equal(devant.length, 1, d.id)
    // une seule fois dans le petit : pas aussi caché derrière la famille
    assert.equal(petit.filter((c) => c.i === devant[0].i && c.ou !== 'fond').length, 1, d.id)
    assert.ok(petit.some((c) => c.ou === 'fond' && c.i === (d.loin ?? d.arbre)), d.id)
  }
  for (const id of ['automne', 'halloween', 'foret']) for (const h of DECOS.find((d) => d.id === id).sol) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
    assert.ok(g > r + 15 && g > b + 30, `${id} ${h}`)
  }
})


test('en moyen, les tâches et courses restent dans deux colonnes quelle que soit la page', () => {
  const mixte = ORGA.slice(ORGA.indexOf('private func mixte('), ORGA.indexOf('private func tourner('))
  assert.match(mixte, /let place = 2/)
  assert.match(mixte, /max\(1, max\(\(taches.count \+ place - 1\) \/ place, \(courses.count \+ place - 1\) \/ place\)\)/)
  assert.match(mixte, /gauche = Array\(taches.dropFirst\(page \* place\).prefix\(place\)\)/)
  assert.match(mixte, /droite = Array\(courses.dropFirst\(page \* place\).prefix\(place\)\)/)
  assert.match(mixte, /colonne\(etat, gauche, total: taches.count, courses: false\)/)
  assert.match(mixte, /colonne\(etat, droite, total: courses.count, courses: true\)/)
  assert.doesNotMatch(mixte, /gauche \+ droite|if double|ForEach\(lignes\)/)
  const galerie = lire('ci/galerie/Galerie.swift')
  assert.match(galerie, /mixteSepare\(1, 23, page: 11\)/)
})


test('Aurore est le fond par défaut dans les trois modes, sans écraser un choix explicite', () => {
  const actions = lire('ios/App/NidooWidgets/Actions.swift')
  const choix = actions.slice(actions.indexOf('struct ChoixListe:'), actions.indexOf('struct MaisonChoisie:'))
  assert.match(choix, /@Parameter\(title: "Fond", default: \.aurore\)/)
  assert.match(choix, /var fondListe: NuanceListe \{ nuance \?\? \.aurore \}/)
  assert.match(lire('ios/App/NidooWidgets/Donnees.swift'), /var nuance = NuanceListe\.aurore/)
})
