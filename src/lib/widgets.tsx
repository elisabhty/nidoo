// Les widgets de l'écran d'accueil (iPhone). L'appli leur donne deux choses par le pont natif « Nidoo » :
//  • la clé widget de ce téléphone (demandée une fois au serveur) : avec elle, les widgets lisent la maison et agissent
//    sans ouvrir l'appli, et sans jamais toucher à la session du compte ;
//  • le buste de chaque proche, photographié ici (les widgets ne savent pas composer une figurine).
// (Quand l'appli passe derrière, le pont dit de lui-même aux widgets de se remettre à jour.)
// En retour, un widget touché dit à l'appli où s'ouvrir (« organiser », « recus »…).
import { joursDeFete } from './feteMaison'
import { naissanceProfil } from './naissance'
import type { PluginListenerHandle } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { NATIF_IOS, pont, pontSait } from './pont'
import { ouvrirCommeUnPush } from './push'
import { createRoot } from 'react-dom/client'
import { Character } from '../components/Character'
import { SUPABASE_KEY, SUPABASE_URL } from '../config'
import { photographier } from './bustes'
import { cleDePose, imagesDe, imagesDesAutres, posesAFaire, posesVoulues, scenesPressees, scenesVoulues, type PoseVoulue } from './posesVoulues'
import { AGE_SCALE, echelleCarrure, echelleTaille, lookOf, porteA } from './look'
import { persoOf } from './persos'
import type { PoseGeste } from './posesGestes'
import type { Backend, Circle, FamilyState, Member } from './types'
import { lecturesWidgets, fileWidgets, imagesManquantes, jourWidget, ouverturesWidgets, prochainJour } from './suiviWidgets'
import { auSud, maisonDuCiel } from './soleil'
import { fichesDesMaisons } from './maisonsWidgets'

/** Vrai dans l'appli iPhone (le pont existe) ; sur le web et en démo, rien de tout ceci ne tourne. */
export const WIDGETS = NATIF_IOS

const PREFIXE = 'nidoo.widgets.'
/** À changer si la photo des bustes change (taille, cadrage) : tous seront refaits. */
// b2 : et le personnage en pied, pour « Notre maison » ; b3 : les figurines en haute définition, vraiment habillées ; b4 : ceux
// d'une maison étaient effacés quand on passait dans une autre
const VERSION_BUSTE = 'b4'
const COTE = 240
/** Pareil pour les poses du widget « Câlins et bisous » (lib/posesGestes.tsx). */
// p2 : le sourire net, et de vrais bras autour de la pancarte (Elisa, 26 déc.)
const VERSION_POSE = 'p2'
/** Le câlin redessiné (deux bras chacun, Elisa, 26 déc.) : lui seul est refait sur les téléphones qui l'avaient déjà. */
const VERSION_CALIN = 'c2'
/** Les scènes qui passent chacune à leur tour (lib/scenesVivantes.ts). */
const VERSION_SCENE = 's1'
/** La famille qui fait coucou, devant la maison (« Notre maison »). */
const VERSION_COUCOU = 'h1'
/** Les figurines dont l'image vient d'être corrigée (29 déc. : des lunettes glissées sur le côté quand la carrure a été réglée, un bras coupé
 *  en biais) : elles seules se redessinent, pas toute la famille. */
const retouche = (avatar: string) => {
  const l = lookOf(avatar), p = persoOf(l)
  return `${echelleCarrure(l) !== 1 && (l.j || porteA(l, 'Y')) ? '|lunettes' : ''}${p.id === 'fi7' ? '|bras' : ''}`
}

const lire = (cle: string) => {
  try {
    return localStorage.getItem(PREFIXE + cle)
  } catch {
    return null
  }
}
const ecrire = (cle: string, valeur: string) => {
  try {
    localStorage.setItem(PREFIXE + cle, valeur)
  } catch {
    /* on redemandera au prochain lancement */
  }
}

const attendre = (ms: number) => new Promise<void>((ok) => window.setTimeout(ok, ms))

