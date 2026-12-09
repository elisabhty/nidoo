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
    const res=await handler(new Request('https://edge.example.com/lire-lien',{method:'POST',headers:{authorization:'Bearer test','content-type':'application/json'},body:JSON.stringify({url:page,pour:'wishlist'})}))
    assert.equal(res.status,200)
    const result=await res.json()
    assert.equal(result.pour,'wishlist')
    assert.equal(result.cadeaux[0].nom,'New Balance 530 Turtledove')
    assert.match(result.cadeaux[0].prix,/120,00/)
    assert.equal(result.image,'data:image/png;base64,'+Buffer.from(n).toString('base64'))
    assert.deepEqual(appels,[page,exact])
    assert.ok(cacheKey.startsWith('v2|wishlist|'))
  } finally {
    globalThis.fetch=ancienFetch
    delete globalThis.Deno
    delete globalThis.__clientLienTest
  }
})
