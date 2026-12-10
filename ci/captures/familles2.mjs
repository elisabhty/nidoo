// Deuxième passage des 10 familles fictives : chacune explore à fond une ou deux parties de l'appli.
// Sur chaque écran, on touche chaque bouton un par un (sauf les gestes qui effacent), on remplit les formulaires
// qui s'ouvrent avec les mots de la famille, et on relève automatiquement ce qui coince :
// texte coupé, page qui déborde sur le côté, bouton trop petit pour un doigt, erreur dans la page.
import { chromium } from 'playwright'
import { mkdirSync, appendFileSync, writeFileSync } from 'node:fs'

const OUT = process.env.OUT ?? 'captures'
mkdirSync(OUT, { recursive: true })
writeFileSync(`${OUT}/rapport.txt`, '')
const rapport = (l) => { console.log(l); appendFileSync(`${OUT}/rapport.txt`, l + '\n') }
const browser = await chromium.launch()

const TEL = {
  se: { width: 375, height: 667 },
  zoom: { width: 320, height: 568 },
  normal: { width: 393, height: 852 },
  max: { width: 430, height: 932 },
}
const DANGER = /supprimer|déconnect|quitter|retirer|effacer|vider|réinitialis|annuler l’invitation|bloquer|exclure|^appeler|signaler|partager vers|recommencer depuis le début|corbeille/i
const SUBMIT = /^(Ajouter|Enregistrer|Créer|Publier|Valider|Envoyer|Inviter|Partager|C’est noté|Garder|Noter|Planifier|Proposer|OK)\b/i

