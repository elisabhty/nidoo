// « Elle t'entend de loin » (Elisa, 23 déc. : l'explication de Siri « vraiment UX, animée, avec haptique, sur l'onboarding,
// pour qu'il l'autorise »). Un moment de « La maison s'éveille » (Eveil.tsx) : trois choses flottent dans la nuit, une
// course, un rendez-vous, un cadeau (« pareil pour le reste de l'application »). On en
// touche une : la phrase à dire s'écrit mot à mot (chaque mot se sent dans la main et allume les fenêtres), puis la chose
// tombe dans la maison, par la porte. Sans rien toucher, la première part toute seule : on a compris sans lire.
import { ArrowRight, Check, House } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { IconeArticle } from '../components/iconeArticle'
import { choc, fete, select, tap } from '../lib/haptic'
import { jouer, note } from '../lib/sons'
import { tr } from '../langues/parole'

type Point = { x: number; y: number }
const CHOSES = [
  { nom: 'Mangue', art: null, ou: 'Liste de courses', dit: 'Dis Siri, ajoute *une *mangue|à ma liste de courses dans Nidoo' },
  // en une seule phrase (Elisa, 26 déc. : « fais en sorte qu'ils comprennent tous ») : « ajoute dentiste demain… » part dans le
  // Calendrier d'Apple, « rappelle-moi… » arrive dans Nidoo, qui en fait un rendez-vous
  { nom: 'Rendez-vous', art: 'picto-rdv', ou: 'Agenda', dit: 'Dis Siri, rappelle-moi *le *dentiste|*demain *à *14\u00a0h dans Nidoo' },
  { nom: 'Cadeau', art: 'picto-cadeau', ou: 'Ta wishlist', dit: 'Dis Siri, ajoute *un *casque|à ma wishlist dans Nidoo' },
] as const
/** L'image de ce qui flotte : l'icône d'un article, ou un pictogramme de l'appli. */
const Image = ({ nom, art, taille }: { nom: string; art: string | null; taille: number }) =>
  art ? <img src={`./art/${art}.webp`} alt="" draggable={false} style={{ width: taille, height: taille }} className="object-contain" /> : <IconeArticle nom={nom} taille={taille} />
const PAR_MOT = 165
const attendre = (ms: number) => new Promise((r) => window.setTimeout(r, ms))
const calme = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/** Les mots de la phrase, sur deux lignes (|) qui ne bougent pas ; * : ce qu'on ajoute, en doré. */
const phraseDite = (dit: string) => dit.split('|').map((x) => tr(x)).join('|') // chaque ligne dans la langue de l'appli
const phraseDe = (dit: string) => dit.split('|').flatMap((l) => l.split(' ')).map((m) => ({ m: m.replace('*', ''), or: m[0] === '*' }))
function Phrase({ dit, mot, essai }: { dit: string; mot: number; essai?: boolean }) {
  const l = phraseDe(dit), coupe = dit.split('|')[0].split(' ').length
  const mots = (de: number, a: number) => l.slice(de, a).map((x, i) => (
    <span key={`${dit}-${de + i}`} translate="no" data-dit={de + i < mot || undefined} data-or={x.or || undefined}>{x.m}{de + i < a - 1 ? ' ' : ''}</span>
  ))
  return <p className={`es-phrase ${essai ? 'es-essai' : ''}`} aria-hidden={!essai || undefined}><b>{mots(0, coupe)}</b> <b>{mots(coupe, l.length)}</b></p>
}

