(() => {
  const dire = (k, v) => console.log(`ESSAI ${k} ${JSON.stringify(v)}`), dormir = (ms) => new Promise((ok) => setTimeout(ok, ms))
  addEventListener('error', (e) => dire('ERREUR', String(e.message).slice(0, 160)))
  if (!localStorage.getItem('essai.pret')) { const m = MAISON; for (const k in m) localStorage.setItem(k, m[k]); localStorage.setItem('essai.pret', '1') }
  const vus = (s) => [...document.querySelectorAll(s)].filter((b) => b.getClientRects().length), texte = (b) => (b.getAttribute('aria-label') || b.innerText || '').replace(/\s+/g, ' ').trim()
  const PASSER = ['Découvrir mon nid', 'Passer', 'Revoir plus tard', 'Plus tard', 'C’est compris', 'Continuer', 'Pas maintenant']
  const passer = async (n) => { let vide = 0; for (let i = 0; i < n && vide < 3; i++) { const b = vus('button').filter((x) => PASSER.includes(x.innerText.trim())).pop(); if (b) { dire('PASSE', b.innerText.trim()); b.click(); vide = 0 } else vide++; await dormir(1400) } }
  const place = () => { const f = vus('.ios-sheet').pop(); if (!f) return null; const z = f.querySelector('.nidoo-sheet-scroll'), b = f.querySelector('.sheet-footer'); return [Math.round(f.getBoundingClientRect().top), Math.round(f.getBoundingClientRect().bottom), window.__ligne?.isConnected ? Math.round(window.__ligne.getBoundingClientRect().top) : null, b ? Math.round(b.getBoundingClientRect().top) : null, Math.round(z.scrollTop)] }
  // image par image, une seconde après chaque mouvement du clavier
  const suivre = (quoi) => { const l = [], t0 = performance.now(); const vu = () => { l.push([Math.round(performance.now() - t0), ...(place() ?? [])]); if (performance.now() - t0 < 1100) requestAnimationFrame(vu); else { const h = l.map((x) => x[1]), g = l.map((x) => x[3]); dire('SUIVI', { quoi, images: l.length, haut: [h[0], Math.min(...h), Math.max(...h), h.at(-1)], ligne: [g[0], Math.min(...g), Math.max(...g), g.at(-1)] }); dire('TRACE', l.filter((_, i) => i % 2 === 0)) } }; vu() }
  document.addEventListener('focusin', (e) => { if (e.target.matches?.('textarea,input')) { window.__ligne = e.target.closest('li,div.flex') ?? e.target; suivre(`ouvre ${e.target.getAttribute('aria-label')}`) } })
  document.addEventListener('focusout', (e) => { if (e.target.matches?.('textarea,input')) suivre(`ferme ${e.target.getAttribute('aria-label')}`) })
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter') dire('TOUCHE', e.key) }, true)
  const jouer = async () => {
    dire('TELEPHONE', { h: innerHeight, l: innerWidth, sat: getComputedStyle(document.documentElement).getPropertyValue('--sat'), natif: window.Capacitor?.getPlatform?.(), methodes: window.Capacitor?.PluginHeaders?.find((x) => x.name === 'Nidoo')?.methods?.map((m) => m.name).filter((m) => /tradu/.test(m)) })
    const attendre = async (f, s) => { for (let i = 0; i < s * 4; i++) { try { const x = f(); if (x) return x } catch { /* pas encore */ } await dormir(250) } return null }
    const fermer = async () => { for (let i = 0; i < 4; i++) { const b = vus('button').filter((x) => PASSER.includes(x.innerText.trim())).pop(); if (!b) return; dire('PASSE', b.innerText.trim()); b.click(); await dormir(1200) } }
    await attendre(() => vus('button').filter((b) => b.querySelector('.onglet-nom')).length > 3, 40); await dormir(5000); await passer(6)
    for (let essai = 0; essai < 5 && !document.querySelector('#lien-a-lire'); essai++) {
      await fermer(); if (!vus('button[aria-controls="courses-plus"]').length) { const nav = vus('button').filter((b) => b.querySelector('.onglet-nom') && b.getBoundingClientRect().top > innerHeight - 130); nav[2]?.click(); await dormir(3000); vus('[role=tab]').find((b) => /^(\d+ )?Courses/.test(texte(b)))?.click(); await dormir(3000); await fermer() }
      const plus = vus('button[aria-controls="courses-plus"]')[0]; if (plus?.getAttribute('aria-expanded') !== 'true') plus?.click(); await dormir(1200)
      const imp = [...document.querySelectorAll('#courses-plus button')].find((b) => /Importer/.test(texte(b))); dire('IMPORTER', !!imp); imp?.click(); await attendre(() => document.querySelector('#lien-a-lire'), 6)
    }
    const c = document.querySelector('#lien-a-lire'); if (!c) { dire('PAS DE CHAMP', vus('button').map(texte).slice(0, 25)); return }
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(c, 'https://www.tiktok.com/@chef/video/1'); c.dispatchEvent(new Event('input', { bubbles: true })); await dormir(800)
    vus('button').find((b) => texte(b) === 'Lire le lien')?.click(); (await attendre(() => vus('button').find((b) => texte(b) === 'Garder la recette'), 15))?.click()
    await attendre(() => vus('[role=dialog] textarea').length > 5, 25); await dormir(2500); await fermer()
    // la traduction d'Apple, telle que l'iPhone répond
    const P = window.Capacitor?.Plugins?.Nidoo
    if (P?.traductionEtat) { try { dire('TRADUCTION ETAT', await Promise.race([P.traductionEtat({ de: 'en', vers: 'fr' }), dormir(6000).then(() => 'trop long')])) } catch (e) { dire('TRADUCTION ETAT ERREUR', String(e)) } ; try { dire('TRADUCTION', await Promise.race([P.traduire({ de: 'en', vers: 'fr', textes: ['Serve with rice.'] }), dormir(12000).then(() => 'trop long')])) } catch (e) { dire('TRADUCTION ERREUR', [String(e), e.code]) } }
    dire('PRET', [vus('[role=dialog] textarea').length, vus('[role=dialog] h2').map((x) => x.innerText)])
  }
  addEventListener('load', () => setTimeout(() => jouer().catch((e) => dire('RATE', String(e.stack || e).slice(0, 300))), 1200))
})()
