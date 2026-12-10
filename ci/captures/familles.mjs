// 10 familles fictives testent l'appli en mode démo : chacune son téléphone, son réglage, son parcours.
// Les captures vont dans captures/fNN-nom/, et captures/rapport.txt garde les échecs et les erreurs de la page.
import { chromium } from 'playwright'
import { mkdirSync, appendFileSync } from 'node:fs'

const OUT = process.env.OUT ?? 'captures'
mkdirSync(OUT, { recursive: true })
const rapport = (l) => { console.log(l); appendFileSync(`${OUT}/rapport.txt`, l + '\n') }
const browser = await chromium.launch()

const TEL = {
  se: { width: 375, height: 667 },
  zoom: { width: 320, height: 568 }, // iPhone SE avec le « zoom d'affichage » : le plus petit écran possible
  normal: { width: 393, height: 852 },
  max: { width: 430, height: 932 },
}

async function famille(f) {
  const dir = `${OUT}/${f.id}`
  mkdirSync(dir, { recursive: true })
  const ctx = await browser.newContext({
    permissions: ['clipboard-read', 'clipboard-write'],
    viewport: TEL[f.tel], deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    locale: f.locale ?? 'fr-FR', timezoneId: f.fuseau ?? 'Europe/Paris',
    colorScheme: f.sombre ? 'dark' : 'light', reducedMotion: 'reduce',
  })
  await ctx.addInitScript(() => localStorage.setItem('nidoo.guide.vu', '1'))
  const page = await ctx.newPage()
  await page.clock.setFixedTime(new Date('2026-12-10T19:30:00+01:00'))
  let n = 0
  page.on('pageerror', (e) => rapport(`${f.id} ERREUR PAGE : ${e.message.split('\n')[0]}`))
  page.on('console', (m) => m.type() === 'error' && rapport(`${f.id} console : ${m.text().slice(0, 160)}`))
  const pause = (ms) => page.waitForTimeout(ms)
  const photo = async (nom) => { await pause(700); await page.screenshot({ path: `${dir}/${String(++n).padStart(2, '0')}-${nom}.png` }) }
  const visible = (l) => l.first().isVisible().catch(() => false)
  const bouton = (nom) => page.getByRole('button', { name: nom })
  const defiler = (y) => page.locator('.nidoo-screen-scroll').first().evaluate((el, y) => el.scrollTo(0, y === 'bas' ? el.scrollHeight : y), y).catch(() => {})
  const nav = async (nom) => { await page.locator('nav[aria-label="Navigation principale"]').getByText(nom, { exact: true }).click(); await pause(1500) }
  const fermer = async () => {
    for (let i = 0; i < 3; i++) {
      const r = bouton(/^(Jeux|Retour|Fermer)$/).first()
      if (await visible(r)) { await r.click().catch(() => {}); await pause(700) } else await page.keyboard.press('Escape')
    }
  }
  const essai = async (nom, fn) => {
    try { await fn() } catch (e) {
      rapport(`${f.id} ÉCHEC ${nom} : ${e.message.split('\n')[0]}`)
      await page.screenshot({ path: `${dir}/${String(++n).padStart(2, '0')}-ECHEC-${nom}.png` }).catch(() => {})
    }
  }
  const jeux = async () => {
    await fermer()
    await nav('Maison')
    const tout = page.getByRole('button', { name: 'Tout voir', exact: true }).first()
    if (await visible(tout)) await tout.click()
    else await page.getByRole('button', { name: /^Jeux/ }).first().click()
    await pause(1500)
  }
  const tuile = async (nom, cle, apres) => essai(cle, async () => {
    await jeux()
    let t = page.locator('.game-tile', { hasText: nom }).first()
    if (!(await t.count())) t = page.getByRole('button', { name: new RegExp(nom) }).first()
    await t.scrollIntoViewIfNeeded()
    await t.click()
    await pause(3500)
    await photo(cle)
    if (apres) await apres()
  })
  const lancer = async (cle) => {
    const b = bouton(/^(Jouer|Lancer|C’est parti|Commencer|Inviter|Défier)/).last()
    if (await visible(b)) { await b.click().catch(() => {}); await pause(3000); await photo(`${cle}-lance`) }
  }

  await page.goto('http://localhost:4173/', { waitUntil: 'networkidle' })
  // le premier lancement, comme une vraie personne : on photographie chaque étape
  await essai('accueil', async () => {
    await photo('accueil-0')
    await page.locator('.ob-action-primaire').click()
    const prenom = page.getByPlaceholder('Ex. Léa, Mamie Jo…').first()
    for (let i = 0; i < 10 && !(await visible(prenom)); i++) {
      if (await visible(page.getByText(f.genre, { exact: true }))) await page.getByText(f.genre, { exact: true }).first().click().catch(() => {})
      if (f.photosAccueil) await photo(`accueil-${i + 1}`)
      await bouton(/^Continuer/).first().click({ timeout: 4000 }).catch(() => {})
      await pause(700)
    }
    await prenom.fill(f.prenom)
    if (f.photosAccueil) await photo('accueil-prenom')
    await bouton('Continuer').click()
    for (let i = 0; i < 20; i++) {
      await pause(700)
      if (f.photosAccueil) await photo(`accueil-suite-${i}`)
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
    for (let i = 0; i < 3; i++) await page.keyboard.press('Escape')
    await photo('maison')
    await defiler(700); await photo('maison-milieu')
    await defiler('bas'); await photo('maison-bas')
  })
  const ctxParcours = { page, photo, essai, nav, jeux, tuile, lancer, fermer, defiler, bouton, visible, pause }
  for (const etape of f.parcours) await etape(ctxParcours)
  await ctx.close()
  rapport(`${f.id} terminé : ${n} captures`)
}

// les parcours réutilisables
const onglet = (nom, bas = true) => async ({ nav, photo, defiler, essai }) => essai(`onglet-${nom}`, async () => {
  await nav(nom); await photo(`onglet-${nom}`)
  if (bas) { await defiler(800); await photo(`onglet-${nom}-suite`) }
})
const jeu = (nom, cle, lance = false) => async (c) => c.tuile(nom, cle, lance ? () => c.lancer(cle) : undefined)
const soireeEcrire = (nom, cle, remplir, voter) => async (c) => c.tuile(nom, cle, async () => {
  const { page, photo, pause } = c
  await page.locator('.soiree-grande').first().scrollIntoViewIfNeeded()
  await photo(`${cle}-jeu`)
  if (remplir) {
    await remplir(page)
    await page.locator('.soiree-grande button[type=submit], .soiree-grande button.soiree-bouton').first().click().catch(() => {})
    await pause(9000)
    await page.locator('.soiree-grande').first().scrollIntoViewIfNeeded().catch(() => {})
    await photo(`${cle}-apres`)
    if (voter) { await voter(page); await pause(400); await photo(`${cle}-vote`); await page.locator('.soiree-grande button.soiree-bouton').last().click().catch(() => {}); await pause(9000); await page.locator('.soiree-grande').first().scrollIntoViewIfNeeded().catch(() => {}); await photo(`${cle}-verdict`) }
  }
})
const choisirPremier = async (page) => { await page.locator('.soiree-grande button.soiree-carte, .soiree-grande button.soiree-bouton').first().click() }

const FAMILLES = [
  { id: 'f01-diallo', prenom: 'Aminata', genre: 'Femme', maison: 'Famille Diallo', anniv: ['14', '3'], tel: 'zoom', photosAccueil: true,
    // 7 personnes à Montreuil, la grand-mère lit peu le français : petit écran zoomé
    parcours: [jeu('Garde, échange ou zappe', 'garde'), jeu('Tu préfères', 'preferes'), jeu('Qui est le plus susceptible', 'susceptible'), onglet('Famille')] },
  { id: 'f02-nguyen', prenom: 'Thi Lan', genre: 'Femme', maison: 'Nhà Nguyễn', anniv: ['2', '9'], tel: 'se',
    parcours: [onglet('Organiser'), onglet('Fil'), jeu('Devine l’année', 'annee', true), jeu('Memory photos', 'memory', true)] },
  { id: 'f03-benali', prenom: 'Karim', genre: 'Homme', maison: 'Les Benali-Rousseau', anniv: ['21', '6'], tel: 'normal',
    parcours: [soireeEcrire('Qui l’a écrit', 'ecrit', (p) => p.locator('.soiree-grande input').first().fill('Le couscous de tata'), async (p) => { const c = p.locator('.soiree-grande .soiree-cadre'); const n = await c.count(); for (let i = 0; i < n; i++) { const b = c.nth(i).locator('button').first(); if (await b.count()) await b.click() } }),
      soireeEcrire('Deux vérités', 'verites', async (p) => { const c = p.locator('.soiree-grande input'); await c.nth(0).fill('J’ai vu la neige à Tamanrasset'); await c.nth(1).fill('Je parle trois langues'); await c.nth(2).fill('J’ai peur des chats') }),
      jeu('Qui de nous', 'quidenous', true)] },
  { id: 'f04-kowalski', prenom: 'Piotr', genre: 'Homme', maison: 'Kowalscy', anniv: ['5', '11'], tel: 'normal', sombre: true,
    // papa solo avec deux ados, téléphone en mode sombre
    parcours: [jeu('Puissance 4', 'p4', true), jeu('Morpion', 'morpion', true), jeu('Bataille navale', 'bataille', true), onglet('Fil', false)] },
  { id: 'f05-silva', prenom: 'Gabriela', genre: 'Femme', maison: 'Casa Silva', anniv: ['30', '1'], tel: 'max', fuseau: 'America/Sao_Paulo',
    // une partie de la famille au Brésil : autre fuseau horaire
    parcours: [jeu('Dessine et devine', 'dessin', true), jeu('Téléphone', 'telephone', true), jeu('La tour', 'tour', true), onglet('Organiser', false)] },
  { id: 'f06-martin-leroy', prenom: 'Camille', genre: 'Femme', maison: 'Camille, Inès & Noé', anniv: ['8', '8'], tel: 'normal',
    // deux mamans et un bébé
    parcours: [onglet('Carte'), onglet('Famille'), jeu('Donne les rôles', 'roles'), jeu('Grave à combien', 'grave')] },
  { id: 'f07-okafor', prenom: 'Chidi', genre: 'Homme', maison: 'The Okafors', anniv: ['17', '4'], tel: 'normal', locale: 'en-GB', fuseau: 'Europe/London', photosAccueil: true,
    // anglophones, téléphone en anglais
    parcours: [jeu('Chifoumi', 'chifoumi'), onglet('Fil', false), jeu('T’avoues ou pas', 'avoues')] },
  { id: 'f08-haddad', prenom: 'Georges', genre: 'Homme', maison: 'Beit Haddad', anniv: ['12', '2'], tel: 'zoom',
    // grand-père de 76 ans, vue fatiguée : zoom d'affichage
    parcours: [soireeEcrire('Qui me connaît', 'connait', (p) => p.locator('.soiree-grande input').first().fill('Le taboulé de ma mère'), async (p) => { await p.locator('.soiree-grande button.soiree-carte').first().click() }), jeu('Grave à combien', 'grave'), onglet('Fil')] },
  { id: 'f09-dupont', prenom: 'Bernard', genre: 'Homme', maison: 'La ferme Dupont', anniv: ['3', '5'], tel: 'se',
    // agriculteurs dans le Cantal, peu à l'aise avec les applis
    parcours: [onglet('Organiser'), onglet('Carte', false), jeu('Classe-moi ça', 'classe'), jeu('Mot mystère', 'mot')] },
  { id: 'f10-tanaka-moreau', prenom: 'Yuki', genre: 'Femme', maison: 'Tanaka-Moreau', anniv: ['25', '12'], tel: 'se',
    // c'est Hana, 8 ans, qui a le téléphone de sa maman
    parcours: [jeu('T’avoues ou pas', 'avoues', false), soireeEcrire('Classe-moi ça', 'classe'), jeu('Chifoumi', 'chifoumi'), jeu('Morpion', 'morpion', true)] },
]

const SEULES = ['f01-diallo', 'f03-benali', 'f08-haddad']
for (const f of FAMILLES.filter((x) => SEULES.includes(x.id))) {
  try { await famille(f) } catch (e) { rapport(`${f.id} PLANTAGE : ${e.message.split('\n')[0]}`) }
}
await browser.close()
