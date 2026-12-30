import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
import { alimentsDits } from '../scripts/langues-dico.mjs'
const X=await loadTs('tests/lectureEtrangere.entree.ts')
const L=await loadTs('src/lib/lienImport.ts')
const table=alimentsDits(),cols=['en','es','pt','it','de']
X.reglerLecture({langue:'fr',dit:x=>x,mots:Object.fromEntries(['es','pt','it','de'].map(c=>[c,X.lexiqueDe(c,f=>table[f[0].toUpperCase()+f.slice(1)]?.[cols.indexOf(c)]||null).vers]))})
const R=(nom,ingredients,etapes,parts='',minutes=0,extra={})=>({
  site:'recettes.example',lien:'https://recettes.example/recette',titre:nom,legende:'',paroles:'',auteur:'',image:null,lieu:null,page:'',adresse:'',produit:null,endroit:null,evenement:null,
  recette:{nom,ingredients,etapes,parts,minutes,...extra}
})
const ing=(r,re)=>r.ingredients.find(x=>re.test(x.nom))
test('portugais : portions explicites, fraction mixte et cuillères qualifiées entre parenthèses',()=>{
  const r=X.recetteDuLien(R('Bolo de cenoura',['3 cenouras médias','2 e 1/2 xícaras (chá) de farinha de trigo','1 colher (sopa) de fermento em pó','1 colher (chá) de manteiga','2 ovos'],['Misture a farinha e os ovos.','Asse no forno por 40 minutos.'],'8 porções',40))
  assert.equal(r.parts,8);assert.equal(r.minutes,40);assert.equal(r.partsEstimees,undefined)
  assert.equal(ing(r,/farine/i).qty,315);assert.equal(ing(r,/farine/i).unit,'g')
  assert.equal(ing(r,/levure chimique/i).unit,'cas');assert.equal(ing(r,/beurre/i).unit,'cac')
})
test('un bouillon dilué garde le demi-cube, l’eau et le sel et poivre séparément',()=>{
  const r=X.recetteDuLien(R('Moqueca de frango',['1 kg de peito de frango','1/2 cubo de caldo de galinha diluido em uma xícara de chá de água','sal e pimenta do reino á gosto'],['Cozinhe o frango com o caldo.'],'6 porções',25))
  assert.equal(r.parts,6);assert.equal(ing(r,/cube de bouillon/i).qty,0.5)
  assert.equal(ing(r,/^eau$/i).qty,24);assert.equal(ing(r,/^eau$/i).unit,'cl')
  assert.ok(ing(r,/^sel$/i));assert.ok(ing(r,/^poivre$/i))
})
test('un champ count espagnol ne devient pas un ingrédient, une gousse et un demi-poivron restent distincts',()=>{
  const r=X.recetteDuLien(R('Arroz con pollo',['180g Arroz redondo','200g Pechuga de pollo','1count Diente de ajo','0.5count Pimiento rojo','750ml Caldo de pollo','1count Cebolleta'],['Añade el arroz y el pollo. Cocina con caldo.'],'2',55))
  assert.equal(r.parts,2)
  assert.equal(ing(r,/^ail$/i).unit,'gousse')
  assert.equal(ing(r,/poivron rouge/i).qty,0.5)
  assert.equal(ing(r,/bouillon de volaille/i).qty,750)
  assert.ok(r.ingredients.every(i=>!/^count/i.test(i.nom)))
})
test('une ligne de haricots edamame avec texte collé ne devient jamais une quantité d’avocats',()=>{
  const r=X.recetteDuLien(R('Salmon Bowls',['4 salmon fillets','2 cups shelled edamame, prepared according to package directions, warm 1-2 avocados, peeled and diced','1 avocados, peeled and diced','1 pint grape or cherry tomatoes'],['Cook the salmon and serve with the edamame.'],'4',30))
  assert.equal(ing(r,/edamame/i).qty,280); assert.equal(ing(r,/avocat/i).qty,1)
  assert.equal(ing(r,/tomate/i).qty,48); assert.equal(ing(r,/tomate/i).unit,'cl')
})
test('les quantités allemandes gardent pots, gousses et poireau ; la crème aigre n’est pas de la crème liquide',()=>{
  const r=X.recetteDuLien(R('Kartoffelauflauf',['1 kg Kartoffeln','1 große Knoblauchzehe(n)','1 Stange/n Lauch','1 Becher saure Sahne','1 Pck. Käse'],['Kartoffeln kochen und mit Sahne backen.'],'4 Portionen',60))
  assert.equal(ing(r,/^ail$/i).unit,'gousse');assert.ok(ing(r,/poireau/i))
  assert.equal(ing(r,/crème fraîche/i).unit,'pot')
  assert.ok(!ing(r,/crème liquide/i));assert.ok(ing(r,/fromage/i))
})
test('les répétitions réellement présentes dans la fiche et les ingrédients au-delà du 40e sont conservés',()=>{
  const ingredients=Array.from({length:45},(_,i)=>`${i+1} g de farine`)
  ingredients.push('20 g de farine')
  const r=X.recetteDuLien(R('Gâteau',ingredients,['Mélangez et cuire au four 20 minutes.'],'10',30))
  assert.equal(r.ingredients.length,46)
  assert.equal(r.ingredients.filter(x=>x.qty===20).length,2)
  const courses=L.articlesPourCourses({articles:Array.from({length:35},(_,i)=>({nom:'Produit '+i,qte:'1'}))})
  assert.equal(courses.length,35)
})
test('la cuisson et le temps source sont exacts ; une valeur de secours est marquée comme estimation',()=>{
  const r=X.recetteDuLien(R('Soupe',['3 carottes','1 pomme de terre'],['Cuisez 20 minutes.'], '',0))
  assert.equal(r.partsEstimees,true);assert.equal(r.minutesEstimees,true)
  const q=X.recetteDuLien(R('Soupe',['3 carottes','1 pomme de terre'],['Cuisez 20 minutes.'],'6',25))
  assert.equal(q.parts,6);assert.equal(q.minutes,25);assert.equal(q.minutesEstimees,undefined)
  const p=X.recetteDuLien(R('Soupe',['3 carottes','1 pomme de terre'],['Cuisez 20 minutes.'],'6',20,{minutesEstimees:true}))
  assert.equal(p.minutesEstimees,true)
})
test('une longue étape ne perd ni sa fin ni ses températures lors de la lecture, traduction ou sauvegarde',()=>{
  const longue=Array.from({length:14},(_,i)=>`Mélange doucement la préparation numéro ${i} pendant 2 minutes, puis remue.`).join(' ')+' Enfourne à 180 °C pendant 35 minutes.'
  const r=X.recetteDuLien(R('Gâteau',['200 g de farine','2 oeufs'],[longue],'6',70))
  assert.match(r.etapes.join(' '),/180\s*°C.*35\s*min/i)
  const ui=readFileSync('src/components/importerRecette.tsx','utf8'), traduction=readFileSync('src/lib/traduction.ts','utf8')
  assert.doesNotMatch(ui,/etapes: b\.etapes[^\n]*slice\(0, 400\)/)
  assert.doesNotMatch(traduction,/etapes: r\.etapes[^\n]*slice\(0, 400\)/)
  assert.match(ui,/quantiteDuBrouillon\(i\)/)
})

