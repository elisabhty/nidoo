// Des captures de l'appli web en mode démo, au format iPhone (GitHub Actions, .github/workflows/captures.yml).
// L'accueil se fait comme un vrai premier lancement (une maison d'exemple), puis on photographie ce qu'on veut voir.
// Chaque étape est indépendante : si l'une échoue, sa capture s'appelle erreur-<nom>.png et la suite continue.
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const OUT = process.env.OUT ?? 'captures'
mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch()
const ctx = await browser.newContext({
  permissions: ['clipboard-read', 'clipboard-write'],
  viewport: { width: 393, height: 852 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
  locale: 'fr-FR',
  timezoneId: 'Europe/Paris',
  reducedMotion: 'reduce',
})
await ctx.addInitScript(() => localStorage.setItem('nidoo.guide.vu', '1'))
const page = await ctx.newPage()
await page.clock.setFixedTime(new Date('2026-12-03T10:00:00+01:00'))
page.on('pageerror', (e) => console.log('erreur de la page :', e.message))

const pause = (ms) => page.waitForTimeout(ms)
const photo = async (nom) => {
  await pause(800)
  await page.screenshot({ path: `${OUT}/${nom}.png` })
  console.log('capture', nom)
}
const essai = async (nom, f) => {
  try {
    await f()
  } catch (e) {
    console.log('échec', nom, e.message.split('\n')[0])
    await page.screenshot({ path: `${OUT}/erreur-${nom}.png` }).catch(() => {})
  }
}
const defiler = (y) => page.locator('.nidoo-screen-scroll').first().evaluate((el, y) => el.scrollTo(0, y), y)
const bouton = (nom) => page.getByRole('button', { name: nom })
const onglet = (nom) => page.getByRole('tab', { name: nom, exact: true })
const vue = (nom) => page.getByText(nom, { exact: true }).first()

await page.goto('http://localhost:4173/', { waitUntil: 'networkidle' })

await essai('accueil', async () => {
  await page.locator('.ob-action-primaire').click()
  // « Le mur des moments » (et ce qui viendra) avant le prénom : on continue jusqu'au champ
  const prenom = page.getByPlaceholder('Ex. Léa, Mamie Jo…').first()
  for (let i = 0; i < 10 && !(await prenom.isVisible().catch(() => false)); i++) {
    const femme = page.getByText('Femme', { exact: true }).first()
    if (await femme.isVisible().catch(() => false)) await femme.click().catch(() => {})
    await bouton(/^Continuer/).first().click({ timeout: 4000 }).catch(() => {})
    await pause(700)
  }
  await prenom.fill('Elisa')
  await bouton('Continuer').click()
  // la suite de l'accueil change souvent (un compagnon à choisir, etc.) : on avance étape par étape
  const visible = (l) => l.first().isVisible().catch(() => false)
  for (let i = 0; i < 20; i++) {
    await pause(700)
    if (await visible(bouton(/Découvrir ma maison/))) {
      await bouton(/Découvrir ma maison/).first().click()
      break
    }
    if (await visible(page.getByText('Femme', { exact: true }))) await page.getByText('Femme', { exact: true }).first().click().catch(() => {})
    if (await visible(page.getByText('Passer cette étape'))) {
      await page.getByText('Passer cette étape').first().click()
      continue
    }
    if (await visible(page.getByLabel('Jour de ton anniversaire'))) {
      await page.getByLabel('Jour de ton anniversaire').selectOption('25')
      await page.getByLabel('Mois de ton anniversaire').selectOption('12')
    }
    const nomMaison = page.getByPlaceholder('Ex. Notre petit cocon')
    if (await visible(nomMaison)) await nomMaison.first().fill('Famille Martin')
    if (await visible(page.locator('.ob-cta-acces'))) {
      await page.locator('.ob-cta-acces').first().click()
      continue
    }
    await bouton(/^(Continuer|Accueillir|Suivant|Commencer|C’est parti|Valider)/).first().click({ timeout: 4000 }).catch(() => {})
  }
  await pause(2500)
  for (let i = 0; i < 3; i++) await page.keyboard.press('Escape')
})

const nav = (nom) => page.locator('nav[aria-label="Navigation principale"]').getByText(nom, { exact: true }).click()
const feuille = page.locator('.ios-sheet').last()
const defilerFeuille = (y) => feuille.locator('.no-bar').first().evaluate((el, y) => el.scrollTo(0, y === 'bas' ? el.scrollHeight : y), y)

// un petit film, animations comprises : des images en rafale après le toucher (le nom = les millisecondes écoulées)
const rafale = async (dossier, cible, clip, duree) => {
  mkdirSync(`${OUT}/${dossier}`, { recursive: true })
  const t0 = Date.now()
  await cible.click()
  while (Date.now() - t0 < duree) {
    const t = Date.now() - t0
    await page.screenshot({ path: `${OUT}/${dossier}/${String(t).padStart(5, '0')}.png`, clip, scale: 'css' })
  }
  console.log('capture', dossier)
}

await essai('soiree', async () => {
  await nav('Maison')
  await pause(1500)
  const tout = page.getByRole('button', { name: 'Tout voir', exact: true }).first()
  if (await tout.isVisible().catch(() => false)) await tout.click()
  else await page.getByRole('button', { name: /^Jeux/ }).first().click()
  await pause(1800)
  const ouvrir = page.getByRole('button', { name: /Qui est le plus susceptible/ }).first()
  await ouvrir.scrollIntoViewIfNeeded()
  await pause(600)
  await photo('s0-jeux')
  await ouvrir.click()
  await pause(1500)
  await photo('s1-susceptible')
  await page.getByRole('button', { name: /Jeux/ }).first().click()
  await pause(1200)
  const garde = page.getByRole('button', { name: /Garde, échange/ }).first()
  await garde.scrollIntoViewIfNeeded()
  await garde.click()
  await pause(1500)
  await photo('s2-garde')
})

// les jeux en direct en deux temps : écrire, voter, verdict (les proches fictifs jouent en démo)
const allerAuxJeux = async () => {
  const retour = page.getByRole('button', { name: /^(Jeux|Retour)$/ }).first()
  if (await retour.isVisible().catch(() => false)) { await retour.click().catch(() => {}); await pause(900) }
}
const deuxTemps = async (nom, cle, ecrire, voter) => {
  await essai(cle, async () => {
    await allerAuxJeux()
    const tuile = page.getByRole('button', { name: nom }).first()
    await tuile.scrollIntoViewIfNeeded()
    await tuile.click()
    await pause(4000)
    await page.locator('.soiree-grande').first().scrollIntoViewIfNeeded()
    await ecrire()
    await photo(`${cle}-1-ecrit`)
    await page.locator('.soiree-grande button[type=submit]').first().click()
    await pause(9000)
    await page.locator('.soiree-grande').first().scrollIntoViewIfNeeded()
    await photo(`${cle}-2-vote`)
    await voter()
    await pause(500)
    await photo(`${cle}-3-vote-fait`)
    await page.locator('.soiree-grande button.soiree-bouton').last().click()
    await pause(9000)
    await page.locator('.soiree-grande').first().scrollIntoViewIfNeeded()
    await photo(`${cle}-4-verdict`)
    await page.getByRole('button', { name: /suivant/i }).last().scrollIntoViewIfNeeded().catch(() => {})
    await photo(`${cle}-5-verdict-bas`)
  })
}
await deuxTemps(/Qui l’a écrit/, 'e1',
  () => page.locator('.soiree-grande input').first().fill('Une chaussette dans le frigo'),
  async () => {
    const cartes = page.locator('.soiree-grande .soiree-cadre')
    const n = await cartes.count()
    for (let i = 0; i < n; i++) { const b = cartes.nth(i).locator('button').first(); if (await b.count()) await b.click() }
  })
await deuxTemps(/Deux vérités/, 'e2',
  async () => {
    const champs = page.locator('.soiree-grande input')
    await champs.nth(0).fill('J’ai déjà dormi dans une cabane')
    await champs.nth(1).fill('Je déteste les olives')
    await champs.nth(2).fill('J’ai nagé avec des dauphins')
  },
  async () => {
    const profils = page.locator('.soiree-grande .soiree-cadre')
    const n = await profils.count()
    for (let i = 0; i < n; i++) await profils.nth(i).locator('button.soiree-carte').nth(i % 3).click()
  })
await deuxTemps(/Qui me connaît/, 'e3',
  () => page.locator('.soiree-grande input').first().fill('Les pâtes carbonara'),
  async () => {
    const b = page.locator('.soiree-grande button.soiree-carte')
    await b.nth(0).click()
    await b.nth(1).click().catch(() => {})
  })
await essai('e0-tuiles', async () => {
  await allerAuxJeux()
  await page.getByRole('button', { name: /Qui me connaît/ }).first().scrollIntoViewIfNeeded()
  await photo('e0-tuiles')
})

await browser.close()
