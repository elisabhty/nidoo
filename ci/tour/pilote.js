// Le visiteur : trouver un bouton comme le ferait un doigt, et relever ce qui cloche à l'écran.
window.__T = (() => {
  const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > .05 }
  const nom = (e) => (e.getAttribute('aria-label') || (e.getAttribute('aria-labelledby') || '').split(' ').map((i) => i && document.getElementById(i)?.innerText || '').join(' ') || [...e.querySelectorAll('img[alt]')].map((i) => i.alt).join(' ') && !e.innerText && [...e.querySelectorAll('img[alt]')].map((i) => i.alt).join(' ') || e.innerText || e.getAttribute('title') || '').replace(/\s+/g, ' ').trim()
  const SEL = 'button,a[href],[role=button],[role=tab],[role=switch],label,summary,input[type=checkbox]'
  // le premier plan : ce qui reçoit vraiment le doigt en son centre
  const devant = (e) => { const r = e.getBoundingClientRect(); const x = Math.min(innerWidth - 2, Math.max(1, r.left + r.width / 2)), y = r.top + r.height / 2; if (y < 0 || y > innerHeight) return false; const t = document.elementFromPoint(x, y); return !!t && (e === t || e.contains(t) || t.contains(e) && t.closest(SEL) === e) }
  const liste = () => [...document.querySelectorAll(SEL)].filter(vis)
  const hors = (e) => { const r = e.getBoundingClientRect(); return r.bottom < 0 || r.top > innerHeight }
  const boutons = () => { const vus = new Map(), l = []; for (const e of liste()) { if (e.disabled || !(devant(e) || hors(e))) continue; if (hors(e) && document.querySelector('[role=dialog]') && !e.closest('[role=dialog]')) continue; const n = nom(e).slice(0, 90); const k = vus.get(n) ?? 0; vus.set(n, k + 1); l.push({ n, k, tag: e.tagName, nav: !!e.closest('nav') }) } return l }
  const appuyer = (n, k = 0) => { let i = 0; const c = liste().filter((e) => !e.disabled); for (const mode of [(e) => nom(e).slice(0, 90) === n, (e) => nom(e).startsWith(n), (e) => nom(e).includes(n)]) { i = 0; for (const e of c) { if (!mode(e)) continue; if (hors(e) || !devant(e)) e.scrollIntoView({ block: 'center', behavior: 'instant' }); if (!devant(e)) continue; if (i++ === k) { e.click(); return true } } } return false }
  const audit = () => {
    const d = [], W = innerWidth
    const racine = [...document.querySelectorAll('[role=dialog]')].filter(vis).pop() || document.body
    if (document.documentElement.scrollWidth > W + 1) d.push(`page plus large que l'écran (${document.documentElement.scrollWidth})`)
    const zoneX = (e) => { for (let p = e.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/auto|scroll/.test(s.overflowX) && p.scrollWidth > p.clientWidth + 2) return p } return null }
    const cache = (e) => !!e.closest('[aria-hidden=true],.sr-only')
    for (const e of racine.querySelectorAll('*')) {
      if (!vis(e) || cache(e)) continue
      const s = getComputedStyle(e), r = e.getBoundingClientRect()
      const texte = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim().length > 1)
      if (texte && !hors(e) && !e.closest('svg')) {
        const t = nom(e).slice(0, 50)
        if (!zoneX(e) && (r.right > W + 1 || r.left < -1)) d.push(`sort de l'écran : « ${t} »`)
        if (e.scrollWidth > e.clientWidth + 2 && s.overflowX !== 'visible' && e.clientWidth) d.push(`${s.textOverflow === 'ellipsis' ? 'raccourci' : 'coupé'} : « ${t} » (${e.scrollWidth}/${e.clientWidth})`)
        if (e.scrollHeight > e.clientHeight + 4 && /hidden|clip/.test(s.overflowY) && e.clientHeight) d.push(`coupé en hauteur : « ${t} » (${e.scrollHeight}/${e.clientHeight})`)
        if (parseFloat(s.fontSize) < 11) d.push(`texte de ${parseFloat(s.fontSize).toFixed(1)} px : « ${t} »`)
      }
      if (e.tagName === 'IMG' && e.complete && !e.naturalWidth && e.src) d.push('image absente : ' + e.src.slice(-50))
      if (e.matches('button,a[href],[role=button]')) { if (!nom(e)) d.push('bouton sans nom : ' + (e.className + '').slice(0, 60)); const m = Math.min(r.width, r.height); const st = getComputedStyle(e, '::after'), av = getComputedStyle(e, '::before'); const large = [st, av].some((x) => x.content !== 'none' && x.position === 'absolute' && (parseFloat(x.top) < -3 || parseFloat(x.height) > 40)); if (m < 30 && !large) d.push(`petit bouton ${Math.round(r.width)}×${Math.round(r.height)} : « ${nom(e).slice(0, 40)} »`) }
    }
    const cv = document.createElement('canvas').getContext('2d')
    for (const i of racine.querySelectorAll('input[placeholder],textarea[placeholder]')) { if (!vis(i) || i.value || !i.placeholder) continue; const s = getComputedStyle(i); cv.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; const dispo = i.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), w = cv.measureText(i.placeholder).width; if (i.tagName === 'INPUT' && w > dispo + 1) d.push(`exemple coupé dans le champ : « ${i.placeholder} » (${Math.round(w)}/${Math.round(dispo)})`) }
    const txt = racine.innerText; for (const m of txt.match(/undefined|NaN|\[object|null\b|Invalid Date|\{\w+\}/g) || []) d.push('mot technique : ' + m)
    return [...new Set(d)]
  }
  return { boutons, appuyer, audit, nom }
})()
