// Un lien partagé depuis TikTok, Instagram… (Elisa, 27 déc.) : ni des ingrédients ni un produit ? Il va quand même au bon
// endroit. Les légendes sont inventées, sur le modèle de vraies vidéos.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { lectureDe, envieDe } = await loadTs('src/lib/lecture/lien.ts')
const T = (x) => ({ site: 'tiktok.com', lien: 'https://www.tiktok.com/@a/video/1', titre: '', auteur: '', image: null, legende: '', paroles: '', lieu: null, page: '', adresse: '', recette: null, produit: null, endroit: null, evenement: null, ...x })
const auj = new Date(2026, 11, 27, 10)

test('une vidéo de resto va dans les restos, avec son vrai nom', () => {
  for (const [legende, titre, adresse] of [
    ['Voici une adresse emblématique à Paris : Le Café des Lilas ! 📍 12 rue des Lilas, Paris 15 #resto', 'Le Café des Lilas', '12 rue des Lilas, Paris 15'],
    ['On a testé ce resto mythique 👉 Le Train d’Argent 📍 Gare de Lyon - Paris 12 #restaurantparis', 'Le Train d’Argent', 'Gare de Lyon - Paris 12'],
    ['Raclette à volonté ! 😋 Les amis de la raclette 📍209 boulevard Raspail, Paris 14 #resto #raclette', 'Les amis de la raclette', '209 boulevard Raspail, Paris 14'],
  ]) {
    const t = T({ legende }), l = lectureDe(t, 'courses'), e = envieDe(t)
    assert.equal(l.pour, 'rien'); assert.equal(l.vers, 'resto', legende)
    assert.equal(e.titre.replace(/’/g, "'"), titre.replace(/’/g, "'")); assert.equal(e.adresse, adresse)
  }
})

test('le nom du compte cité, celui du lieu TikTok : jamais « Ça » ni « Paris 4 »', () => {
  const a = envieDe(T({ legende: 'SI T’AIMES LA VIANDE, fonce ! @Braise & Beurre c’est validé 📍 24 rue des Forges, Asnières #resto #viande' }))
  assert.equal(a.titre, 'Braise & Beurre')
  const b = envieDe(T({ legende: 'Le meilleur resto coréen 🇰🇷 📍 Paris 4 (5 rue des Fleurs) #restaurantparis', lieu: { nom: 'Mitikosu', adresse: '5 rue des Fleurs, 75004 Paris' } }))
  assert.equal(b.titre, 'Mitikosu'); assert.match(b.adresse, /5 rue des Fleurs, Paris 4/)
})

test('un concert daté va dans l’agenda, une date passée non', () => {
  const evt = (debut) => T({ site: 'billets.fr', lien: 'https://billets.fr/concert/1', titre: 'Les Lucioles en concert', evenement: { nom: 'Les Lucioles', debut, fin: '', lieu: 'Zénith, Paris', genre: 'MusicEvent' } })
  assert.equal(lectureDe(evt('2099-03-13T20:00:00'), 'courses').vers, 'evenement')
  assert.notEqual(lectureDe(evt('2020-03-13T20:00:00'), 'courses').vers, 'evenement')
})

test('un musée va dans les sorties, une recette sans quantités dans les recettes', () => {
  assert.equal(lectureDe(T({ legende: 'Un musée magnifique à visiter en famille 📍 Musée des Automates, 3 rue du Lac, Lyon #musee #sortieenfamille' }), 'courses').vers, 'lieu')
  assert.equal(lectureDe(T({ legende: 'La recette express du soir, trop bon ! #recette #recettefacile' }), 'courses').vers, 'recette')
})

test('Google Maps : un resto ou une sortie, plus jamais « rien »', () => {
  const carte = (genre) => ({ carte: { genre, titre: 'Chez Rosa', adresse: 'Lyon', prix: '', image: null, lien: 'https://maps.app.goo.gl/x', site: 'maps.app.goo.gl' } })
  assert.equal(lectureDe(carte('resto'), 'courses').vers, 'resto')
  assert.equal(lectureDe(carte('lieu'), 'courses').vers, 'lieu')
})

