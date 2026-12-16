// « Si on met une recette, est-ce qu'il reprend bien les ingrédients ? » (Elisa, 16 déc.) : une page par façon dont les sites
// rangent leur recette, lue par la vraie fonction lire-lien ; on regarde ce qui part à l'IA, et ce qu'il reste sans elle.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { loadTs } from './loadTs.mjs'

const ING=['250 g de farine','3 œufs','50 cl de lait','1 pincée de sel','50 g de beurre']
const PAS=['Mélange la farine et les œufs.','Ajoute le lait peu à peu.','Laisse reposer 1 h.','Fais cuire chaque crêpe 2 min.']
const ld=(o)=>`<script type="application/ld+json">${typeof o==='string'?o:JSON.stringify(o)}</script>`
const R={'@context':'https://schema.org','@type':'Recipe',name:'Pâte à crêpes',recipeYield:'4 personnes',recipeIngredient:ING,recipeInstructions:PAS.map(text=>({'@type':'HowToStep',text}))}
const blabla=Array.from({length:60},(_,i)=>`<p>Paragraphe ${i} où je raconte mes vacances en Bretagne et les souvenirs de ma grand-mère, avec plein de détails qui n'ont rien à voir.</p>`).join('')
const corps=`<h2>Ingrédients</h2><ul>${ING.map(x=>`<li>${x}</li>`).join('')}</ul><h2>Préparation</h2><ol>${PAS.map(x=>`<li>${x}</li>`).join('')}</ol>`
const p=(tete,b='')=>`<html><head><title>Pâte à crêpes</title><meta property="og:image" content="https://x.fr/i.jpg">${tete}</head><body>${b}</body></html>`
const PAGES={
 'données Recipe (Marmiton, WPRM)':p(ld(R)),
 'Recipe dans @graph (Yoast)':p(ld({'@graph':[{'@type':'WebPage'},R]})),
 'type « http://schema.org/Recipe »':p(ld({...R,'@type':'http://schema.org/Recipe'})),
 'étapes en sections':p(ld({...R,recipeInstructions:[{'@type':'HowToSection',name:'Pâte',itemListElement:PAS.slice(0,2).map(text=>({'@type':'HowToStep',text}))},{'@type':'HowToSection',name:'Cuisson',itemListElement:PAS.slice(2).map(text=>({'@type':'HowToStep',text}))}]})),
 'étapes avec « name » seul':p(ld({...R,recipeInstructions:PAS.map(name=>({'@type':'HowToStep',name}))})),
 'étapes en un seul texte HTML':p(ld({...R,recipeInstructions:PAS.map(x=>`<p>${x}</p>`).join('')})),
 'ingrédients en un seul texte':p(ld({...R,recipeIngredient:ING.join('\n')})),
 'ancien champ « ingredients »':p(ld({...R,recipeIngredient:undefined,ingredients:ING})),
 'retours à la ligne dans le JSON':p(ld(JSON.stringify(R).replace('Pâte à crêpes','Pâte à\ncrêpes').replace('Laisse reposer','Laisse\n\treposer'))),
 'virgule en trop dans le JSON':p(ld(JSON.stringify(R).replace(/\]/,',]'))),
 'JSON entouré de commentaires':p(ld(`<!-- ${JSON.stringify(R)} -->`)),
 'entités dans les ingrédients':p(ld({...R,recipeIngredient:ING.map(x=>x.replace('œ','&oelig;').replace('é','&eacute;').replace(' g ','&nbsp;g '))})),
 'script sans guillemets':p(`<script type=application/ld+json>${JSON.stringify(R)}</script>`),
 'blog court sans données':p('',corps),
 'blog très bavard sans données':p('',blabla+corps),
 'microdonnées (itemprop)':p('',blabla+`<div itemscope itemtype="http://schema.org/Recipe"><ul>${ING.map(x=>`<li itemprop="recipeIngredient">${x}</li>`).join('')}</ul><div itemprop="recipeInstructions">${PAS.map(x=>`<p>${x}</p>`).join('')}</div></div>`),
 'recette dans un <form>':p('',`<form>${corps}</form>`),
}

