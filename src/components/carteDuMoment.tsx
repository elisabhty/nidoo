import { lireInstallation } from '../lib/installation'
import { Capacitor } from '@capacitor/core'
import { elideDe } from '../lib/elision'
import { ALargeSmall, ChevronRight, LayoutGrid, type LucideIcon, UserRoundPlus, Sparkles } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { momentALaPlace } from '../lib/accueil'
import { attentionsEnAttente } from '../lib/attentions'
import { confettis } from '../lib/fete'
import { success, tap } from '../lib/haptic'
import { anniversaireDe, naissanceEnAttente, naissanceProfil } from '../lib/naissance'
import { demanderNotifications, noterNotifications, premiereNotification, useNotifications } from '../lib/notifications'
import { planifierRituels, HEURE_QUESTION } from '../lib/rituels'
import { cleSemaine, laSemaine, momentDeLaSemaine, resumeSemaine } from '../lib/semaine'
import { reglerModeSimple, useConfort } from '../lib/confort'
import { useHome } from '../lib/store'
import type { FamEvent, Member } from '../lib/types'
import { nextOccurrence, todayKey } from '../lib/util'
import { WIDGETS } from '../lib/widgets'
import { useUnseenDrawings } from './drawing'
import { Art, Avatar, Volet } from './ui'

// La carte du moment (réunion UX du 29 novembre) : en haut de l'accueil, une seule chose à faire, choisie selon
// le moment — un proche pense à toi, un anniversaire aujourd'hui ou demain, la semaine de la famille le dimanche,
// puis, une à la fois, ce que l'accueil ne demande plus (les notifications, son humeur, son anniversaire,
// peaufiner son personnage, les widgets). « Plus tard » la range : elle ne revient pas avant la prochaine ouverture.

export type ActionMoment =
  | { k: 'recus' }
  | { k: 'humeur' }
  | { k: 'carte'; to: string | null }
  | { k: 'semaine' }
  | { k: 'naissance' }
  | { k: 'perso' }
  | { k: 'widgets' }
  | { k: 'inviter' }
  | { k: 'installer' }

const VU = 'nidoo.moment.'
export const momentVu = (k: string) => {
  try {
    return localStorage.getItem(VU + k)
  } catch {
    return '1'
  }
}
const vu = momentVu
export const marquerMoment = (k: string, v = '1') => {
  try {
    localStorage.setItem(VU + k, v)
  } catch {
    /* tant pis : elle reviendra */
  }
}

/** Ce qu'on a dit de soi à l'accueil (l'âge : un grand-parent se voit proposer le mode simple). */
function bienvenue(): { age?: string } {
  try {
    const b = JSON.parse(localStorage.getItem('nidoo.bienvenue') ?? '{}') as { age?: string }
    // avant le 27 déc., on y gardait aussi ce que la photo avait montré : il n'en reste que l'âge
    if (Object.keys(b).some((k) => k !== 'age')) localStorage.setItem('nidoo.bienvenue', JSON.stringify({ age: b.age }))
    return { age: b.age }
  } catch {
    return {}
  }
}

/** Combien de jours depuis qu'on a répondu « Plus tard » (jamais : longtemps). */
const passes = (jour: string | null) => (jour && /^\d{4}-\d\d-\d\d$/.test(jour) ? Math.round((Date.parse(todayKey()) - Date.parse(jour)) / 86400e3) : 99)

const demain = () => {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return todayKey(d)
}

