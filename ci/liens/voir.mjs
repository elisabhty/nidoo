import fs from 'node:fs'; import { gzipSync } from 'node:zlib'
const NAV = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1', AP = 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', BU = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const aller = async (u, ua) => { try { const r = await fetch(u, { signal: AbortSignal.timeout(15000), headers: { 'user-agent': ua, accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8', 'accept-language': 'fr-FR,fr;q=0.9,en;q=0.6' } }); return { s: r.status, u: r.url, t: await r.text() } } catch (e) { return { s: 0, u, t: '', e: String(e) } } }
fs.mkdirSync('sortie', { recursive: true })
const l = fs.readFileSync('ci/liens/liens.txt', 'utf8').trim().split('\n'), tout = []
for (const [i, x] of l.entries()) {
  const [genre, u] = x.split(' '), yt = /youtu/.test(u), ig = /instagram/.test(u), tk = /tiktok/.test(u)
  const p = await aller(u, ig ? AP : yt ? BU : NAV), o = { i, genre, u, s: p.s, fin: p.u, n: p.t.length, sous: [] }
  fs.writeFileSync(`sortie/${i}.html.gz`, gzipSync(p.t))
  try {
    if (yt) { const v = await aller('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(u), BU); try { o.vid = JSON.parse(v.t) } catch {} }
    if (tk) {
      const b = JSON.parse(p.t.match(/<script[^>]+id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/)?.[1] ?? '{}').__DEFAULT_SCOPE__ ?? {}
      const it = Object.values(b).map((x) => x?.itemInfo?.itemStruct).find(Boolean)
       o.desc = it?.desc; o.contents = it?.contents; o.poi = it?.poi; o.auteur = it?.author?.nickname
      const v = it?.video ?? {}
      o.infos = (v.subtitleInfos ?? v.claInfo?.captionInfos ?? []).map((s) => ({ l: s.LanguageCodeName ?? s.language, f: s.Format ?? s.captionFormat, src: s.Source ?? s.isAutoGen, u: s.Url ?? s.url }))
      for (const s of o.infos.slice(0, 3)) { const r = await aller(s.u, NAV); o.sous.push({ l: s.l, src: s.src, s: r.s, t: r.t.slice(0, 20000) }) }
    }
    if (yt) {
      const c = p.t.match(/"captionTracks":(\[.*?\])/)?.[1]; const t = c ? JSON.parse(c) : []
      o.infos = t.map((x) => ({ l: x.languageCode, k: x.kind })); o.desc = JSON.parse(`"${p.t.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/)?.[1] ?? ''}"`)
      for (const x of []) { const r = await aller(x.baseUrl + '&fmt=vtt', BU); o.sous.push({ l: x.languageCode, k: x.kind, s: r.s, t: r.t.slice(0, 20000) }) }
    }
  } catch (e) { o.e = String(e) }
  tout.push(o); console.log(i, o.s, o.n, (o.desc ?? '').length, o.infos?.length ?? '', o.sous.map((s) => `${s.l}:${s.s}:${s.t.length}`).join(','), u.slice(0, 80))
}
fs.writeFileSync('sortie/tout.json', JSON.stringify(tout))