let code
async function demander(html, corps) {
  const ancien = globalThis.fetch, [log, err] = [console.log, console.error]
  let handler, demande = ''
  globalThis.__clientLienTest = {
    auth: { getUser: async () => ({ data: { user: { id: 'test' } } }) }, rpc: async () => ({ data: null }),
    from: () => ({ select() { return this }, eq() { return this }, maybeSingle: async () => ({ data: null }), gte: async () => ({ count: 0 }), insert: async () => ({}), upsert: async () => ({}) }),
  }
  globalThis.Deno = { env: { get: (k) => (k === 'GEMINI_CLE' ? 'cle' : undefined) }, serve: (f) => { handler = f } }
  globalThis.fetch = async (u, o) => {
    // l'IA est en panne : on garde ce qu'on lui demandait
    if (String(u).includes('generativelanguage')) { demande = JSON.parse(o.body).contents[0].parts.map((x) => x.text).join(''); return new Response('{}', { status: 503 }) }
    return String(u).startsWith('https://recette.example.com') ? new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } }) : new Response('', { status: 404 })
  }
  console.log = console.error = () => {}
  try {
    code ??= (await build({ entryPoints: [resolve('supabase/functions/lire-lien/index.ts')], bundle: true, write: false, format: 'esm', target: 'es2022', platform: 'neutral', logLevel: 'silent', plugins: [{
      name: 'supabase-test',
      setup(b) { b.onResolve({ filter: /^jsr:/ }, () => ({ path: 'supabase', namespace: 'mock' })); b.onLoad({ filter: /.*/, namespace: 'mock' }, () => ({ contents: 'export const createClient=()=>globalThis.__clientLienTest', loader: 'js' })) },
    }] })).outputFiles[0].text
    await import('data:text/javascript;base64,' + Buffer.from(`${code}\n// ${Math.random()}`).toString('base64'))
    const res = await handler(new Request('https://edge.example.com/lire-lien', { method: 'POST', headers: { authorization: 'Bearer test', 'content-type': 'application/json' }, body: JSON.stringify({ url: 'https://recette.example.com/crepes', ...corps }) }))
    return { statut: res.status, r: await res.json(), page: demande.split(/--- LA (?:RECETTE|PAGE) ---/)[1]?.replace(/\u00a0/g, ' ') ?? '' }
  } finally {
    globalThis.fetch = ancien
    ;[console.log, console.error] = [log, err]
    delete globalThis.Deno
    delete globalThis.__clientLienTest
  }
}

for (const [nom, html] of Object.entries(PAGES)) test(`une recette, ${nom} : rien ne manque`, async () => {
  const recette = await demander(html, { mode: 'recette' })
  const courses = await demander(html, { pour: 'courses' })
  for (const x of ING) (assert.ok(recette.page.includes(x), `recette : ${x}`), assert.ok(courses.page.includes(x), `courses : ${x}`))
  for (const x of PAS) assert.ok(recette.page.includes(x), x)
  // rangée par le site : elle s'affiche même quand l'IA ne répond pas
  if (!/blog|<form>/.test(nom)) {
    assert.equal(recette.statut, 200)
    assert.deepEqual(recette.r.ingredients[0], { nom: 'Farine', qty: 250, unit: 'g', placard: true })
    assert.deepEqual([recette.r.ingredients.length, recette.r.etapes.length, recette.r.titre, courses.r.articles.length], [5, 4, 'Pâte à crêpes', 5])
  }
})

test('sans l’IA, « 2 c. à soupe d’huile » reste une quantité et un ingrédient', async () => {
  const { ingredientSimple } = await loadTs('supabase/functions/lire-lien/pageRecette.ts')
  const lu = (t) => { const i = ingredientSimple(t); return [i.nom, i.qty, i.unit] }
  assert.deepEqual(lu('2 c. à soupe d’huile d’olive'), ['Huile d’olive', 2, 'cas'])
  assert.deepEqual(lu('1 cuillère à café de sel'), ['Sel', 1, 'cac'])
  assert.deepEqual(lu('1/2 citron'), ['Citron', 0.5, 'pce'])
  assert.deepEqual(lu('1 ½ kg de pommes de terre'), ['Pommes de terre', 1.5, 'kg'])
  assert.deepEqual(lu('2 gousses d\'ail'), ['Ail', 2, 'gousse'])
  assert.deepEqual(lu('3 œufs'), ['Œufs', 3, 'pce'])
  assert.deepEqual(lu('2 grosses courgettes'), ['Grosses courgettes', 2, 'pce'])
  assert.deepEqual(lu('0,5 l de lait'), ['Lait', 0.5, 'l'])
  assert.deepEqual(lu('Sel, poivre'), ['Sel, poivre', 0, ''])
})

test('un QR code : un lien, même sans « https:// » ; jamais un billet ni un Wi-Fi', async () => {
  const { lienDuCode, estLienCarte } = await loadTs('src/lib/lienImport.ts')
  assert.equal(lienDuCode('https://www.marmiton.org/r_12.aspx'), 'https://www.marmiton.org/r_12.aspx')
  assert.equal(lienDuCode('HTTPS://WWW.750G.COM/QUICHE.HTM'), 'https://www.750g.com/QUICHE.HTM')
  assert.equal(lienDuCode('www.750g.com/quiche.htm'), 'https://www.750g.com/quiche.htm')
  assert.equal(lienDuCode('holybelly.fr'), 'https://holybelly.fr/')
  for (const t of ['WIFI:T:WPA;S:Maison;P:secret123;;', '3017620422003', 'ABC123.XY', 'M1BLANCHART/ELISA E7X4KQ CDGNCE', 'BEGIN:VCARD\nFN:Léa\nURL:https://lea.fr\nEND:VCARD', 'mailto:a@b.fr', 'tel:+33612345678', '']) assert.equal(lienDuCode(t), '', t)
  assert.equal(estLienCarte('https://maps.app.goo.gl/R7KqgiwarAjE6a7s5'), true)
  assert.equal(estLienCarte('https://www.google.com/search?q=maps'), false)
})
