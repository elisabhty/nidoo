import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const b = await build({entryPoints:[resolve('supabase/functions/lire-lien/texteLien.ts')], bundle:true, write:false, format:'esm', platform:'neutral', plugins:[{
  name:'acces-test', setup(b){b.onResolve({filter:/^\.\/acces\.ts$/},()=>({path:'acces',namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:'export const lienSur=x=>new URL(x)'}))}
}]})
const {texteDeLaPage} = await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'))
const X = await loadTs('tests/lectureEtrangere.entree.ts')
const M = await loadTs('src/lib/menus.ts',{sansReact:true})
const L = await loadTs('src/lib/lienImport.ts')
const T = (html,url='https://cuisine.example/article',final=url) => ({...texteDeLaPage(html,new URL(url),new URL(final),null,()=>''),image:null,paroles:''})
const meta=(x)=>'<meta property="og:title" content="'+x+'"><h1>'+x+'</h1>'
const ld=(o)=>'<script type="application/ld+json">'+JSON.stringify(o)+'</script>'
const now=new Date('2026-12-30T12:00:00')
const menu=(t)=>X.lectureDuLien(t,'courses',now)
const a=(slug,nom)=>'<a href="/recetas-de-pasta/'+slug+'">'+nom+'</a>'

test('un menu espagnol distingue explicitement le midi du soir même si le libellé est en texte simple',()=>{
  const j=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo']
  const h=meta('Recetas para el menú semanal')+j.map((x,i)=>'<h2>'+x+'</h2><ul><li><strong>Comida.</strong> '+a('principal-'+i,'Plat principal '+i)+' con '+a('accompagnement-'+i,'Riz blanc '+i)+'</li><li>Cena. '+a('diner-'+i,'Plat du soir '+i)+'</li></ul>').join('')
  const p=menu(T(h))
  assert.equal(p.vers,'plats')
  assert.equal(p.plats.length,14)
  assert.deepEqual(p.plats.map(x=>[x.jour,x.repas]),j.flatMap((_,i)=>[[i,'midi'],[i,'soir']]))
  assert.ok(p.plats.every(x=>!x.nom.includes('Riz blanc')))
})
test('un recueil mensuel garde les plats principaux, pas une recette de base incluse dans l’article',()=>{
  const h=meta('22 menús para todo el mes')+ld({'@type':'Recipe',name:'Recette de base',recipeIngredient:['100 g pommes','2 œufs'],recipeInstructions:['Mélanger.']})+Array.from({length:22},(_,i)=>'<ul><li><strong>Primer plato</strong>. '+a('entree-'+i,'Entrée numéro '+i)+'</li><li><strong>Segundo plato</strong>. '+a('plat-'+i,'Plat principal '+i)+'</li><li><strong>Postre</strong>. '+a('dessert-'+i,'Dessert numéro '+i)+'</li></ul>').join('')
  const r=T(h), p=menu(r)
  assert.equal(r.recette,null)
  assert.equal(p.vers,'plats')
  assert.equal(p.plats.length,22)
  assert.ok(p.plats.every(x=>!('jour'in x)&&!('repas'in x)))
})
test('les titres des cinq fiches donnent les noms même si le lien dit View Recipe',()=>{
  const h=meta('5 High-Protein Recipes To Make')+Array.from({length:5},(_,i)=>'<h2>Recipe name '+i+'</h2><a href="/food-recipe-'+(100+i)+'">View Recipe</a>').join('')+'<a href="/recipes/84/healthy-recipes/">Healthy Recipes</a><h2>You’ll Also Love</h2><a href="/different-recipe-999">View Recipe</a>'
  const p=menu(T(h))
  assert.equal(p.vers,'plats')
  assert.equal(p.plats.length,5)
  assert.deepEqual(p.plats.map(x=>x.nom),Array.from({length:5},(_,i)=>'Recipe name '+i))
})
test('un hébergement avec Product de référencement reste un lieu, pas un cadeau',()=>{
  const h=meta('Appartement à Paris')+ld({'@type':'VacationRental',name:'Appartement familial',address:{addressLocality:'Paris'}})+ld({'@type':'Product',name:'Appartement familial',offers:{price:150,priceCurrency:'EUR'}})
  const r=T(h,'https://locations.example/sejour')
  assert.equal(r.produit,null)
  assert.deepEqual(r.endroit,{nom:'Appartement familial',adresse:'Paris',genre:'lieu'})
  assert.equal(menu(r).vers,'lieu')
  assert.equal(menu(r).cadeaux.length,0)
})
test('le calendrier d’un guide ne transforme pas le guide en un rendez-vous unique',()=>{
  const events='<section itemscope itemtype="https://schema.org/Event"><meta itemprop="startDate" content="2027-01-01T00:00:00+01:00"><meta itemprop="endDate" content="2027-01-03T00:00:00+01:00"></section>'
  const r=T(meta('Que faire avec les enfants ce week-end ?')+events,'https://sorties.example/guides/weekend')
  assert.equal(r.guide,true)
  assert.equal(r.evenement,null)
  assert.equal(menu(r).vers,'lieu')
  assert.equal(X.evenementDuLien(r,now).date,'')
})
test('le catalogue de cadeaux n’est ni un cadeau précis ni une fête à inscrire au calendrier',()=>{
  const r=T(meta('Cadeaux pour la Fête des fleurs')+ld({'@type':'ItemList',itemListElement:[{'@type':'ListItem',position:1,url:'https://boutique.example/p/rose'}]}),'https://boutique.example/cadeaux')
  assert.equal(r.catalogue,true)
  assert.equal(menu(r).pour,'rien')
  assert.equal(menu(r).vers,undefined)
  assert.equal(X.evenementDuLien(r,now).date,'')
})
test('la date microdonnée de spectacle au changement d’année prévaut sur celle de publication',()=>{
  const h=meta('Le spectacle des lapins du 26 décembre au 3 janvier 2027')+'<meta property="article:published_time" content="2026-12-15">'+
    '<section itemscope itemtype="https://schema.org/Event"><meta itemprop="startDate" content="2026-12-26T00:00:00+01:00"><meta itemprop="endDate" content="2027-01-03T00:00:00+01:00"><p><span itemprop="location" itemscope itemtype="http://schema.org/Place"><span itemprop="name">Le Théâtre</span><span itemprop="streetAddress">12 rue des Lilas</span><span itemprop="postalCode">75009</span><span itemprop="addressLocality">Paris</span></span></p></section>'
  const r=T(h,'https://sorties.example/article/lapins')
  assert.deepEqual(r.evenement,{nom:'Le spectacle des lapins',debut:'2026-12-26T00:00:00+01:00',fin:'2027-01-03T00:00:00+01:00',lieu:'Le Théâtre, 12 rue des Lilas, 75009 Paris',genre:'Event'})
  const evt=X.evenementDuLien(r,now)
  assert.equal(evt.date,'2026-12-26');assert.equal(evt.date_fin,'2027-01-03');assert.equal(evt.heure,'');assert.equal(menu(r).vers,'evenement')
  assert.equal(T(h+'<section itemtype="https://schema.org/Event"></section>').evenement,null)
})
test('les liens raccourcis se classent par la destination et les parenthèses font parfois partie du lien',()=>{
  const r=T(meta('Une fiche produit')+ld({'@type':'Product',name:'Chaise rose'}),'https://bit.ly/abcd','https://vendeur.example/p/chaise')
  assert.equal(r.site,'vendeur.example')
  assert.equal(menu(r).pour,'wishlist')
  assert.equal(L.lienDans('Regarde maps.app.goo.gl/abc'), 'https://maps.app.goo.gl/abc')
  assert.equal(L.lienDans('(https://exemple.fr/recette_(simple))'), 'https://exemple.fr/recette_(simple)')
  assert.equal(L.lienDans('https://a:b@exemple.fr/x'), null)
})
test('les déjeuners et dîners ont leur créneau explicite et aucun ajout vide n’est annoncé',()=>{
  const libres=[{jour:'2027-01-04',repas:'midi'},{jour:'2027-01-04',repas:'soir'},{jour:'2027-01-05',repas:'soir'}]
  const p=M.placerRepas([{jour:0,repas:'midi'},{jour:0,repas:'soir'},{jour:1,repas:'midi'},{}],libres)
  assert.deepEqual(p,[libres[0],libres[1],null,libres[2]])
  assert.deepEqual(M.placerRepas([{repas:'midi'}],libres.slice(1)),[null])
  const composant=readFileSync('src/components/ideesRepas.tsx','utf8')
  assert.match(composant,/if \(envoi !== 'non' \|\| !places\) return/)
  assert.match(composant,/\!places \|\| \!libres/)
})

test('un catalogue avec des Product inclus ne prend pas le premier, mais une fiche exacte écarte les suggestions',()=>{
  const produits=[{'@type':'Product',name:'Peluche verte',url:'https://boutique.example/p/vert',image:'https://boutique.example/vert.jpg'},{'@type':'Product',name:'Peluche rose',url:'https://boutique.example/p/rose',image:'https://boutique.example/rose.jpg'}]
  const h=meta('Cadeaux pour la famille')+ld([{'@type':'ItemList',itemListElement:produits.map(x=>({url:x.url}))},...produits])
  const c=T(h,'https://boutique.example/cadeaux')
  assert.equal(c.catalogue,true);assert.equal(c.produit,null);assert.equal(menu(c).pour,'rien')
  const r=T(meta('Peluche rose | Boutique')+ld(produits),'https://boutique.example/p/rose')
  assert.equal(r.produit.nom,'Peluche rose')
  assert.equal(r.srcProduit?.[0],'https://boutique.example/rose.jpg')
})
