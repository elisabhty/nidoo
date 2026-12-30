import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
import { build } from 'esbuild'

test('la fonction lire-lien garde le prix et la photo de la variante exacte, sans demander les logos', async () => {
  const ancienFetch = globalThis.fetch
  let handler
  const appels = []
  const page = 'https://www.example.com/530?dwvar_MR530_style=MR530ASM'
  const exact = 'https://cdn.example.com/MR530ASM_main.png'
  const autre = 'https://cdn.example.com/MR530ABC_main.png'
  const logo = 'https://cdn.example.com/MR530ASM_logo.png'
  const n = new Uint8Array(300)
  n.set([137,80,78,71]); const d = new DataView(n.buffer); d.setUint32(16, 800); d.setUint32(20, 600)
  const html = '<meta property="og:image" content="'+logo+'"><script type="application/ld+json">'+JSON.stringify({
    '@type':'ProductGroup', hasVariant:[
      {'@type':'Product',sku:'MR530ABC',name:'New Balance 530 Bleu',image:autre,offers:{price:90,priceCurrency:'EUR'}},
      {'@type':'Product',sku:'MR530ASM',name:'New Balance 530 Turtledove',image:exact,offers:{price:120,priceCurrency:'EUR'}}
    ]
  })+'</script>'
  let cacheKey
  globalThis.__clientLienTest = {
    auth:{getUser:async()=>({data:{user:{id:'test'}}})},
    rpc:async()=>({data:null}),
    from:()=>({select(){return this},eq(k,v){if(k==='cle')cacheKey=v;return this},maybeSingle:async()=>({data:null}),gte:async()=>({count:0}),insert:async()=>({}),upsert:async()=>({})})
  }
  globalThis.Deno={env:{get:()=>undefined},serve:f=>{handler=f}}
  globalThis.fetch=async (u)=>{
    const href=String(u);appels.push(href)
    if(href===page)return new Response(html,{headers:{'content-type':'text/html'}})
    if(href===exact)return new Response(n,{headers:{'content-type':'image/png'}})
    throw Error('Requête imprévue : '+href)
  }
  try {
    const r=await build({entryPoints:[resolve('supabase/functions/lire-lien/index.ts')],bundle:true,write:false,format:'esm',target:'es2022',platform:'neutral',logLevel:'silent',plugins:[{
      name:'supabase-test',
      setup(b){b.onResolve({filter:/^jsr:/},()=>({path:'supabase',namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:'export const createClient=()=>globalThis.__clientLienTest',loader:'js'}))}
    }]})
    await import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'))
    const res=await handler(new Request('https://edge.example.com/lire-lien',{method:'POST',headers:{authorization:'Bearer test','content-type':'application/json'},body:JSON.stringify({url:page,mode:'texte'})}))
    assert.equal(res.status,200)
    const result=await res.json()
    assert.equal(result.produit.nom,'New Balance 530 Turtledove')
    assert.match(result.produit.prix,/120,00/)
    assert.equal(result.image,'data:image/png;base64,'+Buffer.from(n).toString('base64'))
    assert.deepEqual(appels,[page,exact])
    assert.ok(cacheKey.startsWith('texte4|'))
  } finally {
    globalThis.fetch=ancienFetch
    delete globalThis.Deno
    delete globalThis.__clientLienTest
  }
})

test('une fiche produit sans offre JSON-LD garde seulement un prix actuel explicite', async () => {
  const b = await build({entryPoints:[resolve('supabase/functions/lire-lien/texteLien.ts')], bundle:true, write:false, format:'esm', platform:'neutral', plugins:[{
    name:'acces-test', setup(b){b.onResolve({filter:/^\.\/acces\.ts$/},()=>({path:'acces',namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:'export const lienSur=x=>new URL(x)'}))}
  }]})
  const {texteDeLaPage} = await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'))
  const url = new URL('https://www.example.com/p/sac-gris/123')
  const head = '<script type="application/ld+json">'+JSON.stringify({'@type':'Product',name:'Sac gris'})+'</script>'
  const lire = (texte) => texteDeLaPage(head+'<main><h1>Sac gris</h1><p>'+texte+'</p></main>',url,url,null,(p,devise)=>p==null?'':String(p)+' '+devise)
  assert.equal(lire('Prix actuel 19,99 € Prix initial 29,99 € remise 33 %').produit.prix,'19.99 EUR')
  assert.equal(lire('Prix initial 29,99 €').produit.prix,'')
  assert.equal(lire('Prix actuel 19,99 € Prix actuel 25,99 €').produit.prix,'')
  const variante = new URL(url.href+'?sku=SKU-BLEU')
  const htmlVariante = '<script type="application/ld+json">'+JSON.stringify({'@type':'Product',name:'Sac bleu',sku:'SKU-BLEU'})+'</script><p>Prix actuel 19,99 €</p>'
  assert.equal(texteDeLaPage(htmlVariante,variante,url,null,(p,devise)=>p==null?'':String(p)+' '+devise).produit.prix,'', 'un prix général ne garantit pas la variante')
})