test('un clip, une danse : on ne devine pas, la feuille demande', () => {
  for (const x of [
    { site: 'youtube.com', titre: 'Lina Sol - Toujours (Clip officiel)', legende: 'Le nouvel album est sorti !\n\nAvec les titres « Maison de Lego », « Café du port »\nAbonne-toi : https://a.b/c\nSuis Lina : https://instagram.com/lina\nRestaurant, bar, menu' },
    { legende: 'Épisode 2 #fyp #pourtoi #danse' },
  ]) {
    const l = lectureDe(T(x), 'courses')
    assert.equal(l.pour, 'rien', x.titre); assert.equal(l.vers, undefined, x.titre ?? x.legende)
    assert.ok(l.titre && !l.titre.includes('#'), l.titre)
  }
})

test('un article de cuisine qui se dit « produit » pour ses étoiles n’est pas un cadeau ; une vraie fiche, si', () => {
  const a = T({ site: 'blog.fr', lien: 'https://blog.fr/blog/recette-tarte', titre: 'Comment préparer une tarte ?', legende: 'Toutes les façons de cuisiner une tarte.', produit: { nom: 'Comment préparer une tarte ?', prix: '' } })
  assert.equal(lectureDe(a, 'courses').vers, 'recette')
  const b = T({ site: 'boutique.fr', lien: 'https://boutique.fr/p/12', titre: 'Veilleuse lapin', produit: { nom: 'Veilleuse lapin', prix: '' } })
  assert.equal(lectureDe(b, 'courses').pour, 'wishlist')
})

test('aucun cul-de-sac : chaque réponse de la lecture mène quelque part', () => {
  const f = readFileSync(new URL('../src/components/importerLien.tsx', import.meta.url), 'utf8')
  assert.match(f, /if \(l\.vers\) return onVers/); assert.match(f, /setEtape\(\{ k: 'quoi', s: 'rien', l \}\)/)
  for (const v of ['recette', 'resto', 'lieu', 'cadeau', 'evenement']) assert.match(f, new RegExp(`vers: '${v}'`))
  const r = readFileSync(new URL('../src/components/rangerLien.tsx', import.meta.url), 'utf8')
  assert.match(r, /<SuiteDuLien vers=\{va\.vers\} lien=\{va\.lien\} choisi=\{va\.choisi\}/)
  assert.match(readFileSync(new URL('../src/components/suiteDuLien.tsx', import.meta.url), 'utf8'), /genreSur=\{choisi\}/)
})

test('un lien court de TikTok meurt un jour : on garde l’adresse de la vidéo, sans ce qui suit la personne qui partage', async () => {
  const { lienDurable } = await loadTs('src/lib/lienImport.ts'), { cleLienEnvie } = await loadTs('src/lib/envies.ts')
  const long = 'https://www.tiktok.com/@/video/7492066609645899038'
  assert.equal(lienDurable('https://vm.tiktok.com/ZMabc1234/', `${long}?_r=1&_d=secret&sec_user_id=moi`), long)
  assert.equal(lienDurable('https://vm.tiktok.com/ZMabc1234/', 'https://m.tiktok.com/v/7492066609645899038.html?_d=x'), long)
  assert.equal(lienDurable('https://www.instagram.com/reel/DAbc_12345/?igsh=MWx5'), 'https://www.instagram.com/reel/DAbc_12345/')
  // le lien court dont on ne connaît pas la suite, une boutique, un profil : tels quels
  for (const l of ['https://vm.tiktok.com/ZMabc1234/', 'https://www.boutique.fr/p/12?couleur=bleu', 'https://www.instagram.com/chezrosa/']) assert.equal(lienDurable(l), l)
  assert.equal(lienDurable('https://vm.tiktok.com/ZMabc1234/', 'https://www.tiktok.com/?_r=1'), 'https://vm.tiktok.com/ZMabc1234/')
  // la même vidéo, partagée deux fois : reconnue
  assert.equal(cleLienEnvie(`${long}?_r=1`), cleLienEnvie('https://www.tiktok.com/@lou/video/7492066609645899038'))
  assert.notEqual(cleLienEnvie(long), cleLienEnvie('https://www.tiktok.com/@lou/video/7492066609645899039'))
})

