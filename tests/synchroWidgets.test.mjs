import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { transform } from 'esbuild'
import { loadTs } from './loadTs.mjs'
const { lecturesWidgets } = await loadTs('src/lib/suiviWidgets.ts')

test('une rafale, puis un changement pendant une lecture en échec, déclenchent deux lectures successives', async () => {
  let n = 0, actif = false
  const fini = Promise.withResolvers()
  const demander = lecturesWidgets(async () => {
    if (actif) fini.reject(new Error('lectures concurrentes'))
    actif = true
    if (++n === 1) {
      demander()
      demander()
      await new Promise(resolve => setTimeout(resolve, 5))
      actif = false
      throw new Error('hors ligne')
    }
    fini.resolve(n)
  }, 0)
  demander()
  demander()
  assert.equal(await fini.promise, 2)
})

// Exécuter le gestionnaire réel avec un client de base et un transport APNs en mémoire.
async function simuler(message, direct = false) {
  const source = readFileSync('supabase/functions/notifier/index.ts', 'utf8')
    .replace(/^import .*$/gm, '').replace('const auth = await jetonApple()', 'const auth = "test"')
  const { code } = await transform(source, { loader: 'ts', target: 'es2022' })
  const appels = []
  let traiter
  const deno = { env: { get: () => undefined }, serve: f => { traiter = f } }
  const id = '10000000-0000-0000-0000-000000000001'
  const client = {
    rpc: async (nom, args) => {
      assert.equal(nom, 'notification_geste_widget')
      assert.deepEqual(args, { p_id: id })
      return { data: [{ ...message, appareils: [{ jeton: 'dest', direct: direct ? 'ile' : null }] }] }
    },
    from: () => ({ select: () => ({ in: async () => ({ data: [] }) }) }),
  }
  const transport = async (url, opts) => {
    appels.push({ cible: url.split('/').pop(), mode: opts.headers['apns-push-type'], corps: JSON.parse(opts.body) })
    return { ok: true }
  }
  new Function('Deno', 'createClient', 'fetch', 'dire', code)(deno, () => client, transport, t => t)
  const r = await traiter({ method: 'POST', json: async () => ({ sorte: 'geste', id }) })
  assert.equal((await r.json()).envoye, 1)
  return appels
}

test('le premier geste ouvre la bonne attention et réveille les widgets', async () => {
  const [a] = await simuler({ titre: 'Bisou', corps: 'Reçu', ouvrir: { ecran: 'recus', geste: 'b' }, rafraichir: true })
  assert.equal(a.cible, 'dest')
  assert.equal(a.mode, 'alert')
  assert.equal(a.corps.nidoo.geste, 'b')
  assert.equal(a.corps.aps['content-available'], 1)
})

test('un geste rapproché actualise le widget sans deuxième alerte ni contenu privé', async () => {
  assert.deepEqual(await simuler({ widgets_seuls: true }), [
    { cible: 'dest', mode: 'background', corps: { aps: { 'content-available': 1 } } },
  ])
})

test('une activité en direct réussie actualise aussi les widgets', async () => {
  const appels = await simuler({ direct: { type: 'GesteDirect', attributs: {}, etat: { k: 'calin' } } }, true)
  assert.deepEqual(appels.map(a => [a.cible, a.mode]), [['ile', 'liveactivity'], ['dest', 'background']])
})

test('le canal familial rattrape une coupure et arrête son secours après reconnexion ou départ', async () => {
  const source = readFileSync('src/lib/supabaseBackend.ts', 'utf8')
  const abonnement = source.slice(source.indexOf('    subscribe(fid, onChange) {'), source.indexOf('    // ───── Jeux en famille'))
  const { code } = await transform('return ({' + abonnement + '}).subscribe', { loader: 'ts' })
  const tables = [], timers = new Set()
  let statut, lectures = 0
  const canal = { on: (_, o) => tables.push(o.table), subscribe: f => { statut = f } }
  const abonner = new Function('sb','abonnes','ecouterEndroits','canauxEndroits','canauxCoeurs','setInterval','clearInterval','document','navigator',code)(
    { channel: () => canal, removeChannel() {} }, new Map(), () => {}, new Map(), new Map(),
    f => { timers.add(f); return f }, f => timers.delete(f), { hidden: false }, { onLine: true })
  const fermer = abonner('m', () => lectures++)
  assert.ok(tables.includes('thoughts') && tables.includes('drawings') && !tables.includes('garden_plots'))
  statut('SUBSCRIBED')
  statut('CHANNEL_ERROR')
  statut('TIMED_OUT')
  assert.equal(timers.size, 1)
  for (const f of timers) f()
  statut('SUBSCRIBED')
  assert.equal(timers.size, 0)
  assert.equal(lectures, 3)
  statut('CLOSED')
  fermer()
  statut('CLOSED')
  assert.equal(timers.size, 0)
})
