// Les pages web autonomes ouvertes dans Safari (agenda, calendrier) parlent comme l'appli :
// mêmes polices, parcours en pas numérotés, pied de page en bas de l'écran, retour visible.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const agenda = lire('public/agenda.html')
const calendrier = lire('public/calendrier.html')

for (const [nom, page] of [['agenda', agenda], ['calendrier', calendrier]]) {
  test(`${nom} : les polices de l'appli, pas la police système`, () => {
    assert.match(page, /Bricolage_800\.ttf/)
    assert.match(page, /Jakarta_700\.ttf/)
    assert.match(page, /font-display: swap/)
  })
  test(`${nom} : le parcours Safari en pas numérotés`, () => {
    assert.match(page, /class="etapes"/)
    assert.match(page, /« Autoriser »/)
  })
  test(`${nom} : pas de vide mort, le pied se pose en bas`, () => {
    assert.match(page, /main \{ display: flex; flex-direction: column;[^}]*min-height: 100svh/)
    assert.match(page, /\.pied \{ margin-top: auto/)
    assert.match(page, /L’ajout se fait directement sur ton téléphone\.<br \/>Aucune donnée n’est envoyée à un serveur\./)
  })
  test(`${nom} : erreur en carte, retour en pastille`, () => {
    assert.match(page, /class="souci"[^>]*hidden/)
    assert.match(page, /\.retour \{[^}]*border-radius: 999px/)
  })
}

test('agenda : les mots d’Elisa (28 déc.), un titre pour les pas et un pour la liste', () => {
  assert.match(agenda, /<h2 class="rond" id="comment">Comment faire \?<\/h2>/)
  assert.match(agenda, /Si Safari te demande ton autorisation, appuie sur <b data-apple="Autoriser">« Autoriser »<\/b>\./)
  assert.match(agenda, /Appuie ensuite sur <b id="dernier-pas" data-apple="Tout ajouter">« Tout ajouter »<\/b> pour confirmer\./)
  // (« Tes prochains événements », « Tous les ans », « le calendrier de ton iPhone » : tests/pagesLangues.test.mjs)
  assert.match(agenda, /N\.prochains\(n\)/)
})

test('agenda : la demande du fichier ne part jamais sur le réseau', () => {
  const sw = lire('public/agenda-sw.js')
  assert.match(sw, /catch \(err\) \{[^}]*e\.respondWith/)
  assert.match(lire('public/calendrier-sw.js'), /catch \(err\) \{[^}]*e\.respondWith/)
})

test('agenda : bouton sous le pouce quand la liste défile, picto par catégorie', () => {
  assert.match(agenda, /barre-bas/)
  assert.match(agenda, /IntersectionObserver/)
  assert.match(agenda, /picto-gateau/)
  assert.match(agenda, /champ\('CATEGORIES'\)/)
})

test('calendrier : Google Agenda en bouton secondaire, ouverture automatique dite', () => {
  assert.match(calendrier, /\.google \{[^}]*min-height: 50px/)
  assert.match(calendrier, /Safari ouvre ton calendrier tout seul/)
})

test('enfant : les boutons des écrans message se posent en bas', () => {
  const css = lire('src/enfant/enfant.css')
  assert.match(css, /\.pe-centre \{[^}]*min-height:calc\(100dvh/)
  assert.match(css, /\.pe-arrivee \{[^}]*min-height:calc\(100dvh/)
  assert.match(css, /\.pe-centre \.pe-bas \{ margin-top:auto/)
})

test('enfant : l’arrivée répartit la hauteur sans trou entre le texte et les boutons', () => {
  const css = lire('src/enfant/enfant.css')
  const main = lire('src/enfant/main.tsx')
  assert.match(main, /<main className="pe-arrivee">[\s\S]*?<Paysage[^>]*h=\{300\}/)
  assert.doesNotMatch(css, /\.pe-arrivee \{[^}]*justify-content:center/)
  assert.match(css, /\.pe-arrivee \.dpay \{ height:clamp\(240px, 32dvh, 282px\) \}/)
  assert.match(css, /\.pe-arrivee \.pe-bas \{ margin-top:auto; padding-top:38px/)
  assert.match(css, /\.pe-arrivee \.pe-note \{[^}]*align-items:center/)
})

test('agenda et calendrier : un seul retour, celui du haut, page qui tient sans scroller', () => {
  for (const page of [agenda, calendrier]) {
    assert.equal(page.match(/Retour à Nidoo/g).length, 1)
    assert.doesNotMatch(page, /100lvh/)
    // l'air suit la hauteur de l'écran ; plus de règle « petit écran », qui resserrait tout même sur un grand iPhone dans Safari
    assert.match(page, /--air: clamp\(12px, 2\.25svh, 24px\)/)
    assert.doesNotMatch(page, /@media \(max-height/)
    // pas de barre en bas : la page finit dans la couleur que Safari met sous ses boutons (celle du fond)
    const fond = page.match(/html, body \{[^}]*background: (#\w+)/)[1]
    assert.match(page, new RegExp(`\\.page \\{[^}]*linear-gradient\\(${fond}, .*, ${fond}\\)`))
  }
  // le bouton du bas invisible ne prend pas de place dans la page : fixe, pas collant
  assert.match(agenda, /\.barre-bas \{ position: fixed/)
  assert.doesNotMatch(agenda, /\.barre-bas \{ position: sticky/)
  assert.match(agenda, /body\.barre-la main/)
  // « Janvier 2027 », et une adresse qui passe à la ligne après sa virgule
  assert.match(agenda, /m\.charAt\(0\)\.toUpperCase\(\)/)
  for (const page of [agenda, calendrier]) assert.match(page, /\.bout \{ display: inline-block/)
})