test('un carrousel Instagram retient les photos de sa publication exacte et jamais ses vidéos ou suggestions', async () => {
  const b = await build({entryPoints:[resolve('supabase/functions/lire-lien/texteLien.ts')], bundle:true, write:false, format:'esm', platform:'neutral', plugins:[{
    name:'acces-test', setup(b){b.onResolve({filter:/^\.\/acces\.ts$/},()=>({path:'acces',namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:'export const lienSur=x=>new URL(x)'}))}
  }]})
  const {photosInstagram} = await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'))
  const photo = (n) => ({media_type:1,image_versions2:{candidates:[{url:'https://scontent.cdninstagram.com/'+n+'-tiny.jpg',width:320},{url:'https://scontent.cdninstagram.com/'+n+'.jpg',width:1080}]}})
  const html = '<script type="application/json">'+JSON.stringify({data:{suggestions:[{code:'OTHER1',carousel_media:[photo('other'),photo('other2')]}],media:{code:'EXACT1',carousel_media:[photo('one'),{...photo('video'),media_type:2},photo('two')]}}})+'</script>'
  assert.deepEqual(photosInstagram(html,'EXACT1'), ['https://scontent.cdninstagram.com/one.jpg','https://scontent.cdninstagram.com/two.jpg'])
  assert.deepEqual(photosInstagram(html,'ABSENT1'), [])
})

test('une page qui déclare un produit garde son nom même si le JSON-LD manque, sans prix ou variante inventés', async () => {
  const b = await build({entryPoints:[resolve('supabase/functions/lire-lien/texteLien.ts')], bundle:true, write:false, format:'esm', platform:'neutral', plugins:[{
    name:'acces-test', setup(b){b.onResolve({filter:/^\.\/acces\.ts$/},()=>({path:'acces',namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:'export const lienSur=x=>new URL(x)'}))}
  }]})
  const {texteDeLaPage} = await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'))
  const url = new URL('https://boutique.example/p/lampe-ours')
  const html = '<meta property="og:type" content="product"><meta property="og:title" content="Lampe ours"><meta property="og:image" content="https://boutique.example/ours.jpg"><main>Lampe de chevet</main>'
  const p = texteDeLaPage(html,url,url,null,(p,d)=>p==null?'':String(p)+' '+d)
  assert.deepEqual(p.produit, { nom:'Lampe ours', prix:'' })
  const variante = new URL('https://boutique.example/p/lampe-ours?color=rose')
  assert.equal(texteDeLaPage(html,variante,url,null,()=> '').produit,null)
})

test('un menu web avec trois journées et liens internes donne les noms des repas, pas ceux de la navigation', async () => {
  const b = await build({entryPoints:[resolve('supabase/functions/lire-lien/texteLien.ts')], bundle:true, write:false, format:'esm', platform:'neutral', plugins:[{
    name:'acces-test', setup(b){b.onResolve({filter:/^\.\/acces\.ts$/},()=>({path:'acces',namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:'export const lienSur=x=>new URL(x)'}))}
  }]})
  const {texteDeLaPage} = await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'))
  const url = new URL('https://cuisine.example/2026/12/menu-de-la-semaine.html')
  const menu = '<meta property="og:title" content="Menu de la semaine : recettes faciles"><nav><h2>Lundi</h2><a href="/recettes/erreur">Plat de navigation</a></nav><article><h2>Lundi</h2><a href="/recettes/quiche">Quiche aux légumes</a><h2>Mardi</h2><a href="https://autre.example/recettes/erreur">Acheter des tomates</a><a href="/recettes/curry">Curry de légumes</a><h2>Mercredi</h2><a href="/2026/05/poisson.html">Poisson au four</a></article>'
  const r = texteDeLaPage(menu,url,url,null,()=> '')
  assert.deepEqual(r.menu,[{nom:'Quiche aux légumes',jour:0},{nom:'Curry de légumes',jour:1},{nom:'Poisson au four',jour:2}])
  const autre = menu.replace('Menu de la semaine : recettes faciles','Menu du restaurant')
  assert.equal(texteDeLaPage(autre,url,url,null,()=> '').menu,undefined)
})


