// Des captures de l'appli web en mode démo, au format iPhone (GitHub Actions, .github/workflows/captures.yml).
// L'accueil se fait comme un vrai premier lancement (une maison d'exemple), puis on photographie ce qu'on veut voir.
// Chaque étape est indépendante : si l'une échoue, sa capture s'appelle erreur-<nom>.png et la suite continue.
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const OUT = process.env.OUT ?? 'captures'
mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch()
const ctx = await browser.newContext({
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
  await page.getByPlaceholder('Ex. Léa, Mamie Jo…').first().fill('Elisa')
  await bouton('Continuer').click()
  await page.getByText('Passer cette étape').click()
  await page.getByLabel('Jour de ton anniversaire').selectOption('25')
  await page.getByLabel('Mois de ton anniversaire').selectOption('12')
  await bouton('Continuer').click()
  await page.getByPlaceholder('Ex. Notre petit cocon').fill('Famille Martin')
  await bouton('Continuer').click()
  await page.locator('.ob-cta-acces').click()
  await bouton(/Découvrir ma maison/).click()
  await pause(2500)
  for (let i = 0; i < 3; i++) await page.keyboard.press('Escape')
})

await essai('organiser', async () => {
  await page.locator('nav[aria-label="Navigation principale"]').getByText('Organiser').click()
  await pause(800)
  await onglet('Agenda').click().catch(() => {})
})

await essai('mois', async () => {
  await vue('Mois').click()
  await bouton(/vendredi 25 décembre/).first().click()
  await photo('1-mois-decembre')
  await defiler(420)
  await photo('2-mois-decembre-le-25')
  await defiler(0)
  for (let i = 0; i < 5; i++) await bouton('Mois suivant').click()
  await photo('3-mois-mai-2027')
  await bouton('Revenir à aujourd’hui').click()
})

await essai('semaine', async () => {
  await vue('Semaine').click()
  for (let i = 0; i < 3; i++) await bouton('Semaine suivante').click()
  await photo('4-semaine-de-noel')
  await defiler(300)
  await photo('5-semaine-de-noel-jours')
  await defiler(0)
})

await essai('choix-date', async () => {
  await vue('Mois').click()
  await bouton(/vendredi 25 décembre/).first().click()
  await defiler(420)
  await bouton(/Ajouter un événement le vendredi 25 décembre/).first().click()
  await pause(900)
  await page.locator('[aria-label^="Changer la date"], [aria-label="Autre date"]').first().click()
  await photo('6-choisir-une-date')
  await page.getByRole('dialog', { name: 'Choisir une date' }).getByRole('button', { name: /vendredi 25 décembre/ }).click()
  await photo('7-choisir-une-date-noel')
})

await browser.close()