/**
 * Le buste d'un personnage, en PNG (data URL) sur fond transparent : le même cadrage que les pastilles rondes de l'appli.
 * Le personnage est dessiné hors de l'écran, puis photographié une fois complet.
 */
export async function buste(avatar: string, graine: string, cote = COTE): Promise<string | null> {
  const boite = document.createElement('div')
  boite.setAttribute('aria-hidden', 'true')
  boite.style.cssText = `position:fixed;left:-10000px;top:0;width:${cote}px;height:${cote}px;overflow:hidden;pointer-events:none`
  document.body.appendChild(boite)
  const racine = createRoot(boite)
  try {
    const pret = await new Promise<boolean>((ok) => {
      const t = window.setTimeout(() => ok(false), 6000)
      racine.render(
        <Character
          look={lookOf(avatar, graine)}
          bust
          recul={1.22}
          still
          className="block h-full w-full"
          onPret={() => {
            window.clearTimeout(t)
            ok(true)
          }}
        />,
      )
    })
    if (!pret) return null
    // les habits arrivent en fondu : on attend qu'ils soient bien là
    await attendre(320)
    const figurine = boite.firstElementChild
    return figurine instanceof HTMLElement ? await photographier(figurine, cote) : null
  } catch {
    return null
  } finally {
    racine.unmount()
    boite.remove()
  }
}

/** Sa taille devant la maison : un enfant est plus petit qu'un adulte. */
function tailleEnPied(avatar: string, graine: string): number {
  const look = lookOf(avatar, graine)
  return Math.min(1, (AGE_SCALE[look.a ?? 0] ?? 1) * echelleTaille(look))
}

/**
 * Le personnage en entier, debout, en PNG (180 × 264, les pieds en bas) : pour le widget « Notre maison », où la famille
 * se tient devant la maison comme dans l'appli. Un enfant est plus petit qu'un adulte (même cadre pour tous).
 */
export async function enPied(avatar: string, graine: string): Promise<string | null> {
  const W = 150, H = 220
  const look = lookOf(avatar, graine)
  const echelle = tailleEnPied(avatar, graine)
  const boite = document.createElement('div')
  boite.setAttribute('aria-hidden', 'true')
  boite.style.cssText = `position:fixed;left:-10000px;top:0;width:${W}px;height:${H}px;overflow:hidden;pointer-events:none;display:flex;align-items:flex-end;justify-content:center`
  document.body.appendChild(boite)
  const racine = createRoot(boite)
  try {
    const pret = await new Promise<boolean>((ok) => {
      const t = window.setTimeout(() => ok(false), 6000)
      racine.render(
        <div style={{ width: W * echelle }}>
          <Character
            look={look}
            still
            className="block h-auto w-full"
            onPret={() => {
              window.clearTimeout(t)
              ok(true)
            }}
          />
        </div>,
      )
    })
    if (!pret) return null
    await attendre(320)
    return await photographier(boite, 180)
  } catch {
    return null
  } finally {
    racine.unmount()
    boite.remove()
  }
}

const deposer = fileWidgets()
type Actif = () => boolean
let session: { api: Backend; famille: string; moi: string; branche: boolean; occupe: boolean; verifier: boolean; /** ce que l'iPhone sait de mes maisons */ maisons?: string } | null = null
// Indépendant de la fabrication des portraits, qui peut durer plusieurs secondes.
const relireWidgets = lecturesWidgets(async () => {
  const ici = session
  if (ici?.branche && pont) await deposer(() => session === ici, () => pont!.rafraichir())
})

/** Toutes mes maisons, telles que l'appli les connaît. */
let mesMaisons: readonly Circle[] = []

/** La clé widget de ce téléphone pour cette maison : demandée une fois, puis gardée. */
async function brancher(api: Backend, famille: string, moi: string, actif: Actif): Promise<boolean> {
  const p = pont
  if (!p || !actif()) return false
  const ou = `${famille}.${moi}`
  let cle = lire(`cle.${ou}`) ?? ''
  for (let essai = 0; essai < 2; essai++) {
    if (!cle) {
      cle = await api.widgetCle(famille)
      if (!cle || !actif()) return false
      ecrire(`cle.${ou}`, cle)
    }
    const r = await deposer(actif, () => p.configurer({ url: SUPABASE_URL.replace(/\/+$/, ''), apikey: SUPABASE_KEY, cle, famille, moi }))
    if (!actif()) return false
    if (!r?.refusee) return true
    // le serveur ne connaît plus cette clé (réinstallation, trop d'appareils) : une autre
    cle = ''
  }
  return false
}