test('les boîtes ne deviennent pas des pièces et un quart de cuillère ne double pas en mode cuisine importé',async()=>{
  const r=X.recetteDuLien(R('Bean stew',['2 cans blackbeans, drained','1/4 teaspoon salt','1 cup tomato sauce'],['Cook the beans with the sauce.'],'4',30))
  assert.equal(ing(r,/haricot noir/i).unit,'boite')
  assert.equal(ing(r,/haricot noir/i).qty,2)
  const M=await loadTs('src/lib/recettes.ts')
  assert.equal(M.ligneDe({nom:'Sel',qty:0.25,unit:'cac',placard:true},1,1,true).besoin,'0,25 cuillère à café')
  const b=M.ligneDe({nom:'Haricots noirs',qty:2,unit:'boite'},1,1,true)
  assert.equal(b.besoin,'2 boîtes');assert.equal(b.qte,'2 boîtes')
})

test('quantités modifiées : fractions mixtes, mesures et garde-fou contre une saisie inconnue',async()=>{
  const Q=await loadTs('src/lib/recettesAjoutees.ts',{sansReact:true})
  const cuillere={qty:2.5,unit:'cas'}
  for(const saisie of ['2½ c. à soupe','2 ½ c. à soupe','2 1/2 c. à soupe','2 1⁄2 c. à soupe','2,5 c. à soupe','2 1/2 tbsp','2½ cucharadas','2,5 colheres de sopa','2½ cucchiai','2½ EL']){
    assert.deepEqual(Q.quantiteDuBrouillon({qte:saisie}),cuillere,saisie)
    assert.deepEqual(Q.lireQuantite(saisie),cuillere,saisie)
  }
  for(const [saisie,qte] of [['¼ c. à café',{qty:0.25,unit:'cac'}],['1,5 l',{qty:1.5,unit:'l'}],['2 boîtes',{qty:2,unit:'boite'}],['3',{qty:3,unit:'pce'}],['',{qty:0,unit:''}]]) {
    assert.deepEqual(Q.quantiteDuBrouillon({qte:saisie}),qte,saisie)
  }
  for(const saisie of ['2 oz','1/0 g','2 1/0 c. à soupe','1//2 g','-2 g','2 à 3 g','sans unité']){
    assert.equal(Q.quantiteDuBrouillon({qte:saisie}),null,saisie)
    assert.ok(Number.isFinite(Q.lireQuantite(saisie).qty))
  }
  // La saisie importée non modifiée reste exacte, même après localisation/arrondi du champ.
  assert.deepEqual(Q.quantiteDuBrouillon({qte:'0,33 teaspoon',vrai:{ditQte:'0,33 teaspoon',qty:1/3,unit:'cac'}}),{qty:1/3,unit:'cac'})
  const ui=readFileSync('src/components/importerRecette.tsx','utf8')
  assert.match(ui,/quantitesInvalides\.size === 0/)
  assert.match(ui,/if \(!b \|\| !final \|\| !pret/)
  assert.match(ui,/aria-invalid=\{quantitesInvalides\.has\(i\.cle\)\}/)
})
test('un ingrédient modifié puis enregistré et relu garde ses 2,5 cuillères en cuisine',async()=>{
  const Q=await loadTs('src/lib/recettesAjoutees.ts',{sansReact:true})
  const M=await loadTs('src/lib/recettes.ts')
  const original={nom:'Huile',qty:1,unit:'cas',placard:true}
  const edited=Q.quantiteDuBrouillon({qte:'2½ c. à soupe',vrai:{ditQte:'1 c. à soupe',qty:1,unit:'cas'}})
  const id='recette-fictive'
  const saved=JSON.parse(JSON.stringify({id,recette:{nom:'Recette fictive',emoji:'🍽️',cat:'quotidien',plat:false,parts:4,minutes:20,ingredients:[{...original,...edited}],etapes:['Mélangez.']}}))
  assert.equal(saved.id,id)
  assert.equal(Q.ecrireQuantite(saved.recette.ingredients[0].qty,saved.recette.ingredients[0].unit),'2,5 c. à soupe')
  const reopened=Q.enRecette(saved)
  const ingredient=reopened.ingredients[0]
  assert.equal(ingredient.qty,0.625)
  assert.equal(ingredient.unit,'cas')
  assert.match(M.ligneDe(ingredient,4,1,true).besoin,/^2,5 cuillères? à soupe$/)
})
