// Le personnage envoyé avec ma demande est celui qu'on retrouve devant la porte, puis dans la maison (Elisa, 25 déc. :
// « conserver exactement le même avatar tout au long du parcours »).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const stock = new Map()
const memoire = { getItem: (k) => stock.get(k) ?? null, setItem: (k, v) => void stock.set(k, String(v)), removeItem: (k) => void stock.delete(k) }
globalThis.localStorage = new Proxy(memoire, { ownKeys: () => [...stock.keys()], getOwnPropertyDescriptor: (_, k) => (stock.has(k) ? { enumerable: true, configurable: true, value: stock.get(k) } : undefined) })
globalThis.window ??= globalThis
globalThis.CustomEvent ??= class extends Event { constructor(n, o) { super(n); this.detail = o?.detail } }

const charger = async (fichier) => {
  const dossier = await mkdtemp(join(tmpdir(), 'nidoo-attente-'))
  await build({ entryPoints: [fichier], outfile: join(dossier, 'b.mjs'), bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
  try { return await import(pathToFileURL(join(dossier, 'b.mjs'))) } finally { await rm(dossier, { recursive: true, force: true }) }
}
const { createLocalBackend } = await charger('src/lib/localBackend.ts')
const PERSO = 'perso:s3.h4.c1.e1.g0.b0.m0.f0.o0.l0.t3.a0.p0.v0.k9'

test('le personnage de ma demande : relu tel quel en attendant', async () => {
  stock.clear()
  const api = createLocalBackend()
  await api.start()
  await api.joinFamily({ code: 'DEMO42', displayName: 'Elisa', avatar: PERSO, color: 'miel' })
  const [r] = await api.myRequests()
  assert.deepEqual(r.moi, { display_name: 'Elisa', avatar: PERSO, color: 'miel' })
  await api.cancelRequest(r.id)
})
