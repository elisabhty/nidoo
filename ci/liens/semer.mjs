// trouver de vrais liens jamais vus : dans les pages de thèmes de TikTok et d'Instagram, une recherche YouTube, et quelques sites
import fs from 'node:fs'
const NAV = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1', AP = 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', BU = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const aller = async (u, ua) => { try { const r = await fetch(u, { signal: AbortSignal.timeout(15000), headers: { 'user-agent': ua, 'accept-language': 'fr-FR,fr;q=0.9' } }); return [r.status, await r.text()] } catch (e) { return [0, ''] } }
const vus = new Set(fs.readFileSync('ci/liens/liens.txt', 'utf8').match(/\/video\/\d+|reel\/\w+|v=[\w-]+|shorts\/[\w-]+/g)), out = []
const themes = [
  ['rec', 7, 'recette-gateau-yaourt-healthy'], ['rec', 7, 'recette-poulet-facile'], ['rec', 7, 'recette-rapide-pour-le-soir'], ['rec', 6, 'recette-cookies-facile'],
  ['env', 7, 'meilleure-sushi-lyon'], ['env', 7, 'crash-test-restaurant'], ['env', 6, 'activite-enfant-ile-de-france'], ['env', 6, 'sortie-famille-lyon'],
  ['env', 7, 'idee-cadeau-de-noel-ado'], ['env', 7, 'idees-cadeaux'], ['evt', 6, 'exposition-paris-2027'], ['evt', 6, 'concert-paris-2027'],
]

const net = (h) => h.replace(/\\u002F|\\\//g, '/')
for (const [g, n, s] of themes) {
  let l = [], dit = ''
  for (const ua of [BU, AP]) {
    const [st, brut] = await aller(`https://www.tiktok.com/discover/${s}?lang=fr`, ua), h = net(brut)
    l = [...new Set((h.match(/@[\w.]+\/video\/\d+/g) ?? []))].filter((x) => !vus.has(x.match(/\/video\/\d+/)[0]))
    dit += ` ${st}:${h.length}:${l.length}`
    if (l.length) break
  }
  l.slice(0, n).forEach((x) => { vus.add(x.match(/\/video\/\d+/)[0]); out.push(`${g} https://www.tiktok.com/${x}`) }); console.log('tiktok', s, dit)
}
for (const s of ['recette-gateau-chocolat', 'recette-facile', 'restaurant-paris', 'recette-pates-cremeuses']) {
  let l = [], dit = ''
  for (const ua of [BU, NAV]) { const [st, brut] = await aller(`https://www.instagram.com/popular/${s}/`, ua), h = net(brut); l = [...new Set([...(h.match(/\/(?:reel|p)\/[\w-]{9,14}/g) ?? []), ...(h.match(/"(?:code|shortcode)":"[\w-]{9,14}"/g) ?? []).map((x) => `/p/${x.split('"')[3]}`)])]; dit += ` ${st}:${h.length}:${l.length}`; if (l.length) break }
  l.slice(0, 6).forEach((x) => out.push(`${/rest/.test(s) ? 'env' : 'rec'} https://www.instagram.com${x}/`)); console.log('insta', s, dit)
}
out.push(...`rec @fadilascooking/video/7389308981035961633
rec @malcomsfood2/video/7350747042534214944
rec @yaoraissa/video/7295683710022618401
rec @macuisine976/video/7239394745217207579
rec @perledeslys/video/7423387969005899041
rec @zoeladiet/video/7293198102868102433
rec @thebelgianblondie/video/7206042706164976901
env @foodguidemarseille/video/7375210394526223648
env @onmangeoualyon/video/7398207428636020000
env @le.canard.bordelais/video/7459517546052554006
env @__justemarie/video/7309566587122552097
env @tinamarketservices/video/7175978803435457797`.split('\n').map((x) => x.replace(' @', ' https://www.tiktok.com/@')))
for (const x of ['rec https://www.750g.com/recettes_quiche_lorraine.htm', 'rec https://www.cuisineaz.com/recettes/crepes-faciles-et-rapides-14542.aspx']) out.push(x)
fs.writeFileSync('ci/liens/liens.txt', out.join('\n') + '\n'); console.log(out.length)
