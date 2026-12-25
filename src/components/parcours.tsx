// Le parcours d'arrivée, un seul monde (Elisa, 17 déc. : « l'onboarding actuel n'est pas assez UI/UX […] pas homogène
// niveau couleur, niveau tout »). Toutes ses pages, de la découverte à « C'est prêt », sont posées dans ce cadre : le
// même ciel étoilé, la même barre de lumière, le titre et le bouton toujours au même endroit. Seul le milieu change.
import { ArrowRight, ChevronLeft, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { balayerConfettis, coeurs } from '../lib/fete'
import { tap } from '../lib/haptic'
import { activerSons, jouer, sonsActives } from '../lib/sons'
import type { Ciel as Moment } from '../lib/soleil'
import { DansLeParcours } from './ui'
import '@fontsource-variable/fredoka'
import '@fontsource-variable/nunito'
import './parcours.css'

/** Les étoiles, toujours les mêmes d'une page à l'autre (et de l'accueil aux questions) : le ciel ne change pas sous les
 *  yeux. [gauche %, haut %, taille, lumière, scintille ?, dorée ?] */
const ETOILES = Array.from({ length: 72 }, (_, i) => {
  const a = (n: number) => { const x = Math.sin((i + 1) * n) * 43758.5453; return x - Math.floor(x) }
  return { x: a(12.9898) * 100, y: a(78.233) ** 1.25 * 100, t: [1.5, 2, 2, 2.5, 3][Math.floor(a(37.719) * 5)], o: 0.42 + a(93.989) * 0.58, vie: i % 3 === 0, or: i % 11 === 4, d: 2.6 + a(4.1414) * 3.2, r: a(26.651) * 4 }
})

/** Le haut du ciel, selon l'heure : la barre de l'iPhone prend sa couleur. */
const HAUTS = { matin: '#ffe6d3', jour: '#c3defb', soir: '#fbc39c' }
/** Le ciel du film « Découvrir mon nid ». `pas` : où on en est ; les étoiles glissent un peu à chaque étape. */
export function Ciel({ pas = 0, nuit = 0, moment = 'nuit', filante = 0 }: {
  pas?: number; /** la nuit noire par-dessus, de 0 à 1 */ nuit?: number
  /** le vrai moment du jour (l'attente devant la porte) : le ciel de l'accueil, matin, jour ou soir */ moment?: Moment
  /** change : une étoile file (la nuit), à côté de la maison */ filante?: number
}) {
  const jour = moment !== 'nuit'
  return (
    <div className="pc-ciel" data-bande={nuit > 0.5 ? '#231560' : jour ? HAUTS[moment] : '#793ae3'} data-jour={jour || undefined} aria-hidden="true" style={{ '--pas': pas } as React.CSSProperties}>
      {jour && <span className="pc-jour" data-moment={moment}><i className="pc-soleil" /><i className="pc-nuage" /><i className="pc-nuage" /><i className="pc-nuage" /></span>}
      <span className="pc-minuit" style={{ opacity: nuit }} />
      {/* peu d'étoiles derrière les textes : une étoile au bout d'un mot se lit comme un point */}
      <div className="pc-voie"><div className="pc-etoiles">
        {ETOILES.map((e, i) => (
          <i key={i} data-vie={e.vie || undefined} data-or={e.or || undefined}
            style={{ left: `${e.x}%`, top: `${e.y}%`, '--t': `${e.or ? e.t + 0.8 : e.t}px`, '--o': e.o, '--d': `${e.d}s`, '--r': `${e.r}s` } as React.CSSProperties} />
        ))}
      </div></div>
      {/* une étoile file quand on avance (une fois sur trois : elle reste une surprise) */}
      <span key={pas} className="pc-filante" data-passe={(!jour && pas > 0 && pas % 3 === 1) || undefined} />
      {/* et de temps en temps, quand on attend dehors : jamais tout à fait au même endroit */}
      {filante > 0 && (!jour || nuit > 0.5) && <span key={`f${filante}`} className="pc-filante pc-filante-ici" data-passe="" style={{ left: `${36 + ((filante * 37) % 54)}%`, top: `${27 + ((filante * 23) % 13)}%` }} />}
    </div>
  )
}

/** Les petits sons du parcours : le même bouton, à droite de la barre, sur toutes les pages. */
function BoutonSon() {
  const [son, setSon] = useState(sonsActives)
  return (
    <button type="button" className="pc-rond" aria-pressed={son} aria-label={son ? 'Couper les sons' : 'Activer les sons'}
      onClick={() => { tap(); activerSons(!son); setSon(!son); if (!son) jouer('choix', 0.45) }}>
      {son ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
    </button>
  )
}

export type Pied = {
  label: ReactNode
  ok?: boolean
  go: () => void
  /** pas de flèche (un partage, un choix de photo…) */
  icone?: ReactNode | null
  /** rien de choisi, et on peut passer : le même bouton, en contour */
  contour?: boolean
  attente?: boolean
  /** il écoute : le bouton bat au rythme de la voix */ ecoute?: boolean
  /** le lien sous le bouton (« Plus tard », « J’ai un code »…) */
  second?: { label: ReactNode; icone?: ReactNode; go: () => void; off?: boolean; classe?: string } | null
  /** un deuxième lien, à côté du premier */ tiers?: { label: ReactNode; icone?: ReactNode; go: () => void; off?: boolean } | null
  /** une petite phrase à la place du lien */ mot?: ReactNode
  /** autre chose à la place du bouton (« Continuer avec Apple », « Continuer avec Google ») */
  remplace?: ReactNode
}

type PropsParcours = {
  /** change : la page glisse, le ciel avance */ etape: string
  pas: number
  /** la barre de lumière, de 0 à 1 ; sans elle, le nom de Nidoo */ part?: number | null
  partTexte?: string
  sens?: 'suite' | 'retour'
  retour?: (() => void) | null; retourLabel?: string; retourIcone?: ReactNode; retourOff?: boolean
  pied?: Pied | null
  /** juste au-dessus du bouton (une erreur d'envoi) */ piedAvant?: ReactNode
  corps?: RefObject<HTMLDivElement>
  /** une page qui montre puis raconte (les moments, les widgets), au lieu d'une question */ recit?: boolean
  /** des réponses en liste au milieu : pas d'étoiles derrière leurs textes */ liste?: boolean
  /** posé par-dessus l'appli (l'installation de la maison), en fondu ou d'un coup */ parDessus?: 'fondu' | 'direct'
  label?: string
  /** une scène derrière la page, devant le ciel (« La maison s'éveille ») */ fond?: ReactNode
  /** la maison, qui reste d'une page à l'autre (components/scene.tsx) */ scene?: ReactNode
  /** cette page-ci la montre (sinon elle s'efface avec la page qu'on quitte) */ enScene?: boolean
  /** la nuit noire, de 0 à 1 */ nuit?: number
  /** le vrai moment du jour, et une étoile qui file (Ciel) */ moment?: Moment; filante?: number
  /** les feuilles ouvertes depuis la page */ feuilles?: ReactNode
  children: ReactNode
}

/** Le temps qu'une page met à s'effacer avant que la suivante arrive (parcours.css : .pc[data-part]). */
const EFFACE = 130
const calme = () => typeof window === 'undefined' || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Le passage d'une page à l'autre (Elisa, 23 déc., en captures : « on ne voit rien et bug au début », « avant cet écran on a
 *  un bug ») : la suivante se posait sur la précédente, encore là : deux titres l'un sur l'autre, une maison qui
 *  apparaissait énorme derrière le personnage. Une seule page à la fois maintenant : celle qu'on quitte s'efface, telle
 *  qu'elle était (sa scène et son bouton avec elle), puis la suivante arrive, du haut. */
function usePassage<T>(etape: string, vue: T, corps?: RefObject<HTMLDivElement>): { vue: T; part: boolean } {
  const [posee, poser] = useState(etape)
  const garde = useRef(vue)
  const part = posee !== etape && !calme()
  if (!part) garde.current = vue
  useEffect(() => {
    if (posee === etape) return
    balayerConfettis()
    const t = window.setTimeout(() => poser(etape), calme() ? 0 : EFFACE)
    return () => window.clearTimeout(t)
  }, [etape, posee])
  const la = part ? posee : etape
  const premiere = useRef(true)
  useLayoutEffect(() => {
    if (premiere.current) { premiere.current = false; return }
    if (corps?.current) corps.current.scrollTop = 0
  }, [la]) // eslint-disable-line react-hooks/exhaustive-deps
  return { vue: garde.current, part }
}

export function Parcours(voulu: PropsParcours) {
  const { etape, pas, part, partTexte, corps, parDessus, label, feuilles, liste = false, fond, nuit = 0, moment = 'nuit', filante } = voulu
  // il fait jour : les textes passent au violet foncé, et le bouton au violet de l'appli (parcours.css)
  const clair = moment !== 'nuit' && nuit <= 0.5
  const passage = usePassage(etape, voulu, corps)
  // ce qui se voit : la page qu'on quitte, le temps qu'elle s'efface, puis la nouvelle
  const { etape: page, sens = 'suite', retour, retourLabel = 'Retour', retourIcone, retourOff, pied, piedAvant, recit = false, scene, children } = passage.vue
  const cadre = parDessus ? { role: 'dialog', 'aria-modal': true, 'aria-label': label } as const : {}
  return (
    <DansLeParcours.Provider value>
    <div data-feuilles data-parcours data-etape={page} data-part={passage.part || undefined} data-sans-scene={!voulu.enScene || undefined} data-liste={liste || undefined} data-clair={clair || undefined} data-fond-clavier={nuit > 0.5 ? '#17104a' : clair ? '#f3ecfb' : '#2e1b7b'} className={`pc ${parDessus ? 'pc-par-dessus' : ''} ${parDessus === 'fondu' ? 'anim-fondu' : ''}`} {...cadre}>
      <Ciel pas={pas} nuit={nuit} moment={moment} filante={filante} />
      {fond}
      <header className="pc-tete" data-sans-place="">
        {retour
          ? <button type="button" className="pc-rond" onClick={retour} disabled={retourOff} aria-label={retourLabel}>{retourIcone ?? <ChevronLeft aria-hidden="true" />}</button>
          : <span aria-hidden="true" />}
        {part === null || part === undefined
          ? <img className="pc-logo" src={clair ? './enfant-logo.svg' : './art/accueil/nidoo.svg'} alt="Nidoo" />
          : <div className="pc-barre" role="progressbar" aria-label="Ton arrivée dans Nidoo" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)} aria-valuetext={partTexte}>
              {/* la même barre d'une page à l'autre : elle avance ; seule sa lumière bat à chaque étape */}
              <i style={{ width: `${Math.max(2, part * 100)}%` }}><b key={etape} /></i>
            </div>}
        <BoutonSon />
      </header>
      {/* (data-sans-place : les pages ont leur propre passage, pas celui de lib/apparitions.ts, qui laissait l'ancienne dessus) */}
      <div ref={corps} className="pc-corps" data-sans-place="ici">
        {scene}
        <div key={page} className={`pc-page ${recit ? 'pc-recit' : ''}`} data-etape={page} data-sens={sens}>{children}</div>
      </div>
      {pied !== undefined && (
        <footer className="pc-pied" data-sans-place="">
          {piedAvant}
          {pied ? pied.remplace ?? <Suite key={page} {...pied} /> : <div aria-hidden="true" style={{ minHeight: 60 }} />}
          <div className="pc-second" data-deux={pied?.tiers ? '' : undefined}>
            {pied?.second && (
              <button type="button" className={`pc-lien ${pied.second.classe ?? ''}`} disabled={pied.second.off} onClick={pied.second.go}>{pied.second.icone}{pied.second.label}</button>
            )}
            {pied?.tiers && <button type="button" className="pc-lien" disabled={pied.tiers.off} onClick={pied.tiers.go}>{pied.tiers.icone}{pied.tiers.label}</button>}
            {pied?.mot && !pied.second && <p className="pc-mot">{pied.mot}</p>}
          </div>
        </footer>
      )}
      {feuilles}
    </div>
    </DansLeParcours.Provider>
  )
}

