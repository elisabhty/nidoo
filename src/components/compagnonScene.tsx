// La prairie du compagnon (maquette d'Elisa, 15 déc. : une scène en plein écran, jusque sous l'heure, sa bulle, et sa
// fiche posée dessus). Le même décor sert d'aperçu dans la boutique, quand on lui essaie quelque chose.
import { useId, useRef, type ReactNode, type Ref } from 'react'
import { elideDe } from '../lib/elision'
import { nextStage, petStage, shopItem } from '../lib/data'
import { tap } from '../lib/haptic'
import { arriveLe } from '../lib/compagnonDates'
import type { NomGesteAnimal } from '../lib/gestesAnimaux'
import type { Pet } from '../lib/types'
import { CareIcon, HandIcon } from './care'
import { PetFigure, useGestes } from './pet'
import { useVieLibre } from './vieLibre'
import { useCompteur } from './envols'
import { jeuAnime, useJeu } from './jeuCompagnon'
import { Art, Nombre } from './ui'

export type Effect = { id: number; kind: 'repas' | 'caresse' | 'friandise' | 'jeu' | 'brosse'; love: number; stars: number; toy?: string }

/** Le haut du ciel, le jour et la nuit : l'heure de l'iPhone s'y écrit en noir ou en blanc (src/lib/bandeDuHaut.ts). */
export const CIEL = ['#D3E8FF', '#262A5C'] as const

