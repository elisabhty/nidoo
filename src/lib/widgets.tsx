// Les widgets de l'écran d'accueil (iPhone). L'appli leur donne deux choses par le pont natif « Nidoo » :
//  • la clé widget de ce téléphone (demandée une fois au serveur) : avec elle, les widgets lisent la maison et agissent
//    sans ouvrir l'appli, et sans jamais toucher à la session du compte ;
//  • le buste de chaque proche, photographié ici (les widgets ne savent pas composer une figurine).
// (Quand l'appli passe derrière, le pont dit de lui-même aux widgets de se remettre à jour.)
// En retour, un widget touché dit à l'appli où s'ouvrir (« organiser », « recus »…).
import type { PluginListenerHandle } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { NATIF_IOS, pont } from './pont'
import { createRoot } from 'react-dom/client'
import { Character } from '../components/Character'
import { SUPABASE_KEY, SUPABASE_URL } from '../config'
import { photographier } from './bustes'
import { AGE_SCALE, echelleTaille, lookOf } from './look'
import type { Backend, FamilyState, Member } from './types'

/** Vrai dans l'appli iPhone (le pont existe) ; sur le web et en démo, rien de tout ceci ne tourne. */
export const WIDGETS = NATIF_IOS

const PREFIXE = 'nidoo.widgets.'
/** À changer si la photo des bustes change (taille, cadrage) : tous seront refaits. */
const VERSION_BUSTE = 'b3' // b2 : et le personnage en pied, pour « Notre maison » ; b3 : les figurines en haute définition, vraiment habillées
const COTE = 240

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

/**
 * Le personnage en entier, debout, en PNG (180 × 264, les pieds en bas) : pour le widget « Notre maison », où la famille
 * se tient devant la maison comme dans l'appli. Un enfant est plus petit qu'un adulte (même cadre pour tous).
 */
