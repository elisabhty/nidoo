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

await essai('courses', async () => {
  await onglet('Courses').click()
  await pause(600)
  const champ = page.locator('input[name="nidoo-article"]')
  await champ.fill('fromage rapee')
  await photo('1-courses-on-tape-fromage-rapee')
  await champ.press('Enter')
  await pause(900)
  await champ.fill('2 carrote')
  await photo('2-courses-on-tape-carrote')
  await champ.press('Enter')
  await pause(900)
  // le même article, avec une autre faute : il rejoint la ligne
  await champ.fill('fromage rape')
  await champ.press('Enter')
  await pause(1200)
  await champ.blur()
  await photo('3-courses-la-liste')
  await page.getByText('Historique', { exact: true }).first().click()
  await photo('4-courses-historique')
  await page.keyboard.press('Escape')
})

await essai('taches', async () => {
  await onglet('À faire').click()
  await pause(600)
  const champ = page.getByPlaceholder('Ex. : Acheter le gâteau')
  await champ.fill('Appeler le pédiatre')
  await champ.press('Enter')
  await pause(900)
  await champ.fill('apeler le pediatre')
  await champ.press('Enter')
  await pause(400)
  await photo('5-taches-deja-dans-la-liste')
})

await browser.close()