/** L'anniversaire d'un proche (aujourd'hui ou demain), et à qui il appartient. */
function anniversaire(events: FamEvent[], others: Member[], me: Member, jour: string) {
  return events
    .filter((e) => e.kind === 'anniversaire' && todayKey(nextOccurrence(e)) === jour)
    .map((e) => {
      const m = others.find((o) => e.members?.includes(o.id)) ?? others.find((o) => e.title.toLowerCase().includes(o.display_name.toLowerCase()))
      const nom = m?.display_name ?? e.title.replace(/^anniversaire\s+(de\s+|d['’])?/i, '')
      return { e, m, nom }
    })
    .filter((x) => !x.e.members?.includes(me.id) || x.m)[0]
}

/** Une icône dans un carré doux, à la taille des illustrations. */
const Pastille = ({ Icon }: { Icon: LucideIcon }) => (
  <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-teinte-doux text-teinte-fonce">
    <Icon size={22} strokeWidth={2.2} />
  </span>
)

type Carte = {
  k: string
  titre: string
  texte: string
  visuel: ReactNode
  /** toucher la carte entière (une nouvelle) ; sinon un bouton et « Plus tard » */
  go?: () => void
  cta?: { label: string; go: () => void }
  plusTard?: () => void
}

/** onPresence : dit s'il y a une carte à montrer (l'accueil replie « À retenir » quand il n'y a rien).
 *  place (Elisa, 2 déc. : « l'accueil, plus pratique ») : « haut », sous la maison, seulement ce qui ne peut pas
 *  attendre (un proche pense à toi, un anniversaire aujourd'hui) ; « bas », dans « Pour toi », le reste. Toujours
 *  une seule carte à la fois, à l'une ou l'autre place. */
export function CarteDuMoment({ onAction, onPresence, place, bilan = false }: { onAction: (a: ActionMoment) => void; onPresence?: (b: boolean) => void; place?: 'haut' | 'bas'; /** la semaine de la famille a quelque chose à raconter */ bilan?: boolean }) {
  const { state } = useHome()
  const { me, members, events } = state
  const confort = useConfort()
  const others = members.filter((m) => m.id !== me.id)
  const received = useUnseenDrawings(state)
  const attentions = attentionsEnAttente(state.thoughts, received, me.id)
  // une carte rangée ou faite : la suivante attendra la prochaine ouverture (une chose à la fois)
  const [repos, setRepos] = useState(false)
  const notifs = useNotifications()
  // à minuit, un nouveau jour : la carte de l'humeur revient même si l'appli est restée ouverte
  const [jour, setJour] = useState(todayKey)
  useEffect(() => {
    const n = new Date()
    const minuit = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 5)
    const t = window.setTimeout(() => (setRepos(false), setJour(todayKey())), minuit.getTime() - n.getTime())
    return () => window.clearTimeout(t)
  }, [jour])
  const ranger = (k: string, v?: string) => {
    if (k) marquerMoment(k, v)
    setRepos(true)
  }

  const cartes: (Carte | null)[] = []
  if (attentions[0]) {
    const premiere = attentions[0]
    const m = members.find((x) => x.id === premiere.item.from_member)
    cartes.push({
      k: 'pense',
      titre: premiere.kind === 'dessin' ? `Une attention ${elideDe(m?.display_name ?? 'la famille')}` : `${m?.display_name ?? 'Un proche'} pense à toi`,
      texte: attentions.length > 1 ? `${attentions.length} attentions à découvrir` : 'Découvrir cette attention',
      visuel: m ? <Avatar m={m} size={40} /> : <Art name="geste-coeur" size={40} />,
      go: () => onAction({ k: 'recus' }),
    })
  }
  const anniv = others.length ? anniversaire(events, others, me, todayKey()) : undefined
  if (anniv)
    cartes.push({
      k: 'anniv',
      titre: `C’est l’anniversaire ${elideDe(anniv.nom)} !`,
      texte: anniv.m?.user_id ? 'Envoie-lui une carte toute prête' : 'Partage une carte avec toute la famille',
      visuel: anniv.m ? <Avatar m={anniv.m} size={40} /> : <Art name="picto-gateau" size={40} />,
      go: () => onAction({ k: 'carte', to: anniv.m?.id ?? null }),
    })
  // le mode simple d'abord : c'est l'écran entier qui devient plus lisible
  if (!repos && bienvenue().age === 'senior' && !confort.simple && !vu('simple'))
    cartes.push({
      k: 'simple',
      titre: 'Essayer le mode simple ?',
      texte: 'L’essentiel en gros : les nouvelles, les photos, un bisou d’un toucher.',
      visuel: <Pastille Icon={ALargeSmall} />,
      cta: { label: 'Essayer', go: () => (success(), reglerModeSimple(true), ranger('simple')) },
      plusTard: () => ranger('simple'),
    })
  const annivDemain = others.length && !anniv ? anniversaire(events, others, me, demain()) : undefined
  if (annivDemain && vu(`anniv-${annivDemain.e.id}`) !== todayKey())
    cartes.push({
      k: 'anniv-demain',
      titre: `Demain, c’est l’anniversaire ${elideDe(annivDemain.nom)}`,
      texte: 'Prépare une carte pour lui souhaiter son anniversaire.',
      visuel: annivDemain.m ? <Avatar m={annivDemain.m} size={40} /> : <Art name="picto-gateau" size={40} />,
      cta: { label: 'Préparer une carte', go: () => onAction({ k: 'carte', to: annivDemain.m?.id ?? null }) },
      plusTard: () => ranger(`anniv-${annivDemain.e.id}`, todayKey()),
    })
  // (le dimanche soir, elle s'ouvre toute seule en arrivant : components/bilanSemaine.tsx ; ici, le dimanche avant 18 h et le
  // lundi matin)
  if (bilan && momentDeLaSemaine() && vu('semaine') !== cleSemaine())
    cartes.push({
      k: 'semaine',
      titre: 'La semaine de la famille',
      texte: resumeSemaine(laSemaine(state)) || 'Ce qu’il reste à faire, et la semaine qui vient',
      visuel: <Art name="picto-fete" size={40} />,
      go: () => onAction({ k: 'semaine' }),
    })
  if (!repos) {
    // (son humeur n'est plus une carte du moment : c'est une ligne de « Ton quotidien », toujours là — 3 déc.)
    // on vient d'entrer dans sa maison : inviter, puis la régler, quand on veut (l'audit du 25 déc.)
    if (others.every((m) => !m.user_id) && passes(vu('inviter')) >= 3)
      cartes.push({
        k: 'inviter',
        titre: 'Inviter mes proches',
        texte: 'La maison est prête. Un lien, et ta famille te rejoint.',
        visuel: <Pastille Icon={UserRoundPlus} />,
        cta: { label: 'Envoyer l’invitation', go: () => onAction({ k: 'inviter' }) },
        plusTard: () => ranger('inviter', todayKey()),
      })
    const aRegler = lireInstallation(state.family.id)
    if (aRegler?.pause && passes(vu('installer')) >= 3)
      cartes.push({
        k: 'installer',
        titre: aRegler.role === 'cree' ? 'Personnaliser ma maison' : 'Compléter mon profil',
        texte: aRegler.role === 'cree' ? 'Tes journées, vos repas, ta voix : quelques questions courtes.' : 'Tes journées et tes rappels : quelques questions courtes.',
        visuel: <Pastille Icon={Sparkles} />,
        cta: { label: aRegler.commence ? 'Continuer' : 'Commencer', go: () => onAction({ k: 'installer' }) },
        plusTard: () => ranger('installer', todayKey()),
      })
    const natif = Capacitor.isNativePlatform() || import.meta.env.MODE === 'demo'
    // (« Plus tard » : trois jours, comme les deux d'avant ; elle revenait chaque matin)
    if (natif && (notifs === null || (notifs === 'plus-tard' && passes(vu('notifs-plus-tard')) >= 3)))
      cartes.push({
        k: 'notifs',
        titre: 'Ne rate aucun bisou',
        texte: `On te prévient quand un proche pense à toi, et chaque soir à ${HEURE_QUESTION} h pour la question du jour.`,
        visuel: <Art name="picto-cloche" size={40} />,
        cta: {
          label: 'Activer',
          go: async () => {
            const r = await demanderNotifications()
            if (r === 'oui') {
              success()
              confettis()
              void premiereNotification(me.display_name)
              void planifierRituels(state.answers.some((a) => a.member_id === me.id))
            }
            setRepos(true)
          },
        },
        plusTard: () => (noterNotifications('plus-tard'), ranger('notifs-plus-tard', todayKey())),
      })
    // (gardé dans mon profil, rien que pour moi : c'est mon choix, on ne le redemande pas)
    if (!anniversaireDe(me, events) && !naissanceEnAttente() && !naissanceProfil() && !vu('naissance'))
      cartes.push({
        k: 'naissance',
        titre: 'Et ton anniversaire ?',
        texte: 'Ajoute ta date et choisis si elle apparaît dans l’agenda familial.',
        visuel: <Art name="picto-gateau" size={40} />,
        cta: { label: 'Ajouter', go: () => (ranger('naissance'), onAction({ k: 'naissance' })) },
        plusTard: () => ranger('naissance'),
      })
    if (!vu('perso'))
      cartes.push({
        k: 'perso',
        titre: 'Peaufine ton personnage',
        texte: 'Cheveux, tenue, lunettes : c’est toi qui choisis.',
        visuel: <Avatar m={me} size={40} />,
        cta: { label: 'Personnaliser', go: () => (ranger('perso'), onAction({ k: 'perso' })) },
        plusTard: () => ranger('perso'),
      })
    if (WIDGETS && !vu('widgets'))
      cartes.push({
        k: 'widgets',
        titre: 'Nidoo sur ton écran d’accueil',
        texte: 'Un bisou, les prochaines dates, la liste : sans ouvrir l’appli.',
        visuel: <Pastille Icon={LayoutGrid} />,
        cta: { label: 'Voir comment', go: () => (ranger('widgets'), onAction({ k: 'widgets' })) },
        plusTard: () => ranger('widgets'),
      })
  }
  const carte = momentALaPlace(cartes, place)
  // la carte qui s'en va reste dessinée le temps de se replier (pas de trou qui saute)
  const derniere = useRef<Carte | null>(null)
  if (carte) derniere.current = carte
  const montree = carte ?? derniere.current
  // avant d'être dessinée : l'accueil sait tout de suite s'il y a quelque chose à retenir (rien ne bouge au lancement)
  const presente = !!carte
  useLayoutEffect(() => onPresence?.(presente), [presente]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Volet ouvert={!!carte}>
      {montree && (
        <div key={montree.k} className={`maison-moment${montree.k === 'pense' ? ' maison-moment-non-lu' : ''}`}>
          {montree.go ? (
            <button type="button" onClick={() => (tap(), montree.go?.())} className="maison-ligne presse w-full">
              <span className="shrink-0" aria-hidden="true">{montree.visuel}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sous font-extrabold leading-snug">{montree.titre}</span>
                <span className="mt-0.5 block text-note leading-snug text-brume">{montree.texte}</span>
              </span>
              <ChevronRight size={17} className="shrink-0 text-brume" aria-hidden="true" />
            </button>
          ) : (
            <div className="flex items-start gap-3 p-3.5">
              <span className="shrink-0" aria-hidden="true">{montree.visuel}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sous font-extrabold leading-snug">{montree.titre}</p>
                <p className="mt-0.5 text-note leading-snug text-brume">{montree.texte}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2">
                  {montree.cta && (
                    <button type="button" onClick={() => (tap(), montree.cta?.go())} className="presse min-h-11 rounded-lg text-note font-bold text-teinte-fonce">
                      {montree.cta.label}
                    </button>
                  )}
                  {montree.plusTard && (
                    <button type="button" onClick={() => (tap(), montree.plusTard?.())} className="presse min-h-11 rounded-lg px-1 text-note font-semibold text-brume">
                      Plus tard
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </Volet>
  )
}