/** Mes autres maisons (Elisa, 28 déc.) : un widget peut en montrer une précise. Chacune a sa clé, demandée une fois ; avec une seule
 *  maison, l'iPhone oublie les autres et rien ne change. */
async function donnerMaisons(api: Backend, famille: string, actif: Actif, verifier: boolean): Promise<void> {
  if (!pont || !pontSait('maisons') || !session || !mesMaisons.some((c) => c.family.id === famille)) return
  const fiches = fichesDesMaisons(mesMaisons), dit = JSON.stringify(fiches)
  if (session.maisons === dit && !verifier) return
  for (let essai = 0; essai < 2; essai++) {
    const maisons: Parameters<typeof pont.maisons>[0]['maisons'] = []
    let manque = false
    for (const f of fiches) {
      const ou = `cle.${f.id}.${f.moi}`
      // (celle qui est ouverte a la sienne : brancher)
      let cle = f.id === famille ? '' : lire(ou) ?? ''
      if (f.id !== famille && !cle) {
        cle = await api.widgetCle(f.id).catch(() => '')
        if (!actif()) return
        if (cle) ecrire(ou, cle)
        else manque = true
      }
      maisons.push(cle ? { ...f, cle } : f)
    }
    const r = await deposer(actif, () => pont!.maisons({ maisons }))
    if (!actif()) return
    // (sans réseau : on redemandera sa clé la prochaine fois)
    session.maisons = manque ? undefined : dit
    if (!r?.refusees?.length) return
    // le serveur ne connaît plus ces clés-là : d'autres
    for (const f of fiches) if (r.refusees.includes(f.id)) ecrire(`cle.${f.id}.${f.moi}`, '')
  }
}

/** L'heure des widgets : celle de ce téléphone (en voyage, ou une famille à Tokyo : elle change avec lui). Dite une fois par
 *  fuseau et par clé. */
async function donnerFuseau(api: Backend, famille: string, moi: string, actif: Actif): Promise<void> {
  const ici = Intl.DateTimeFormat().resolvedOptions().timeZone
  if (!ici) return
  const dit = `${ici}|${lire(`cle.${famille}.${moi}`) ?? ''}`
  if (lire(`fuseau.${famille}`) === dit) return
  await api.widgetFuseau(famille, ici).then(() => actif() && ecrire(`fuseau.${famille}`, dit)).catch(() => undefined)
}

/** Le ciel des widgets suit le soleil de là où l'on est (Elisa, 27 déc.) : l'iPhone connaît son fuseau, on lui dit la maison. */
async function donnerMaison(state: FamilyState, actif: Actif): Promise<void> {
  if (!pont || !pontSait('ciel')) return
  const maison = maisonDuCiel(state.endroits)
  if (lire('ciel') === maison) return
  await deposer(actif, () => pont!.ciel({ maison })).then(() => actif() && ecrire('ciel', maison)).catch(() => undefined)
}

