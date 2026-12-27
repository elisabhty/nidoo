// Le code-barres, côté serveur (supabase/functions/chercher-prix) : un livre se trouve à la BnF ou à Open Library, Google refusant
// presque toujours sans clé (essayé en vrai le 27 déc.). Le client Supabase et internet sont remplacés par des faux.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
import { build } from 'esbuild'

const faux = { name: 'supabase-test', setup(b) { b.onResolve({ filter: /^jsr:/ }, () => ({ path: 's', namespace: 'mock' })); b.onLoad({ filter: /.*/, namespace: 'mock' }, () => ({ contents: 'export const createClient=()=>globalThis.__clientPrix' })) } }
let servir
globalThis.Deno = { env: { get: () => 'x' }, serve: (f) => { servir = f } }
const lignes = { data: null, count: 0 }, chaine = new Proxy(() => {}, { get: (_, k) => (k === 'then' ? (ok) => ok(lignes) : chaine), apply: () => chaine })
globalThis.__clientPrix = { auth: { getUser: async (j) => ({ data: { user: j ? { id: 'moi' } : null } }) }, from: () => chaine }
const r = await build({ entryPoints: [resolve('supabase/functions/chercher-prix/index.ts')], bundle: true, write: false, format: 'esm', platform: 'neutral', logLevel: 'silent', plugins: [faux] })
const { auteurBnf, livreBnf, avecMarque } = await import(`data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text).toString('base64')}`)
const chercher = async (code, reponses, jeton = 'test') => {
  const avant = globalThis.fetch, appels = []
  globalThis.fetch = async (u) => { const k = Object.keys(reponses).find((x) => String(u).includes(x)); appels.push(String(u)); return k ? new Response(typeof reponses[k] === 'string' ? reponses[k] : JSON.stringify(reponses[k])) : new Response('Quota exceeded', { status: 429 }) }
  try { const x = await servir(new Request('https://e.fr/', { method: 'POST', headers: { authorization: jeton && `Bearer ${jeton}` }, body: JSON.stringify({ code }) })); return { statut: x.status, ...(await x.json()), appels } } finally { globalThis.fetch = avant }
}
const NOTICE = '<dc:title>Le jardin des lucioles / Ana Roc ; illustrations de Tom Lay</dc:title><dc:creator>Roc, Ana (1970-....). Auteur du texte</dc:creator>'

test('un livre : la BnF, sinon Open Library, même quand Google refuse', async () => {
  assert.equal((await chercher('9782000000006', { 'catalogue.bnf.fr': NOTICE })).nom, 'Le jardin des lucioles, Ana Roc')
  const ol = await chercher('9782000000006', { 'openlibrary.org': { 'ISBN:9782000000006': { title: 'Night Garden', authors: [{ name: 'T Lay' }], cover: { medium: 'http://covers.openlibrary.org/x.jpg' } } } })
  assert.deepEqual([ol.nom, ol.image], ['Night Garden, T. Lay', 'https://covers.openlibrary.org/x.jpg'])
  assert.equal((await chercher('9782000000006', {})).nom, '')
})
test('le code du magasin (il commence par 2) ne donne pas un produit au hasard', async () => {
  const x = await chercher('2000000000008', { openfoodfacts: { status: 1, product: { product_name: 'Autre chose' } } })
  assert.deepEqual([x.nom, x.appels.length], ['', 0])
})
test('il faut un compte', async () => assert.equal((await chercher('3017620422003', {}, '')).statut, 401))
test('le nom de l’auteur, la marque une seule fois', () => {
  assert.equal(auteurBnf('Rowe, J. K. (1965-....). Auteur du texte'), 'J. K. Rowe')
  assert.equal(livreBnf('<dc:title xml:lang="fre">Max &amp; compagnie [Texte imprimé] / Lou</dc:title>'), 'Max & compagnie')
  assert.equal(avecMarque('Cola', 'COLA SERVICES SA/NV,Cola'), 'Cola')
  assert.equal(avecMarque('Lait demi-écrémé', 'Lactel'), 'Lactel Lait demi-écrémé')
})