/** Le bouton du bas. Il s'allume (un reflet, un petit ressort) quand la réponse est là. */
export function Suite({ label, ok = true, go, icone, contour, attente, ecoute }: Pied) {
  // déjà prêt en arrivant sur la page : il ne fait pas la fête pour rien
  const avant = useRef(ok)
  const [allume, allumer] = useState(0)
  useEffect(() => {
    if (ok && !avant.current) allumer((n) => n + 1)
    avant.current = ok
  }, [ok])
  return (
    <button key={allume} type="button" className="pc-suite" data-pret={allume > 0 || undefined} data-contour={contour || undefined} data-ecoute={ecoute || undefined} disabled={!ok || attente} aria-busy={attente || undefined} onClick={go}>
      {label}{icone === undefined ? ok && !attente && <ArrowRight aria-hidden="true" /> : icone}
    </button>
  )
}

/** « : », « ? », « ! » et les guillemets ne passent jamais seuls à la ligne. */
const colle = (x: ReactNode) => (typeof x === 'string' ? x.replace(/ ([:;!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0') : x)

/** Le titre d'une page et sa ligne d'aide. Le titre prend le focus en arrivant : VoiceOver le lit. */
export function Titre({ children, sous }: { children: ReactNode; sous?: ReactNode }) {
  const h = useRef<HTMLHeadingElement>(null)
  useEffect(() => { h.current?.focus({ preventScroll: true }) }, [])
  return <>
    <h1 ref={h} tabIndex={-1} className="pc-titre">{colle(children)}</h1>
    {sous && <p className="pc-sous">{colle(sous)}</p>}
  </>
}

const CHATOUILLES = ['Hihi, ça chatouille !', 'Encore une caresse ?', 'Je suis tout doux, hein ?']

/** Mochi et sa bulle. Il suit ce qu'on fait : la bulle change avec la réponse, et il saute quand on le caresse. */
export function Mochi({ image = 'porte-panda', dit, sous, taille = 232, bougeAvec }: {
  image?: string; dit: string; sous?: string; taille?: number
  /** quand cette réponse change, il fait un petit saut */ bougeAvec?: string | null
}) {
  const [caresse, caresser] = useState(0)
  const [saute, sauter] = useState(0)
  useEffect(() => { if (bougeAvec) sauter((n) => n + 1) }, [bougeAvec])
  // après une caresse, il revient à ce qu'il disait
  useEffect(() => {
    if (!caresse) return
    const t = window.setTimeout(() => caresser(0), 2600)
    return () => window.clearTimeout(t)
  }, [caresse])
  const texte = caresse ? CHATOUILLES[(caresse - 1) % CHATOUILLES.length] : dit
  return (
    <div className="pc-ami" style={{ '--ami': `${taille}px` } as React.CSSProperties}>
      <Bulle key={texte} texte={texte} sous={caresse ? undefined : sous} />
      <span className="pc-halo" aria-hidden="true" />
      <span className="pc-ombre" aria-hidden="true" />
      <button type="button" data-calme data-saute={saute + caresse > 0 || undefined} key={`s${saute}-${caresse}`} aria-label="Caresser Mochi" onClick={(e) => {
        tap()
        coeurs(e.currentTarget, 7)
        jouer('geste-calin', 0.5)
        caresser((c) => c + 1)
      }}>
        <img src={`./art/${image}.webp`} alt="" draggable={false} />
      </button>
    </div>
  )
}

export function Bulle({ texte, sous, className = '' }: { texte: string; sous?: string; className?: string }) {
  const [n, setN] = useState(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? texte.length : 0))
  useEffect(() => {
    if (n >= texte.length) return
    const t = window.setTimeout(() => setN((v) => Math.min(texte.length, v + 2)), 20)
    return () => window.clearTimeout(t)
  }, [n, texte])
  return (
    <p className={`pc-bulle ${className}`} role="status">
      <span className="sr-only">{texte}{sous ? ` ${sous}` : ''}</span>
      {/* les lettres à venir gardent leur place : la bulle ne grandit pas pendant qu'il parle */}
      <span aria-hidden="true">{texte.slice(0, n)}<span className="pc-bulle-reste">{texte.slice(n)}</span></span>
      {sous && <small aria-hidden="true">{sous}</small>}
    </p>
  )
}
