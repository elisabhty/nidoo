import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

const H = await loadTs('src/lib/teleHls.ts')

test('relier : chaque fichier nommé reçoit son adresse signée, le reste ne bouge pas', () => {
  const principale = '#EXTM3U\n\n#EXT-X-STREAM-INF:BANDWIDTH=3139224,CODECS="avc1.64001f,mp4a.40.2",RESOLUTION=1280x720\nplaylist-1.m3u8\n'
  const liste = '#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:6\n\n#EXTINF:6,\nsegment-1-1.ts\n#EXTINF:2,\n./segment-1-2.ts\n#EXT-X-MAP:URI="init-1.mp4"\n\n#EXT-X-ENDLIST\n'
  const adresses = new Map([
    ['playlist-1.m3u8', 'https://x/sign/a-playlist-1.m3u8?token=1'],
    ['segment-1-1.ts', 'https://x/sign/a-segment-1-1.ts?token=2'],
    ['segment-1-2.ts', 'https://x/sign/a-segment-1-2.ts?token=3'],
    ['init-1.mp4', 'https://x/sign/a-init-1.mp4?token=4'],
  ])
  assert.equal(H.relier(principale, adresses), principale.replace('\nplaylist-1.m3u8\n', '\nhttps://x/sign/a-playlist-1.m3u8?token=1\n'))
  const r = H.relier(liste, adresses)
  assert.match(r, /^#EXTINF:6,\nhttps:\/\/x\/sign\/a-segment-1-1\.ts\?token=2$/m)
  assert.match(r, /^https:\/\/x\/sign\/a-segment-1-2\.ts\?token=3$/m)
  assert.match(r, /#EXT-X-MAP:URI="https:\/\/x\/sign\/a-init-1\.mp4\?token=4"/)
  assert.match(r, /#EXT-X-TARGETDURATION:6\n/)
  assert.match(r, /#EXT-X-ENDLIST\n$/)
})

test('relier : un fichier inconnu reste tel quel', () => {
  assert.equal(H.relier('#EXTM3U\nautre.ts\n', new Map()), '#EXTM3U\nautre.ts\n')
})

test('un transfert échoué attend le dernier morceau avant le nettoyage', async () => {
  const fichiers = ['principal.m3u8', 'premier.ts', 'dernier.ts'].map(chemin => ({
    chemin, type: 'application/octet-stream', donnees: new Uint8Array([0])
  }))
  const ordre = []
  let finir
  const transfert = H.publierHls(fichiers, {
    async poser(chemin) {
      if (chemin === 'premier.ts') throw new Error('échec envoi')
      await new Promise((ok) => { finir = ok })
      ordre.push(chemin)
    },
    signer: () => assert.fail(),
  }).finally(() => ordre.push('nettoyage'))
  const resultat = assert.rejects(transfert, /échec envoi/)
  await new Promise((ok) => setImmediate(ok))
  finir()
  await resultat
  assert.deepEqual(ordre, ['dernier.ts', 'nettoyage'])
})
