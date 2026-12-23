import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { imagesDeLaPage, logosDuSite, siteInconnu } = await loadTs('supabase/functions/lire-lien/imagesPage.ts')

test('l’image d’un lien partagé : celle que la page met en avant, puis ses données, puis sa première grande photo (Elisa, 23 déc.)', () => {
  const m = new Map([['og:image', 'https://a.fr/og.jpg'], ['twitter:image', 'https://a.fr/og.jpg']])
  const html = '<link rel="image_src" href="/src.jpg"><img src="/logo.png" width="300" height="200"><img src="/pixel.gif" width="1" height="1"><img width="800" height="500" src="/four.jpg?a=1&amp;b=2">'
  assert.deepEqual(imagesDeLaPage(html, m, ['https://a.fr/une.jpg']), ['https://a.fr/og.jpg', '/src.jpg', 'https://a.fr/une.jpg', '/four.jpg?a=1&b=2'])
  assert.deepEqual(imagesDeLaPage('<img src="/a.svg" width="900" height="900">', new Map([['og:image', '/logo.svg']])), [], 'un dessin SVG ne se montre pas')
})
test('sans image : le logo du site, le plus grand, jamais une petite favicon floue', () => {
  const html = '<link rel="icon" sizes="32x32" href="/f32.png"><link rel="icon" type="image/png" sizes="192x192" href="/i192.png"><link rel="apple-touch-icon" sizes="120x120" href="/a120.png"><link href="/a180.png" rel="apple-touch-icon" sizes="180x180">'
  assert.deepEqual(logosDuSite(html), ['/a180.png', '/a120.png', '/i192.png', '/apple-touch-icon.png'])
  assert.deepEqual(logosDuSite('<title>x</title>'), ['/apple-touch-icon.png'])
})
test('une adresse qui n’existe pas n’est pas un site qui refuse', () => {
  assert.ok(siteInconnu('TypeError: error sending request for url (https://sjjsjsjzk.fr/): client error (Connect): dns error: failed to lookup address information'))
  assert.ok(!siteInconnu('AbortError: The signal has been aborted'))
  assert.ok(!siteInconnu('client error (Connect): tcp connect error: Connection refused'))
})