/** Les bustes des proches dont le personnage a changé depuis la dernière fois. */
async function photographierProches(famille: string, membres: Member[], moi: string, actif: Actif, fichiers: Set<string> | null): Promise<void> {
  if (!pont) return
  let faits: Record<string, string> = {}
  try {
    faits = JSON.parse(lire(`bustes.${famille}`) ?? '{}') as Record<string, string>
  } catch {
    /* on les refera tous */
  }
  const ids = membres.map((m) => m.id)
  const garder = aGarder(famille, membres, moi)
  const signature = (m: Member) => `${VERSION_BUSTE}|${m.avatar}|${m.user_id ?? m.id}${retouche(m.avatar)}`
  const aFaire = membres.filter((m) => faits[m.id] !== signature(m) || imagesManquantes(fichiers, m.id))
  const partis = Object.keys(faits).filter((id) => !ids.includes(id))
  if (!aFaire.length && !partis.length) return
  const suite: Record<string, string> = Object.fromEntries(Object.entries(faits).filter(([id]) => ids.includes(id)))
  for (const m of aFaire) {
    if (!actif()) return
    const png = await buste(m.avatar, m.user_id ?? m.id ?? '')
    if (!actif()) return
    if (!png) continue
    const pied = await enPied(m.avatar, m.user_id ?? m.id ?? '')
    await deposer(actif, () => pont!.personnages({ images: pied ? { [m.id]: png, [`pied-${m.id}`]: pied } : { [m.id]: png }, garder }))
    if (!actif()) return
    // Un portrait seul ne valide pas le personnage en pied.
    suite[m.id] = pied ? signature(m) : ''
    ecrire(`bustes.${famille}`, JSON.stringify(suite))
    // l'appli reste fluide pendant qu'on prépare les suivants
    await attendre(120)
  }
  if (partis.length) {
    await deposer(actif, () => pont!.personnages({ images: {}, garder }))
    if (!actif()) return
    ecrire(`bustes.${famille}`, JSON.stringify(suite))
  }
}

/** Ma main, pour caresser le compagnon dans son widget (Elisa, 27 déc.) : la couleur de mon personnage, comme sur sa page. */
async function donnerMaMain(famille: string, membres: Member[], moi: string, actif: Actif, fichiers: Set<string> | null): Promise<void> {
  const avatar = membres.find((m) => m.id === moi)?.avatar
  if (!pont || !avatar || (lire('ma-main') === avatar && (!fichiers || fichiers.has('ma-main')))) return
  const png = await (await import('./mainCaresse')).mainDe(avatar)
  if (!png.startsWith('data:')) return
  await deposer(actif, () => pont!.personnages({ images: { 'ma-main': png }, garder: aGarder(famille, membres, moi) }))
  if (actif()) ecrire('ma-main', avatar)
}

/** Ce que l'iPhone garde : le buste (pastilles) et le personnage en pied (« Notre maison ») de chacun, leurs poses, et ceux
 *  de mes autres maisons. */
function aGarder(famille: string, membres: Member[], moi: string): string[] {
  let listes: Record<string, string | null> = {}
  try {
    listes = Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith(PREFIXE)).map((k) => [k.slice(PREFIXE.length), localStorage.getItem(k)]))
  } catch {
    /* sans elles : celles de cette maison */
  }
  let gestes = posesVoulues(membres, moi)
  if (coqueAScenes()) {
    const scenes = scenesVoulues(membres, moi), faites = listes[`poses.${famille}`] ?? '{}'
    // (les poses d'avant restent le temps que toutes les scènes soient là : le widget n'est jamais sans personne)
    gestes = scenes.every((p) => faites.includes(`"${cleDePose(p)}"`)) ? scenes : [...scenes, ...gestes]
  }
  return ['ma-main', ...membres.flatMap((m) => imagesDe(m.id)), ...gestes.map(cleDePose), ...imagesDesAutres(listes, famille)]
}

/** L'appli installée montre les scènes, chacune à son tour ; sinon, une pose par geste (une coque d'avant). */
const coqueAScenes = () => pontSait('scenes')

/**
 * Les gestes, joués par la famille, pour « Câlins et bisous » et l'île dynamique (Elisa, 25 déc.) : Mamie et moi dans les
 * bras l'une de l'autre, Léa qui m'embrasse… Faits une fois, puis seulement quand un personnage change ; celui qui m'a
 * envoyé le dernier geste d'abord. Une appli d'avant ce widget n'en a pas besoin.
 */
