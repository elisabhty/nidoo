import { Capacitor } from '@capacitor/core'
import { ALargeSmall, ChevronRight, LayoutGrid, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { moodOf } from '../lib/data'
import { confettis } from '../lib/fete'
import { success, tap } from '../lib/haptic'
import { anniversaireDe, naissanceEnAttente, naissanceProfil } from '../lib/naissance'
import { demanderNotifications, noterNotifications, premiereNotification, reponseNotifications } from '../lib/notifications'
import { planifierRituels, HEURE_QUESTION } from '../lib/rituels'
import { cleSemaine, laSemaine, momentDeLaSemaine, resumeSemaine, type Semaine } from '../lib/semaine'
import { reglerModeSimple, useConfort } from '../lib/confort'
import { useHome } from '../lib/store'
import type { FamEvent, Member } from '../lib/types'
import { dayLabel, isToday, nextOccurrence, todayKey } from '../lib/util'
import { WIDGETS } from '../lib/widgets'
import { useUnseenDrawings } from './drawing'
import { Art, Avatar, Btn, Sheet, Volet } from './ui'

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

const VU = 'nidoo.moment.'
const vu = (k: string) => {
  try {
    return localStorage.getItem(VU + k)
  } catch {
    return '1'
  }
}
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
    return JSON.parse(localStorage.getItem('nidoo.bienvenue') ?? '{}') as { age?: string }
  } catch {
    return {}
  }
}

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
  <span className="flex h-12 w-12 items-center justify-center rounded-[15px] bg-teinte-doux text-teinte-fonce">
    <Icon size={26} strokeWidth={2.2} />
  </span>
)

type Carte = {
  k: string
  titre: string
  texte: string
  visuel: ReactNode
  fond?: string
  /** toucher la carte entière (une nouvelle) ; sinon un bouton et « Plus tard » */
  go?: () => void
  cta?: { label: string; go: () => void }
  plusTard?: () => void
  photos?: string[]
}

