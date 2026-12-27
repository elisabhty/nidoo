// Lire un lien sans IA (Elisa, 26 déc.) : le serveur rapporte ce que la page dit (légende, sous-titres, lieu), le téléphone
// en fait une recette, une envie ou un événement. Les textes sont inventés, sur le modèle de ce qu'on croise vraiment.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { loadTs } from './loadTs.mjs'
const { recetteDuLien, envieDuLien, evenementDuLien, lectureDuLien, recetteDe } = await loadTs('src/lib/lecture/lien.ts')
// (le client Supabase, importé par la fonction, est remplacé par un faux)
const sansClient = { name: 'supabase-test', setup(b) { b.onResolve({ filter: /^jsr:/ }, () => ({ path: 'supabase', namespace: 'mock' })); b.onLoad({ filter: /.*/, namespace: 'mock' }, () => ({ contents: 'export const createClient=()=>globalThis.__clientLienTest;export const encodeBase64=(x)=>Buffer.from(x).toString("base64")', loader: 'js' })) } }
const charger = async (chemin) => { const r = await build({ entryPoints: [resolve(chemin)], bundle: true, write: false, format: 'esm', target: 'es2022', platform: 'neutral', logLevel: 'silent', plugins: [sansClient] }); return import(`data:text/javascript;base64,${Buffer.from(`${r.outputFiles[0].text}\n//${Math.random()}`).toString('base64')}`) }
globalThis.Deno = { env: { get: () => undefined }, serve: () => {} }
const { parolesDe, texteDeLaPage } = await charger('supabase/functions/lire-lien/texteLien.ts')

const VIDE = { site: 'tiktok.com', lien: 'https://www.tiktok.com/@x/video/1', titre: '', auteur: '', image: null, legende: '', paroles: '', lieu: null, page: '', adresse: '', recette: null, produit: null, endroit: null, evenement: null }
const lien = (plus) => ({ ...VIDE, ...plus })
const noms = (r) => r.ingredients.map((i) => i.nom)

test('une recette écrite dans la légende, tout sur une ligne', () => {
  const r = recetteDuLien(lien({ legende: 'Cookies au chocolat 🍪 Ingrédients : 200g de farine 100g de beurre mou 1 œuf 80 g de sucre 150g de chocolat noir Préparation : Préchauffer le four à 180 degrés. Mélanger le beurre et le sucre. Ajouter l’œuf puis la farine. Former des boules et enfourner 12 minutes. #cookies #recettefacile' }))
  assert.match(r.nom, /Cookies au chocolat/)
  assert.deepEqual(r.ingredients.map((i) => [i.nom, i.qty, i.unit]).slice(0, 2), [['Farine', 200, 'g'], ['Beurre', 100, 'g']])
  assert.ok(noms(r).some((n) => /chocolat/i.test(n)))
  assert.equal(r.etapes[0], 'Préchauffe le four à 180 °C.')
  assert.ok(r.etapes.some((e) => /12 min/.test(e)))
  assert.ok(r.etapes.every((e) => !/#|🍪/.test(e)))
})

test('une recette seulement dite dans la vidéo : les sous-titres suffisent', () => {
  const vtt = 'WEBVTT\n\n00:00:00.000 --> 00:00:03.000\naujourd\'hui je vous montre mon gratin de courgettes\n\n00:00:03.000 --> 00:00:07.000\ndans un plat vous mettez trois courgettes coupées en rondelles\n\n00:00:07.000 --> 00:00:11.000\nvous ajoutez vingt centilitres de crème et cent grammes de fromage râpé\n\n00:00:11.000 --> 00:00:15.000\nvous mélangez et vous enfournez trente minutes à cent quatre-vingts degrés\n'
  const paroles = parolesDe(vtt)
  assert.ok(!/-->|WEBVTT/.test(paroles))
  const r = recetteDuLien(lien({ legende: 'Le repas du soir 😍 #gratin', paroles }))
  assert.match(r.nom, /[Gg]ratin de courgettes/)
  const de = (m) => r.ingredients.find((i) => m.test(i.nom))
  assert.equal(de(/courgette/i).qty, 3)
  assert.deepEqual([de(/cr[èe]me/i).qty, de(/cr[èe]me/i).unit], [20, 'cl'])
  assert.deepEqual([de(/fromage/i).qty, de(/fromage/i).unit], [100, 'g'])
  assert.ok(r.etapes.some((e) => /30 min/.test(e) && /180/.test(e)))
})

test('rien d’écrit, rien de dit : on ne devine pas', () => {
  assert.equal(recetteDuLien(lien({ legende: 'Trop bon 🤤 #food #fyp' })), null)
  assert.throws(() => recetteDe(lien({ legende: 'Trop bon 🤤' })), /pas-assez/)
})

test('seulement les ingrédients : la vidéo garde la préparation', () => {
  const r = recetteDuLien(lien({ legende: 'Salade de pâtes\nIngrédients :\n- 250 g de pâtes\n- 1 concombre\n- 200 g de feta\n- 3 cuillères à soupe d’huile d’olive' }))
  assert.equal(r.ingredients.length, 4)
  assert.deepEqual(r.etapes, ['Suis la vidéo pour la préparation.'])
})

test('« Pour 12 galettes il vous faut : », et la quantité dite après', () => {
  const r = recetteDuLien(lien({ legende: 'GALETTES\nPour 12 galettes il vous faut :\n500 g de viande hachée\nla moitié d’un poivron\ndu sel environ 1 cuillère à café\n1 càc rase de paprika\nMélanger le tout. Former des galettes. Cuire 10 min à la poêle.' }))
  assert.equal(r.nom, 'Galettes')
  // douze pièces, pas douze personnes
  assert.equal(r.parts, 4)
  assert.equal(r.ingredients.find((i) => /poivron/i.test(i.nom)).qty, 0.5)
  assert.deepEqual([r.ingredients.find((i) => /^sel/i.test(i.nom)).qty, r.ingredients.find((i) => /paprika/i.test(i.nom)).unit], [1, 'cac'])
})

test('une longue recette ne perd pas sa fin, ni ne prend le bas de la page', () => {
  const etapes = Array.from({ length: 20 }, (_, i) => `Ajouter la cuillère numéro ${i + 1} de farine.`).concat('Enfourner 25 minutes.', 'Pourquoi accepter nos cookies ? Ils contribuent au site.', 'Tous droits réservés.')
  const r = recetteDuLien(lien({ site: 'exemple.fr', recette: { nom: 'Pain long', ingredients: ['500 g de farine', '30 cl d’eau', '1 sachet de levure'], etapes, parts: '6', minutes: 60 } }))
  assert.ok(r.etapes.length <= 16)
  assert.match(r.etapes.at(-1), /25 min/)
  for (let i = 1; i <= 20; i++) assert.ok(r.etapes.join(' ').includes(`numéro ${i} `), `cuillère ${i}`)
  assert.ok(!/cookies|droits/i.test(r.etapes.join(' ')))
})

test('plusieurs restaurants, chacun avec son adresse', () => {
  const v = envieDuLien(lien({ auteur: 'foodparis', legende: 'Mes 2 brunchs préférés à Paris 🥞 1. Chez Lou 📍 12 rue des Martyrs, 75009 Paris 2. Café Mimosa 📍 4 avenue Parmentier, 75011 Paris #brunch #restoparis' }))
  assert.equal(v.genre, 'resto')
  const tous = [v, ...(v.liste ?? [])].map((x) => `${x.titre} ${x.adresse}`).join(' | ')
  assert.match(tous, /Chez Lou.*12 rue des Martyrs/)
  assert.match(tous, /Café Mimosa.*4 avenue Parmentier/)
})

test('le nom écrit après l’adresse, le lieu identifié par TikTok', () => {
  assert.equal(envieDuLien(lien({ legende: 'Super sortie avec les enfants, trampolines et bowling ! 📍 83 Route de la Gare, 44120 Vertou PALOMINO' })).titre, 'Palomino')
  const v = envieDuLien(lien({ legende: 'Une journée au parc avec les enfants, aire de jeux et petit train', lieu: { nom: 'Le Parc Des Acacias', adresse: '46 avenue Pompidou, 92390 Villeneuve-la-Garenne' } }))
  assert.deepEqual([v.genre, v.titre, v.adresse], ['lieu', 'Le Parc des Acacias', '46 avenue Pompidou, 92390 Villeneuve-la-Garenne'])
})

test('un cadeau : l’objet, la marque, le prix écrit', () => {
  const v = envieDuLien(lien({ legende: 'Le legging @Calzedonia à 40€ il est incroyable, je vous recommande #haul #legging' }))
  assert.equal(v.genre, 'cadeau')
  assert.match(v.titre, /Legging Calzedonia/)
  assert.match(v.prix, /40/)
})

test('une date de concert, pas celle de la billetterie ni des horaires d’un parc', () => {
  const le = new Date('2026-12-27T10:00:00')
  const e = evenementDuLien(lien({ auteur: 'Zaho', legende: 'NOUVELLE DATE le 9 avril 2027 à Paris ! Ouverture de la billetterie vendredi 10 janvier à 10h' }), le)
  assert.equal(e.date, '2027-04-09')
  assert.equal(e.heure, '')
  const p = evenementDuLien(lien({ legende: 'Parc des Acacias 📍 46 avenue Pompidou, 92390 Villeneuve-la-Garenne Jeux d’eau : du 2 juillet au 31 août, de 11h30 à 19h' }), le)
  assert.deepEqual([p.date, p.heure], ['', ''])
})

test('une liste de courses depuis une recette', () => {
  const l = lectureDuLien(lien({ legende: 'Crêpes faciles Ingrédients : 250 g de farine, 4 œufs, 50 cl de lait. Mélanger et cuire à la poêle. #recette' }), 'courses')
  assert.deepEqual(l.articles.map((a) => a.nom.toLowerCase()), ['farine', 'œufs', 'lait'])
})

// ───── La fonction elle-même : la page, et rien d'autre ─────
const laFonction = async (reponses, corps, desordre = false) => {
  const avant = globalThis.fetch, appels = []
  let handler
  globalThis.__clientLienTest = { auth: { getUser: async () => ({ data: { user: { id: 'test' } } }) }, rpc: async () => ({ data: null }), from: () => ({ select() { return this }, eq() { return this }, maybeSingle: async () => ({ data: null }), gte: async () => ({ count: 0 }), insert: async () => ({}), upsert: async () => ({}) }) }
  globalThis.Deno = { env: { get: () => 'cle' }, serve: (f) => { handler = f } }
  globalThis.fetch = async (u) => {
    const href = String(u); appels.push(href)
    const r = desordre ? reponses.find((x) => href.startsWith(x.url.split('?')[0])) : reponses.shift()
    if (!r || (!desordre && r.url !== href)) throw Error(`Requête imprévue : ${href}`)
    return new Response(r.corps, { headers: { 'content-type': r.type ?? 'text/html' } })
  }
  try {
    await charger('supabase/functions/lire-lien/index.ts')
    const res = await handler(new Request('https://edge.example.com/lire-lien', { method: 'POST', headers: { authorization: 'Bearer test', 'content-type': 'application/json' }, body: JSON.stringify(corps) }))
    return { statut: res.status, lu: await res.json(), appels }
  } finally { globalThis.fetch = avant; delete globalThis.__clientLienTest }
}
const VIDEO = 'https://www.tiktok.com/@lou/video/7100000000000000001'
const pageTiktok = (item) => `<html><script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application/json">${JSON.stringify({ __DEFAULT_SCOPE__: { 'webapp.reflow.video.detail': { statusCode: 0, itemInfo: { itemStruct: item } } } })}</script></html>`
const VTT = 'https://v16.tiktokcdn.com/sous-titres.webvtt'

test('mode « texte » : la page et ses sous-titres, jamais Gemini', async () => {
  const item = { id: '7100000000000000001', desc: 'Mon gratin du soir #gratin', author: { uniqueId: 'lou', nickname: 'Lou' }, video: { subtitleInfos: [{ LanguageCodeName: 'fra-FR', Source: 'ASR', Format: 'webvtt', Url: VTT }] } }
  const { statut, lu, appels } = await laFonction([{ url: VIDEO, corps: pageTiktok(item) }, { url: VTT, corps: 'WEBVTT\n\n00:00:00.000 --> 00:00:02.000\nvous coupez trois courgettes\n', type: 'text/vtt' }], { url: VIDEO, mode: 'texte' })
  assert.equal(statut, 200)
  assert.equal(lu.legende, 'Mon gratin du soir #gratin')
  assert.match(lu.paroles, /trois courgettes/)
  assert.deepEqual(appels, [VIDEO, VTT])
  assert.ok(!('srcParoles' in lu) && !('srcImage' in lu))
})

test('TikTok rend une page vide : on redemande une fois', async () => {
  const item = { id: '7100000000000000001', desc: 'Soupe de potiron', author: { uniqueId: 'lou', nickname: 'Lou' }, video: {} }
  const { lu, appels } = await laFonction([{ url: VIDEO, corps: '<html><title>TikTok - Make Your Day</title></html>' }, { url: VIDEO, corps: pageTiktok(item) }], { url: VIDEO, mode: 'texte' })
  assert.equal(lu.legende, 'Soupe de potiron')
  assert.deepEqual(appels, [VIDEO, VIDEO])
})

test('une vidéo sans légende ni sous-titres existe quand même : son auteur, et pas de deuxième demande', async () => {
  const item = { id: '7100000000000000001', desc: '', author: { uniqueId: 'lou', nickname: 'Lou' }, video: {} }
  const noembed = 'https://noembed.com/embed?url=' + encodeURIComponent(VIDEO)
  const { statut, lu, appels } = await laFonction([{ url: VIDEO, corps: pageTiktok(item) }, { url: noembed, corps: '{"error":"no matching providers found"}' }], { url: VIDEO, mode: 'texte' })
  assert.equal(statut, 200); assert.equal(lu.auteur, 'Lou'); assert.equal(lu.legende, '')
  assert.deepEqual(appels, [VIDEO, noembed])
  assert.equal(lectureDuLien({ ...VIDE, ...lu }, 'courses').titre, 'Lou')
})

test('un diaporama photo : son titre compte autant que sa légende', async () => {
  const item = { id: '7100000000000000001', desc: '#paris #foodtok', author: { uniqueId: 'lou', nickname: 'Lou' }, video: {}, imagePost: { title: '5 restos à tester à Paris', images: [{ imageURL: { urlList: ['https://p16.tiktokcdn.com/un.jpeg', 'https://p19.tiktokcdn.com/un.jpeg'] } }, { imageURL: { urlList: ['http://pas-sur.example/2.jpeg'] } }, {}] } }
  const { lu } = await laFonction([{ url: VIDEO, corps: pageTiktok(item) }], { url: VIDEO, mode: 'texte' })
  assert.equal(lu.titre, '5 restos à tester à Paris')
  assert.deepEqual(lu.photos, ['https://p16.tiktokcdn.com/un.jpeg'])
  assert.equal(lectureDuLien({ ...VIDE, ...lu }, 'courses').pour, 'rien')
})

test('du lien à l’écran : la page d’un diaporama d’idées de repas, celle d’une recette en anglais (27 déc.)', async () => {
  const image = { imageURL: { urlList: ['https://p16.tiktokcdn.com/un.jpeg'] } }
  // un diaporama : le titre à part, la légende avec ses retours à la ligne
  const repas = { id: '7100000000000000001', desc: 'Simples et rapides ✨\n• Saumon grillé, riz & courgettes\n• Dinde rôtie, purée maison & haricots verts\n• Bœuf & carottes express\n\n👉 Des plats faciles pour la semaine. #ideerecette #foodtok', author: { uniqueId: 'lou', nickname: 'Lou' }, video: {}, imagePost: { title: 'IDÉES DE RECETTES POUR LA SEMAINE', images: [image, image] } }
  const a = await laFonction([{ url: VIDEO, corps: pageTiktok(repas) }], { url: VIDEO, mode: 'texte' }), l = lectureDuLien({ ...VIDE, ...a.lu }, 'courses')
  assert.equal(l.vers, 'plats'); assert.deepEqual(l.plats.map((x) => x.nom), ['Saumon grillé, riz et courgettes', 'Dinde rôtie, purée maison et haricots verts', 'Bœuf et carottes express'])
  // une vidéo en anglais, avec ses sous-titres anglais : ce qui est dit ne devient pas de fausses étapes en français
  const en = { id: '7100000000000000001', desc: 'Hot honey turkey bowl 🍯\n- 500g turkey mince\n- 2 tbsp cottage cheese\n- half an avocado, sliced\n- hot honey #dinner', author: { uniqueId: 'amy', nickname: 'Amy' }, video: { subtitleInfos: [{ LanguageCodeName: 'eng-US', Source: 'ASR', Format: 'webvtt', Url: VTT }] } }
  const b = await laFonction([{ url: VIDEO, corps: pageTiktok(en) }, { url: VTT, corps: 'WEBVTT\n\n00:00:00.000 --> 00:00:04.000\nadd the turkey to the pan and cook it for 5 minutes with the spices\n', type: 'text/vtt' }], { url: VIDEO, mode: 'texte' }, true), r = recetteDuLien({ ...VIDE, ...b.lu })
  assert.deepEqual(noms(r), ['Dinde hachée', 'Fromage cottage', 'Avocat', 'Miel pimenté']); assert.deepEqual(r.etapes, ['Suis la vidéo pour la préparation.']); assert.equal(r.langue, 'en')
})

test('une vidéo retirée ou privée : TikTok le dit, on ne garde rien', async () => {
  const page = `<html><script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application/json">${JSON.stringify({ __DEFAULT_SCOPE__: { 'webapp.reflow.video.detail': { statusCode: 10204, statusMessage: '' } } })}</script></html>`
  const { statut, lu } = await laFonction([{ url: VIDEO, corps: page }, { url: 'https://noembed.com/embed?url=' + encodeURIComponent(VIDEO), corps: '{"error":"no matching providers found"}' }], { url: VIDEO, mode: 'texte' })
  assert.equal(statut, 422); assert.equal(lu.erreur, 'page')
})

test('un « short » YouTube : sa description, comme aux aperçus de liens', async () => {
  const u = 'https://www.youtube.com/shorts/abcdefghijk'
  const { lu } = await laFonction([{ url: u, corps: '<title>Crêpes - YouTube</title><script>var a={"shortDescription":"250 g de farine\\n4 œufs"}</script>' }, { url: 'https://www.youtube.com/oembed?url=' + encodeURIComponent(u) + '&format=json', corps: '{"title":"Crêpes","author_name":"Lou"}', type: 'application/json' }], { url: u, mode: 'texte' }, true)
  assert.equal(lu.legende, '250 g de farine\n4 œufs')
})

test('la porte d’un site fermé n’est pas un titre', () => {
  const t = texteDeLaPage('<title>Just a moment...</title>', new URL('https://exemple.fr/x'), new URL('https://exemple.fr/x'), null, () => '')
  assert.equal(t.titre, '')
})

test('un blog sans fiche recette : on lit la page', () => {
  const page = ['Accueil', 'Nos idées', 'Gâteau aux pommes de mamie', 'Un gâteau simple, à faire le dimanche.', 'Ingrédients', '3 pommes', '200 g de farine', '100 g de beurre ramolli', '2 œufs', '1 demi-litre de lait', 'Une pincée de sel', 'Préparation', 'Préchauffez le four à 180 °C.', 'Mélangez la farine, les œufs et le lait.', 'Ajoutez les pommes coupées en morceaux.', 'Enfournez 40 minutes.', 'À lire aussi', 'Dix idées de tartes', 'Commentaires'].join('\n')
  const r = recetteDe(lien({ site: 'monblog.fr', titre: 'Gâteau aux pommes de mamie - Mon blog', legende: 'Un gâteau simple, à faire le dimanche.', page }))
  assert.match(r.nom, /Gâteau aux pommes/)
  assert.ok(noms(r).some((n) => /^pommes?$/i.test(n)) && noms(r).some((n) => /farine/i.test(n)) && noms(r).some((n) => /lait/i.test(n)), JSON.stringify(noms(r)))
  assert.ok(r.etapes.some((e) => /40 min/.test(e)) && !r.etapes.some((e) => /tartes|Commentaires/.test(e)), JSON.stringify(r.etapes))
})

test('une billetterie : l’artiste, la salle, la ville, le jour', () => {
  const de = (titre) => { const e = evenementDuLien(lien({ site: 'billets.fr', titre }), new Date(2026, 11, 27)); return [e.titre, e.date, e.lieu] }
  assert.deepEqual(de('Les Lucioles en concert à Paris Zénith le 13 mars 2027'), ['Concert des Lucioles', '2027-03-13', 'Zénith, Paris'])
  assert.deepEqual(de('Olga Martin en spectacle au Zénith de Lille le 3 avril 2027'), ['Spectacle d’Olga Martin', '2027-04-03', 'Zénith, Lille'])
  assert.deepEqual(de('Alba en concert à Lyon le 5 mars 2027'), ['Concert d’Alba', '2027-03-05', 'Lyon'])
})

test('l’article retiré du site n’est pas « Tous nos produits »', () => {
  const l = lectureDuLien(lien({ site: 'magasin.fr', titre: 'Tous nos produits - Magasin' }), 'wishlist')
  assert.ok(!(l?.cadeaux ?? []).some((c) => /tous nos produits/i.test(c.nom)), JSON.stringify(l))
})
