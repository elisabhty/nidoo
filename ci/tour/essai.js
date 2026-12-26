// Le visiteur, dans l'appli elle-même : il demande sa scène au Mac, la joue, et le Mac prend la photo.
;(() => {
  const H = 'http://localhost:8765'
  const lire = (u, corps) => { const x = new XMLHttpRequest(); x.open(corps ? 'POST' : 'GET', H + u, false); x.send(corps); return x.responseText }
  let s = null
  try { s = JSON.parse(lire('/scene')) } catch (e) { document.title = 'pas de Mac ' + e; return }
  if (!s || !s.id) return
  localStorage.clear(); sessionStorage.clear()
  if (!s.neuf) for (const k in s.graine) localStorage.setItem(k, s.graine[k])
  const err = []
  addEventListener('error', (e) => err.push(String(e.message).slice(0, 200)))
  addEventListener('unhandledrejection', (e) => err.push('promesse : ' + String(e.reason?.message || e.reason).slice(0, 200)))
  const dors = (t) => new Promise((r) => setTimeout(r, t))
  const post = (u, o) => fetch(H + u, { method: 'POST', body: JSON.stringify(o) })
  ;(async () => {
    if (!s.neuf) for (let i = 0; i < 80 && !document.querySelector('nav button'); i++) await dors(250)
    await dors(2000)
    const r = { id: s.id, pas: s.pas, ok: true }
    for (const [n, k] of s.pas) { let ok = false; for (let i = 0; i < 16 && !(ok = __T.appuyer(n, k)); i++) await dors(300); if (!ok) { r.ok = false; r.manque = n; r.vus = __T.boutons().map((b) => b.n).slice(0, 30); break } await dors(1500) }
    if (s.champ) { const c = [...document.querySelectorAll(s.champ)].filter((e) => e.getBoundingClientRect().width > 1).pop(); if (c) { c.focus(); c.click() } else r.champ = 'absent'; await dors(1800) }
    if (s.bas) { for (const e of document.querySelectorAll('*')) { const o = getComputedStyle(e).overflowY; if (/auto|scroll/.test(o) && e.scrollHeight > e.clientHeight + 40 && e.getBoundingClientRect().height > 200) e.scrollTop = 1e6 } await dors(700) }
    await dors(s.attente || 600)
    r.btn = s.pas.length < 3 ? __T.boutons().map((b) => b.n) : []; r.audit = __T.audit(); r.err = err
    r.vue = { w: innerWidth, h: innerHeight, vv: visualViewport?.height, haut: getComputedStyle(document.documentElement).getPropertyValue('--sat') || null }
    await post('/fini', r)
    location.reload()
  })()
})()