export async function enPied(avatar: string, graine: string): Promise<string | null> {
  const W = 150, H = 220
  const look = lookOf(avatar, graine)
  const echelle = Math.min(1, (AGE_SCALE[look.a ?? 0] ?? 1) * echelleTaille(look))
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

let branche = ''
let enCours: Promise<void> | null = null

/** La clé widget de ce téléphone pour cette maison : demandée une fois, puis gardée. */
async function brancher(api: Backend, famille: string, moi: string): Promise<boolean> {
  if (!pont) return false
  const ou = `${famille}.${moi}`
  if (branche === ou) return true
  let cle = lire(`cle.${ou}`) ?? ''
  for (let essai = 0; essai < 2; essai++) {
    if (!cle) {
      cle = await api.widgetCle(famille)
      if (!cle) return false
      ecrire(`cle.${ou}`, cle)
    }
    const r = await pont.configurer({ url: SUPABASE_URL.replace(/\/+$/, ''), apikey: SUPABASE_KEY, cle, famille, moi })
    if (!r?.refusee) {
      branche = ou
      return true
    }
    // le serveur ne connaît plus cette clé (réinstallation, trop d'appareils) : une autre
    cle = ''
  }
  return false
}

/** L'heure des widgets : celle de ce téléphone (en voyage, ou une famille à Tokyo : elle change avec lui). Dite une fois par
 *  fuseau et par clé. */
async function donnerFuseau(api: Backend, famille: string, moi: string): Promise<void> {
  const ici = Intl.DateTimeFormat().resolvedOptions().timeZone
  if (!ici) return
  const dit = `${ici}|${lire(`cle.${famille}.${moi}`) ?? ''}`
  if (lire(`fuseau.${famille}`) === dit) return
  await api.widgetFuseau(famille, ici).then(() => ecrire(`fuseau.${famille}`, dit)).catch(() => undefined)
}

/** Les bustes des proches dont le personnage a changé depuis la dernière fois. */
async function photographierProches(famille: string, membres: Member[]): Promise<void> {
  if (!pont) return
  let faits: Record<string, string> = {}
  try {
    faits = JSON.parse(lire(`bustes.${famille}`) ?? '{}') as Record<string, string>
  } catch {
    /* on les refera tous */
  }
  const ids = membres.map((m) => m.id)
  // le buste (pastilles) et le personnage en pied (« Notre maison ») de chacun
  const garder = [...ids, ...ids.map((id) => `pied-${id}`)]
  const signature = (m: Member) => `${VERSION_BUSTE}|${m.avatar}|${m.user_id ?? m.id}`
  const aFaire = membres.filter((m) => faits[m.id] !== signature(m))
  const partis = Object.keys(faits).filter((id) => !ids.includes(id))
  if (!aFaire.length && !partis.length) return
  const suite: Record<string, string> = Object.fromEntries(Object.entries(faits).filter(([id]) => ids.includes(id)))
  for (const m of aFaire) {
    const png = await buste(m.avatar, m.user_id ?? m.id ?? '')
    if (!png) continue
    const pied = await enPied(m.avatar, m.user_id ?? m.id ?? '')
    await pont.personnages({ images: pied ? { [m.id]: png, [`pied-${m.id}`]: pied } : { [m.id]: png }, garder })
    suite[m.id] = signature(m)
    ecrire(`bustes.${famille}`, JSON.stringify(suite))
    // l'appli reste fluide pendant qu'on prépare les suivants
    await attendre(120)
  }
  if (partis.length) {
    await pont.personnages({ images: {}, garder })
    ecrire(`bustes.${famille}`, JSON.stringify(suite))
  }
}

let dernier: FamilyState | null = null
let minuteur: number | undefined

/**
 * À appeler chaque fois que la maison change : branche les widgets s'il le faut et refait les bustes qui ont changé.
 */
export function synchroniserWidgets(api: Backend, state: FamilyState) {
  if (!pont || api.mode !== 'supabase') return
  dernier = state
  window.clearTimeout(minuteur)
  minuteur = window.setTimeout(() => {
    if (enCours) return
    const s = dernier
    if (!s) return
    enCours = (async () => {
      try {
        if (!(await brancher(api, s.family.id, s.me.id))) return
        await donnerFuseau(api, s.family.id, s.me.id)
        await photographierProches(s.family.id, s.members)
      } catch {
        /* pas de réseau, pont absent : on réessaiera au prochain changement */
      } finally {
        enCours = null
        // la maison a encore changé pendant ce temps : on recommence avec le dernier état
        if (dernier && dernier !== s) synchroniserWidgets(api, dernier)
      }
    })()
  }, 900)
}

/** Plus de maison (on l'a quittée, ou le compte est effacé) : les widgets n'ont plus rien à montrer. */
export function oublierWidgets() {
  if (!pont) return
  dernier = null
  branche = ''
  window.clearTimeout(minuteur)
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIXE)) localStorage.removeItem(k)
  } catch {
    /* sans conséquence */
  }
  void pont.oublier().catch(() => undefined)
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
    if (d?.chemin && d.t && Date.now() - d.t < 30000) return d.chemin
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
  const avant = demandeRecente()
  if (avant) aller(avant)
  void p
    .depart()
    .then((d) => d?.chemin && aller(d.chemin))
    .catch(() => undefined)
  void p
    .addListener('ouvrir', (e) => {
      // noté comme lu, pour ne pas le rejouer au prochain lancement
      void p.depart().catch(() => undefined)
      if (e?.chemin) aller(e.chemin)
    })
    .then((h) => {
      if (fini) void h.remove()
      else ecoute = h
    })
    .catch(() => undefined)
  // L'appli déjà ouverte, revenue au premier plan par un widget (Elisa, 20 déc. : « j'ai touché le widget carte, ensuite
  // agenda : ça change pas d'onglet ») : l'iPhone garde l'endroit demandé jusqu'à ce qu'on le lise. Si l'annonce ne nous
  // est pas parvenue, on le lit au retour (et un peu après : le lien arrive parfois juste après le retour).
  const relire = () => void p.depart().then((d) => d?.chemin && aller(d.chemin)).catch(() => undefined)
  let relecture = 0
  const auRetour = () => {
    if (document.visibilityState !== 'visible') return
    relire()
    window.clearTimeout(relecture)
    relecture = window.setTimeout(relire, 800)
  }
  document.addEventListener('visibilitychange', auRetour)
  // Les rappels touchés : un événement ouvre sa fiche, les tâches du jour ouvrent « À faire » (avant, l'appli s'ouvrait
  // là où on l'avait laissée)
  let rappels: PluginListenerHandle | null = null
  void LocalNotifications.addListener('localNotificationActionPerformed', (a) => {
    const x = a.notification.extra as { ouvrir?: string; evt?: string } | undefined
    if (x?.ouvrir === 'agenda') aller(x.evt ? `agenda/${x.evt}` : 'agenda')
    else if (x?.ouvrir === 'afaire') aller('afaire')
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