async function dessinerGestes(s: FamilyState): Promise<void> {
  if (!pont || !pontSait('geste') || dernier !== s) return
  const actif = () => dernier === s
  const famille = s.family.id
  let faits: Record<string, string> = {}
  try {
    faits = JSON.parse(lire(`poses.${famille}`) ?? '{}') as Record<string, string>
  } catch {
    /* on les refera toutes */
  }
  const scenes = coqueAScenes()
  // ce que l'iPhone a vraiment : une image perdue (réinstallation, place libérée) se redessine
  const la = scenes ? await pont.scenes().then((r) => new Set(r.noms), () => null) : null
  if (la) faits = Object.fromEntries(Object.entries(faits).filter(([cle]) => la.has(cle)))
  const signature = (p: PoseVoulue) => [p.pose === 'scene' ? VERSION_SCENE : p.pose === 'calin' ? VERSION_CALIN : VERSION_POSE, p.de.avatar, p.de.user_id ?? p.de.id, p.a?.avatar ?? '', p.a ? p.a.user_id ?? p.a.id : ''].join('|') + retouche(p.de.avatar) + (p.a ? retouche(p.a.avatar) : '') + (p.scene?.k === 'coeur' && p.scene.n !== 1 ? '|main' : '')
  const recents = s.thoughts.filter((t) => t.to_member === s.me.id).sort((a, b) => b.created_at.localeCompare(a.created_at)).map((t) => t.from_member)
  const voulues = scenes ? scenesVoulues(s.members, s.me.id) : posesVoulues(s.members, s.me.id)
  // un proche parti : ses poses sont effacées avec son buste, on les refera s'il revient
  const noms = new Set(voulues.map(cleDePose))
  faits = Object.fromEntries(Object.entries(faits).filter(([cle]) => noms.has(cle)))
  const aFaire = posesAFaire(voulues, faits, signature, recents, scenes ? scenesPressees(s.thoughts, s.members, s.me.id) : [])
  if (!aFaire.length) return
  const { imageGeste } = await import('./posesGestes')
  const garder = aGarder(famille, s.members, s.me.id)
  const qui = (m: Member) => ({ avatar: m.avatar, graine: m.user_id ?? m.id })
  for (const p of aFaire) {
    // la maison a changé pendant ce temps (ou on l'a quittée) : la suite se fera avec le dernier état
    if (dernier !== s) return
    // l'appli reste fluide : une image à la fois, et seulement quand on la regarde
    while (document.hidden && actif()) await attendre(1500)
    if (!actif()) return
    const png = await (p.pose === 'scene' && p.scene ? (await import('./scenesVivantes')).imageScene(p.scene.k, p.scene.n, qui(p.de), qui(p.a ?? p.de)) : imageGeste(p.pose as PoseGeste, qui(p.de), p.a && qui(p.a))).catch(() => null)
    if (png) await deposer(actif, () => pont!.personnages({ images: { [cleDePose(p)]: png }, garder }))
    if (!actif()) return
    // une figurine qui n'a pas de pose (un personnage d'avant) : le widget montre leurs deux têtes, on ne réessaie pas
    faits[cleDePose(p)] = signature(p)
    ecrire(`poses.${famille}`, JSON.stringify(faits))
    await attendre(350)
  }
}

/** Chacun qui fait coucou, pour « Notre maison » (Elisa, 27 déc. : « la famille fait coucou au début, et après c'est bon »). Faits
 *  une fois, puis seulement quand un personnage change. */
