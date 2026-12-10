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
  await page.clock.setFixedTime(new Date(f.heure ?? '2026-12-10T19:30:00+01:00'))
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
    if (onglet === 'Organiser') {
      const essai = async (nom, fn) => { ou = `cours ${nom}`; try { await fn() } catch (e) { rapport(`${f.id} [cours ${nom}] ${e.message.split('\n')[0].slice(0, 150)}`) } }
      const plus = async () => { await page.getByRole('button', { name: 'Ajouter un cours' }).first().click(); await pause(900) }
      await essai('avenir', async () => {
        await page.getByText('Noé · École').first().click(); await pause(900); await photo('avenir-noe-deplie'); await verifier('avenir noé')
        await page.getByRole('button', { name: 'Maillot de bain' }).first().click(); await pause(700); await photo('avenir-maillot-coche')
        await page.getByText('Léa · École').first().click(); await pause(900); await photo('avenir-lea-deplie')
        await page.getByText('Voir toute la semaine de Léa').first().click(); await pause(1500); await photo('cours-lea-jour'); await verifier('cours léa jour')
      })
      await essai('semaine', async () => {
        await page.getByRole('tab', { name: 'Toute la semaine' }).click(); await pause(900); await photo('cours-lea-semaine'); await verifier('cours léa semaine')
        await page.getByRole('button', { name: /Semaine A|Semaine B/ }).first().click(); await pause(1200); await photo('cours-lea-inverse')
        await page.getByRole('tab', { name: 'Jour par jour' }).click(); await pause(700)
      })
      await essai('fiche', async () => {
        await page.getByText('Technologie').first().click(); await pause(900); await photo('cours-fiche-annule'); await page.keyboard.press('Escape'); await pause(700)
      })
      await essai('noe', async () => {
        await page.getByRole('button', { name: /^Noé$|Noé/ }).filter({ hasText: 'Noé' }).first().click(); await pause(1000); await photo('cours-noe-jour'); await verifier('cours noé')
        await page.getByText('Piscine').first().click(); await pause(900); await photo('cours-noe-fiche-piscine')
        await page.getByRole('button', { name: /Modifier le cours/ }).click(); await pause(900); await photo('cours-noe-modifier'); await verifier('modifier cours')
        await page.keyboard.press('Escape'); await pause(700)
      })
      await essai('zone', async () => {
        await page.getByRole('button', { name: /Vacances zone|Zone des vacances/ }).first().click(); await pause(900); await photo('cours-zone'); await page.keyboard.press('Escape'); await pause(600)
      })
      await essai('ajout-menu', async () => { await plus(); await photo('ajout-menu'); await verifier('ajout menu') })
      await essai('ajout-photo', async () => {
        await page.getByText('Prendre en photo').first().click(); await pause(800); await photo('ajout-photo')
        await page.locator('input[type=file]').last().setInputFiles('public/art/picto-ecole.webp'); await pause(4000); await photo('ajout-photo-lu'); await verifier('photo lue')
        await page.getByRole('button', { name: /^Garder \d+ cours/ }).click(); await pause(2000); await photo('ajout-photo-garde')
      })
      await essai('ajout-lien', async () => {
        await plus(); await page.getByText('Relier Pronote ou ÉcoleDirecte').first().click(); await pause(800); await photo('ajout-lien'); await verifier('ajout lien')
        await page.locator('#cours-lien').fill('webcal://0750001a.index-education.net/pronote/ical/mesinformations.ics?icalsecurise=ABC'); await photo('ajout-lien-rempli')
        await page.keyboard.press('Escape'); await pause(700)
      })
      await essai('ajout-type', async () => {
        await plus(); await page.getByText('Une journée type').first().click(); await pause(800); await photo('ajout-type'); await verifier('journée type')
        await page.keyboard.press('Escape'); await pause(700)
      })
      await essai('ajout-cours', async () => {
        await plus(); await page.getByText('Un cours ou une activité').first().click(); await pause(800)
        await page.getByPlaceholder('Ex. Piscine, Anglais, Danse').fill('Danse'); await pause(300)
        await page.getByRole('button', { name: 'Mercredi' }).click()
        await page.getByRole('button', { name: '+ Tenue de danse' }).click()
        await photo('ajout-cours-rempli'); await verifier('ajout cours')
        await page.getByRole('button', { name: /^Ajouter$/ }).last().click(); await pause(1800); await photo('ajout-cours-garde')
      })
      return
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
const SEULES = { 'f08-haddad': [['Organiser', 0]], 'f02-nguyen': [['Organiser', 0]] }
const file = FAMILLES.filter((f) => SEULES[f.id]).map((f) => ({ ...f, heure: '2026-12-09T19:30:00+01:00', explore: SEULES[f.id] }))
await Promise.all([0, 1, 2].map(async () => {
  while (file.length) {
    const f = file.shift()
    try { await famille(f) } catch (e) { rapport(`${f.id} PLANTAGE : ${e.message.split('\n')[0]}`) }
  }
}))
await browser.close()