async function famille(f) {
  const dir = `${OUT}/${f.id}`
  mkdirSync(dir, { recursive: true })
  const ctx = await browser.newContext({
    permissions: ['clipboard-read', 'clipboard-write', 'geolocation'],
    geolocation: f.geo ?? { latitude: 48.8566, longitude: 2.3522 },
    viewport: TEL[f.tel], deviceScaleFactor: 1.5, isMobile: true, hasTouch: true,
    locale: f.locale ?? 'fr-FR', timezoneId: f.fuseau ?? 'Europe/Paris',
    colorScheme: f.sombre ? 'dark' : 'light', reducedMotion: 'reduce',
  })
  await ctx.addInitScript(() => localStorage.setItem('nidoo.guide.vu', '1'))
  const page = await ctx.newPage()
  page.setDefaultTimeout(6000)
  await page.clock.setFixedTime(new Date('2026-12-10T19:30:00+01:00'))
  let n = 0
  let ou = 'début'
  page.on('pageerror', (e) => rapport(`${f.id} [${ou}] ERREUR PAGE : ${e.message.split('\n')[0]}`))
  page.on('console', (m) => m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text()) && rapport(`${f.id} [${ou}] console : ${m.text().slice(0, 160)}`))
  const pause = (ms) => page.waitForTimeout(ms)
  const slug = (s) => s.normalize('NFD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').slice(0, 28).toLowerCase()
  const photo = async (nom) => { await pause(500); await page.screenshot({ path: `${dir}/${String(++n).padStart(3, '0')}-${slug(nom)}.png` }) }
  const visible = (l) => l.first().isVisible().catch(() => false)
  const bouton = (nom) => page.getByRole('button', { name: nom })
  const nav = async (nom) => { await page.locator('nav[aria-label="Navigation principale"]').getByText(nom, { exact: true }).click(); await pause(1200) }
  const reset = async () => {
    await page.reload({ waitUntil: 'networkidle' }).catch(() => {})
    await pause(1500)
    for (let i = 0; i < 2; i++) await page.keyboard.press('Escape')
  }

  // ce qu'on relève sans regarder : textes coupés, débordement, petites cibles
  const verifier = async (ici) => {
    const r = await page.evaluate(() => {
      const vu = (el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < innerHeight && getComputedStyle(el).visibility !== 'hidden' }
      const dlg = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].filter(vu).pop()
      const zone = dlg ?? document.body
      const coupes = [...zone.querySelectorAll('*')].filter((el) => {
        if (!vu(el) || el.children.length > 2) return false
        const cs = getComputedStyle(el)
        return cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1 && el.textContent.trim().length > 0
      }).map((el) => el.textContent.trim().slice(0, 40))
      const deborde = [...zone.querySelectorAll('*')].filter((el) => {
        if (!vu(el)) return false
        const b = el.getBoundingClientRect()
        if (b.right <= innerWidth + 2 && b.left >= -2) return false
        let p = el.parentElement
        while (p) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') return false; p = p.parentElement }
        return true
      }).map((el) => (el.textContent.trim() || el.tagName).slice(0, 30))
      const petits = [...zone.querySelectorAll('button, a, [role="button"], input[type="checkbox"]')].filter((el) => {
        if (!vu(el)) return false
        const b = el.getBoundingClientRect()
        return b.width < 28 || b.height < 28
      }).map((el) => (el.getAttribute('aria-label') || el.textContent.trim() || el.tagName).slice(0, 25))
      return { coupes: [...new Set(coupes)], deborde: [...new Set(deborde)], petits: [...new Set(petits)] }
    }).catch(() => null)
    if (!r) return
    if (r.coupes.length) rapport(`${f.id} [${ici}] TEXTE COUPÉ : ${r.coupes.slice(0, 6).join(' | ')}`)
    if (r.deborde.length) rapport(`${f.id} [${ici}] DÉBORDE : ${r.deborde.slice(0, 4).join(' | ')}`)
    if (r.petits.length) rapport(`${f.id} [${ici}] PETITE CIBLE : ${r.petits.slice(0, 6).join(' | ')}`)
  }

  // les boutons de l'écran en cours (hors barre du bas), dans l'ordre de la page
  const SEL = 'button, [role="button"], a[href]'
  const lister = () => page.evaluate((SEL) => {
    const nav = document.querySelector('nav[aria-label="Navigation principale"]')
    const dlg = [...document.querySelectorAll('[role="dialog"]')].filter((d) => d.getClientRects().length).pop()
    const zone = dlg ?? document
    return [...zone.querySelectorAll(SEL)].map((el, i) => ({ i, el })).filter(({ el }) => el.getClientRects().length && !(nav && nav.contains(el)) && !el.closest('[aria-hidden="true"]') && !el.disabled)
      .map(({ i, el }) => ({ i, nom: (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 50) }))
      .filter((x) => x.nom && x.nom !== 'Fermer')
  }, SEL)
  const toucher = (i) => page.evaluate(({ SEL, i }) => {
    const dlg = [...document.querySelectorAll('[role="dialog"]')].filter((d) => d.getClientRects().length).pop()
    const el = (dlg ?? document).querySelectorAll(SEL)[i]
    if (!el) return false
    document.querySelectorAll('[data-explore]').forEach((x) => x.removeAttribute('data-explore'))
    el.setAttribute('data-explore', '1')
    el.scrollIntoView({ block: 'center' })
    return true
  }, { SEL, i })

  const remplir = async (ici) => {
    const champs = page.locator('[role="dialog"] input:visible, [role="dialog"] textarea:visible').filter({ hasNot: page.locator('[type=checkbox],[type=radio],[type=file],[type=range],[type=date],[type=time],[type=color]') })
    const nb = await champs.count().catch(() => 0)
    if (!nb) return
    let rempli = 0
    for (let k = 0; k < Math.min(nb, 4); k++) {
      const c = champs.nth(k)
      const type = await c.getAttribute('type').catch(() => null)
      if (type === 'date' || type === 'time' || type === 'checkbox' || type === 'radio' || type === 'file' || type === 'range') continue
      if ((await c.inputValue().catch(() => 'x')) !== '') continue
      const val = type === 'email' ? f.email : type === 'url' ? 'https://www.marmiton.org' : type === 'tel' ? '06 12 34 56 78' : type === 'number' ? '3' : k === 0 ? f.mots[0] : f.mots[1]
      await c.fill(val).catch(() => {})
      rempli++
    }
    if (!rempli) return
    await photo(`${ici}-rempli`)
    const ok = page.locator('[role="dialog"]').last().getByRole('button', { name: SUBMIT }).last()
    if (await visible(ok)) {
      await ok.click().catch(() => {})
      await pause(1800)
      await photo(`${ici}-envoye`)
      await verifier(`${ici} après envoi`)
    } else rapport(`${f.id} [${ici}] formulaire rempli mais pas de bouton pour valider trouvé`)
  }

  // explore un onglet : chaque bouton à son tour, en repartant de zéro à chaque fois
  const explorer = async (onglet, max = 30, aussi = null) => {
    ou = onglet
    await reset(); await nav(onglet)
    if (aussi) await aussi()
    await photo(`${onglet}`)
    await verifier(onglet)
    if (onglet === 'Carte') {
      const essai = async (nom, fn) => { try { await fn() } catch (e) { rapport(`${f.id} [${nom}] ${e.message.split('\n')[0].slice(0, 150)}`) } }
      // partager ma position pour une heure, puis + 1 h
      await essai('partage', async () => {
        await page.getByRole('button', { name: /Partager ma position|Activer le partage/ }).first().click()
        await pause(1200); await photo('partage-choix')
        const h = page.getByRole('button', { name: /1 heure|Pendant 1 h/ }).first()
        if (await visible(h)) { await h.click(); await pause(600) }
        await page.getByRole('button', { name: /^(Partager|Activer|Commencer)/ }).last().click().catch(() => {})
        await pause(2500); await photo('partage-actif')
        await page.getByRole('button', { name: /Partage de position/ }).first().click()
        await pause(1200); await photo('partage-reglages')
        const plus = page.getByRole('button', { name: 'Partager une heure de plus' })
        if (await visible(plus)) { await plus.click(); await pause(1500); await photo('partage-plus-1h') } else rapport(`${f.id} pas de « + 1 h »`)
        await page.keyboard.press('Escape'); await pause(800)
      })
      // la fiche d'un proche : la poignée, puis la balayer vers le bas
      await essai('fiche', async () => {
        await reset(); await nav('Carte')
        await page.locator('.repere-famille').nth(1).click({ force: true })
        await pause(1800); await photo('fiche-proche')
        const fiche = page.locator('.verre.anim-entre').last()
        const b = await fiche.boundingBox()
        if (b) {
          await page.mouse.move(b.x + b.width / 2, b.y + 12); await page.mouse.down()
          for (let k = 1; k <= 6; k++) { await page.mouse.move(b.x + b.width / 2, b.y + 12 + k * 18); await pause(30) }
          await photo('fiche-balayee-en-cours')
          await page.mouse.up(); await pause(800); await photo('fiche-fermee')
        }
      })
      // un de nos lieux touché dans la liste
      await essai('lieu', async () => {
        await page.getByRole('button', { name: /Chez Mamie|Bureau de Papa/ }).first().click()
        await pause(1100); await photo('lieu-allume')
      })
      // je suis en route : nos lieux d'un toucher
      await essai('en route', async () => {
        await reset(); await nav('Carte')
        const r = page.getByRole('button', { name: /Je suis en route/ }).last()
        await r.scrollIntoViewIfNeeded(); await r.click(); await pause(1200)
        const sheet = page.locator('[role="dialog"]').last()
        await sheet.getByRole('button', { name: /Chez Mamie|École|Bureau/ }).first().scrollIntoViewIfNeeded()
        await photo('en-route')
        await sheet.getByRole('button', { name: /Chez Mamie|École|Bureau/ }).first().click(); await pause(700)
        await photo('en-route-direction')
        await page.keyboard.press('Escape'); await pause(800)
      })
      // bien arrivé : le bouton Annuler, puis annulé, puis envoyé
      await essai('bien arrivé', async () => {
        await reset(); await nav('Carte')
        const l = page.getByRole('button', { name: /Je suis bien arrivé/ }).first()
        await l.scrollIntoViewIfNeeded(); await l.click(); await pause(1200)
        await photo('bien-arrive-attente')
        await page.getByRole('button', { name: 'Annuler' }).click(); await pause(700); await photo('bien-arrive-annule')
        await l.click(); await pause(4600); await photo('bien-arrive-envoye')
      })
    }
    const tous = await lister()
    const vus = new Set()
    const choix = tous.filter((x) => { if (DANGER.test(x.nom) || vus.has(x.nom)) return false; vus.add(x.nom); return true }).slice(0, max)
    rapport(`${f.id} [${onglet}] ${tous.length} boutons, ${choix.length} essayés`)
    for (const b of choix) {
      ou = `${onglet} > ${b.nom}`
      try {
        await reset(); await nav(onglet)
        if (aussi) await aussi()
        const l = await lister()
        const cible = l.find((x) => x.i === b.i && x.nom === b.nom) ?? l.find((x) => x.nom === b.nom)
        if (!cible) { rapport(`${f.id} [${ou}] bouton introuvable après rechargement`); continue }
        await toucher(cible.i)
        await pause(300)
        const avant = page.url()
        await page.locator('[data-explore="1"]').click({ timeout: 4000 }).catch(() => page.locator('[data-explore="1"]').click({ timeout: 2000, force: true }))
        await pause(1400)
        if (page.url() !== avant && !page.url().startsWith('http://localhost:4173')) { rapport(`${f.id} [${ou}] quitte l'appli vers ${page.url()}`); await page.goto('http://localhost:4173/'); continue }
        await photo(`${onglet}-${b.nom}`)
        await verifier(ou)
        await remplir(`${onglet}-${b.nom}`)
      } catch (e) {
        rapport(`${f.id} [${ou}] ÉCHEC : ${e.message.split('\n')[0].slice(0, 140)}`)
      }
    }
  }

  await page.goto('http://localhost:4173/', { waitUntil: 'networkidle' })
  ou = 'inscription'
  try {
    await page.locator('.ob-action-primaire').click()
    const prenom = page.getByPlaceholder('Ex. Léa, Mamie Jo…').first()
    for (let i = 0; i < 10 && !(await visible(prenom)); i++) {
      if (await visible(page.getByText(f.genre, { exact: true }))) await page.getByText(f.genre, { exact: true }).first().click().catch(() => {})
      await bouton(/^Continuer/).first().click({ timeout: 4000 }).catch(() => {})
      await pause(600)
    }
    await prenom.fill(f.prenom)
    await bouton('Continuer').click()
    for (let i = 0; i < 20; i++) {
      await pause(600)
      if (await visible(bouton(/Découvrir ma maison/))) { await bouton(/Découvrir ma maison/).first().click(); break }
      if (await visible(page.getByText(f.genre, { exact: true }))) await page.getByText(f.genre, { exact: true }).first().click().catch(() => {})
      if (await visible(page.getByText('Passer cette étape'))) { await page.getByText('Passer cette étape').first().click(); continue }
      if (await visible(page.getByLabel('Jour de ton anniversaire'))) {
        await page.getByLabel('Jour de ton anniversaire').selectOption(f.anniv[0])
        await page.getByLabel('Mois de ton anniversaire').selectOption(f.anniv[1])
      }
      const nomMaison = page.getByPlaceholder('Ex. Notre petit cocon')
      if (await visible(nomMaison)) await nomMaison.first().fill(f.maison)
      if (await visible(page.locator('.ob-cta-acces'))) { await page.locator('.ob-cta-acces').first().click(); continue }
      await bouton(/^(Continuer|Accueillir|Suivant|Commencer|C’est parti|Valider)/).first().click({ timeout: 4000 }).catch(() => {})
    }
    await pause(2500)
  } catch (e) { rapport(`${f.id} [inscription] ÉCHEC : ${e.message.split('\n')[0]}`) }

  const debut = Date.now()
  for (const [onglet, max, aussi] of f.explore) await explorer(onglet, max, aussi && aussi(page))
  await ctx.close()
  rapport(`${f.id} terminé : ${n} captures en ${Math.round((Date.now() - debut) / 60000)} min`)
}

