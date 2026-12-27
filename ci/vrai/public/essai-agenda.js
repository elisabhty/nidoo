(() => {
  const dire = (k, v) => console.log(`ESSAI ${k} ${JSON.stringify(v)}`), dormir = (ms) => new Promise((ok) => setTimeout(ok, ms))
  addEventListener('error', (e) => dire('ERREUR', String(e.message).slice(0, 160)))
  const nom = (b) => (b.getAttribute('aria-label') || b.innerText || '').replace(/\s+/g, ' ').trim()
  const bouton = (re) => [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length && re.test(nom(b)))
  const attendre = async (f, s) => { const t = Date.now(); while (Date.now() - t < s * 1000) { try { if (f()) return true } catch { /* */ } await dormir(200) } return false }
  const etat = () => { const s = document.querySelector('[data-nidoo-sheet]:not(.fantome)'); if (!s) return null; const p = s.children[1], z = p.querySelector('.nidoo-sheet-scroll'); return [Math.round(p.getBoundingClientRect().height), z.clientHeight, z.scrollHeight, z.firstElementChild ? Math.round(z.firstElementChild.getBoundingClientRect().height) : 0, p.getAnimations({ subtree: true }).filter((a) => a.playState !== 'finished').map((a) => `${a.animationName || a.transitionProperty || a.id || Object.keys(a.effect.getKeyframes()[0]).filter((k) => !/offset|easing|composite/i.test(k))}:${a.playState[0]}${a.pending ? '*' : ''}@${Math.round(a.currentTime ?? -1)}`).slice(0, 7).join(' ')] }
  const suivre = async (quoi, s) => { const t0 = performance.now(), l0 = document.timeline.currentTime; let av = '', im = 0, stop = false; const rf = () => { im++; if (!stop) requestAnimationFrame(rf) }; requestAnimationFrame(rf); while (performance.now() - t0 < s * 1000) { const e = JSON.stringify(etat()); if (e !== av) { av = e; dire(quoi, [Math.round(performance.now() - t0), 'horloge', Math.round(document.timeline.currentTime - l0), 'images', im, document.visibilityState, document.hasFocus(), etat()]) } await dormir(40) } stop = true; dire(quoi + ' FIN', [Math.round(performance.now() - t0), 'horloge', Math.round(document.timeline.currentTime - l0), 'images', im, etat()]) }
  const jouer = async () => {
    dire('TELEPHONE', { ua: navigator.userAgent, h: innerHeight, l: innerWidth })
    if (!localStorage.getItem('essai.pret')) {
      await attendre(() => window.__nidooEssai, 20)
      const b = window.__nidooEssai(); const id = await b.createFamily({ name: 'Martin', houseType: 'maison', displayName: 'Elisa', avatar: 'perso:k17', color: 'lavande', compagnon: { species: 'panda', name: 'Bao' } })
      const s = JSON.parse(localStorage.getItem('nidoo.demo.v2')); for (const f of Object.values(s.families)) f.events = []; localStorage.setItem('nidoo.demo.v2', JSON.stringify(s)); localStorage.setItem('nidoo.nid-vu', '1'); localStorage.setItem('nidoo.guide.vu', '1'); localStorage.setItem('essai.pret', id); location.reload(); return
    }
    dire('MAISON', await attendre(() => document.querySelector('.rdv-suite'), 40)); await dormir(4000); dire('PHOTO', 'accueil'); await dormir(2500)
    for (const k of ['question', 'deux', 'trois', 'quatre']) {
      const b = document.querySelector('.rdv-suite'); if (!b) { dire('PAS DE LIEN', bouton(/./).map(nom).slice(0, 20)); break }
      b.click(); dire('OUVRE', k); await suivre(k, k === 'question' ? 12 : 4); dire('PHOTO', k); await dormir(3000); bouton(/^Fermer/).pop()?.click(); await dormir(1500)
    }
    dire('TOUT', 'fini')
  }
  addEventListener('load', () => setTimeout(() => jouer().catch((e) => dire('RATE', String(e.stack || e).slice(0, 300))), 1500))
})()