test('les titres de jours en ligne importent un menu éditorial, pas une recette unique', async () => {
  const b = await build({entryPoints:[resolve('supabase/functions/lire-lien/texteLien.ts')], bundle:true, write:false, format:'esm', platform:'neutral', plugins:[{
    name:'acces-test', setup(b){b.onResolve({filter:/^\.\/acces\.ts$/},()=>({path:'acces',namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:'export const lienSur=x=>new URL(x)'}))}
  }]})
  const {texteDeLaPage} = await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'))
  const url = new URL('https://cuisine.example/dossiers/menu')
  const jours = '<article><h2>Lundi: Salade complète</h2><a href="/recettes/plat/salade">Salade aux légumes</a><h2>Mardi – Poulet</h2><a href="/recettes/plat/poulet">Poulet au citron</a><h2>Mercredi — Pâtes</h2><a href="/recettes/plat/pates">Pâtes au pesto</a><h2>Jeudi : Une idée</h2><p>Aucun lien vers un plat.</p></article>'
  const html = '<meta property="og:title" content="5 recettes faciles pour votre semaine">'+jours
  const p = texteDeLaPage(html,url,url,null,()=> '')
  assert.deepEqual(p.menu,[{nom:'Salade aux légumes',jour:0},{nom:'Poulet au citron',jour:1},{nom:'Pâtes au pesto',jour:2}])
  assert.equal(p.recette,null)
  assert.equal(texteDeLaPage(html.replace('5 recettes faciles pour votre semaine','Programme des ateliers cette semaine'),url,url,null,()=> '').menu,undefined)
})

test('le vrai titre affiché remplace le nom du lieu erroné dans Event.name sans modifier la date', async () => {
  const b = await build({entryPoints:[resolve('supabase/functions/lire-lien/texteLien.ts')], bundle:true, write:false, format:'esm', platform:'neutral', plugins:[{
    name:'acces-test', setup(b){b.onResolve({filter:/^\.\/acces\.ts$/},()=>({path:'acces',namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:'export const lienSur=x=>new URL(x)'}))}
  }]})
  const {texteDeLaPage} = await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'))
  const url = new URL('https://ville.example/evenements/dessin')
  const e = {'@type':'Event',name:'Bibliothèque du quartier',startDate:'2027-01-16T15:30:00+01:00',endDate:'2027-01-16T16:30:00+01:00',location:{name:'Bibliothèque du quartier',address:{streetAddress:'12 rue des Lilas',addressLocality:'Paris'}}}
  const html = (x,h1) => '<script type="application/ld+json">'+JSON.stringify(x)+'</script><h1>'+h1+'</h1>'
  const r = texteDeLaPage(html(e,'Atelier de dessin : les ombres'),url,url,null,()=> '')
  assert.equal(r.evenement.nom,'Atelier de dessin : les ombres')
  assert.equal(r.evenement.debut,e.startDate)
  assert.match(r.evenement.lieu,/Bibliothèque du quartier/)
  assert.equal(texteDeLaPage(html({...e,name:'Atelier de peinture'},'Autre titre de page'),url,url,null,()=> '').evenement.nom,'Atelier de peinture')
})

test('une sélection de recettes sans jour exige le nombre annoncé et ne reprend pas les suggestions', async () => {
  const b = await build({entryPoints:[resolve('supabase/functions/lire-lien/texteLien.ts')], bundle:true, write:false, format:'esm', platform:'neutral', plugins:[{
    name:'acces-test', setup(b){b.onResolve({filter:/^\.\/acces\.ts$/},()=>({path:'acces',namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:'export const lienSur=x=>new URL(x)'}))}
  }]})
  const {texteDeLaPage} = await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'))
  const url = new URL('https://cuisine.example/dossiers/idees')
  const h = '<meta property="og:title" content="3 idées de plats pour la semaine"><h1>3 idées de plats pour la semaine</h1><h2>Comment cuisiner plus vite ?</h2>'
  const li = '<a href="/recettes/plat/curry">Curry de légumes</a><a href="/recettes/plat/curry"><img src="curry.jpg"></a><a href="/recettes/plat/quiche">Quiche aux poireaux</a><a href="/recettes/plat/risotto">Risotto aux champignons</a><h2>Commentaires</h2><a href="/recettes/plat/autre">Poulet à la moutarde</a>'
  const r = texteDeLaPage(h+li,url,url,null,()=> '')
  assert.deepEqual(r.menu,[{nom:'Curry de légumes'},{nom:'Quiche aux poireaux'},{nom:'Risotto aux champignons'}])
  assert.equal(texteDeLaPage((h+li).replaceAll('3 idées','4 idées'),url,url,null,()=> '').menu,undefined)
  assert.equal(texteDeLaPage((h+li).replaceAll('3 idées de plats','3 activités pour enfants'),url,url,null,()=> '').menu,undefined)
})
