import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'
const { liensMedia, extraireLienMedia, apercuMedia, texteSansLien, masqueLienActuel } = await loadTs('src/lib/lienMedia.ts')

test('YouTube : les formes watch, shorts, partage, live et embed, avec ou sans protocole', () => {
  for (const url of [
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'youtu.be/dQw4w9WgXcQ?t=20',
    'youtube.com/shorts/dQw4w9WgXcQ',
    'HTTPS://youtube.com/live/dQw4w9WgXcQ',
    'www.youtube.com/embed/dQw4w9WgXcQ',
  ]) {
    const l = extraireLienMedia('Vidéo : ' + url)
    assert.equal(l.plateforme, 'youtube')
    assert.equal(l.youtubeId, 'dQw4w9WgXcQ')
  }
})

test('TikTok, Facebook et Instagram : identifiants et repli des liens courts', () => {
  assert.equal(extraireLienMedia('tiktok.com/@nidoo/video/7123456789012345678').tiktokVideoId, '7123456789012345678')
  assert.equal(extraireLienMedia('vm.tiktok.com/ZAB123/').tiktokVideoId, undefined)
  assert.equal(extraireLienMedia('vt.tiktok.com/ZAB123/').plateforme, 'tiktok')
  for (const url of ['fb.watch/abc', 'facebook.com/share/r/abc/', 'm.facebook.com/share/v/abc/']) {
    assert.equal(extraireLienMedia(url).sousTitre, 'Vidéo ou Reel Facebook')
  }
  assert.equal(extraireLienMedia('https://instagram.com/reel/abc/').sousTitre, 'Reel ou vidéo Instagram')
})

test('liens invalides ou trompeurs : jamais de lecteur pour un domaine imitant une plateforme', () => {
  for (const url of ['https://notyoutube.com/watch?v=dQw4w9WgXcQ','https://youtube.com.evil.org/watch?v=dQw4w9WgXcQ']) {
    assert.equal(extraireLienMedia(url).plateforme, 'web')
  }
  assert.equal(extraireLienMedia('https://youtube.com/watch?v=bad').youtubeId, undefined)
  assert.equal(extraireLienMedia('contact@youtube.com'), null)
  assert.equal(extraireLienMedia('youtube.com.evil.xyz'), null)
  assert.equal(extraireLienMedia('https://youtube.com@evil.com/watch?v=dQw4w9WgXcQ'), null)
  assert.equal(extraireLienMedia('javascript:alert(1)'), null)
})

test('lien et ponctuation : seul le lien représenté par la carte est retiré du texte affiché', () => {
  const t = 'Regarde www.youtube.com/shorts/dQw4w9WgXcQ, et aussi https://example.org !\nEncore une ligne.'
  const ls = liensMedia(t)
  assert.equal(ls.length, 2)
  assert.equal(ls[0].brut, 'www.youtube.com/shorts/dQw4w9WgXcQ')
  assert.equal(texteSansLien(t, ls[0]), 'Regarde, et aussi https://example.org !\nEncore une ligne.')
  assert.equal(texteSansLien(t, null), t)
  assert.equal(extraireLienMedia('(https://example.org/wiki/A_(B))').brut, 'https://example.org/wiki/A_(B)')
})

test('le masquage est lié à la première URL, pas aux futurs liens', () => {
  const premier = 'https://youtu.be/dQw4w9WgXcQ'
  const second = 'https://fb.watch/abc'
  const masque = extraireLienMedia(premier).url
  assert.equal(apercuMedia(premier, masque), null)
  assert.equal(apercuMedia(second, masque).plateforme, 'facebook')
  assert.equal(apercuMedia(premier, null).plateforme, 'youtube')
})

