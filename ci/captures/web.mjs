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

// les autres jeux, dans le style BD
const ouvrirJeu = async (nom, cle) => {
  await essai(cle, async () => {
    await page.keyboard.press('Escape')
    const retour = page.getByRole('button', { name: /^(Jeux|Retour)$/ }).first()
    for (let k = 0; k < 2; k++) if (await retour.isVisible().catch(() => false)) { await retour.click().catch(() => {}); await pause(700) }
    if (!(await page.getByRole('button', { name: nom }).first().isVisible().catch(() => false))) {
      await nav('Maison'); await pause(1200)
      const tout = page.getByRole('button', { name: 'Tout voir', exact: true }).first()
      if (await tout.isVisible().catch(() => false)) await tout.click()
      else await page.getByRole('button', { name: /^Jeux/ }).first().click()
      await pause(1500)
    }
    const tuile = page.getByRole('button', { name: nom }).first()
    await tuile.scrollIntoViewIfNeeded()
    await tuile.click()
    await pause(1500)
    for (const qui of [/Papa/, /Léa/, /Mamie/]) {
      const b = page.locator('.ios-sheet').last().getByRole('button', { name: qui }).first()
      if (await b.isVisible().catch(() => false)) { await b.click(); await pause(800); break }
    }
    const go = page.locator('.ios-sheet').last().getByRole('button', { name: /^(Jouer|Lancer|C’est parti|Commencer|Inviter)/ }).first()
    if (await go.isVisible().catch(() => false)) { await go.click(); await pause(800) }
    await pause(2200)
    await photo(`${cle}-a`)
    await page.locator('.game-table').first().scrollIntoViewIfNeeded().catch(() => {})
    await photo(`${cle}-b`)
  })
}
await ouvrirJeu(/^Puissance 4/, 'g1')
await ouvrirJeu(/^Morpion/, 'g2')
await ouvrirJeu(/^Qui de nous/, 'g3')
await ouvrirJeu(/^Bataille/, 'g4')
await ouvrirJeu(/^Chifoumi/, 'g5')
await essai('g0', async () => {
  const retour = page.getByRole('button', { name: /^(Jeux|Retour)$/ }).first()
  if (await retour.isVisible().catch(() => false)) await retour.click()
  await pause(1500)
  await photo('g0-tuiles')
})

await browser.close()
