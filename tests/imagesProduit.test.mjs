import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { indicesVariante, choisirProduit, imagesProduit, imageParasite, dimensionsImage, photoProduitValide, titreProduit } = await loadTs('supabase/functions/lire-lien/imagesProduit.ts')
const base = new URL('https://www.example.com/530/MR530.html?dwvar_MR530-46991-PMG-EMEA_style=MR530ASM')
const correct = 'https://cdn.example.com/products/MR530ASM_2.jpg'
const mauvais = 'https://cdn.example.com/products/MR530ABC_2.jpg'

test('le code style peut venir de dwvar, color, sku ou du lien après redirection', () => {
  assert.deepEqual(indicesVariante(base), [{valeur:'MR530ASM',poids:100}])
  assert.deepEqual(indicesVariante(new URL('https://example.com/p?dwvar_abc_color=navy&sku=AB1234')), [{valeur:'AB1234',poids:100},{valeur:'navy',poids:75}])
  assert.equal(indicesVariante(new URL('https://example.com/p?utm_source=abc&size=40')).length,0)
})

test('la photo exacte passe avant OG, logo, autre variante et vignette', () => {
  const html = `<img src="${mauvais}"><img src="https://cdn.example.com/logo/MR530ASM.png"><img src="https://cdn.example.com/MR530ASM_50x50.jpg"><img data-zoom-image="${correct}"><img src="https://cdn.example.com/MR530ASM_thumb.png" width="60" height="60">`
  const images = imagesProduit(html,base,[],[mauvais],indicesVariante(base))
  assert.equal(images[0].url,correct)
  assert.ok(images.every(x=>!x.url.includes('logo')&&!x.url.includes('MR530ABC')&&!x.url.includes('50x50')))
})

test('les variantes JSON-LD sélectionnent la bonne référence et les URLs d’image relatives', () => {
  const produits = [{sku:'MR530ABC',image:mauvais},{sku:'MR530ASM',name:'530 Turtledove',image:[{url:'/photo/turtledove.webp'},'/photo/turtledove-2.webp']}]
  assert.equal(choisirProduit(produits, indicesVariante(base)).sku,'MR530ASM')
  const images = imagesProduit('',base,produits,[mauvais],indicesVariante(base))
  assert.equal(images[0].url,'https://www.example.com/photo/turtledove.webp')
  assert.equal(images.length,2)
})

test('si le bon coloris ne peut pas être confirmé, aucune image de remplacement trompeuse', () => {
  assert.deepEqual(imagesProduit('<img src="'+mauvais+'">',base,[{sku:'MR530ABC',image:mauvais}],[mauvais],indicesVariante(base)),[])
  assert.equal(imageParasite(new URL('https://cdn.example.com/products/navy_iconic_sneakers.jpg')),false)
  for(const path of ['/brand/logo.svg','/shop/paypal.png','/image?width=40','/favicon.ico','/products/sprite.png','/products/80x80.png']) assert.equal(imageParasite(new URL('https://cdn.example.com'+path)),true,path)
})

test('les images embarquées et srcset de produit sont examinés', () => {
  const html='<script>{"photo":"https:\\/\\/cdn.example.com\\/products\\/MR530ASM_main.jpg"}</script><source srcset="/products/MR530ASM_small.jpg 1x,/products/MR530ASM_large.jpg 2x">'
  const images=imagesProduit(html,base,[],[],indicesVariante(base))
  assert.ok(images.some(x=>x.url==='https://cdn.example.com/products/MR530ASM_main.jpg'))
  assert.ok(images.some(x=>x.url==='https://www.example.com/products/MR530ASM_large.jpg'))
  assert.ok(images[0].url.includes('large') || images[0].url.includes('main'))
})

test('les dimensions réelles rejettent tracking, petites vignettes et bannières', () => {
  function png(w,h){const b=new Uint8Array(24);b.set([137,80,78,71]);const v=new DataView(b.buffer);v.setUint32(16,w);v.setUint32(20,h);return b}
  assert.deepEqual(dimensionsImage(png(800,600)),{largeur:800,hauteur:600})
  assert.equal(photoProduitValide(png(1,1)),false)
  assert.equal(photoProduitValide(png(80,80)),false)
  assert.equal(photoProduitValide(png(2000,150)),false)
  assert.equal(photoProduitValide(png(800,600)),true)
  assert.equal(photoProduitValide(new Uint8Array(100)),false)
})

test('un titre de chaussure lisible sans perdre le modèle ou le coloris', () => {
  assert.equal(titreProduit('New Balance 530 Turtledove – Chaussures Unisexe | New Balance'),'New Balance 530 Turtledove')
  assert.equal(titreProduit('New Balance 530'),'New Balance 530')
})

test('un coloris identique ne suffit pas quand une référence de style précise est fournie', () => {
  const b = new URL('https://example.com/p?style=MR530ASM&color=navy')
  const im = imagesProduit('<img src="https://cdn.example.com/products/MR530ABC_navy.jpg"><img src="https://cdn.example.com/products/MR530ASM_navy.jpg">',b,[],[],indicesVariante(b))
  assert.equal(im.length,1)
  assert.ok(im[0].url.includes('MR530ASM'))
})
