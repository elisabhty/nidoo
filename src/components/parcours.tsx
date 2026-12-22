// Le parcours d'arrivée, un seul monde (Elisa, 17 déc. : « l'onboarding actuel n'est pas assez UI/UX […] pas homogène
// niveau couleur, niveau tout »). Toutes ses pages, de la découverte à « C'est prêt », sont posées dans ce cadre : le
// même ciel étoilé, la même barre de lumière, le titre et le bouton toujours au même endroit. Seul le milieu change.
import { ArrowRight, ChevronLeft, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { coeurs } from '../lib/fete'
import { tap } from '../lib/haptic'
import { activerSons, jouer, sonsActives } from '../lib/sons'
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

/** Le ciel du film « Découvrir mon nid ». `pas` : où on en est ; les étoiles glissent un peu à chaque étape. */
export function Ciel({ pas = 0, nuit = 0 }: { pas?: number; /** la nuit noire par-dessus, de 0 à 1 */ nuit?: number }) {
  return (
    <div className="pc-ciel" data-bande={nuit > 0.5 ? '#231560' : '#793ae3'} aria-hidden="true" style={{ '--pas': pas } as React.CSSProperties}>
      <span className="pc-minuit" style={{ opacity: nuit }} />
      {/* peu d'étoiles derrière les textes : une étoile au bout d'un mot se lit comme un point */}
      <div className="pc-voie"><div className="pc-etoiles">
        {ETOILES.map((e, i) => (
          <i key={i} data-vie={e.vie || undefined} data-or={e.or || undefined}
            style={{ left: `${e.x}%`, top: `${e.y}%`, '--t': `${e.or ? e.t + 0.8 : e.t}px`, '--o': e.o, '--d': `${e.d}s`, '--r': `${e.r}s` } as React.CSSProperties} />
        ))}
      </div></div>
      {/* une étoile file quand on avance (une fois sur trois : elle reste une surprise) */}
      <span key={pas} className="pc-filante" data-passe={(pas > 0 && pas % 3 === 1) || undefined} />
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
  /** autre chose à la place du bouton (« Continuer avec Apple », « Continuer avec Google ») */
  remplace?: ReactNode
}

export function Parcours({ etape, pas, part, partTexte, sens = 'suite', retour, retourLabel = 'Retour', retourIcone, retourOff, pied, piedAvant, corps, recit = false, parDessus, label, feuilles, liste = false, fond, scene, nuit = 0, children }: {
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
  /** la nuit noire, de 0 à 1 */ nuit?: number
  /** les feuilles ouvertes depuis la page */ feuilles?: ReactNode
  children: ReactNode
}) {
  const cadre = parDessus ? { role: 'dialog', 'aria-modal': true, 'aria-label': label } as const : {}
  return (
    <DansLeParcours.Provider value>
    <div data-feuilles data-parcours data-etape={etape} data-liste={liste || undefined} data-fond-clavier={nuit > 0.5 ? '#17104a' : '#2e1b7b'} className={`pc ${parDessus ? 'pc-par-dessus' : ''} ${parDessus === 'fondu' ? 'anim-fondu' : ''}`} {...cadre}>
      <Ciel pas={pas} nuit={nuit} />
      {fond}
      <header className="pc-tete">
        {retour
          ? <button type="button" className="pc-rond" onClick={retour} disabled={retourOff} aria-label={retourLabel}>{retourIcone ?? <ChevronLeft aria-hidden="true" />}</button>
          : <span aria-hidden="true" />}
        {part === null || part === undefined
          ? <img className="pc-logo" src="./art/accueil/nidoo.svg" alt="Nidoo" />
          : <div className="pc-barre" role="progressbar" aria-label="Ton arrivée dans Nidoo" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)} aria-valuetext={partTexte}>
              <i key={`${etape}`} style={{ width: `${Math.max(2, part * 100)}%` }} />
            </div>}
        <BoutonSon />
      </header>
      <div ref={corps} className="pc-corps">
        {scene}
        <div key={etape} className={`pc-page ${recit ? 'pc-recit' : ''}`} data-etape={etape} data-sens={sens}>{children}</div>
      </div>
      {pied !== undefined && (
        <footer className="pc-pied">
          {piedAvant}
          {pied ? pied.remplace ?? <Suite {...pied} /> : <div aria-hidden="true" style={{ minHeight: 60 }} />}
          <div className="pc-second">
            {pied?.second && (
              <button type="button" className={`pc-lien ${pied.second.classe ?? ''}`} disabled={pied.second.off} onClick={pied.second.go}>{pied.second.icone}{pied.second.label}</button>
            )}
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

/** Le titre d'une page et sa ligne d'aide. Le titre prend le focus en arrivant : VoiceOver le lit. */
export function Titre({ children, sous }: { children: ReactNode; sous?: ReactNode }) {
  const h = useRef<HTMLHeadingElement>(null)
  useEffect(() => { h.current?.focus({ preventScroll: true }) }, [])
  return <>
    <h1 ref={h} tabIndex={-1} className="pc-titre">{children}</h1>
    {sous && <p className="pc-sous">{sous}</p>}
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