export function CarteDuMoment({ onAction }: { onAction: (a: ActionMoment) => void }) {
  const { state } = useHome()
  const { me, members, events } = state
  const confort = useConfort()
  const others = members.filter((m) => m.id !== me.id)
  const received = useUnseenDrawings(state)
  const pendingThoughts = state.thoughts.filter((t) => t.to_member === me.id && !t.seen_at)
  // une carte rangée ou faite : la suivante attendra la prochaine ouverture (une chose à la fois)
  const [repos, setRepos] = useState(false)
  const [notifs, setNotifs] = useState(reponseNotifications)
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
  if (received.length || pendingThoughts.length) {
    const de = pendingThoughts[pendingThoughts.length - 1]?.from_member ?? received[0]?.from_member
    const m = members.find((x) => x.id === de)
    cartes.push({
      k: 'pense',
      titre: `${m?.display_name ?? 'Un proche'} pense à toi`,
      texte: 'Touche pour voir ce qu’on t’a envoyé',
      visuel: m ? <Avatar m={m} size={50} /> : <Art name="geste-coeur" size={46} />,
      fond: '#EEE8FC',
      go: () => onAction({ k: 'recus' }),
    })
  }
  const anniv = others.length ? anniversaire(events, others, me, todayKey()) : undefined
  if (anniv)
    cartes.push({
      k: 'anniv',
      titre: `C’est l’anniversaire de ${anniv.nom} !`,
      texte: anniv.m ? 'Envoie-lui une carte toute prête' : 'Envoie une carte à la famille',
      visuel: anniv.m ? <Avatar m={anniv.m} size={50} /> : <Art name="picto-gateau" size={48} />,
      fond: '#FFE9EF',
      go: () => onAction({ k: 'carte', to: anniv.m?.id ?? null }),
    })
  const annivDemain = others.length && !anniv ? anniversaire(events, others, me, demain()) : undefined
  if (annivDemain && vu(`anniv-${annivDemain.e.id}`) !== todayKey())
    cartes.push({
      k: 'anniv-demain',
      titre: `Demain, c’est l’anniversaire de ${annivDemain.nom}`,
      texte: 'Prépare ta carte dès maintenant, elle partira à l’heure.',
      visuel: annivDemain.m ? <Avatar m={annivDemain.m} size={50} /> : <Art name="picto-gateau" size={48} />,
      fond: '#FFF1E8',
      cta: { label: 'Préparer une carte', go: () => onAction({ k: 'carte', to: annivDemain.m?.id ?? null }) },
      plusTard: () => ranger(`anniv-${annivDemain.e.id}`, todayKey()),
    })
  const semaine: Semaine | null = momentDeLaSemaine() && vu('semaine') !== cleSemaine() ? laSemaine(state) : null
  if (semaine && semaine.total > 0)
    cartes.push({
      k: 'semaine',
      titre: 'La semaine de la famille',
      texte: resumeSemaine(semaine),
      visuel: <Art name="picto-fete" size={48} />,
      fond: '#EEE8FC',
      go: () => onAction({ k: 'semaine' }),
      photos: semaine.images.slice(0, 3),
    })
  if (!repos) {
    // chaque jour, dès minuit, jusqu'à « Partager mon humeur » ou « Plus tard » (le rituel passe avant le reste)
    if (!isToday(me.mood_at) && vu('humeur') !== todayKey())
      cartes.push({
        k: 'humeur',
        titre: 'Comment te sens-tu aujourd’hui ?',
        texte: 'Un petit geste pour donner de tes nouvelles à tes proches.',
        visuel: <img src="./art/stickers/panda-heureux.webp" alt="" className="h-[50px] w-[50px] object-contain" />,
        cta: { label: 'Partager mon humeur', go: () => (ranger('humeur', todayKey()), onAction({ k: 'humeur' })) },
        plusTard: () => ranger('humeur', todayKey()),
      })
    const natif = Capacitor.isNativePlatform() || import.meta.env.MODE === 'demo'
    if (natif && (notifs === null || (notifs === 'plus-tard' && vu('notifs-plus-tard') !== todayKey())))
      cartes.push({
        k: 'notifs',
        titre: 'Ne rate aucun bisou',
        texte: `On te prévient quand un proche pense à toi, et chaque soir à ${HEURE_QUESTION} h pour la question du jour.`,
        visuel: <Art name="picto-cloche" size={48} />,
        cta: {
          label: 'Activer',
          go: async () => {
            const r = await demanderNotifications()
            setNotifs(r)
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
    if (bienvenue().age === 'senior' && !confort.simple && !vu('simple'))
      cartes.push({
        k: 'simple',
        titre: 'Essayer le mode simple ?',
        texte: 'L’essentiel en gros : les nouvelles, les photos, un bisou d’un toucher.',
        visuel: <Pastille Icon={ALargeSmall} />,
        cta: { label: 'Essayer', go: () => (success(), reglerModeSimple(true), ranger('simple')) },
        plusTard: () => ranger('simple'),
      })
    // (gardé dans mon profil, rien que pour moi : c'est mon choix, on ne le redemande pas)
    if (!anniversaireDe(me, events) && !naissanceEnAttente() && !naissanceProfil() && !vu('naissance'))
      cartes.push({
        k: 'naissance',
        titre: 'Et ton anniversaire ?',
        texte: 'Donne-le une fois : l’agenda de la famille le reprend tout seul.',
        visuel: <Art name="picto-gateau" size={48} />,
        cta: { label: 'Ajouter', go: () => (ranger('naissance'), onAction({ k: 'naissance' })) },
        plusTard: () => ranger('naissance'),
      })
    if (!vu('perso'))
      cartes.push({
        k: 'perso',
        titre: 'Peaufine ton personnage',
        texte: 'Cheveux, tenue, lunettes : qu’il te ressemble vraiment.',
        visuel: <Avatar m={me} size={50} />,
        cta: { label: 'Personnaliser', go: () => (ranger('perso'), onAction({ k: 'perso' })) },
        plusTard: () => ranger('perso'),
      })
    if (WIDGETS && !vu('widgets'))
      cartes.push({
        k: 'widgets',
        titre: 'NIDOO sur ton écran d’accueil',
        texte: 'Un bisou, les prochaines dates, la liste : sans ouvrir l’appli.',
        visuel: <Pastille Icon={LayoutGrid} />,
        cta: { label: 'Voir comment', go: () => (ranger('widgets'), onAction({ k: 'widgets' })) },
        plusTard: () => ranger('widgets'),
      })
  }
  const carte = cartes.find(Boolean) ?? null
  // la carte qui s'en va reste dessinée le temps de se replier (pas de trou qui saute)
  const derniere = useRef<Carte | null>(null)
  if (carte) derniere.current = carte
  const montree = carte ?? derniere.current
  // une humeur donnée ailleurs (le portrait en haut) : la carte d'humeur se range aussi
  useEffect(() => {
    if (isToday(me.mood_at) && carte?.k === 'humeur') setRepos(true)
  }, [me.mood_at]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Volet ouvert={!!carte}>
      {montree && (
        <section className="px-5 pt-5" aria-label="Pour toi, maintenant">
          <div key={montree.k} className="anim-entre overflow-hidden rounded-[22px] shadow-carte" style={{ background: montree.fond ?? '#FFFFFF' }}>
            {montree.go ? (
              <button onClick={() => (tap(), montree.go!())} className="presse flex w-full items-center gap-3 p-3.5 pr-3 text-left">
                <span className="shrink-0">{montree.visuel}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-corps font-bold leading-snug">{montree.titre}</span>
                  <span className="mt-0.5 block text-note text-brume">{montree.texte}</span>
                </span>
                {montree.photos?.length ? (
                  <span className="flex shrink-0" aria-hidden="true">
                    {montree.photos.map((u, i) => (
                      <img key={u} src={u} alt="" className={`h-10 w-10 rounded-[10px] object-cover ring-2 ring-white ${i ? '-ml-4' : ''}`} style={{ transform: `rotate(${(i - 1) * 6}deg)` }} />
                    ))}
                  </span>
                ) : (
                  <ChevronRight size={20} className="shrink-0 text-brume" aria-hidden="true" />
                )}
              </button>
            ) : (
              <div className="flex gap-3 p-3.5 pb-3">
                <span className="shrink-0 pt-0.5">{montree.visuel}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-corps font-bold leading-snug">{montree.titre}</p>
                  <p className="mt-0.5 text-note text-brume [text-wrap:pretty]">{montree.texte}</p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-1 gap-y-1">
                    {montree.cta && (
                      <button onClick={() => (tap(), montree.cta!.go())} className="presse flex min-h-[40px] items-center rounded-full bg-teinte px-4 text-sous font-bold text-white">
                        {montree.cta.label}
                      </button>
                    )}
                    {montree.plusTard && (
                      <button onClick={() => (tap(), montree.plusTard!())} className="presse flex min-h-[40px] items-center px-3 text-sous font-semibold text-brume">
                        Plus tard
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </Volet>
  )
}

/** « La semaine de la famille » : ce que la maison a vécu ces 7 jours, et ce qui arrive. */
export function SemaineSheet({ onClose, onFil }: { onClose: () => void; onFil: () => void }) {
  const { state } = useHome()
  const s = laSemaine(state)
  useEffect(() => marquerMoment('semaine', cleSemaine()), [])
  const fin = new Date()
  const debut = new Date(fin.getTime() - 6 * 86400000)
  const periode = `Du ${debut.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' })} au ${fin.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}`
  const qui = s.actifs.map((id) => state.members.find((m) => m.id === id)).filter((m): m is Member => !!m)
  const bientot = state.events
    .map((e) => ({ e, at: nextOccurrence(e) }))
    .filter((x) => {
      const j = (x.at.getTime() - Date.now()) / 86400000
      return j > -0.5 && j < 7
    })
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, 4)
  const chiffres = [
    { n: s.photos, un: 'photo', des: 'photos', art: 'picto-photo' },
    { n: s.calins, un: 'câlin', des: 'câlins', art: 'geste-calin' },
    { n: s.nouvelles, un: 'nouvelle', des: 'nouvelles', art: 'picto-bulle' },
    { n: s.dessins, un: 'dessin', des: 'dessins', art: 'geste-mot' },
  ].filter((c) => c.n > 0)
  return (
    <Sheet title="La semaine de la famille" onClose={onClose} footer={<Btn onClick={onFil}>Voir le fil</Btn>}>
      <p className="text-center text-sous text-brume first-letter:uppercase">{periode}</p>
      {chiffres.length > 0 ? (
        <div className="mt-4 flex gap-2">
          {chiffres.map((c) => (
            <div key={c.art} className="flex min-w-0 flex-1 flex-col items-center rounded-[18px] bg-carte px-1 pb-2.5 pt-3 text-center shadow-carte">
              <Art name={c.art} size={36} />
              <span className="mt-1.5 font-rond text-titre2">{c.n}</span>
              <span className="w-full truncate text-note text-brume">{c.n > 1 ? c.des : c.un}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-4 rounded-[18px] bg-carte p-4 text-center text-sous text-brume shadow-carte">Une semaine calme. Et si tu donnais des nouvelles ?</p>
      )}
      {s.images.length > 0 && (
        <div className="mt-3 grid grid-cols-4 gap-1.5">
          {s.images.map((u) => (
            <img key={u} src={u} alt="" className="aspect-square w-full rounded-[12px] object-cover" />
          ))}
        </div>
      )}
      {qui.length > 0 && (
        <>
          <p className="mb-2 mt-5 px-1 text-sous font-semibold">Ils ont donné des nouvelles</p>
          <div className="no-bar flex gap-4 overflow-x-auto px-1 pb-1">
            {qui.map((m) => (
              <span key={m.id} className="flex w-[60px] shrink-0 flex-col items-center gap-1">
                <Avatar m={m} size={50} />
                <span className="w-full truncate text-center text-note font-semibold">{m.id === state.me.id ? 'Toi' : m.display_name}</span>
              </span>
            ))}
          </div>
        </>
      )}
      {bientot.length > 0 && (
        <>
          <p className="mb-2 mt-5 px-1 text-sous font-semibold">Cette semaine qui vient</p>
          <div className="groupe shadow-carte">
            {bientot.map(({ e, at }, i) => (
              <div key={e.id} className={`flex items-center gap-3 px-3.5 py-2.5 ${i ? 'border-t border-trait' : ''}`}>
                <Art name={e.kind === 'anniversaire' ? 'picto-gateau' : 'picto-agenda'} size={30} />
                <span className="min-w-0 flex-1 truncate text-sous font-semibold">{e.kind === 'anniversaire' ? `Anniversaire de ${e.title.replace(/^anniversaire\s+(de\s+|d['’])?/i, '')}` : e.title}</span>
                <span className="shrink-0 text-note text-brume">{dayLabel(at)}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </Sheet>
  )
}

/** L'humeur sous le portrait, dans la bande des proches (« Toi » compris). */
export const humeurCourte = (m: Member) => (isToday(m.mood_at) && m.mood ? moodOf(m.mood)?.label ?? null : null)