/** Une chose tombe jusqu'à la porte : un petit élan, puis la chute (deux mouvements, x et y : une vraie courbe). */
async function tomber(e: HTMLElement, vers: Point, duree = 780) {
  if (calme() || !e.animate) return
  const r = e.getBoundingClientRect()
  const dx = vers.x - (r.left + r.width / 2), dy = vers.y - (r.top + r.height / 2)
  const dedans = e.firstElementChild as HTMLElement | null
  const o = { duration: duree, fill: 'forwards' as const }
  const a = [
    e.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dx}px)` }], { ...o, easing: 'cubic-bezier(.35,.1,.7,1)' }),
    dedans?.animate([
      { transform: 'translateY(0) scale(1) rotate(0)', easing: 'cubic-bezier(.2,.7,.4,1)' },
      { transform: 'translateY(-30px) scale(1.14) rotate(-7deg)', offset: 0.32, easing: 'cubic-bezier(.55,0,.85,.5)' },
      { transform: `translateY(${dy}px) scale(.34) rotate(16deg)`, opacity: 1, offset: 0.94 },
      { transform: `translateY(${dy}px) scale(.12) rotate(16deg)`, opacity: 0 },
    ], o),
  ]
  await Promise.all(a.map((x) => x?.finished.catch(() => undefined)))
  // la place est vide : l'icône y revient, cochée (la feuille de style la fait éclore)
  a.forEach((x) => x?.cancel())
}

export function SiriCiel({ porte, onMot, onPose, pause = false }: {
  /** où est la porte, à l'écran */ porte: () => Point
  /** un mot vient d'être dit */ onMot: () => void
  /** une chose vient d'entrer dans la maison */ onPose: (p: Point) => void
  /** la question d'iOS est à l'écran : elle se tait */ pause?: boolean
}) {
  const [n, setN] = useState(0)
  const [mot, setMot] = useState(0)
  const [vole, setVole] = useState<number | null>(null)
  const [dedans, setDedans] = useState<number[]>([])
  const rang = useRef(0)
  const vivant = useRef(true)
  const seul = useRef(true)
  const fetee = useRef(false)
  const choses = useRef<(HTMLSpanElement | null)[]>([])
  const dernieres = useRef({ porte, onMot, onPose })
  dernieres.current = { porte, onMot, onPose }

  const dire = async (i: number) => {
    const moi = ++rang.current
    const encore = () => vivant.current && rang.current === moi
    const dit = phraseDite(CHOSES[i].dit), total = phraseDe(dit).length
    setN(i)
    setMot(calme() ? total : 0)
    if (!calme()) {
      await attendre(170)
      for (let k = 1; k <= total; k++) {
        if (!encore()) return
        setMot(k)
        select()
        note(k - 1, 0, 0.045)
        dernieres.current.onMot()
        await attendre(PAR_MOT)
      }
      await attendre(190)
    }
    if (!encore()) return
    const e = choses.current[i]
    if (!e) return
    setVole(i)
    tap()
    const la = dernieres.current.porte()
    await tomber(e, la)
    if (!vivant.current) return
    setVole((v) => (v === i ? null : v))
    choc()
    note(4, 0, 0.1)
    note(7, 0.09, 0.08)
    dernieres.current.onPose(la)
    setDedans((l) => (l.includes(i) ? l : [...l, i]))
  }

  // elle montre l'exemple, puis laisse faire ; si on ne touche à rien, elle continue doucement jusqu'à la dernière
  useEffect(() => {
    vivant.current = true
    let la = true
    void (async () => {
      await attendre(calme() ? 300 : 1150)
      for (let i = 0; i < CHOSES.length; i++) {
        if (!la || !seul.current) return
        await dire(i)
        await attendre(2300)
      }
    })()
    return () => { la = false; vivant.current = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!pause) return
    seul.current = false
    rang.current++
    setMot(99)
  }, [pause])

  useEffect(() => {
    if (dedans.length < CHOSES.length || fetee.current) return
    fetee.current = true
    fete()
    jouer('etoiles', 0.45)
  }, [dedans])

  return (
    <div className="es">
      {/* des exemples, pas de vrais ajouts (audit du 25 déc.) : on le dit, et la coche verte attend une vraie confirmation */}
      <p className="es-titre">Exemples à dire à Siri</p>
      <Phrase dit={phraseDite(CHOSES[n].dit)} mot={mot} />
      <div className="es-choses" role="group" aria-label="Ce qu’on peut demander">
        {CHOSES.map((c, i) => (
          <button key={c.nom} type="button" className="es-chose" data-haptique="non" data-dite={(i === n && mot > 2) || undefined} data-vole={vole === i || undefined} data-dedans={(dedans.includes(i) && vole !== i) || undefined}
            aria-label={`« ${phraseDite(c.dit).replace(/\*/g, '').replace('|', ' ')} »${` : ${c.ou}`}`}
            onClick={() => { seul.current = false; if (vole === i) return; tap(); void dire(i) }}>
            <span ref={(e) => { choses.current[i] = e }} className="es-tombe"><span><Image nom={c.nom} art={c.art} taille={46} /></span></span>
            <i aria-hidden="true"><House /></i>
          </button>
        ))}
      </div>
      {/* où ça arrive, dans Nidoo : la place est toujours là, rien ne bouge quand le nom s'affiche */}
      <p className="es-ou" data-la={(dedans.includes(n) && vole !== n) || undefined} aria-hidden="true"><ArrowRight size={16} strokeWidth={2.8} />{CHOSES[n].ou}</p>
    </div>
  )
}

/** Autorisé : on l'essaie pour de vrai. Les barres attendent la voix. */
export const SiriEssai = () => (
  <div className="es">
    <Phrase dit={phraseDite(CHOSES[0].dit)} mot={99} essai />
    <span className="es-voix" aria-hidden="true"><i /><i /><i /><i /><i /></span>
  </div>
)

/** Dit pour de vrai, et arrivé : la chose descend du ciel jusque dans la maison. */
export function SiriArrive({ nom, art, ou, porte, onPose }: { nom: string; /** son image, si ce n'est pas une course */ art: string | null; /** « Dans l'agenda » */ ou: string; porte: () => Point; onPose: (p: Point) => void }) {
  const e = useRef<HTMLSpanElement>(null)
  const [dedans, setDedans] = useState(false)
  useEffect(() => {
    let la = true
    void (async () => {
      fete()
      jouer('maison-prete', 0.6)
      await attendre(calme() ? 0 : 900)
      if (!la || !e.current) return
      const p = porte()
      await tomber(e.current, p, 980)
      if (!la) return
      choc()
      onPose(p)
      setDedans(true)
    })()
    return () => { la = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="es es-arrive">
      {dedans ? (
        <div className="ev-avis es-liste" role="status">
          <Image nom={nom} art={art} taille={38} />
          <span><b>{nom}</b><small>{ou}</small></span>
          <i aria-hidden="true"><Check /></i>
        </div>
      ) : <span ref={e} className="es-tombe" aria-hidden="true"><span><Image nom={nom} art={art} taille={92} /></span></span>}
    </div>
  )
}
