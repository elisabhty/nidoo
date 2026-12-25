// « Continuer en attendant » (src/lib/visite.ts) : la maison de démonstration n'écrit rien sur le téléphone et n'y laisse rien ;
// et le personnage envoyé avec ma demande est celui qu'on retrouve devant la porte, puis dans la maison (Elisa, 25 déc.).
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
  const dossier = await mkdtemp(join(tmpdir(), 'nidoo-visite-'))
  await build({ entryPoints: [fichier], outfile: join(dossier, 'b.mjs'), bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
  try { return await import(pathToFileURL(join(dossier, 'b.mjs'))) } finally { await rm(dossier, { recursive: true, force: true }) }
}
const { createLocalBackend } = await charger('src/lib/localBackend.ts')
const PERSO = 'perso:s3.h4.c1.e1.g0.b0.m0.f0.o0.l0.t3.a0.p0.v0.k9'

test('la maison de démonstration : ma tête, une famille, un animal, et rien d’écrit sur le téléphone', async () => {
  stock.clear()
  const api = createLocalBackend({ nom: 'Maison de démonstration', maison: 'chalet', moi: { displayName: 'Elisa', avatar: PERSO, color: 'miel' } })
  await api.start()
  const [c] = await api.circles()
  let s = await api.load(c.family.id)
  assert.equal(s.me.avatar, PERSO)
  assert.equal(s.family.house_type, 'chalet')
  assert.equal(s.pet.name, 'Flocon')
  assert.ok(s.members.length > 3)
  await api.addItem(c.family.id, s.me.id, 'tache', 'Essayer une tâche', null, null)
  s = await api.load(c.family.id)
  assert.ok(s.items.some((i) => i.title === 'Essayer une tâche'))
  assert.equal([...stock.keys()].some((k) => k.startsWith('nidoo.demo')), false)
})

test('le personnage de ma demande : relu tel quel en attendant', async () => {
  stock.clear()
  const api = createLocalBackend()
  await api.start()
  await api.joinFamily({ code: 'DEMO42', displayName: 'Elisa', avatar: PERSO, color: 'miel' })
  const [r] = await api.myRequests()
  assert.deepEqual(r.moi, { display_name: 'Elisa', avatar: PERSO, color: 'miel' })
  await api.cancelRequest(r.id)
})

test('en visite, rien ne part ; en sortant, ses petites notes s’effacent, et elles seules', async () => {
  const { visiter, enVisite, resteIci, oublier, DIRE_EN_VISITE } = await charger('src/lib/visite.ts')
  const bus = new EventTarget()
  const avant = globalThis.window.dispatchEvent
  const dits = []
  globalThis.window.dispatchEvent = (e) => bus.dispatchEvent(e)
  bus.addEventListener(DIRE_EN_VISITE, (e) => dits.push(e.detail))
  assert.equal(resteIci(), false)
  visiter(true)
  assert.equal(enVisite(), true)
  assert.equal(resteIci(), true)
  assert.deepEqual(dits, ['Maison de démonstration : rien n’est envoyé'])
  visiter(false)
  assert.equal(resteIci(), false)
  globalThis.window.dispatchEvent = avant
  stock.clear()
  stock.set('nidoo.jour.exemple-1', 'x')
  stock.set('nidoo.cuisine.maison-ex', 'x')
  stock.set('nidoo.jour.moi', 'x')
  oublier(['maison-ex', 'exemple-1'])
  assert.deepEqual([...stock.keys()], ['nidoo.jour.moi'])
})

test('mon personnage refait en attendant : gardé pour cette maison, sans ce qui s’achète avec les étoiles de la démonstration', async () => {
  const { garderPerso, persoGarde, oublierPerso, sansAchats } = await charger('src/lib/persoAttente.ts')
  const { lookOf, mettre, encodeLook, portes } = await charger('src/lib/look.ts')
  stock.clear()
  assert.equal(persoGarde(), null)
  const p = { fid: 'maison', display_name: 'Elisa', avatar: PERSO, color: 'miel' }
  garderPerso(p)
  assert.deepEqual(persoGarde(), p)
  oublierPerso()
  assert.equal(persoGarde(), null)
  stock.set('nidoo.perso-attente', '{"fid":"x"}')
  assert.equal(persoGarde(), null)
  // un bonnet porté avant reste ; une couronne achetée là-bas n'entre pas ; ses cheveux et ses yeux, si
  const avant = encodeLook(mettre({ ...lookOf(PERSO), k: 0 }, 'echarpe'))
  const apres = encodeLook({ ...mettre(lookOf(avant), 'couronne'), c: 4, e: 2 })
  const garde = lookOf(sansAchats(apres, avant))
  assert.deepEqual(portes(garde), ['echarpe'])
  assert.deepEqual([garde.c, garde.e], [4, 2])
  assert.equal(sansAchats(avant, avant), avant)
})

test('on m’ouvre pendant la visite : le magasin attend l’annonce, et jamais plus de trois secondes', async () => {
  const { visiter, surAcceptation, annoncerAcceptation, annonceEnCours, vientDeLaVisite } = await charger('src/lib/visite.ts')
  await annoncerAcceptation() // pas en visite : rien à attendre
  assert.equal(vientDeLaVisite(), false)
  visiter(true)
  let dite = 0
  const fin = surAcceptation(() => (dite++, new Promise((f) => setTimeout(f, 30))))
  const a = annoncerAcceptation()
  assert.ok(annonceEnCours())
  await Promise.all([a, annoncerAcceptation()])
  assert.equal(dite, 1)
  assert.equal(annonceEnCours(), null)
  assert.equal(vientDeLaVisite(), true)
  fin()
  // un écran qui casse n'empêche pas d'entrer
  surAcceptation(() => Promise.reject(new Error('non')))
  await annoncerAcceptation()
  visiter(false)
})