async function dessinerCoucous(s: FamilyState): Promise<void> {
  if (!pont || !pontSait('coucou') || dernier !== s) return
  const actif = () => dernier === s
  const famille = s.family.id
  let faits: Record<string, { s: string; coude?: [number, number] }> = {}
  try {
    faits = JSON.parse(lire(`coucou.${famille}`) ?? '{}') as typeof faits
  } catch {
    /* on les refera tous */
  }
  const signature = (m: Member) => `${VERSION_COUCOU}|${m.avatar}|${m.user_id ?? m.id}${retouche(m.avatar)}`
  // ce que l'iPhone a vraiment : une image perdue (réinstallation, place libérée) se redessine
  const la = await pont.scenes().then((r) => new Set(r.noms), () => null)
  faits = Object.fromEntries(Object.entries(faits).filter(([id, f]) => s.members.some((m) => m.id === id) && (!f.coude || !imagesManquantes(la, id, true))))
  const garder = aGarder(famille, s.members, s.me.id)
  const aFaire = s.members.filter((x) => faits[x.id]?.s !== signature(x))
  // celui qui vient de changer de personnage reste debout en attendant : jamais l'ancien qui salue
  const perimes = aFaire.filter((m) => faits[m.id]?.coude)
  if (perimes.length) await deposer(actif, () => pont!.coucou({ coudes: Object.fromEntries(perimes.map((m) => [m.id, []])) }))
  for (const m of aFaire) {
    if (dernier !== s) return
    while (document.hidden && actif()) await attendre(1500)
    if (!actif()) return
    const graine = m.user_id ?? m.id
    const v = await import('./scenesVivantes').then((x) => x.imageCoucou({ avatar: m.avatar, graine }, tailleEnPied(m.avatar, graine))).catch(() => null)
    // (un personnage d'avant n'a pas de poses : il reste debout, comme maintenant)
    if (v) {
      await deposer(actif, () => pont!.personnages({ images: { [`coucou-${m.id}`]: v.corps, [`main-${m.id}`]: v.main }, garder }))
      await deposer(actif, () => pont!.coucou({ coudes: { [m.id]: v.coude } }))
    }
    if (!actif()) return
    faits[m.id] = { s: signature(m), coude: v?.coude }
    ecrire(`coucou.${famille}`, JSON.stringify(faits))
    await attendre(350)
  }
}

let dernier: FamilyState | null = null
let minuteur: number | undefined
let minuit: number | undefined

/**
 * À appeler chaque fois que la maison change : branche les widgets s'il le faut et refait les bustes qui ont changé.
 */
export function synchroniserWidgets(api: Backend, state: FamilyState, circles: readonly Circle[] = mesMaisons) {
  if (!pont || api.mode !== 'supabase') return
  mesMaisons = circles
  const famille = state.family.id, moi = state.me.id
  const changement = !session || session.famille !== famille || session.moi !== moi || session.api !== api
  if (changement) {
    window.clearTimeout(plusTard)
    window.clearTimeout(minuit)
    session = { api, famille, moi, branche: false, occupe: false, verifier: true }
  }
  dernier = state
  const ici = session!
  const actif = () => ici === session
  window.clearTimeout(minuteur)
  minuteur = window.setTimeout(async () => {
    if (!actif() || ici.occupe || !dernier) return
    const s = dernier
    ici.occupe = true
    try {
      const verifier = ici.verifier || !ici.branche
      ici.verifier = false
      if (verifier) {
        ici.branche = false
        if (!(await brancher(api, famille, moi, actif)) || !actif()) return
        ici.branche = true
      }
      await donnerMaisons(api, famille, actif, verifier)
      if (actif() && verifier) relireWidgets()
      if (!actif()) return
      await donnerFuseau(api, famille, moi, actif)
      if (!actif()) return
      const date = new Date()
      window.clearTimeout(minuit)
      minuit = window.setTimeout(() => {
        if (actif() && dernier && !document.hidden) synchroniserWidgets(api, dernier)
      }, prochainJour(date))
      const jour = jourWidget(date, Intl.DateTimeFormat().resolvedOptions().timeZone)
      const cleJour = `jour.${famille}.${moi}`
      if (jour !== lire(cleJour)) {
        // La maison configurée vient déjà de demander un dessin. Si la date a
        // changé depuis le dernier passage, relire aussi les données du jour.
        if (lire(cleJour)) relireWidgets()
        ecrire(cleJour, jour)
      }
      await donnerMaison(s, actif)
      if (!actif()) return
      if (pontSait('deco')) await import('./decoWidget').then((m) => m.donnerDeco(auSud(s.endroits), (f) => deposer(actif, f), { maison: famille, jours: joursDeFete(s.events, naissanceProfil()), toutes: mesMaisons.map((c) => c.family.id) })).catch(() => undefined)
      if (!actif()) return
      const fichiers = verifier && coqueAScenes() ? await pont!.scenes().then(r => new Set(r.noms), () => null) : null
      if (!actif()) return
      const memesProches = () => actif() && !!dernier && (dernier.members === s.members ||
        (dernier.members.length === s.members.length && s.members.every((m, i) => {
          const autre = dernier?.members[i]
          return autre?.id === m.id && autre.avatar === m.avatar && autre.user_id === m.user_id
        })))
      await photographierProches(famille, s.members, moi, memesProches, fichiers)
      if (!memesProches()) return
      await donnerMaMain(famille, s.members, moi, memesProches, fichiers)
      if (!actif()) return
      window.clearTimeout(plusTard)
      plusTard = window.setTimeout(() => void dessinerPlusTard(), 6000)
    } catch {
      /* pas de réseau, pont absent : on réessaiera au prochain changement */
    } finally {
      ici.occupe = false
      if (actif() && dernier && (dernier !== s || ici.verifier)) synchroniserWidgets(api, dernier)
    }
  }, changement ? 0 : 900)
}