/** Le ciel, les deux collines, quelques fleurs ; la nuit, la lune et les étoiles. */
export function Prairie({ nuit, horizon = 64 }: { nuit: boolean; /** la hauteur de l'herbe, en % depuis le haut */ horizon?: number }) {
  const h = horizon
  const id = useId().replace(/:/g, '')
  return (
    <span className="absolute inset-0 block" aria-hidden="true">
      <span className="absolute inset-0 block transition-opacity duration-700" style={{ background: `linear-gradient(180deg, ${CIEL[0]} var(--sat), #E6ECFF 42%, #F5F3FF 72%)` }} />
      <span className="absolute inset-0 block transition-opacity duration-700" style={{ opacity: nuit ? 1 : 0, background: `linear-gradient(180deg, ${CIEL[1]} var(--sat), #32366F 50%, #3F4488 72%)` }} />
      {nuit ? (
        <>
          <span className="lune-respire absolute right-[11%] top-[36%] block h-[34px] w-[34px] rounded-full bg-[#FFF4C9] shadow-[0_0_24px_6px_rgba(255,240,190,0.45)]" />
          <span className="etoile-filante left-[62%] top-[34%]" />
          {[[7, 40], [19, 52], [30, 37], [41, 56], [60, 50], [71, 42], [92, 57], [84, 60]].map(([x, y], i) => (
            <span key={i} className="absolute block h-[3px] w-[3px] rounded-full bg-white" style={{ left: `${x}%`, top: `${y}%`, opacity: 0.5 + (i % 3) * 0.2, animation: `lueur ${2.4 + (i % 3) * 0.7}s ease-in-out ${i * 0.3}s infinite` }} />
          ))}
        </>
      ) : (
        <>
          <span className="absolute right-[-12%] top-[-8%] block aspect-square w-[54%] rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,252,238,0.95) 0%, rgba(255,252,238,0) 68%)' }} />
          <span className="prairie-nuage absolute left-[6%] top-[37%] block h-[24px] w-[25%]"><i /><i /></span>
          <span className="prairie-nuage prairie-nuage-2 absolute right-[5%] top-[42%] block h-[26px] w-[27%]"><i /><i /></span>
        </>
      )}
      <svg viewBox="0 0 393 100" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 block w-full" style={{ height: `${100 - h + 9}%` }}>
        <defs>
          <linearGradient id={`${id}loin`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={nuit ? '#4F6E5E' : '#CFEBBD'} />
            <stop offset="1" stopColor={nuit ? '#40604D' : '#B7DDA1'} />
          </linearGradient>
          <linearGradient id={`${id}pres`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={nuit ? '#4C7A4F' : '#C3E6AB'} />
            <stop offset="1" stopColor={nuit ? '#35593B' : '#9FD083'} />
          </linearGradient>
        </defs>
        <path d="M0 15 Q110 -8 245 10 T393 4 L393 100 L0 100 Z" fill={`url(#${id}loin)`} />
        <path d="M0 26 Q195 6 393 28 L393 100 L0 100 Z" fill={`url(#${id}pres)`} />
      </svg>
      {([[8, 80, '#FFF', '#F5B82E'], [89, 76, '#FFE3EC', '#E77BA0'], [80, 85, '#FFF', '#F5B82E'], [22, 73, '#FFE3EC', '#E77BA0']] as const).map(([x, y, c, coeur], i) => (
        <span key={i} className="absolute block h-[7px] w-[7px] rounded-full" style={{ left: `${x}%`, top: `${y}%`, background: `radial-gradient(circle, ${coeur} 0 32%, ${c} 36%)`, opacity: nuit ? 0.45 : 0.95 }} />
      ))}
    </span>
  )
}

/** Son coin (à gauche) et sa gamelle dorée (à droite), chacun avec son ombre douce sur l'herbe. */
function Affaires({ bed, gold, nuit }: { bed: string | null; gold: boolean; nuit: boolean }) {
  const ombre = nuit ? { filter: 'brightness(0.72) saturate(0.85)' } : undefined
  return (
    <>
      {bed && (
        <span key={bed} className="scene-lit anim-pop absolute block" style={ombre}>
          <span aria-hidden className="absolute inset-x-[6%] bottom-[1%] block h-[9%] rounded-[50%] bg-[#35612B]/30 blur-[5px]" />
          <img src={`./art/${bed.replace(':', '-')}.webp`} alt="" draggable={false} className="relative block w-full" />
        </span>
      )}
      {gold && (
        <span className="scene-gamelle anim-pop absolute block" style={ombre}>
          <span aria-hidden className="absolute inset-x-[4%] bottom-[1%] block h-[10%] rounded-[50%] bg-[#35612B]/30 blur-xs" />
          <img src="./art/shop-gamelle.webp" alt="" draggable={false} className="relative block w-full" />
        </span>
      )}
    </>
  )
}

/** Ce que lui fait chaque geste : il mange, il ferme les yeux sous la main, sa queue bat quand on joue. */
const REPONSES: Record<string, NomGesteAnimal> = { repas: 'mange', friandise: 'mange', caresse: 'content', brosse: 'content', jeu: 'remue' }

/** En haut de sa page : il vit, il parle, et on voit l'effet de chaque geste ; la nuit, il dort sous les étoiles. */
export function SceneCompagnon({ pet, gold, nuit, dort, mot, fx, onFini, onCaresse, enPause = false, place }: {
  pet: Pet; gold: boolean; nuit: boolean; dort: boolean; /** une page est posée dessus (la boutique) : il ne se promène pas pour rien */ enPause?: boolean
  /** ce qu'il dit */ mot: { emoji: string; texte: string }; fx: Effect[]; onFini: (id: number) => void; onCaresse: () => void; place: Ref<HTMLDivElement>
}) {
  const stade = petStage(pet.love).key
  const soin = fx[fx.length - 1]
  // un jouet : il joue pour de vrai (jeuCompagnon.tsx). Les animations réduites : le jouet est posé à côté de lui, comme avant
  const partie = jeuAnime() ? fx.find((e) => e.kind === 'jeu' && e.toy) ?? null : null
  const ou = useRef(0)
  const jeu = useJeu(pet.species, pet.outfit, partie, onFini, ou)
  // le reste du temps, il vit sa vie (vieLibre.tsx) : il se promène, trotte, court après un papillon ; on touche l'herbe, il y va.
  // Une caresse ne l'arrête pas (la main le suit) ; son repas, un jouet, la brosse, si
  const vie = useVieLibre({
    species: pet.species, habille: !!pet.outfit, seul: !dort && !enPause, stop: dort || enPause || fx.some((e) => e.kind !== 'caresse'),
    zone: [-0.5, 0.5], profond: true, nuit, lui: jeu.lui, ombre: jeu.ombre, figure: jeu.figure, ou,
  })
  const gestes = useGestes(!dort && !enPause && fx.length === 0 && !vie.occupe, 1600)
  const sens = partie ? 1 : vie.sens
  return (
    <section aria-label={`La prairie ${elideDe(pet.name)}`} data-bande={CIEL[nuit ? 1 : 0]} className="scene-compagnon relative overflow-hidden"
      onClick={(e) => {
        const p = jeu.lui.current?.parentElement?.getBoundingClientRect()
        if (!p || dort || (e.target as Element).closest('button')) return
        if (vie.trotter(Math.max(-0.6, Math.min(0.6, (e.clientX - p.left - p.width / 2) / p.width)))) tap()
      }}>
      <Prairie nuit={nuit} />
      <Affaires bed={pet.bed} gold={gold} nuit={nuit} />
      <div className="scene-bulle absolute inset-x-0 z-10 flex justify-center px-6">
        <p role="status" className="scene-bulle-flotte max-w-full">
          <span key={mot.texte} className={`anim-pop flex items-center gap-1.5 rounded-[18px] px-3.5 py-2 text-note font-semibold leading-tight shadow-[0_6px_18px_-8px_rgba(29,26,43,0.35)] bg-white/92 text-encre`}>
            <span aria-hidden="true">{mot.emoji}</span> <span className="min-w-0">{mot.texte}</span>
          </span>
        </p>
      </div>
      <div ref={place} className={`scene-place scene-place-${stade} absolute left-1/2 z-10 -translate-x-1/2`}>
        {jeu.habit}
        {/* il traverse la prairie avec son ombre, et la main qui le caresse le suit */}
        <span ref={jeu.lui} className="relative z-[1] block" style={{ transformOrigin: '50% 100%' }}>
          <button data-calme type="button" onClick={onCaresse} className="relative block w-full" aria-label={dort ? `Faire un câlin à ${pet.name}, qui dort` : `Caresser ${pet.name}`}>
            <span aria-hidden className="absolute inset-x-[12%] bottom-[0.5%] block h-[8%]">
              <span ref={jeu.ombre} className="block h-full w-full">
                <span ref={gestes.ombre} className="block h-full w-full rounded-[50%] bg-[#1C3A18]/35 blur-[6px]" />
              </span>
            </span>
            <span ref={gestes.corps} className="block" style={{ transformOrigin: '50% 100%' }}>
              <span ref={jeu.figure} className="block" style={{ transformOrigin: '50% 100%' }}>
                <span className="relative block" style={{ animation: dort ? 'respire 4.6s ease-in-out infinite' : 'respire 3s ease-in-out infinite', transformOrigin: '50% 100%', filter: nuit ? 'brightness(0.88) saturate(0.92)' : undefined }}>
                  {/* il se tourne du côté où il va */}
                  <span className="relative block" style={{ transform: sens < 0 ? 'scaleX(-1)' : undefined, transition: vie.immobile ? undefined : 'transform 0.16s ease' }}>
                  <PetFigure pet={jeu.sansHabit ? { species: pet.species, outfit: null } : pet} yeux={dort ? 'fermes' : 'cligne'} immobile={jeu.immobile || vie.immobile}
                    ordre={jeu.parBonds && partie ? { geste: 'remue', n: `${partie.id}b` } : soin && soin.id !== partie?.id ? { geste: REPONSES[soin.kind] ?? 'content', n: soin.id } : vie.trotte ? { geste: 'remue', n: `t${vie.trotte}` } : null}
                    className="w-full" style={jeu.cache || vie.cache ? { visibility: 'hidden' } : undefined} />
                  {jeu.clip ?? vie.clip}
                  </span>
                </span>
              </span>
            </span>
            {dort && (
              <span aria-hidden className="pointer-events-none absolute right-[6%] top-[2%] block font-rond font-extrabold text-white [text-shadow:0_1px_4px_rgba(20,16,60,0.5)]">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="zzz absolute block" style={{ fontSize: 15 + i * 4, animationDelay: `${i}s`, ['--zx' as string]: `${12 + i * 6}px` }}>z</span>
                ))}
              </span>
            )}
          </button>
          {fx.map((e) => e.id !== partie?.id && <EffectLayer key={e.id} e={e} onDone={() => onFini(e.id)} />)}
        </span>
        {jeu.jouet}
        {vie.papillon}
        {partie && jeu.fete && <span className="pointer-events-none absolute inset-0 z-[4] block"><Merci e={partie} /></span>}
      </div>
    </section>
  )
}