test('X et Spotify : domaines entiers, URL nues et types de contenus', () => {
  for (const url of ['x.com/nidoo/status/123456', 'https://mobile.twitter.com/nidoo/status/123456', 't.co/abc']) {
    assert.equal(extraireLienMedia(url).plateforme, 'x')
  }
  for (const [url, titre] of [
    ['open.spotify.com/track/abc', 'Titre à écouter'],
    ['https://open.spotify.com/intl-fr/playlist/abc', 'Playlist à écouter'],
    ['spotify.link/abc', 'Écouter sur Spotify'],
    ['spoti.fi/abc', 'Écouter sur Spotify'],
    ['open.spotify.com/episode/abc', 'Épisode à écouter'],
  ]) {
    const lien = extraireLienMedia(url)
    assert.equal(lien.plateforme, 'spotify')
    assert.equal(lien.sousTitre, titre)
  }
})

test('une marque mentionnée dans le chemin ou un domaine imitateur ne reçoit pas le badge officiel', () => {
  for (const url of ['https://example.org/tiktok.com/x.com/spotify',
    'https://notx.com/articles', 'https://spotify.com.example.org/track/abc',
    'https://notspotify.com', 'https://example.org/?source=twitter.com']) {
    assert.equal(extraireLienMedia(url).plateforme, 'web')
  }
  assert.equal(extraireLienMedia('https://open.spotify.com@evil.org'), null)
})

test('le retrait persiste tant que la première URL est la même puis se réinitialise', () => {
  const a = extraireLienMedia('vm.tiktok.com/abc/')
  assert.equal(masqueLienActuel(extraireLienMedia('Voilà ' + a.brut), a.url), a.url)
  assert.equal(masqueLienActuel(extraireLienMedia('Un autre : x.com/abc'), a.url), null)
  assert.equal(masqueLienActuel(null, a.url), null)
  assert.equal(masqueLienActuel(a, null), null)
  assert.equal(apercuMedia(a.brut, a.url), null)
  assert.equal(apercuMedia(a.brut, masqueLienActuel(null, a.url)).plateforme, 'tiktok')
})

test('la première URL valide est choisie même après une URL rejetée', () => {
  const lien = extraireLienMedia('https://youtube.com@evil.org puis vm.tiktok.com/ABC/')
  assert.equal(lien.plateforme, 'tiktok')
  assert.equal(lien.url, 'https://vm.tiktok.com/ABC/')
})

test('aperçu social : type, créateur, note et métadonnées liées à la bonne URL', async () => {
  const {amorceLien,apercuPersonnalise}=await loadTs('src/lib/lienMedia.ts')
  const l=extraireLienMedia('https://www.instagram.com/stories/nidoo/123')
  assert.equal(l.typeContenu,'Story')
  assert.equal(l.auteur,'@nidoo')
  assert.equal(extraireLienMedia('https://tiktok.com/@nidoo/video/123').auteur,'@nidoo')
  assert.equal(extraireLienMedia('https://instagram.com/nidoo/').typeContenu,'Profil')
  const t=amorceLien('Super idée\n'+l.brut,l,'À tester')
  assert.equal(texteSansLien(t,extraireLienMedia(t)),'À tester : Super idée')
  const t2=amorceLien(t,extraireLienMedia(t),'Idée')
  assert.equal(texteSansLien(t2,extraireLienMedia(t2)),'Idée : Super idée')
  assert.equal(apercuPersonnalise(l,{url:'https://example.com',titre:'Non'}),null)
  assert.equal(apercuPersonnalise(l,{url:l.url,titre:'Mon titre'}).titre,'Mon titre')
})

test('une page qui ne se lit pas prend les mots de son adresse, sinon le nom du site', async () => {
  const { titreAdresse } = await loadTs('src/lib/lienMedia.ts')
  assert.equal(titreAdresse('https://www.marmiton.org/recettes/recette_pate-a-crepes_12372.aspx'), 'Recette pate a crepes')
  assert.equal(titreAdresse('https://www.lemonde.fr/planete/article/2026/12/20/la-neige-arrive-en-plaine_6512345_3244.html'), 'La neige arrive en plaine')
  assert.equal(titreAdresse('https://sjjsjsjzk.fr/'), 'sjjsjsjzk.fr')
  assert.equal(titreAdresse('https://www.exemple.com/p/B08N5WRWNW'), 'exemple.com')
  assert.equal(titreAdresse('https://exemple.com/%E0%A4%A'), 'Lien partagé')
})
