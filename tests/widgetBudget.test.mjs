import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { existsSync, readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
import { FICHIER, fabriquer } from '../ci/budget/fabriquer.mjs'

const lire = (f) => readFileSync(f, 'utf8')
const SQL = lire('supabase/migrations/20261227170000_widgets_budget.sql'), VUES = lire('ios/App/NidooWidgets/VuesBudget.swift'), DIRECT = lire('ios/App/Partage/BudgetDirect.swift')
const KINDS = ['NidooBudget', 'NidooBudgetMochi', 'NidooBudgetNoter']

test('les montants donnés aux widgets sont ceux de l’appli (sinon : node ci/budget/fabriquer.mjs)', async () => {
  assert.equal(lire(FICHIER), await fabriquer())
})

test('les widgets connaissent les mêmes monnaies et les mêmes catégories que l’appli', async () => {
  const { DEVISES } = await loadTs('src/lib/devises.ts'), { POSTES } = await loadTs('src/lib/budget.ts')
  const leurs = Object.fromEntries([...lire('ios/App/Partage/Monnaie.swift').matchAll(/"([A-Z]{3})": \("([^"]+)", (\d)\)/g)].map((m) => [m[1], [m[2], Number(m[3])]]))
  assert.deepEqual(leurs, Object.fromEntries(Object.entries(DEVISES).map(([k, f]) => [k, [f.s, f.d]])))
  for (const p of POSTES) {
    const m = new RegExp(`"${p.k}": \\("([^"]+)", "([^"]+)"\\)`).exec(VUES)
    assert.deepEqual(m?.slice(1), [p.nom, p.art.replace('/', '-')], p.k)
    assert.ok(existsSync(`ios/App/NidooWidgets/Assets.xcassets/${m[2]}.imageset/${m[2]}.png`), m[2])
  }
})

test('les liens des widgets : le budget, un ticket à scanner, une dépense à écrire', async () => {
  const { demandeDuChemin } = await loadTs('src/lib/demandes.ts', { sansReact: true })
  assert.deepEqual(demandeDuChemin('budget'), { seg: 'budget' })
  assert.deepEqual(demandeDuChemin('budget/ticket'), { seg: 'budget', depense: 'ticket' })
  assert.deepEqual(demandeDuChemin('budget/main'), { seg: 'budget', depense: 'main' })
  assert.deepEqual(demandeDuChemin('budget/autre'), { seg: 'budget' })
  // chaque chemin que les widgets ouvrent est connu de l'appli
  for (const [, c] of VUES.matchAll(/(?:lien\(|lien: |raccourci\("[^"]+", )"([^"]+)"/g)) assert.ok(['budget', 'budget/ticket', 'budget/main'].includes(c), c)
})

test('les widgets, la page et le serveur parlent de la même chose', () => {
  for (const k of KINDS) {
    assert.ok(VUES.includes(`kind: "${k}"`), k)
    assert.ok(DIRECT.includes(`"${k}"`), k)
    assert.ok(lire('src/lib/catalogueWidgets.ts').includes(`kind: '${k}'`), k)
    assert.ok(lire('src/components/catalogueWidgets.tsx').includes(`${k}: 'budget'`), k)
  }
  for (const [f, a] of [['widget_budget', 'p_key text, p_jour date'], ['widget_depense', 'p_key text, p_id uuid, p_ou text, p_total bigint, p_poste text, p_jour date'], ['widget_depense_retirer', 'p_key text, p_id uuid, p_jour date']]) {
    assert.ok(SQL.includes(`create function public.${f}(${a})`), f)
    assert.ok(DIRECT.includes(`"${f}"`), f)
  }
  // ce que Swift envoie porte les noms que la base attend
  for (const [, p] of DIRECT.matchAll(/"(p_\w+)"/g)) assert.ok(new RegExp(`\\b${p} `).test(SQL), p)
  const plugin = lire('ios/App/App/NidooPlugin.swift')
  assert.ok(plugin.includes('CAPPluginMethod(name: "budget"') && plugin.includes('@objc func budget('))
  assert.ok(lire('src/lib/budgetDirect.ts').includes("pontSait('budget')"))
  const lot = lire('ios/App/NidooWidgets/NidooWidgetsBundle.swift')
  for (const w of ['BudgetWidget()', 'BudgetMochiWidget()', 'BudgetNoterWidget()']) assert.ok(lot.includes(w), w)
})

test('le budget reste à ceux qui le voient : des sommes, jamais la liste, et rien sur l’écran verrouillé', () => {
  const nu = SQL.replace(/--.*/g, '')
  assert.ok(/if coalesce\(private\.voit_budget\(b, p_me\), false\) then/.test(nu))
  assert.ok(/not d\.prive and d\.jour between debut and fin/.test(nu))
  assert.ok(!/'articles'|'par'|'note'|display_name/.test(nu), 'ni le détail d’un ticket, ni qui a payé')
  // on ne note que ce qu'on a déjà noté soi-même
  assert.ok(/d\.created_by = p_me/.test(nu) && /private\.widget_habitudes\(k\.family_id, k\.member_id, auj\) h where h\.ou = p_ou and h\.total = p_total/.test(nu))
  assert.ok(/d\.created_by = k\.member_id and d\.mensuelle is null and d\.created_at > now\(\) - interval '1 hour'/.test(nu))
  assert.ok(/revoke all on function private\.widget_habitudes/.test(nu))
  assert.ok(!/accessory|ActivityKit/.test(VUES.replace(/^\s*\/\/.*$/gm, '')))
  // l'iPhone réglé pour cacher ses widgets une fois verrouillé : chaque montant écrit se cache
  for (const l of VUES.split('\n')) if (/Text\(verbatim: (?:Monnaie|montant|prix)/.test(l)) assert.ok(l.includes('.privacySensitive(') || VUES.split('\n')[VUES.split('\n').indexOf(l) + 1].includes('.privacySensitive('), l.trim())
  // changer de maison ou de compte efface ce que le téléphone gardait
  assert.equal(lire('ios/App/App/NidooPlugin.swift').split('BudgetMemoire.oublier()').length - 1, 2)
})

test('Mochi ne montre aucun chiffre, et rien n’est rouge ni alarmant', () => {
  const mochi = VUES.slice(VUES.indexOf('struct VueBudgetMochi'), VUES.indexOf('// ───────── Noter une dépense'))
  assert.ok(mochi.length > 500 && !/Monnaie|\.reste|\.total|\.t\b/.test(mochi))
  assert.ok(!/Theme\.rouge/.test(VUES))
  const dits = [...VUES.replace(/^\s*\/\/.*$/gm, '').matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1])
  for (const t of dits) assert.ok(!/attention|danger|dépassé|alerte|trop/i.test(t), t)
})

test('chaque phrase des widgets existe dans les cinq autres langues, et aucune ne s’affiche telle quelle en français', () => {
  const connus = ['en', 'es', 'pt', 'it', 'de'].map((l) => JSON.parse(lire(`ios/App/Partage/langue-${l}.json`)))
  // (« Text(verbatim:) » ne traduit pas : la phrase passe d'abord par Langue.tr ou Sous.mois)
  assert.ok(!/Text\(verbatim: "[A-ZÀ-Ý][^"\\]*[a-zà-ÿ]{3}/.test(VUES))
  for (const [, t] of VUES.matchAll(/(?:Langue\.tr|Sous\.mois|\bText|raccourci)\("((?:[^"\\]|\\u\{\w+\})+)"/g)) {
    const n = t.replace(/\\u\{00A0\}/g, ' ').replace(/'/g, '’')
    for (const d of connus) assert.ok(d[n], n)
  }
  assert.ok(/let mot = b\.repere == nil \? Langue\.tr/.test(VUES))
})

test('leurs fichiers sont dans le projet', () => {
  const p = lire('ios/App/App.xcodeproj/project.pbxproj'), cibles = (f) => p.split('\n').filter((l) => l.includes(`/* ${f} in Sources */ = {`)).length
  assert.equal(cibles('BudgetDirect.swift'), 2)
  assert.equal(cibles('Monnaie.swift'), 2)
  assert.equal(cibles('VuesBudget.swift'), 1)
})

test('une dépense notée ou refusée : les widgets relisent seulement quand quelque chose a changé', async () => {
  const { creerBudget } = await loadTs('src/lib/budgetVivant.ts')
  const avant = { document: globalThis.document, window: globalThis.window }
  globalThis.document = { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} }
  globalThis.window = { setTimeout }
  try {
    let dit = 0, refuse = false, signal = () => {}
    const api = {
      budget: async () => ({ ouvert: true, voient: ['moi'], budget: { repere: null, par: 'moi', regle: true, acces: {} }, depenses: [] }),
      noterDepense: async () => { if (refuse) throw new Error('non') }, retirerDepense: async () => {}, reglerRepere: async () => {}, reglerAccesBudget: async () => {},
      ecouterBudget: (_f, s) => { signal = s; return () => {} },
    }
    const b = creerBudget(api, 'f', 'moi', () => dit++)
    b.ecouter(() => {})
    await b.relire()
    assert.equal(dit, 0, 'lire ne réveille pas les widgets')
    const d = { id: 'a', ou: 'Pain', total: 340, jour: '2026-12-16', poste: 'courses', articles: [], prive: false, mensuel: false }
    assert.equal(await b.noter(d), true)
    assert.equal(dit, 1)
    refuse = true
    assert.equal(await b.noter({ ...d, id: 'b' }), false)
    assert.equal(dit, 1, 'refusée : rien n’a changé')
    signal()
    assert.equal(dit, 2, 'quelqu’un d’autre a noté')
  } finally { Object.assign(globalThis, avant) }
})
