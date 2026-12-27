// Ce que TikTok, Instagram et les autres envoient à Nidoo par « Partager » : de vrais liens, le vrai serveur, la vraie lecture.
import { writeFileSync } from 'node:fs'
import { loadTs } from '../../tests/loadTs.mjs'
const L = await loadTs('src/lib/lecture/lien.ts'), I = await loadTs('src/lib/lienImport.ts')
const lire = async (u) => { try { return await (await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15' } })).text() } catch { return '' } }
const vus = new Set()
for (const a of ['https://www.demotivateur.fr/food/regalez-vous-avec-ces-10-recettes-tres-faciles-qui-cartonnent-sur-tiktok-25890', 'https://www.elle.be/fr/337156-les-5-recettes-les-plus-virales-de-tiktok-a-tester.html', 'https://www.elle.be/fr/?p=430968', 'https://www.lebonbon.fr/paris/les-tops-food-et-drink/top-15-des-meilleurs-comptes-food-de-tiktok/', 'https://www.konbini.com/food/', 'https://www.cosmopolitan.fr/recettes-instagram,2104,2064384.asp', 'https://www.lebonbon.fr/paris/', 'https://www.sortiraparis.com/hotel-restaurant/restaurant', 'https://www.parisselectbook.com/', 'https://vivreparis.fr/', 'https://www.doitinparis.com/fr/'])
  for (const m of (await lire(a)).matchAll(/https?:\\?\/\\?\/(?:www\.)?instagram\.com\\?\/(?:p|reel)\\?\/[\w-]{8,}/g)) vus.add(m[0].replace(/\\/g, '').replace(/^http:/, 'https:') + '/?igsh=MWx5cDBz' )
const insta = [...vus].slice(0, 22); console.log('publications Instagram trouvées', vus.size)
const T = {
  resto: ['https://www.tiktok.com/@leparisdalexis/video/7654625984771050785?is_from_webapp=1&_r=1', 'https://www.tiktok.com/@leparisdalexis/video/7344452162824572193', 'https://www.tiktok.com/@un.jour.au.resto/video/7705084761055808800', 'https://www.tiktok.com/@don_sido_/video/7449797032920763670', 'https://www.tiktok.com/@leparisdalexis/video/7484352903696731414', 'https://www.tiktok.com/@hunterfood.fr/video/7486918770754112790', 'https://www.tiktok.com/@leparisfoodalex/video/7343662328635804961', 'https://www.tiktok.com/@detourgourmand/video/7446454883063958806'],
  court: ['https://vm.tiktok.com/ZMJhrCQYV/', 'https://vm.tiktok.com/ZMJhScRwU/', 'https://vm.tiktok.com/ZMJkLM2tf/', 'https://vm.tiktok.com/ZMJkGe1bx/', 'Regarde ça ! https://vm.tiktok.com/ZMJBnpq4s/ #recette', 'https://vm.tiktok.com/J2aqwDL/'],
  insta, autre: ['https://youtube.com/shorts/2Vv-BfVoq4g?si=abc', 'https://youtu.be/dQw4w9WgXcQ?si=abc', 'https://www.instagram.com/restaurant_le_paris_17?igsh=abc', 'https://www.instagram.com/p/CRCOuh7FrI3/?igsh=abc'],
}
const B = {}
for (const [g, l] of Object.entries(T)) for (const brut of l) {
  const url = I.lienDans(brut), t = Date.now()
  let s = 0, r = null
  try { const x = await fetch('http://127.0.0.1:8001', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer essai' }, body: JSON.stringify({ url, mode: 'texte' }) }); s = x.status; r = await x.json() } catch (e) { r = String(e) }
  B[url] = { g, s, r: r && typeof r === 'object' ? { ...r, image: r.image ? 'oui' : null } : r }
  let lu = ''
  if (s === 200) try { const a = L.lectureDe(r, 'courses'), e = L.envieDe(r), v = L.evenementDe(r); lu = `courses:${a.pour}(${a.articles.length}) «${a.titre}» | envie:${e.genre} «${e.titre}» ${e.adresse} ${e.liste ? 'liste ' + e.liste.length : ''} | agenda:${v.genre} «${v.titre}» ${v.date} | image ${!!r.image} paroles ${r.paroles?.length ?? 0}` } catch (e) { lu = 'ECHEC ' + e.message }
  console.log(`[${g}] ${s} ${Date.now() - t}ms ${url}\n   ${s === 200 ? (r.legende ?? '').replace(/\s+/g, ' ').slice(0, 130) : JSON.stringify(r).slice(0, 160)}\n   → ${lu}`)
}
writeFileSync('bruts-partage.json', JSON.stringify(B, null, 1))