const HUMEURS = {
  affame: { mot: 'Affamé', classe: 'bg-[#FFF1D3] text-[#8A5A05]', point: '#E9A21B' },
  impatient: { mot: 'Impatient', classe: 'bg-teinte-doux text-teinte-fonce', point: '#6840CC' },
  comble: { mot: 'Comblé', classe: 'bg-vert-doux text-vert-fonce', point: '#2E9E6B' },
  endormi: { mot: 'Endormi', classe: 'bg-[#E4E5F6] text-[#3F4488]', point: '#5A5CA6' },
} as const
export type Humeur = keyof typeof HUMEURS

/** Sa fiche, posée sur la prairie : qui il est, son humeur, et l'amour qui le fait grandir. */
export function FicheCompagnon({ pet, humeur }: { pet: Pet; humeur: Humeur }) {
  // les cœurs gagnés volent jusqu'ici (src/lib/envol.ts) : l'amour attend leur arrivée pour monter, et la barre avec lui
  const { vu: amour, saut } = useCompteur(pet.love, 'amour')
  const stade = petStage(pet.love)
  const suite = nextStage(amour)
  const debut = petStage(amour)
  const progression = suite ? Math.max(0, Math.min(100, Math.round(((amour - debut.min) / (suite.min - debut.min)) * 100))) : 100
  const h = HUMEURS[humeur]
  const depuis = arriveLe(pet.adopted_at)
  return (
    <section aria-label={`${pet.name}, sa fiche`} className="scene-fiche relative z-20 mx-4 rounded-[28px] border border-white bg-white/90 p-4 shadow-[0_14px_34px_-14px_rgba(43,30,70,0.28)] backdrop-blur-xl">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="min-w-0 truncate font-rond text-titre1 leading-[1.1]">{pet.name}</h1>
          <span key={stade.key} className="anim-pop shrink-0 rounded-full bg-teinte-doux px-2.5 py-0.5 text-mini font-bold text-teinte-fonce">{stade.label}</span>
        </div>
        <span key={humeur} className={`anim-pop flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-mini font-bold ${h.classe}`}>
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: h.point }} aria-hidden="true" /> {h.mot}
        </span>
      </div>
      <p className="mt-0.5 text-note text-brume">Compagnon de la famille · {depuis.charAt(0).toUpperCase() + depuis.slice(1)}</p>
      <div className="mt-3 rounded-[18px] bg-doux px-3.5 py-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-note text-brume">
          <span className="flex items-center gap-1 font-bold text-[#C2437A]">
            <span key={saut} data-cible="amour" className={saut ? 'etoile-saute inline-flex' : 'inline-flex'}><Art name="picto-coeur" size={17} /></span> <span><Nombre n={amour} /> d’amour</span>
          </span>
          <span className="text-mini">{suite ? <>encore <span className="whitespace-nowrap"><Nombre n={suite.min - amour} />{'\u00A0'}<Art name="picto-coeur" size={13} alt="cœurs" className="picto-texte inline-block" /></span> pour devenir {suite.label.toLowerCase()}</> : 'tout l’amour du monde'}</span>
        </div>
        <div role="progressbar" aria-label="Croissance du compagnon" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progression} className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#FBE0EA]">
          <div className="h-full min-w-2.5 rounded-full transition-[width] duration-700 ease-ressort" style={{ width: `${progression}%`, background: 'linear-gradient(90deg, #E5608F, #F59AB8)' }} />
        </div>
      </div>
    </section>
  )
}