// pour descendre dans un écran avant d'explorer la suite
const descendre = (y) => (page) => async () => {
  await page.locator('.nidoo-screen-scroll, .nidoo-home-scroll').first().evaluate((el, y) => el.scrollTo(0, y), y).catch(() => {})
  await page.waitForTimeout(400)
}

const FAMILLES = [
  { id: 'f01-diallo', prenom: 'Aminata', genre: 'Femme', maison: 'Famille Diallo', anniv: ['14', '3'], tel: 'zoom', email: 'aminata.diallo@exemple.fr',
    mots: ['Thiéboudienne chez Mame Coumba', 'Apporter le bissap et les beignets'], explore: [['Famille', 30]] },
  { id: 'f02-nguyen', prenom: 'Thi Lan', genre: 'Femme', maison: 'Nhà Nguyễn', anniv: ['2', '9'], tel: 'se', email: 'thilan.nguyen@exemple.fr',
    mots: ['Tết chez bà nội', 'Acheter les bánh chưng'], explore: [['Organiser', 30]] },
  { id: 'f03-benali', prenom: 'Karim', genre: 'Homme', maison: 'Les Benali-Rousseau', anniv: ['21', '6'], tel: 'normal', email: 'karim.benali@exemple.fr',
    mots: ['Ftour chez Yemma samedi 🌙', 'Qui ramène les msemen ?'], explore: [['Fil', 30]] },
  { id: 'f04-kowalski', prenom: 'Piotr', genre: 'Homme', maison: 'Kowalscy', anniv: ['5', '11'], tel: 'normal', sombre: true, email: 'piotr.k@exemple.pl',
    mots: ['Wigilia u babci', 'Kupić karpia na święta'], explore: [['Maison', 30]] },
  { id: 'f05-silva', prenom: 'Gabriela', genre: 'Femme', maison: 'Casa Silva', anniv: ['30', '1'], tel: 'max', fuseau: 'America/Sao_Paulo', geo: { latitude: -23.55, longitude: -46.63 }, email: 'gabi.silva@exemple.com.br',
    mots: ['Visio avec vovó à São Paulo', 'Brigadeiros pour l’anniversaire'], explore: [['Carte', 25], ['Organiser', 15, descendre(900)]] },
  { id: 'f06-martin-leroy', prenom: 'Camille', genre: 'Femme', maison: 'Camille, Inès & Noé', anniv: ['8', '8'], tel: 'normal', email: 'camille.ml@exemple.fr',
    mots: ['Rendez-vous PMI pour Noé', 'Vaccin des 11 mois'], explore: [['Maison', 25, descendre(900)], ['Famille', 15, descendre(900)]] },
  { id: 'f07-okafor', prenom: 'Chidi', genre: 'Homme', maison: 'The Okafors', anniv: ['17', '4'], tel: 'normal', locale: 'en-GB', fuseau: 'Europe/London', geo: { latitude: 51.5, longitude: -0.12 }, email: 'chidi.okafor@example.co.uk',
    mots: ['Sunday jollof at Aunty Ngozi’s', 'Bring the puff-puff'], explore: [['Fil', 20, descendre(1200)]] },
  { id: 'f08-haddad', prenom: 'Georges', genre: 'Homme', maison: 'Beit Haddad', anniv: ['12', '2'], tel: 'zoom', email: 'georges.haddad@exemple.fr',
    mots: ['Déjeuner du dimanche chez Teta Nawal', 'Prendre mes médicaments à 8 h'], explore: [['Organiser', 25], ['Carte', 10]] },
  { id: 'f09-dupont', prenom: 'Bernard', genre: 'Homme', maison: 'La ferme Dupont', anniv: ['3', '5'], tel: 'se', geo: { latitude: 45.03, longitude: 2.44 }, email: 'bernard.dupont@orange.fr',
    mots: ['Vêlage de la Marguerite', 'Foire de Saint-Flour'], explore: [['Famille', 20, descendre(700)], ['Maison', 15]] },
  { id: 'f10-tanaka-moreau', prenom: 'Yuki', genre: 'Femme', maison: 'Tanaka-Moreau', anniv: ['25', '12'], tel: 'se', email: 'yuki.tm@exemple.fr',
    mots: ['Goûter d’anniversaire de Hana 🎂', 'Acheter des mochis'], explore: [['Fil', 15], ['Organiser', 15, descendre(1500)]] },
]

// trois familles à la fois
const SEULES = { 'f08-haddad': [['Carte', 0]], 'f05-silva': [['Carte', 0]] }
const file = FAMILLES.filter((f) => SEULES[f.id]).map((f) => ({ ...f, explore: SEULES[f.id] }))
await Promise.all([0, 1, 2].map(async () => {
  while (file.length) {
    const f = file.shift()
    try { await famille(f) } catch (e) { rapport(`${f.id} PLANTAGE : ${e.message.split('\n')[0]}`) }
  }
}))
await browser.close()
