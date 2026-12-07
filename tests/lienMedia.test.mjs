import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'
const { liensMedia, extraireLienMedia, apercuMedia, texteSansLien } = await loadTs('src/lib/lienMedia.ts')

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
