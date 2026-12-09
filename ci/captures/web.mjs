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
  for (let i = 0; i < 6 && !(await prenom.isVisible().catch(() => false)); i++) {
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

await essai('envies2', async () => {
  await nav('Organiser')
  await pause(1500)
  await onglet('Envies').click()
  await pause(1200)
  await onglet('Restos').click()
  await pause(2200)
  await page.getByRole('button', { name: /Coller un lien/ }).first().click()
  await pause(800)
  await feuille.locator('#envie-lien').fill('https://www.tiktok.com/@foodie/video/123?top-3-brunchs')
  await feuille.getByRole('button', { name: 'Lire', exact: true }).click()
  await pause(2400)
  await photo('a0-top3')
  await feuille.getByRole('button', { name: /Ajouter les 3 adresses/ }).click()
  await pause(9000)
  await onglet('Restos').click()
  await pause(1500)
  await photo('a1-restos')
  await page.getByRole('button', { name: 'Choisir pour nous' }).click()
  await pause(1600)
  await photo('a2-roulette')
  await page.getByRole('button', { name: 'Planifier' }).nth(1).click()
  await pause(1400)
  await photo('a3-planifier')
  await page.keyboard.press('Escape')
  await pause(900)
  await page.getByRole('button', { name: /^Testé$/ }).first().click()
  await pause(900)
  await feuille.getByRole('radio', { name: /Pépite/ }).click()
  await feuille.locator('input').first().fill('Les œufs brouillés, et venir avant 11 h')
  await pause(400)
  await photo('a4-verdict')
  await feuille.getByRole('button', { name: 'Garder notre verdict' }).click()
  await pause(1800)
  await defiler(900)
  await page.getByRole('button', { name: /Déjà testés/ }).click()
  await pause(900)
  await defiler(1400)
  await photo('a5-testes')
  await defiler(0)
  await pause(400)
  await nav('Fil')
  await pause(2000)
  await photo('a7-fil-verdict')
  await page.getByText('Qu’as-tu envie de partager', { exact: false }).first().click()
  await pause(1100)
  await page.getByLabel('Texte de la publication').fill('https://vm.tiktok.com/ZGd4u6c7u/')
  await pause(2600)
  await feuille.getByRole('button', { name: 'À tester', exact: true }).click()
  await pause(500)
  await feuille.getByRole('button', { name: /^Publier$/ }).last().click()
  await pause(2800)
  await photo('a8-fil-tag')
  await nav('Carte')
  await pause(3500)
  await page.getByRole('button', { name: /nos envies sur la carte/ }).click()
  await pause(3500)
  await photo('a9-carte')
  await page.locator('.repere-envie').first().click({ force: true })
  await pause(1200)
  await photo('a10-fiche')
})

await browser.close()