/** iOS a pu refuser la clé ou retirer des images pendant que l'appli était
 * derrière. La configuration ne redessine rien si la clé est toujours valide. */
function verifierAuRetour() {
  if (!session || !dernier) return
  session.verifier = true
  synchroniserWidgets(session.api, dernier)
}

let plusTard: number | undefined
let dessins: Promise<void> | null = null
/** Un seul passage à la fois ; s'il s'est arrêté parce que la maison a changé, il reprend avec elle. */
async function dessinerPlusTard() {
  if (dessins || !dernier || !session?.branche) return
  const s = dernier
  dessins = dessinerCoucous(s).catch(() => undefined).then(() => dessinerGestes(s)).catch(() => undefined)
  await dessins
  dessins = null
  if (dernier && dernier !== s) void dessinerPlusTard()
}

/** Plus de maison (on l'a quittée, ou le compte est effacé) : les widgets n'ont plus rien à montrer. */
export function oublierWidgets() {
  if (!pont) return
  dernier = null
  session = null
  mesMaisons = []
  window.clearTimeout(minuit)
  window.clearTimeout(minuteur)
  window.clearTimeout(plusTard)
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIXE)) localStorage.removeItem(k)
  } catch {
    /* sans conséquence */
  }
  void deposer(() => true, () => pont!.oublier()).catch(() => undefined)
}

/** Où un widget veut ouvrir l'appli : au lancement, puis à chaque fois qu'on en touche un.
 *  Le chemin est aussi gardé quelques secondes (Elisa, 21 novembre : « quand on ouvre, ça nous emmène que rien ») :
 *  au lancement, une mise à jour à distance déjà téléchargée s'installe et recharge l'appli, et le chemin demandé
 *  par le widget se perdait avec la première page. La page rechargée le retrouve ici. */
const DEMANDE = 'nidoo.widget.chemin'
function garderDemande(chemin: string) {
  try {
    sessionStorage.setItem(DEMANDE, JSON.stringify({ chemin, t: Date.now() }))
  } catch {
    /* rien */
  }
}
function demandeRecente(): string | null {
  try {
    const d = JSON.parse(sessionStorage.getItem(DEMANDE) ?? 'null') as { chemin?: string; t?: number } | null
    if (d?.chemin && d.t && d.t <= Date.now() && Date.now() - d.t < 30000) return d.chemin
  } catch {
    /* rien */
  }
  return null
}
function oublierDemande() {
  try {
    sessionStorage.removeItem(DEMANDE)
  } catch {
    /* rien */
  }
}