/** L'aperçu de la boutique : lui, dans sa prairie, avec ce qu'on essaie. */
export function ApercuCompagnon({ pet, outfit, bed, gold, jouet = null, gamelle = false }: { pet: Pet; outfit: string | null; bed: string | null; gold: boolean; /** un jouet posé à côté de lui */ jouet?: string | null; /** sa gamelle, pleine */ gamelle?: boolean }) {
  return (
    <div className="scene-apercu relative overflow-hidden rounded-[22px] shadow-carte" role="img" aria-label={`${pet.name}${outfit ? `, avec ${shopItem(outfit)?.name.toLowerCase()}` : ''}${bed ? `, ${shopItem(bed)?.name.toLowerCase()} à côté` : ''}`}>
      <Prairie nuit={false} horizon={58} />
      <Affaires bed={bed} gold={gold && !jouet && !gamelle} nuit={false} />
      {jouet && <span key={jouet} className="scene-jouet anim-pop absolute block"><Art name={shopItem(jouet)?.art ?? 'jeu-balle'} size={52} /></span>}
      {gamelle && !jouet && <span className="scene-jouet anim-pop absolute block"><CareIcon k="compagnon" size={54} /></span>}
      <span className="scene-apercu-lui absolute z-10 block -translate-x-1/2">
        <span aria-hidden className="absolute inset-x-[12%] bottom-[0.5%] block h-[8%] rounded-[50%] bg-[#1C3A18]/30 blur-[4px]" />
        <span key={outfit ?? 'sans'} className="anim-essai block"><PetFigure pet={{ species: pet.species, outfit }} yeux="cligne" className="w-full" /></span>
      </span>
    </div>
  )
}

