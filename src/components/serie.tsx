import { useEffect, useId, useRef, useState } from 'react'
import { useHome } from '../lib/store'
import { etoilesAVenir, joursDeSuite, prochainPalier, serieDe, type Serie } from '../lib/serie'
import { Sheet } from './ui'
import { ClipPandaJoue, clipPanda, type ClipPanda } from './clipPanda'
import { coeurs, confettis } from '../lib/fete'
import { success, tap } from '../lib/haptic'
import { jouer } from '../lib/sons'

/** Revenir chaque jour (Elisa, 5 déc., inspirée de Cozy Couples) : la flamme de la série, la semaine cochée, et
 *  l'étoile du jour qui grandit avec la série. Jamais de reproche : un jour manqué, la série repart, les étoiles restent. */

/** La flamme, dessinée (pas d'emoji) : vive, éteinte (grise, tant qu'aujourd'hui n'a pas compté) ou voilée (blanche
 *  transparente, pour les jours pas encore faits sur le fond violet). */
export function Flamme({ size = 20, eteinte = false, voile = false, className = '' }: { size?: number; eteinte?: boolean; voile?: boolean; className?: string }) {
  const id = useId().replace(/:/g, '')
  const [o1, o2, i1, i2] = voile
    ? ['rgba(255,255,255,0.45)', 'rgba(255,255,255,0.38)', 'rgba(255,255,255,0.18)', 'rgba(255,255,255,0.12)']
    : eteinte
      ? ['#C9C3D6', '#A9A2B8', '#ECE9F2', '#DAD5E3']
      : ['#FFA02E', '#FF5A1F', '#FFE1B0', '#FFB27A']
  return (
    <svg viewBox="0 0 32 40" width={size * 0.8} height={size} className={`shrink-0 ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={`f${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={o1} />
          <stop offset="1" stopColor={o2} />
        </linearGradient>
        <linearGradient id={`c${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={i1} />
          <stop offset="1" stopColor={i2} />
        </linearGradient>
      </defs>
      <path
        fill={`url(#f${id})`}
        d="M16 1.5c1.3 5.4 6.6 8.8 8.7 13.7 2.6 6 .8 12.9-4.1 16.9A12.3 12.3 0 0 1 3.9 27.8c-.9-4.3.6-8.2 3.3-11.4.3 2.7 1.5 4.6 3.5 5.7-.8-7.4 2-14.6 5.3-20.6z"
      />
      <path fill={`url(#c${id})`} d="M16.9 18.4c.6 2.9 3.7 4.5 4.4 7.5.8 3.5-1.7 6.8-5.3 7.1-3.4.3-6.2-2.4-5.9-5.8.2-1.9 1.2-3.4 2.5-4.5 0 1.4.6 2.5 1.5 3.1-.3-2.8.9-5.4 2.8-7.4z" />
    </svg>
  )
}

const NOMS_JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']

/** La semaine, du lundi au dimanche, en flammes sur le fond violet (comme les niveaux de Requête) : allumée quand le jour
 *  a compté, entourée de jaune aujourd'hui, en pointillés pour les jours à venir. Le jour où l'étoile du jour grandit
 *  (+2 aux 3 jours de suite, +3 aux 7), si l'on revient d'ici là, porte une étoile dorée (Elisa, 8 déc.). */
export function Semaine({ serie }: { serie: Serie }) {
  const etoiles = etoilesAVenir(serie)
  return (
    <ol className="serie-semaine" aria-label="Cette semaine">
      {serie.semaine.map((j, i) => {
        const palier = etoiles.get(j.cle)
        return (
        <li
          key={j.cle}
          className={`${j.fait ? 'fait' : j.avenir ? 'avenir' : ''} ${j.ajd ? 'ajd' : ''} ${palier ? 'palier' : ''}`}
          style={{ ['--d' as string]: i }}
          aria-label={`${NOMS_JOURS[i]}${j.ajd ? ', aujourd’hui' : ''} : ${j.fait ? 'flamme allumée' : j.avenir ? 'à venir' : 'pas de flamme'}${palier ? `, l’étoile du jour passe à +${palier} si tu reviens chaque jour d’ici là` : ''}`}
        >
          <i aria-hidden="true">
            {palier ? <img src="./art/picto-etoile.webp" alt="" className="serie-palier-etoile" /> : <Flamme size={21} voile={!j.fait} />}
          </i>
          <small aria-hidden="true">{j.lettre.charAt(0)}</small>
        </li>
        )
      })}
    </ol>
  )
}

/** Panda qui tient la flamme du jour (sa pose « porte », la flamme dans ses pattes) ; on peut le caresser. Avec une
 *  vidéo (clipPanda.tsx) : son dessin arrive, puis la vidéo prend sa place (la flamme s'allume, ou il jongle) et rend la
 *  main au dessin, la flamme dans les pattes. */
function PandaFlamme({ eteinte = false, onCaresse, clip = null }: { eteinte?: boolean; onCaresse?: () => void; clip?: { c: ClipPanda; flammeAuDebut: boolean } | null }) {
  const calme = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [phase, setPhase] = useState<'sans' | 'avant' | 'joue' | 'fondu' | 'apres'>(clip && !calme ? 'avant' : 'sans')
  return (
    <button
      type="button"
      data-calme
      aria-label="Caresser Panda"
      className={`serie-scene ${phase === 'sans' ? '' : `avec-clip clip-${phase} ${clip?.flammeAuDebut ? 'flamme-avant' : ''}`}`}
      onClick={(e) => {
        tap()
        coeurs(e.currentTarget, 8)
        const img = e.currentTarget.querySelector('img')
        img?.classList.remove('panda-saute')
        void (img as HTMLElement | null)?.offsetWidth
        img?.classList.add('panda-saute')
        onCaresse?.()
      }}
    >
      <img src="./art/porte-panda.webp" alt="" width={316} height={386} className="serie-panda" draggable={false} />
      <span className="serie-tenue">
        <Flamme size={60} eteinte={eteinte} />
      </span>
      {clip && (phase === 'avant' || phase === 'joue' || phase === 'fondu') && (
        <ClipPandaJoue clip={clip.c} attente={720} onDebut={() => setPhase('joue')} onFondu={() => setPhase('fondu')} onFin={() => setPhase('apres')} />
      )}
    </button>
  )
}

/** Ma série, relue à chaque étoile gagnée (dans star_log : rien de nouveau à garder). */
export function useSerie(): Serie | null {
  const { state, api } = useHome()
  const fid = state?.family.id
  const mid = state?.me.id
  const etoiles = state?.family.stars
  const [serie, setSerie] = useState<Serie | null>(null)
  useEffect(() => {
    if (!fid || !mid) return
    let vivant = true
    api
      .joursEtoiles(fid, mid)
      .then((d) => vivant && setSerie(serieDe(d)))
      .catch(() => undefined)
    return () => {
      vivant = false
    }
  }, [api, fid, mid, etoiles])
  return serie
}

/** La pastille de l'accueil, à côté des étoiles. */
export function PastilleSerie({ serie, onClick }: { serie: Serie; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="presse flex min-h-11 items-center gap-1 rounded-full bg-[#FFEEE4] px-2.5 text-[17px] font-bold tabular-nums text-[#7A3413]"
      aria-label={`${joursDeSuite(serie.jours)}. Ta série`}
    >
      <Flamme size={21} eteinte={!serie.aujourdhui} className={serie.aujourdhui ? 'serie-pastille-flamme' : ''} />
      <span key={serie.jours} className="anim-pop inline-block">
        {serie.jours}
      </span>
    </button>
  )
}

const PALIERS = [
  { de: 1, texte: '1 ou 2 jours de suite', gain: 1 },
  { de: 3, texte: 'Dès 3 jours de suite', gain: 2 },
  { de: 7, texte: 'Dès 7 jours de suite', gain: 3 },
]

/** Ce que dit Panda quand on le caresse, les jours de flamme. */
const MOTS_DE_PANDA = ['Hihi, ça chatouille !', 'Elle est belle, notre flamme !', 'On revient demain ?', 'Tu es là, ça me fait plaisir !']

/** « Ta série » : la scène de Panda en haut, sur le violet de l'accueil, puis les paliers de l'étoile du jour. */
export function SerieSheet({ serie, onClose }: { serie: Serie; onClose: () => void }) {
  const ici = serie.jours >= 7 ? 2 : serie.jours >= 3 ? 1 : 0
  const [mot, setMot] = useState(-1)
  return (
    <Sheet title="Ta série" onClose={onClose}>
      <div className="ob serie-carte">
        <div className="flex items-center gap-3 text-left">
          <PandaFlamme eteinte={!serie.aujourdhui} onCaresse={() => setMot((m) => m + 1)} />
          <div className="min-w-0 flex-1">
            <p className="text-[26px] font-extrabold leading-[1.08] tracking-[-0.02em]">
              {serie.jours ? (
                <>
                  <span className="serie-jaune">{serie.jours} jour{serie.jours > 1 ? 's' : ''}</span> de suite
                </>
              ) : (
                'Ta série commence aujourd’hui'
              )}
            </p>
            <p key={mot} className={`mt-1.5 text-sous font-semibold text-white/85 ${mot >= 0 ? 'bulle-rebond' : ''}`} aria-live="polite">
              {mot >= 0 ? MOTS_DE_PANDA[mot % MOTS_DE_PANDA.length] : serie.aujourdhui ? 'Ta flamme du jour est allumée. À demain !' : serie.jours ? 'Passe à la maison aujourd’hui pour continuer.' : 'Chaque jour où tu passes à la maison compte.'}
            </p>
          </div>
        </div>
        <div className="mt-4">
          <Semaine serie={serie} />
        </div>
      </div>
      {serie.record > serie.jours && <p className="mt-2.5 px-1 text-note text-brume">Ta plus longue série : {joursDeSuite(serie.record)}.</p>}

      <p className="entete mt-5 px-1!">L’étoile du jour</p>
      <div className="groupe">
        {PALIERS.map((p, i) => (
          <div key={p.de} className={`flex min-h-[52px] items-center gap-3 px-4 ${i < PALIERS.length - 1 ? 'border-b border-trait' : ''}`}>
            <Flamme size={20} eteinte={i > ici} />
            <p className={`flex-1 text-corps ${i === ici ? 'font-bold' : ''}`}>{p.texte}</p>
            <span className={`flex items-center gap-1 text-appel font-semibold ${i === ici ? 'text-[#8A5200]' : 'text-brume'}`}>
              +{p.gain} <img src="./art/picto-etoile.webp" alt="" className="h-[17px] w-[17px]" />
              <span className="sr-only">par jour</span>
            </span>
          </div>
        ))}
      </div>
      <p className="mt-3 px-1 text-note leading-snug text-brume">
        Elle arrive toute seule quand tu passes à la maison, une fois par jour, pour toute la famille. Chaque étoile gagnée
        fait compter la journée. Un jour sans passer ? La série repart le lendemain, et tes étoiles restent.
      </p>
    </Sheet>
  )
}

/** Le moment du jour, en plein écran, une fois par jour (comme la flamme du jour de Requête) : le violet de l'accueil,
 *  Panda arrive et sa flamme s'allume, « Bravo ! », la semaine en flammes, l'étoile gagnée, des confettis. */
export function SerieDuJour({ gain, jours, serie: lue, prenom, onClose }: { gain: number; jours: number; serie: Serie | null; prenom: string; onClose: () => void }) {
  const titre = useId()
  const cadre = useRef<HTMLDivElement>(null)
  const [mot, setMot] = useState(-1)
  useEffect(() => {
    cadre.current?.focus({ preventScroll: true })
    success()
    const t1 = window.setTimeout(() => confettis(), 420)
    const t2 = window.setTimeout(() => jouer('etoiles', 0.6), 820)
    return () => (window.clearTimeout(t1), window.clearTimeout(t2))
  }, [])
  // la série relue peut avoir un temps de retard sur l'étoile qu'on vient de prendre : aujourd'hui compte
  const serie = lue && { ...lue, jours, aujourdhui: true, semaine: lue.semaine.map((j) => (j.ajd ? { ...j, fait: true } : j)) }
  const suite = prochainPalier(jours)
  const reste = serie ? serie.semaine.filter((j) => j.avenir).length : 0
  // le jour de l'étoile, s'il tombe cette semaine : on le nomme
  const jourPalier = serie && suite ? serie.semaine.findIndex((j) => etoilesAVenir(serie).get(j.cle) === suite.gain) : -1
  // la série complète (Elisa, 5 déc. : « une vidéo pour le jour allumé et la série complète ») : toute la semaine du
  // lundi au dimanche en flammes, ou 7, 14, 21… jours de suite
  const semaineEnFeu = !!serie && serie.semaine.every((j) => j.fait)
  const complete = semaineEnFeu || jours % 7 === 0
  const [clip] = useState(() => {
    const c = clipPanda(complete ? 'semaine' : 'jour')
    return c ? { c, flammeAuDebut: complete } : null
  })
  return (
    <div data-sortie="fondu" ref={cadre} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titre} className="ob serie-ecran outline-hidden" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className="serie-ecran-in">
        <PandaFlamme clip={clip} onCaresse={() => setMot((m) => m + 1)} />
        <p key={mot} className={`serie-bravo ${mot >= 0 ? 'bulle-rebond' : ''}`} aria-hidden="true">
          {mot >= 0 ? MOTS_DE_PANDA[mot % MOTS_DE_PANDA.length] : `Bravo ${prenom} !`}
        </p>
        <h2 id={titre} className="serie-titre">
          {semaineEnFeu ? (
            <>
              Ta semaine est <em>en feu</em> !
            </>
          ) : jours === 1 ? (
            lue && lue.record > 0 ? (
              <>
                C’est <em>reparti</em> !
              </>
            ) : (
              <>
                Ta série <em>commence</em> !
              </>
            )
          ) : (
            <>
              <em>
                {jours} jours
              </em>{' '}
              de suite !
            </>
          )}
        </h2>
        <p className="serie-sous">{semaineEnFeu ? '7 jours sur 7, bravo !' : complete ? 'Une semaine entière, bravo !' : 'Ta flamme du jour est allumée'}</p>
        {serie && (
          <div className="mt-5">
            <Semaine serie={serie} />
          </div>
        )}
        <p className="serie-gain">
          +{gain} <img src="./art/picto-etoile.webp" alt="" className="h-6 w-6" /> pour la maison
        </p>
        <p className="serie-phrase">
          {suite && jourPalier >= 0 ? (
            <>
              Dès <b className="serie-jaune">{NOMS_JOURS[jourPalier]}</b> ({suite.jours} jours de suite), c’est <b className="serie-jaune">+{suite.gain}</b> chaque jour.
            </>
          ) : suite ? (
            <>
              Dès <b className="serie-jaune">{suite.jours} jours</b> de suite, c’est <b className="serie-jaune">+{suite.gain}</b> chaque jour.
            </>
          ) : reste ? (
            <>
              Encore <b className="serie-jaune">{reste}</b> flamme{reste > 1 ? 's' : ''} à allumer cette semaine.
            </>
          ) : (
            'Toute la semaine en feu, bravo !'
          )}
        </p>
      </div>
      <button type="button" className="serie-ok" onClick={onClose}>
        Continuer
      </button>
    </div>
  )
}