export function ecouterWidgets(ouvrir: (chemin: string) => void): () => void {
  const p = pont
  // dans la démo (tests), le même chemin sans widget
  if (import.meta.env.MODE === 'demo') (window as Window & { __ouvrirWidget?: (chemin: string) => void }).__ouvrirWidget = ouvrir
  if (!p) return () => undefined
  let fini = false
  let ecoute: PluginListenerHandle | null = null
  let menage = 0
  const aller = (chemin: string) => {
    if (fini) return
    garderDemande(chemin)
    ouvrir(chemin)
    // l'appli n'a pas été rechargée entre-temps : la demande est servie, on l'oublie
    window.clearTimeout(menage)
    menage = window.setTimeout(oublierDemande, 12000)
  }
  // une demande d'avant le rechargement de l'appli (mise à jour installée au lancement)
  const { recevoir, relire } = ouverturesWidgets(aller, () => p.depart())
  void p
    .addListener('ouvrir', (e) => {
      if (fini || !e?.chemin) return
      recevoir(e.chemin)
      // Le pont garde le dernier toucher. Il peut déjà s'agir d'un autre widget.
      void relire(null, e.chemin)
    })
    .then((h) => {
      if (fini) void h.remove()
      else ecoute = h
    })
    .catch(() => undefined)
  // L'appli déjà ouverte, revenue au premier plan par un widget (Elisa, 20 déc. : « j'ai touché le widget carte, ensuite
  // agenda : ça change pas d'onglet ») : l'iPhone garde l'endroit demandé jusqu'à ce qu'on le lise. Si l'annonce ne nous
  // est pas parvenue, on le lit au retour (et un peu après : le lien arrive parfois juste après le retour).
  void relire(demandeRecente())
  let relecture = 0
  const auRetour = () => {
    if (document.visibilityState !== 'visible') return
    verifierAuRetour()
    void relire()
    window.clearTimeout(relecture)
    relecture = window.setTimeout(() => void relire(), 800)
  }
  window.addEventListener('nidoo:maison-confirmee', relireWidgets)
  window.addEventListener('online', verifierAuRetour)
  document.addEventListener('visibilitychange', auRetour)
  // Les rappels touchés : un événement ouvre sa fiche, les tâches du jour ouvrent « À faire » (avant, l'appli s'ouvrait
  // là où on l'avait laissée)
  let rappels: PluginListenerHandle | null = null
  void LocalNotifications.addListener('localNotificationActionPerformed', (a) => {
    if (fini) return
    const x = a.notification.extra as { ouvrir?: string; evt?: string; enfant?: string; maison?: string } | undefined
    // il vient d'une autre de mes maisons : elle s'ouvre d'abord (App.tsx)
    if (x?.maison && (x.ouvrir === 'afaire' || x.ouvrir === 'deux') && ouvrirCommeUnPush({ ecran: x.ouvrir, maison: x.maison, enfant: x.enfant })) return
    if (x?.ouvrir === 'agenda') recevoir(x.evt ? `agenda/${x.evt}` : 'agenda')
    else if (x?.ouvrir === 'afaire') recevoir('afaire')
    else if (x?.ouvrir === 'deux' && x.enfant) recevoir(`deux/${x.enfant}`)
  })
    .then((h) => {
      if (fini) void h.remove()
      else rappels = h
    })
    .catch(() => undefined)
  return () => {
    fini = true
    window.clearTimeout(menage)
    window.clearTimeout(relecture)
    window.removeEventListener('nidoo:maison-confirmee', relireWidgets)
    window.removeEventListener('online', verifierAuRetour)
    document.removeEventListener('visibilitychange', auRetour)
    void ecoute?.remove()
    void rappels?.remove()
  }
}

// En démo (jamais en ligne) : de quoi vérifier, depuis les outils de test, que la photo d'un buste est fidèle à l'écran.
if (import.meta.env.MODE === 'demo') {
  const w = window as unknown as { __buste?: typeof buste; __pied?: typeof enPied; __busteVisible?: (avatar: string, graine: string, cote?: number) => Promise<void> }
  w.__buste = buste
  w.__pied = enPied
  /** Le même buste, affiché pour de bon en haut à gauche de l'écran (#buste-temoin), pour le comparer à sa photo. */
  w.__busteVisible = (avatar, graine, cote = COTE) =>
    new Promise<void>((ok) => {
      document.getElementById('buste-temoin')?.remove()
      const boite = document.createElement('div')
      boite.id = 'buste-temoin'
      boite.style.cssText = `position:fixed;left:0;top:0;z-index:99999;width:${cote}px;height:${cote}px;overflow:hidden;background:#EFE8FD`
      document.body.appendChild(boite)
      createRoot(boite).render(<Character look={lookOf(avatar, graine)} bust recul={1.22} still className="block h-full w-full" onPret={() => window.setTimeout(ok, 400)} />)
    })
}