/** La brosse (dessinée, comme la gamelle). */
export function BrosseIcon({ size = 32 }: { size?: number | string }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <defs>
        <linearGradient id="brosse-bois" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E9B98A" />
          <stop offset="1" stopColor="#C88850" />
        </linearGradient>
      </defs>
      <g transform="rotate(-38 24 24)">
        {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${19.4 + i * 4.3} 27 v7.6`} stroke="#6E9BE8" strokeWidth="2.5" strokeLinecap="round" />)}
        <path d="M2.6 21.4c0-2 1.5-3.4 3.4-3.4h8.4c2 0 3.2-1.8 5.6-1.8h19c4 0 6.8 2.6 6.8 6s-2.8 6-6.8 6H20c-2.4 0-3.6-1.9-5.6-1.9H6c-1.9 0-3.4-2.2-3.4-4.9z" fill="url(#brosse-bois)" />
        <path d="M18.4 26h21.8c1.8 0 3.2-.6 4.2-1.7-.6 2.4-3 4-5.6 4H20c-1.3 0-2.2-.6-3.1-1.1z" fill="#A8693A" opacity="0.5" />
        <path d="M22 19.2h15.5" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.7" strokeLinecap="round" />
        <circle cx="6.8" cy="21.7" r="1.3" fill="#A8693A" />
      </g>
    </svg>
  )
}

/** L'effet d'un geste sur le compagnon : la gamelle, la main, la friandise, le jouet, la brosse, puis l'amour gagné. */
function EffectLayer({ e, onDone }: { e: Effect; onDone: () => void }) {
  return (
    <span className="pointer-events-none absolute inset-0 block" style={{ animation: 'apparait 2.8s ease both' }} onAnimationEnd={(ev) => ev.target === ev.currentTarget && onDone()}>
      {e.kind === 'repas' && (
        <span className="absolute bottom-[-4%] left-[62%] block w-[46%]" style={{ animation: 'pop 0.45s var(--ressort) both' }}>
          <CareIcon k="compagnon" size="100%" />
        </span>
      )}
      {e.kind === 'caresse' && (
        <span className="absolute left-[20%] top-[-16%] block w-[60%] drop-shadow-[0_2px_4px_rgba(29,26,43,0.3)]" style={{ animation: 'caresse 0.62s ease-in-out 3' }}>
          <HandIcon size="100%" />
        </span>
      )}
      {e.kind === 'brosse' && (
        <span className="absolute left-[34%] top-[34%] block w-[56%] drop-shadow-[0_2px_4px_rgba(29,26,43,0.3)]" style={{ animation: 'brosse 0.7s ease-in-out 3' }}>
          <BrosseIcon size="100%" />
        </span>
      )}
      {e.kind === 'friandise' && <img src="./art/shop-friandises.webp" alt="" className="absolute right-[-30%] top-[8%] w-[44%]" style={{ animation: 'pop 0.5s var(--ressort) both' }} />}
      {e.kind === 'jeu' && e.toy && <img src={`./art/${shopItem(e.toy)?.art ?? 'jeu-balle'}.webp`} alt="" className="absolute bottom-[-2%] left-[-34%] w-[42%]" style={{ animation: 'rebond 0.6s var(--ressort) 3' }} />}
      <Merci e={e} attente={0.7} />
    </span>
  )
}

/** L'amour gagné : trois cœurs, et ce que ça rapporte. */
function Merci({ e, attente = 0 }: { e: Effect; attente?: number }) {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <img key={i} src="./art/geste-coeur.webp" alt="" className="absolute left-[32%] top-[0%] w-[36%]" style={{ animation: `jaillit 1.3s ease-out ${attente + i * 0.22}s both`, ['--jx' as string]: `${(i - 1) * 90}%` }} />
      ))}
      {(e.love > 0 || e.stars > 0) && (
        <span className="absolute bottom-[58%] left-[112%] flex w-max items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[14px] font-bold shadow-[0_4px_12px_rgba(29,26,43,0.22)]" style={{ animation: `gain 1.8s ease-out ${attente + 0.2}s both` }}>
          {e.love > 0 && (
            <span className="flex items-center gap-0.5 text-[#C2437A]">
              +{e.love} <Art name="picto-coeur" size={15} />
            </span>
          )}
          {e.stars > 0 && (
            <span className="flex items-center gap-0.5 text-[#7A5200]">
              +{e.stars} <img src="./art/picto-etoile.webp" alt="" className="h-[15px] w-[15px]" />
            </span>
          )}
        </span>
      )}
    </>
  )
}