test('un diaporama photo TikTok se range d’après son titre', () => {
  const D = (titre, legende = '#fyp') => { const t = T({ lien: 'https://www.tiktok.com/@a/photo/7100000000000000001', titre, legende, auteur: 'Lou' }); return { a: lectureDe(t, 'courses'), e: envieDe(t) } }
  const r = D('5 restos à tester à Paris 🍝', '#paris #foodtok')
  assert.equal(r.a.vers, 'resto'); assert.equal(r.e.titre, '5 restos à tester à Paris'); assert.equal(r.e.adresse, 'Paris')
  assert.equal(D('10 sorties gratuites avec les enfants').a.vers, 'lieu')
  assert.equal(D('5 idées cadeaux pour maman').a.pour, 'wishlist')
  // une adresse sans nom dans la légende : le titre est le nom
  assert.equal(D('Le Café des Lilas', '📍 12 rue des Lilas, 75015 Paris #resto').e.titre, 'Le Café des Lilas')
  // des endroits nommés dans la légende : eux d'abord
  assert.equal(D('Où bruncher à Lyon ?', 'Chez Rosa 📍 3 rue du Lac, Lyon\nLe Petit Moulin 📍 8 rue Mercière, Lyon').e.titre, 'Chez Rosa')
  // rien à ranger : on demande, avec son titre
  for (const x of ['Mon menu de la semaine', 'Glow up de ma chambre', 'Pain']) { const { a } = D(x); assert.equal(a.pour, 'rien'); assert.equal(a.vers, undefined, x); assert.equal(a.titre, x) }
})

test('un produit dit dans la vidéo et confirmé par un hashtag compact se range comme cadeau', () => {
  for (const [legende, paroles, titre] of [
    ['#poudrehudabeauty', 'Le nouveau packaging Huda Beauty ne laisse pas bien sortir la poudre. Je montre comment enlever le capuchon.', 'Poudre Huda Beauty'],
    ['#mascaramaybelline #pourtoi', 'Voici Maybelline. Ce mascara tient toute la journée.', 'Mascara Maybelline'],
    ['#larocheposaycreme', 'Je vous présente La Roche-Posay. Cette crème me convient bien.', 'Crème La Roche-Posay'],
  ]) {
    const t = T({ titre: '', auteur: 'Lucie', legende, paroles })
    const l = lectureDe(t, 'courses')
    assert.equal(l.pour, 'wishlist', legende)
    assert.equal(l.titre, titre)
    assert.deepEqual(l.cadeaux, [{ nom: titre, prix: '' }])
    assert.equal(envieDe(t).titre, titre)
    assert.equal(lectureDe(t, 'wishlist').titre, titre)
  }
  // Aucun nom entendu : pas d'invention, et le sujet de la vidéo reste à choisir.
  assert.equal(lectureDe(T({ legende: '#poudrevisage', paroles: 'Je mets de la poudre sur le visage.' }), 'courses').pour, 'rien')
  assert.notEqual(lectureDe(T({ legende: '#poudrecacao', paroles: 'Cacao. Je mélange les œufs avec la poudre.' }), 'courses').pour, 'wishlist')
  assert.notEqual(lectureDe(T({ titre: 'Recette du gâteau', legende: '#recette #poudreamande', paroles: 'Je mélange la poudre Amande et les œufs.' }), 'courses').pour, 'wishlist')
})

test('un lien social sans produit identifié ne remplit pas le nom du cadeau avec un pseudo', async () => {
  const { lienSocialEnvie, titreDepuisLienEnvie } = await loadTs('src/lib/envies.ts')
  for (const url of ['https://vm.tiktok.com/abc/', 'https://www.tiktok.com/@make_up/video/7596654941373091094', 'https://www.instagram.com/reel/a_b-c/']) {
    assert.equal(lienSocialEnvie(url), true)
    assert.equal(titreDepuisLienEnvie(url), '')
  }
  assert.equal(lienSocialEnvie('https://www.boutique.fr/p/article-tiktok'), false)
  assert.match(readFileSync(new URL('../src/components/Envies.tsx', import.meta.url), 'utf8'), /!nouveau \|\| lienSocialEnvie\(url\)/)
})

test('depuis un lien : le + wishlist utilise les listes du membre et conserve la collection choisie', () => {
  const f = readFileSync(new URL('../src/components/importerLien.tsx', import.meta.url), 'utf8')
  assert.match(f, /aria-label="Nouvelle liste"/)
  assert.match(f, /listesDe\(listes, state\.me\.id\)/)
  assert.match(f, /listesMasquees\(listes, state\.me\.id\)/)
  assert.match(f, /await api\.ecrireListeEnvie\(state\.family\.id, state\.me\.id, cle, \{ masquee: false \}\)/)
  assert.match(f, /setOccasion\(cle\)/)
  assert.match(f, /onWishlist\(occasion\)/)
  assert.match(f, /ref=\{rangeeListes\}[^>]*overflow-x-auto/)
  assert.match(f, /rangee\.scrollLeft = droite - rangee\.clientWidth/)
})
