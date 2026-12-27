// Essai (branche) : l'appli se sert d'elle-même, et dit ce qu'elle a vu dans la console de l'iPhone.
(() => {
  const dire = (k, v) => console.log(`ESSAI ${k} ${JSON.stringify(v)}`)
  const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms))
  addEventListener('error', (e) => dire('ERREUR', String(e.message) + ' ' + (e.filename || '').split('/').pop() + ':' + e.lineno))
  addEventListener('unhandledrejection', (e) => dire('REJET', String(e.reason && (e.reason.stack || e.reason.message) || e.reason).slice(0, 300)))
  const visible = (b) => { const r = b.getBoundingClientRect(); return r.width > 4 && r.height > 4 && !b.disabled }
  const nom = (b) => (b.getAttribute('aria-label') || b.innerText || '').replace(/\s+/g, ' ').trim()
  const bouton = (re, sel = 'button,[role=tab],label') => [...document.querySelectorAll(sel)].filter((b) => visible(b) && re.test(nom(b)))
  const toucher = async (re, premier = false) => { const l = bouton(re), b = premier ? l[0] : l[l.length - 1]; if (!b) { dire('PAS DE BOUTON', [String(re), bouton(/./).map(nom).slice(0, 30)]); return false } b.click(); await dormir(1300); return true }
  const attendre = async (f, s) => { const t = Date.now(); while (Date.now() - t < s * 1000) { try { if (f()) return (Date.now() - t) / 1000 } catch { /* */ } await dormir(250) } return null }
  const fermer = async () => { for (let i = 0; i < 4 && document.querySelector('[role=dialog]'); i++) { const b = bouton(/^(Fermer|Plus tard|Passer|Annuler|Quitter)/); if (!b.length) break; b[b.length - 1].click(); await dormir(900) } }
  const fichier = async (n, type) => new File([await (await fetch('./essai/' + n)).blob()], n, { type })
  const donner = async (champ, n, type) => { const d = new DataTransfer(); d.items.add(await fichier(n, type)); champ.files = d.files; champ.dispatchEvent(new Event('change', { bubbles: true })) }
  const champs = () => [...document.querySelectorAll('[role=dialog] input,[role=dialog] textarea')].map((i) => i.value).filter((v) => v && v.length < 200)
  const dialogue = () => [...document.querySelectorAll('[role=dialog]')].map((d) => d.innerText).join(' ## ').replace(/\s+/g, ' ')
  const etape = async (n, f) => { const t = Date.now(); dire('DEBUT', n); try { await f() } catch (e) { dire('RATE', [n, String(e && e.stack || e).slice(0, 300)]) } dire('FIN', [n, (Date.now() - t) / 1000]) ; dire('PHOTO', n); await dormir(5000) }
  const jouer = async () => {
    let arriere = true
    try { new RegExp('(?<=a)b') } catch { arriere = false }
    dire('TELEPHONE', { ua: navigator.userAgent, regardeEnArriere: arriere, dictee: 'webkitSpeechRecognition' in window, simd: typeof WebAssembly, camera: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) })
    if (!localStorage.getItem('nidoo.demo.v2') || !sessionStorage.getItem('essai')) {
      dire('PREMIER ECRAN', { attendu: await attendre(() => document.body.innerText.trim().length > 20, 25), texte: document.body.innerText.replace(/\s+/g, ' ').slice(0, 160) }); dire('PHOTO', 'premier'); await dormir(5000)
      dire('MANQUE', { boites: !CSS.supports('container-type', 'inline-size'), coins: !!CanvasRenderingContext2D.prototype.roundRect, cqw: getComputedStyle(document.querySelector('.entree') || document.body).getPropertyValue('--cqw') })
      await toucher(/^Commencer/); await dormir(2500); dire('PHOTO', 'depart-1'); await dormir(4500); await toucher(/^Continuer/); await dormir(2500); dire('PHOTO', 'depart-2'); await dormir(4500); await toucher(/^Continuer/); await dormir(2500); dire('PHOTO', 'depart-3'); await dormir(4500)
      for (const [k, v] of await (await fetch('./essai/donnees.json')).json()) localStorage.setItem(k, v)
      sessionStorage.setItem('essai', '1'); location.reload(); return
    }
    await etape('accueil', async () => { dire('ACCUEIL', { en: await attendre(() => document.body.innerText.includes('Martin'), 40), texte: document.body.innerText.replace(/\s+/g, ' ').slice(0, 220) }); await dormir(2500); await fermer() })
    const lire = async (n, type, accept, mot) => {
      await toucher(/^Organiser/); await toucher(/^Importer/, true)
      const c = [...document.querySelectorAll('input[type=file]')].filter((x) => x.accept === accept).pop(); if (!c) return dire('PAS DE CHAMP', accept)
      await donner(c, n, type); const en = await attendre(() => champs().some((v) => mot.test(v)) || /ne se lit pas|Rien|hors ligne|marche souvent mieux/.test(dialogue()), 90)
      await dormir(1200); dire('LU', { n, en, champs: champs(), texte: dialogue().slice(0, 330) })
    }
    await etape('invitation', () => lire('anniv.png', 'image/png', 'image/*', /Anniversaire/)); await fermer()
    await etape('pdf', () => lire('rdv.pdf', 'application/pdf', 'application/pdf', /Ophtalmo/)); await fermer()
    await etape('figurine', async () => {
      await toucher(/^Compte/); await toucher(/Proche sans/, true); const a = [...document.querySelectorAll('[role=dialog] *')].filter((x) => x.children.length === 0 && x.textContent.trim() === 'Un adulte').pop(); a && a.click(); await dormir(1500)
      for (const n of ['mamie.jpg', 'mamie-couchee.jpg']) { const c = document.querySelector('.dp input[type=file]'); if (!c) return dire('PAS DE CHAMP', '.dp'); await donner(c, n, 'image/jpeg'); await dormir(800); const en = await attendre(() => !document.querySelector('.dp-ligne').disabled, 90); await dormir(1500); dire('FIGURINE', { n, en, texte: document.querySelector('.dp').innerText.replace(/\s+/g, ' '), propositions: [...document.querySelectorAll('.dp-trois button')].map(nom) }); document.querySelector('.dp').scrollIntoView({ block: 'center' }); dire('PHOTO', 'figurine-' + n); await dormir(3000) }
    }); await fermer(); await fermer()
    await etape('code-barres', async () => {
      await toucher(/^Wishlist/)
      for (const n of ['code-net.jpg', 'code-flou.jpg']) {
        await fermer(); await toucher(/Ajouter ma première|^Ajouter/, true); await toucher(/Scanner|code-barres/, true); await dormir(1500); dire('SCANNER', dialogue().slice(-260))
        let c = bouton(/^Choisir une photo du/).pop(); while (c && !c.querySelector('input[type=file]')) c = c.parentElement; c = c && c.querySelector('input[type=file]'); if (!c) { dire('PAS DE CHAMP', 'code'); continue } await donner(c, n, 'image/jpeg'); const en = await attendre(() => champs().some((v) => /Veilleuse/.test(v)) || /Pas de code lisible/.test(dialogue()), 40); dire('CODE', { n, en, champs: champs(), rate: /Pas de code lisible/.test(dialogue()) })
      }
    }); await fermer()
    await etape('dictee', async () => {
      const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return dire('DICTEE', 'pas de reconnaissance vocale')
      dire('PARLE', 'direct'); dire('DICTEE', await new Promise((ok) => { const x = new R(); x.lang = 'fr-FR'; x.interimResults = true; const vu = []; x.onstart = () => vu.push('commence'); x.onresult = (e) => { const t = [...e.results].map((r) => r[0].transcript).join(''); if (vu[vu.length - 1] !== t) vu.push(t) }; x.onerror = (e) => { vu.push('erreur ' + e.error + ' ' + (e.message || '')); ok(vu) }; x.onend = () => ok(vu); try { x.start() } catch (e) { ok(['lance ' + e]) } setTimeout(() => { try { x.stop() } catch { /* */ } ok([...vu, 'fini 25 s']) }, 25000) }))
    })
    await etape('micro', async () => {
      await toucher(/^Organiser/); await toucher(/^À faire/, true); if (!(await toucher(/^Dicter une tâche/))) return
      dire('PARLE', 'tache'); const t = Date.now(), vus = []
      while (Date.now() - t < 22000) { const v = [...document.querySelectorAll('input,textarea')].filter(visible).map((i) => i.value).filter(Boolean)[0]; if (v && vus[vus.length - 1] !== v) vus.push(v); await dormir(400) }
      dire('MICRO', { vus, aide: bouton(/./).map(nom).filter((x) => /dict/i.test(x)), texte: document.body.innerText.replace(/\s+/g, ' ').slice(0, 400) })
    })
    // le tour des écrans : ce qui manque, ce qui déborde
    const etat = () => { const l = innerWidth, im = [...document.images].filter((i) => { const r = i.getBoundingClientRect(); return r.width > 8 && r.top < innerHeight && r.bottom > 0 && r.left < l && r.right > 0 }); return { texte: document.body.innerText.replace(/\s+/g, ' ').slice(0, 130), images: im.length, vides: im.filter((i) => !i.complete || !i.naturalWidth).map((i) => (i.getAttribute('src') || '').split('/').pop()).slice(0, 6), deborde: document.documentElement.scrollWidth - l } }
    if (document.activeElement) document.activeElement.blur()
    for (const [n, ...chemin] of [['fil', /^Fil/], ['calendrier', /^Organiser/, /^Agenda/, /^Calendrier/], ['emplois', /^Organiser/, /^Emplois/], ['courses', /^Organiser/, /^Courses/], ['repas', /^Organiser/, /^Repas/], ['budget', /^Organiser/, /^Budget/], ['wishlist', /^Wishlist/], ['restos', /^Wishlist/, /^Restos/], ['compte', /^Compte/], ['maison', /^Maison/], ['tache', /^Maison/, /^Tâches/]])
      await etape('tour-' + n, async () => { await fermer(); for (const re of chemin) await toucher(re); await dormir(2200); dire('TOUR', { n, ...etat() }) })
    await etape('appareil', async () => { await fermer(); await toucher(/^Fil/); await toucher(/^Photo/, true); await toucher(/^Prendre une photo/); await dormir(3500); const c = document.querySelector('.appareil'); dire('APPAREIL', c ? { cadre: getComputedStyle(c).getPropertyValue('--cadre'), texte: c.innerText.replace(/\s+/g, ' ').slice(0, 160) } : 'pas ouvert') })
    dire('TOUT', 'fini')
  }
  setTimeout(() => void jouer().catch((e) => dire('RATE', String(e && e.stack || e).slice(0, 400))), 2500)
})()
