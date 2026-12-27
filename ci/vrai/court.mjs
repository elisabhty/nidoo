// Des liens partagés récents (cités sur un forum public) : TikTok court, publications et reels Instagram.
import { loadTs } from '../../tests/loadTs.mjs'
const L = await loadTs('src/lib/lecture/lien.ts')
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
const trouver = async (q, re) => { const l = new Set(); for (const type of ['search_by_date', 'search']) for (const page of [0, 1]) try { const j = await (await fetch(`https://hn.algolia.com/api/v1/${type}?query=${encodeURIComponent(q)}&hitsPerPage=100&page=${page}`)).json(); for (const h of j.hits) for (const m of JSON.stringify(h).replace(/&#x2F;/g, '/').replace(/\\\//g, '/').matchAll(re)) l.add(m[0]) } catch {} return [...l] }
for (const [nom, q, re, n] of [['tiktok court', 'vm.tiktok.com', /https?:\/\/vm\.tiktok\.com\/\w{6,}\/?/g, 25], ['tiktok vt', 'vt.tiktok.com', /https?:\/\/vt\.tiktok\.com\/\w{6,}\/?/g, 15], ['tiktok t', 'tiktok.com/t', /https?:\/\/www\.tiktok\.com\/t\/\w{6,}\/?/g, 15], ['reel', 'instagram.com/reel', /https?:\/\/(?:www\.)?instagram\.com\/reel\/[\w-]{8,}/g, 25], ['reels', 'instagram.com/reels', /https?:\/\/(?:www\.)?instagram\.com\/reels\/[\w-]{8,}/g, 6], ['publication', 'instagram.com/p', /https?:\/\/(?:www\.)?instagram\.com\/p\/[\w-]{8,}/g, 25], ['partage insta', 'instagram.com/share', /https?:\/\/(?:www\.)?instagram\.com\/share\/(?:reel\/|p\/)?[\w-]{8,}/g, 8]]) {
  const l = await trouver(q, re), c = { ok: 0, mort: 0, rate: 0 }; let bons = 0
  for (const u of l.slice(0, n)) {
    const url = u.replace(/^http:/, 'https:') + (/instagram/.test(u) ? '/?igsh=MWx5cDBz' : '')
    let ou = ''
    if (/tiktok/.test(u)) { let v = url; for (let i = 0; i < 4; i++) { const r = await fetch(v, { redirect: 'manual', headers: { 'user-agent': UA } }).catch(() => null), x = r?.headers.get('location'); if (!x) break; v = ou = new URL(x, v).href } if (!/\/(?:video|photo|v)\/\d+/.test(ou)) { c.mort++; continue } }
    const s = await fetch('http://127.0.0.1:8001', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer essai' }, body: JSON.stringify({ url, mode: 'texte' }) }), r = await s.json()
    if (s.status === 200) { c.ok++; if (bons++ < 9) { const e = L.envieDe(r), a = L.lectureDe(r, 'courses'); console.log('COURT OK', url.slice(0, 70), '|', (r.legende ?? '').slice(0, 90).replace(/\s+/g, ' '), '| image', !!r.image, '|', a.pour, e.genre, e.titre) } }
    else { c.rate++; if (c.rate < 7) console.log('COURT RATE', url.slice(0, 70), ou.slice(0, 80), s.status, JSON.stringify(r).slice(0, 60)) }
  }
  console.log('COURT ==', nom, l.length, 'liens', c)
}
