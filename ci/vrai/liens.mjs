// De vrais liens, ouverts par le vrai code du serveur, puis lus par le vrai code du téléphone.
import { writeFileSync } from 'node:fs'
import { loadTs } from '../../tests/loadTs.mjs'
const BRUTS = {}
const L = await loadTs('src/lib/lecture/lien.ts')
const poser = async (port, c) => { const t = Date.now(); try { const r = await fetch(`http://127.0.0.1:${port}`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer essai' }, body: JSON.stringify(c) }); return [r.status, await r.json().catch(() => null), Date.now() - t] } catch (e) { return [0, String(e), Date.now() - t] } }
const court = (x, n = 420) => JSON.stringify(x, (k, v) => (typeof v === 'string' && v.length > 130 ? `${v.slice(0, 130)}…(${v.length})` : v))?.slice(0, n)
const LIENS = {
  recette: ['https://www.marmiton.org/recettes/recette_quiche-lorraine_30283.aspx', 'https://www.750g.com/quiche-lorraine-r26.htm', 'https://meilleurduchef.com/fr/recette/quiche-lorraine.html', 'https://www.jardiner-malin.fr/recettes/quiche-lorraine.html', 'https://www.mesrecettes.leclerc/fr/pdf/recette/764', 'https://www.demotivateur.fr/food/recette-tiktok-des-pates-au-boursin-un-plat-express-et-gourmand-26354', 'https://www.ricardocuisine.com/recettes/5120-quiche-lorraine', 'https://www.bbcgoodfood.com/recipes/quiche-lorraine', 'https://www.consoglobe.com/recette-quiche-lorraine-cg', 'https://www.superprof.fr/blog/recette-cuisine-francaise-quiche-lardons/', 'https://www.demotivateur.fr/food/le-plat-viral-qui-fait-fondre-tout-le-monde-les-pates-a-la-feta-et-aux-tomates-roties-la-recette-pour-4-47612', 'https://www.mediamarkt.be/fr/content/cuisine/recettes/recette-quiche-lorraine', 'https://frenchmoments.eu/quiche-lorraine/', 'https://cookidoo.international/recipes/recipe/fr/r91213'],
  cadeau: ['https://www.decathlon.fr/p/velo-14-pouces-3-5-ans-100-arctic/145190/c227c5m8378533', 'https://www.decathlonpro.fr/learning-bike-4-6-escape-500-id-8901293.html', 'https://shop.roulezjeunesse.com/collections/categories/products/decathlon-btwin-discover-100-16-pouces', 'https://www.ikea.com/fr/fr/p/billy-bibliotheque-blanc-00263850/', 'https://www.lego.com/fr-fr/product/flower-bouquet-10280', 'https://www.fnac.com/a16150837/Le-Petit-Prince', 'https://www.amazon.fr/dp/2070612759'],
  evenement: ['https://www.fnacspectacles.com/magazine/concerts/carpenter-brut-en-concert-a-paris-zenith-le-13-mars-2027', 'https://www.fnacspectacles.com/magazine/concerts/feu-chatterton-concert', 'https://www.accorarena.com/fr/evenements', 'https://www.eventbrite.fr/d/france--paris/events/'],
  lieu: ['https://www.google.com/maps/place/Tour+Eiffel/@48.8583701,2.2944813,17z', 'https://maps.app.goo.gl/R7KqgiwarAjE6a7s5', 'https://maps.apple.com/?q=Mus%C3%A9e+du+Louvre&ll=48.8606,2.3376', 'https://www.parczoologiquedeparis.fr/', 'https://www.chezjanou.com/'],
}
// de vraies vidéos, prises dans des articles qui les montrent
const lire = async (u) => { try { return await (await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15' } })).text() } catch { return '' } }
const videos = new Set()
for (const a of ['https://www.demotivateur.fr/food/recette-tiktok-des-pates-au-boursin-un-plat-express-et-gourmand-26354', 'https://www.konbini.com/food/apres-la-feta-on-a-essaye-la-nouvelle-recette-de-pates-qui-rend-zinzin-tiktok/', 'https://www.parismatch.be/lifestyle/food/2021/10/19/creamy-avocado-pasta-voici-comment-recreer-la-recette-virale-de-tiktok-NV6CI7AASRBTHFRZDHJK375BY4/', 'https://www.parismatch.be/lifestyle/food/2023/01/16/la-recette-de-la-semaine-les-pasta-chips-la-tendance-food-tout-droit-venue-de-tiktok-ZCKBXEROZ5C7FINLP5QDU4FVM4/', 'https://www.narcity.com/fr/montreal/jai-test-les-pasta-chips-sur-tiktok-et-voici-ce-que-jen-pense', 'https://www.konbini.com/food/cuisson-en-sachet-pates-crues-et-boconese-mais-pourquoi-tiktok-fait-nimporte-quoi-avec-les-pates-en-ce-moment/']) { const h = await lire(a); let n = 0; for (const m of h.matchAll(/https?:\\?\/\\?\/(?:www\.)?(?:tiktok\.com\\?\/@[\w.]+\\?\/video\\?\/\d+|instagram\.com\\?\/(?:p|reel)\\?\/[\w-]+)/g)) { const u = m[0].replace(/\\/g, ''); if (!videos.has(u) && n++ < 2) videos.add(u) } console.log('article', h.length, n) }
LIENS.recette.push(...videos)
for (const [genre, liste] of Object.entries(LIENS)) for (const url of liste) {
  const [s, r, ms] = await poser(8001, { url, mode: 'texte' })
  BRUTS[url] = { genre, s, r: r && { ...r, image: r.image ? 'oui' : null, ...(r.carte ? { carte: { ...r.carte, image: null } } : {}) } }
  let lu = null
  if (s === 200) try {
    if (genre === 'recette') { const x = L.recetteDe(r); lu = x && { nom: x.nom, parts: x.parts, minutes: x.minutes, ingredients: x.ingredients?.map((i) => `${i.qty ?? ''}${i.unit ?? ''} ${i.nom}`), etapes: x.etapes?.length } }
    if (genre === 'cadeau') { const x = L.lectureDe(r, 'wishlist'); lu = { pour: x.pour, titre: x.titre, cadeaux: x.cadeaux, image: !!x.image } }
    if (genre === 'evenement') { const x = L.evenementDe(r); lu = { genre: x.genre, titre: x.titre, date: x.date, heure: x.heure, lieu: x.lieu } }
    if (genre === 'lieu') { const x = L.envieDe(r); lu = { genre: x.genre, titre: x.titre, adresse: x.adresse } }
  } catch (e) { lu = 'ECHEC ' + e.message }
  console.log(`\n[${genre}] ${url}\n  serveur ${s} en ${ms} ms ${s === 200 ? '' : court(r)}\n  → ${court(lu, 700)}`)
  if (s === 200 && process.env.DETAIL) console.log('  brut', court(r, 900))
}
writeFileSync('bruts.json', JSON.stringify(BRUTS, null, 1))
console.log('\n===== Aperçus du fil')
for (const url of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://www.marmiton.org/recettes/recette_quiche-lorraine_30283.aspx', 'https://www.ikea.com/fr/fr/p/billy-bibliotheque-blanc-00263850/', 'https://www.tiktok.com/@scout2015/video/6718335390845095173', 'https://www.instagram.com/nasa/', 'https://www.lemonde.fr/']) { const [s, r, ms] = await poser(8001, { url, mode: 'apercu' }); console.log(url, s, ms, 'ms', court({ ...r, image: r?.image ? 'oui' : null }, 300)) }
console.log('\n===== Codes-barres')
for (const [quoi, code] of [['Nutella', '3017620422003'], ['Le Petit Prince', '9782070612758'], ['Crème La Roche-Posay', '3337875597197'], ['Coca-Cola', '5449000000996'], ['un livre jeunesse', '9782211223751'], ['Lego', '5702016617382'], ['code du magasin', '2000000000008'], ['Harry Potter', '9782070584628'], ['Tintin', '9782203001152'], ['Astérix', '9782864972471'], ['roman anglais', '9780747532743'], ['lait', '3428271940011'], ['Evian', '3068320055008'], ['doudou inconnu', '3700335244443']]) { const [s, r, ms] = await poser(8002, { code }); console.log(quoi, code, s, ms, 'ms', court(r, 260)) }

console.log('\n===== Livres : qui répond ?')
for (const isbn of ['9782070612758', '9782211223751', '9782070584628', '9782203001152', '9782754822367']) for (const [n, u] of [['google', `https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}&maxResults=1`], ['openlibrary', `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`], ['bnf', `https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&recordSchema=dublincore&maximumRecords=1&query=bib.isbn%20all%20%22${isbn}%22`]]) { try { const t = Date.now(), r = await fetch(u), x = await r.text(); console.log(isbn, n, r.status, Date.now() - t, 'ms', n === 'bnf' ? [...x.matchAll(/<dc:(title|creator)>([^<]*)/g)].map((m) => m[2]).join(' / ').slice(0, 200) : x.replace(/\s+/g, ' ').slice(0, 160)) } catch (e) { console.log(isbn, n, String(e)) } }
