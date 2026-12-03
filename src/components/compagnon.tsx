import { BedDouble, BookOpen, Carrot, Check, ChevronRight, Compass, Drama, Feather, Flower2, Frown, Heart, HeartHandshake, Leaf, Lightbulb, Lock, Moon, Mountain, PawPrint, Search, Shield, Snowflake, Sprout, Star, Users, Volume2, Zap, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { clipDe } from '../lib/clips'
import { CARACTERES, FOOD, LOVE, nextStage, PET_COST, petStage, SHOP, shopItem, SPECIES, type Shop } from '../lib/data'
import { success, tap, warn } from '../lib/haptic'
import { confettis } from '../lib/fete'
import { rebond } from '../lib/rebond'
import { jouer, precharger, sonCompagnon } from '../lib/sons'
import { useHome } from '../lib/store'
import type { Pet } from '../lib/types'
import { todayKey } from '../lib/util'
import { animalMood, BagIcon, CareIcon, HandIcon, hungerOf, pettedToday, useCare, usePet } from './care'
import type { AchatCible } from './centre'
import { ClipCompagnon, type Controle } from './clipCompagnon'
import { PetFigure, useGestes } from './pet'
import { Art, Btn, Etoiles, Page } from './ui'

// Le compagnon de la famille : on le choisit parmi huit animaux, qui ont chacun leur prénom (Moka, Biscuit, Glaçon…),
// et il grandit avec l'amour qu'on lui donne (bébé, puis jeune, puis adulte).

type Effect = { id: number; kind: 'repas' | 'caresse' | 'friandise' | 'jeu'; love: number; stars: number; toy?: string }

export function CompagnonPage({ onClose, onShop }: { onClose: () => void; onShop: (shop: Shop, achat?: AchatCible) => void }) {
  const { state } = useHome()
  // le moment de l'adoption : « Bienvenue dans la famille ! » (Elisa, 21 novembre)
  const [bienvenue, setBienvenue] = useState<{ species: string; name: string } | null>(null)
  return (
    <>
      <Page title={state.pet ? state.pet.name : 'Choisir un compagnon'} onClose={onClose} trailing={<StarsPill />} scrollKey={state.pet ? 'compagnon' : 'adoption'}>
        {state.pet ? <PetView pet={state.pet} onShop={onShop} /> : <Adopt onAdopte={setBienvenue} />}
      </Page>
      {bienvenue && <Bienvenue {...bienvenue} onMaison={onClose} onRester={() => setBienvenue(null)} />}
    </>
  )
}

export function StarsPill() {
  const { state } = useHome()
  return (
    <span className="verre flex h-10 items-center gap-1.5 rounded-full pl-2 pr-3.5 text-appel font-semibold" aria-label={`${state.family.stars} étoiles`}>
      <Etoiles n={state.family.stars} taille={24} />
    </span>
  )
}

// ───────── Choisir son compagnon ─────────

const ICONES_TRAITS: Record<string, LucideIcon> = {
  Joueur: PawPrint, Curieux: Search, Câlin: Heart, Loyal: Heart, Énergique: Zap, Protecteur: Shield, Paisible: Leaf, Affectueux: Heart, Gourmand: Carrot,
  Intelligent: Lightbulb, Aventurier: Compass, Créatif: Star, Serein: Leaf, Bienveillant: HeartHandshake, Positif: Sprout, Tranquille: Moon, Doux: Feather,
  Dormeur: BedDouble, Explorateur: Compass, Sociable: Users, Patient: Snowflake, Conseiller: BookOpen,
}
const ICONES_TITRES: Record<string, LucideIcon> = { chat: Search, chien: Heart, lapin: Leaf, renard: Drama, panda: Flower2, koala: Heart, pingouin: Mountain, hibou: BookOpen }

/** Un petit saut avec un mouvement de tête (Web Animations : fluide, sans recréer l'image). */
function sautille(el: Element | null | undefined) {
  if (!el || typeof (el as HTMLElement).animate !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  ;(el as HTMLElement).animate(
    [
      { transform: 'translateY(0) rotate(0deg) scale(1)' },
      { transform: 'translateY(2px) rotate(0deg) scale(1.05, 0.94)', offset: 0.12 },
      { transform: 'translateY(-16px) rotate(-7deg) scale(0.97, 1.04)', offset: 0.38 },
      { transform: 'translateY(0) rotate(5deg) scale(1.04, 0.96)', offset: 0.64 },
      { transform: 'translateY(-4px) rotate(-3deg) scale(1)', offset: 0.8 },
      { transform: 'translateY(0) rotate(0deg) scale(1)' },
    ],
    { duration: 720, easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)' },
  )
}

function Adopt({ onAdopte }: { onAdopte: (x: { species: string; name: string }) => void }) {
  const { state, run } = useHome()
  const [species, setSpecies] = useState('chat')
  const sp = SPECIES.find((x) => x.key === species)!
  const c = CARACTERES[species]
  const missing = PET_COST - state.family.stars
  // son prénom vient avec lui (Elisa, 26 novembre : « le nom est déjà donné »)
  const shown = sp.prenom
  const figure = useRef<HTMLSpanElement>(null)
  const TitreIcone = ICONES_TITRES[species] ?? Heart
  // leurs petits cris, prêts à partir dès le premier toucher
  useEffect(() => precharger(...SPECIES.map((x) => sonCompagnon(x.key))), [])

  const choisir = (key: string, el: Element) => {
    tap()
    jouer(sonCompagnon(key))
    rebond(el.querySelector('[data-figure]'), 1)
    setSpecies(key)
    window.requestAnimationFrame(() => sautille(figure.current))
  }

  return (
    <div className="px-4">
      {/* son caractère, en grand : on sait tout de suite qui on adopte */}
      <section className="relative overflow-hidden rounded-[22px] p-3.5 transition-colors duration-300" style={{ background: `linear-gradient(165deg, ${c.fond} 0%, #FFFFFF 135%)` }} aria-live="polite">
        <button
          type="button"
          onClick={() => {
            tap()
            jouer(sonCompagnon(species))
            sautille(figure.current)
          }}
          className="presse absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full bg-white/80"
          style={{ color: c.encre }}
          aria-label={`Écouter le ${sp.name.toLowerCase()}`}
        >
          <Volume2 size={18} strokeWidth={2.4} />
        </button>
        <div className="flex items-center gap-3.5">
          <span ref={figure} className="compagnon-figure block shrink-0" style={{ transformOrigin: '50% 100%' }}>
            <PetFigure pet={{ species, outfit: null }} className="w-full" />
          </span>
          <div className="min-w-0 flex-1 pr-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-note font-bold" style={{ color: c.encre }}>
              <TitreIcone size={14} strokeWidth={2.6} /> {c.titre}
            </span>
            <p key={`${species}-${shown}`} className="anim-entre mt-1.5 font-rond text-titre3 leading-tight text-encre">
              {shown} est très {c.adjectif}
            </p>
            <p className="mt-1 text-note text-encre/75">{c.texte}</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {c.traits.map((t, i) => {
            const I = ICONES_TRAITS[t] ?? Star
            return (
              <span key={`${species}-${t}`} className="ligne-arrive-pop inline-flex items-center gap-1.5 rounded-full bg-white/85 py-1 pl-2 pr-3 text-note font-semibold text-encre" style={{ animationDelay: `${i * 60}ms` }}>
                <I size={14} strokeWidth={2.5} style={{ color: c.encre }} /> {t}
              </span>
            )
          })}
        </div>
      </section>

      <h2 id="choix-animaux" className="mb-2 mt-4 px-1 font-rond text-corps font-extrabold">Les compagnons</h2>
      <div className="compagnon-choix" role="group" aria-labelledby="choix-animaux">
        {SPECIES.map((x) => {
          const on = x.key === species
          return (
            <button
              key={x.key}
              onClick={(e) => choisir(x.key, e.currentTarget)}
              aria-pressed={on}
              aria-label={`${x.prenom}, le ${x.name.toLowerCase()}`}
              className={`presse flex flex-col items-center rounded-[20px] px-1 pb-2 pt-2.5 transition-shadow ${on ? 'bg-teinte-doux ring-[2.5px] ring-teinte' : 'bg-carte shadow-carte'}`}
            >
              <span data-figure className="block w-full max-w-[57px]">
                <PetFigure pet={{ species: x.key, outfit: null }} className="w-full" />
              </span>
              {/* son prénom, pas son espèce : on voit bien que c'est un pingouin */}
              <span className={`mt-1 text-legende ${on ? 'font-bold text-teinte-fonce' : 'font-semibold text-encre/80'}`}>{x.prenom}</span>
            </button>
          )
        })}
      </div>

      {/* pas encore assez d'étoiles : la même carte que « Installer le potager » (où l'on en est, ce qu'il manque),
          plutôt qu'un grand bouton pâle qu'on ne peut pas toucher */}
      {missing > 0 && (
        <section className="mt-5 rounded-[19px] border border-trait bg-carte p-4" aria-labelledby="compagnon-adoption">
          <h2 id="compagnon-adoption" className="font-rond text-titre3">Adopter {shown}</h2>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-2 text-note">
            <label htmlFor="compagnon-etoiles">Étoiles de la famille</label>
            <span className="font-bold tabular-nums text-[#8A5200]">{state.family.stars} / {PET_COST}</span>
          </div>
          <progress id="compagnon-etoiles" aria-label={`Étoiles de la famille pour adopter ${shown}`} className="etoiles-progression mt-2 block h-2 w-full" value={Math.min(state.family.stars, PET_COST)} max={PET_COST} />
          <p className="mt-2 text-note text-brume">Il manque {missing} étoile{missing > 1 ? 's' : ''} : chaque petit geste de la famille en rapporte.</p>
        </section>
      )}
      {missing <= 0 && <Btn
        className="mt-5"
        disabled={missing > 0}
        onClick={async () => {
          const nom = shown
          if (await run((api) => api.adoptPet(state.family.id, species, nom))) {
            success()
            onAdopte({ species, name: nom })
          }
        }}
      >
        {missing > 0 ? (
          <>
            <Lock size={16} strokeWidth={2.6} /> Encore {missing} étoile{missing > 1 ? 's' : ''} pour l’adopter
          </>
        ) : (
          <>
            Adopter {shown} · {PET_COST} <Art name="picto-etoile" size={20} />
          </>
        )}
      </Btn>}
      <details className="nidoo-details mt-4 rounded-[16px] border border-trait bg-carte">
        <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 px-4 text-sous font-bold">
          Comment s’en occuper ?
          <ChevronRight size={16} className="nidoo-details-flèche shrink-0 text-brume" aria-hidden="true" />
        </summary>
        <div className="border-t border-trait">
          <Row icon={<Heart size={22} className="text-[#E77BA0]" fill="#E77BA0" />} text="Nourrissez-le, câlinez-le et jouez avec lui pour le faire grandir." />
          <Row
            icon={<BagIcon size={26} />}
            text={
              state.family.food ? (
                `Un repas par jour. Il reste ${state.family.food} repas à la maison.`
              ) : (
                <>
                  Un repas par jour : {FOOD.meals} repas pour {FOOD.cost} <Art name="picto-etoile" size={16} className="inline-block -translate-y-px" />
                </>
              )
            }
          />
          <Row icon={<Art name="lit-panier" size={28} />} text="Décorez son petit coin et offrez-lui des accessoires." last />
        </div>
      </details>
    </div>
  )
}

function Row({ icon, text, last }: { icon: ReactNode; text: ReactNode; last?: boolean }) {
  return (
    <div className={`flex items-center gap-3 px-4 py-3 ${last ? '' : 'border-b border-trait'}`}>
      <span className="flex w-8 shrink-0 justify-center">{icon}</span>
      <p className="min-w-0 flex-1 text-sous">{text}</p>
    </div>
  )
}

/** « Bienvenue dans la famille ! » : il arrive dans le jardin en sautillant, pousse son petit cri, et des confettis.
 *  Puis il vit (Elisa, 3 déc. : « faire en sorte qu'il bouge ») : il respire, fait ses petits gestes, et saute de joie
 *  quand on le touche (avec son cri et des cœurs). */
function Bienvenue({ species, name, onMaison, onRester }: { species: string; name: string; onMaison: () => void; onRester: () => void }) {
  const c = CARACTERES[species] ?? CARACTERES.chat
  // sa vraie animation, s'il en a une (lib/clips.ts) : il la joue dès qu'il est arrivé
  const clip = clipDe(species)
  const ctrl = useRef<Controle | null>(null)
  const fixe = useRef<HTMLSpanElement>(null)
  const { corps, ombre, joie } = useGestes(true, clip ? 1500 : 2700, clip, ctrl)
  const [coeurs, setCoeurs] = useState(0)
  const toucher = () => {
    tap()
    jouer(sonCompagnon(species))
    joie()
    setCoeurs((n) => n + 1)
  }
  useEffect(() => {
    const t1 = window.setTimeout(() => jouer(sonCompagnon(species)), 1250)
    const t2 = window.setTimeout(() => {
      success()
      confettis()
    }, 1350)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
  }, [species])
  return (
    <div className="anim-fondu absolute inset-0 z-[45] flex flex-col" role="dialog" aria-modal="true" aria-label={`Bienvenue dans la famille, ${name} !`} style={{ background: 'linear-gradient(180deg, #D9ECFF 0%, #F1F7FF 52%, #CFEAC0 52.4%, #B5DCA0 100%)' }}>
      <span className="absolute left-[8%] top-[14%] h-[44px] w-[110px] rounded-full bg-white/70 blur-[7px]" />
      <span className="absolute right-[10%] top-[24%] h-[32px] w-[80px] rounded-full bg-white/60 blur-[7px]" />
      <div className="relative flex flex-1 flex-col items-center justify-end pb-[6%]">
        <span className="absolute bottom-[calc(6%-6px)] left-1/2 h-[18px] w-[150px] -translate-x-1/2" style={{ animation: 'arriveOmbre 1.3s ease-out both' }}>
          <span ref={ombre} className="block h-full w-full rounded-[50%] bg-[#1d1a2b]/15 blur-[5px]" />
        </span>
        <button type="button" data-calme onClick={toucher} aria-label={`Caresser ${name}`} className="relative block w-[46%] max-w-[210px]" style={{ animation: 'arriveCompagnon 1.3s cubic-bezier(0.3, 0.6, 0.4, 1) both', transformOrigin: '50% 100%' }}>
          <span ref={corps} className="relative block" style={{ transformOrigin: '50% 100%' }}>
            <span ref={fixe} className="block">
              <PetFigure pet={{ species, outfit: null }} className="w-full" style={{ animation: 'respire 3.2s ease-in-out 1.4s infinite', transformOrigin: '50% 100%' }} />
            </span>
            {clip && <ClipCompagnon clip={clip} ctrl={ctrl} fixe={fixe} ombre={ombre} />}
          </span>
          {coeurs > 0 && (
            <span key={coeurs} aria-hidden="true" className="pointer-events-none absolute inset-0">
              {[0, 1, 2].map((i) => (
                <img key={i} src="./art/geste-coeur.webp" alt="" className="absolute left-[32%] top-[0%] w-[36%]" style={{ animation: `jaillit 1.3s ease-out ${0.1 + i * 0.16}s both`, ['--jx' as string]: `${(i - 1) * 90}%` }} />
              ))}
            </span>
          )}
        </button>
      </div>
      <div className="relative rounded-t-[30px] bg-fond px-6 pb-[calc(var(--sab)+18px)] pt-6 text-center" style={{ animation: 'monte 0.5s var(--ressort) 0.9s both' }}>
        <p className="font-rond text-titre1 leading-tight">Bienvenue dans la famille, {name} ! 🐾</p>
        <p className="mt-2 text-sous text-brume">
          {name} est très {c.adjectif}. Il s’installe dans votre jardin : nourrissez-le, câlinez-le et jouez avec lui pour le faire grandir.
        </p>
        <Btn className="mt-5" onClick={onMaison}>
          Découvrir sa nouvelle maison
        </Btn>
        <button type="button" onClick={onRester} className="presse mt-2 min-h-11 w-full text-sous font-semibold text-teinte-fonce">
          Faire connaissance
        </button>
      </div>
    </div>
  )
}

// ───────── Le compagnon au quotidien ─────────

function PetView({ pet, onShop }: { pet: Pet; onShop: (shop: Shop, achat?: AchatCible) => void }) {
  const { state, api, run, reload } = useHome()
  const { family, cares, stock, owned, starLog, me, members } = state
  const [fx, setFx] = useState<Effect[]>([])
  const [repasEnCours, setRepasEnCours] = useState(false)
  const retour = `Retour à ${pet.name}`
  const acheterCroquettes = () => onShop('superette', { article: 'croquettes', retour })
  const care = useCare(acheterCroquettes)
  const stroke = usePet()
  const stage = petStage(pet.love)
  const next = nextStage(pet.love)
  const repas = cares.find((c) => c.item_key === 'compagnon' && c.day === todayKey())
  const nourriPar = members.find((m) => m.id === repas?.member_id)
  const petted = pettedToday(starLog, me.id)
  const played = starLog.some((s) => s.reason === 'jeu' && s.member_id === me.id && todayKey(new Date(s.created_at)) === todayKey())
  const mood = animalMood(hungerOf('compagnon', cares, state.houseSince))
  // ses petits gestes quand il va bien (Elisa, 3 déc.) ; pas quand il est triste, ni pendant un soin. Sa vraie
  // animation (lib/clips.ts) seulement sans habit : la vidéo le montre tel qu'il est dessiné
  const clip = mood === 'bien' && !pet.outfit ? clipDe(pet.species) : undefined
  const ctrl = useRef<Controle | null>(null)
  const fixe = useRef<HTMLSpanElement>(null)
  const gestes = useGestes(mood === 'bien' && fx.length === 0, 2500, clip, ctrl)
  const toys = SHOP.filter((i) => i.key.startsWith('jeu:') && owned.includes(i.key))
  const outfits = SHOP.filter((i) => i.key.startsWith('habit:') && owned.includes(i.key))
  const beds = SHOP.filter((i) => i.key.startsWith('lit:') && owned.includes(i.key))
  const treats = stock.friandises ?? 0
  const gold = owned.includes('gamelle:or')

  // Il grandit d'un stade : une petite fête.
  const [grown, setGrown] = useState<string | null>(null)
  const [lastStage, setLastStage] = useState(stage.key)
  useEffect(() => {
    if (stage.key !== lastStage) {
      if (PETSTAGE_ORDER.indexOf(stage.key) > PETSTAGE_ORDER.indexOf(lastStage)) {
        success()
        jouer('etoiles')
        setGrown(stage.label)
        window.setTimeout(() => setGrown(null), 3200)
      }
      setLastStage(stage.key)
    }
  }, [stage.key, lastStage, stage.label])

  const play = (e: Omit<Effect, 'id'>) => setFx((all) => [...all, { ...e, id: Date.now() + Math.random() }])
  const feed = async () => {
    if (repas || repasEnCours) return
    if (family.food <= 0) {
      tap()
      acheterCroquettes()
      return
    }
    setRepasEnCours(true)
    try {
      if (await care('compagnon')) play({ kind: 'repas', love: LOVE.feed, stars: 3 })
    } finally {
      setRepasEnCours(false)
    }
  }
  const caress = async () => {
    tap()
    jouer(sonCompagnon(pet.species))
    if (clip) ctrl.current?.jouer()
    const id = Date.now()
    setFx((all) => [...all, { id, kind: 'caresse', love: 0, stars: 0 }])
    const n = await stroke('compagnon')
    if (n) setFx((all) => all.map((x) => (x.id === id ? { ...x, love: LOVE.pet, stars: n } : x)))
  }
  const treat = async () => {
    if (!treats) {
      tap()
      onShop('superette', { article: 'friandises', retour })
      return
    }
    tap()
    jouer('croquettes')
    window.setTimeout(() => jouer(sonCompagnon(pet.species), 0.8), 900)
    play({ kind: 'friandise', love: LOVE.treat, stars: 0 })
    await run((a) => a.giveTreat(family.id))
  }
  const playWith = async (toy: string) => {
    tap()
    jouer('jouet')
    window.setTimeout(() => jouer(sonCompagnon(pet.species), 0.8), 700)
    const id = Date.now()
    setFx((all) => [...all, { id, kind: 'jeu', love: 0, stars: 0, toy }])
    try {
      const n = await api.playPet(family.id, toy)
      if (n) {
        await reload()
        setFx((all) => all.map((x) => (x.id === id ? { ...x, love: LOVE.play, stars: n } : x)))
      }
    } catch {
      /* l'animation suffit */
    }
  }
  const dress = (patch: Partial<{ outfit: string | null; bed: string | null; name: string }>) => {
    tap()
    void run((a) => a.dressPet(family.id, { outfit: pet.outfit, bed: pet.bed, name: pet.name, ...patch }))
  }

  const progression = next ? Math.max(0, Math.min(100, Math.round(((pet.love - stage.min) / (next.min - stage.min)) * 100))) : 100

  return (
    <div className="px-4">
      {/* la scène : il vit, on voit l'effet de chaque geste */}
      <div className="compagnon-scene relative mt-1 overflow-hidden rounded-[24px] shadow-carte" style={{ background: 'linear-gradient(180deg, #D9ECFF 0%, #F1F7FF 54%, #CFEAC0 54.4%, #BBDFA6 100%)' }}>
        <span className="absolute left-[8%] top-[10%] h-[40px] w-[96px] rounded-full bg-white/70 blur-[6px]" />
        <span className="absolute right-[10%] top-[18%] h-[30px] w-[70px] rounded-full bg-white/60 blur-[6px]" />
        {/* chacun a son ombre douce sur l'herbe (les images n'en portent plus : elle y était dessinée en gris clair,
            et faisait une tache blanche sous l'animal) */}
        {pet.bed && (
          <span className="absolute bottom-[10%] left-[6%] block w-[30%]">
            <span aria-hidden className="absolute inset-x-[6%] bottom-[1%] block h-[9%] rounded-[50%] bg-[#35612B]/30 blur-[5px]" />
            <img src={`./art/${pet.bed.replace(':', '-')}.webp`} alt="" className="relative block w-full" />
          </span>
        )}
        {gold && (
          <span className="absolute bottom-[8%] right-[8%] block w-[16%]">
            <span aria-hidden className="absolute inset-x-[4%] bottom-[1%] block h-[10%] rounded-[50%] bg-[#35612B]/30 blur-[4px]" />
            <img src="./art/shop-gamelle.webp" alt="" className="relative block w-full" />
          </span>
        )}
        <button
          data-calme
          onClick={() => void caress()}
          className="absolute bottom-[8%] left-1/2 block -translate-x-1/2 transition-[width] duration-700"
          style={{ width: `${46 * stage.scale}%` }}
          aria-label={`Caresser ${pet.name}`}
        >
          <span aria-hidden className="absolute inset-x-[14%] bottom-[0.5%] block h-[8%]">
            <span ref={gestes.ombre} className="block h-full w-full rounded-[50%] bg-[#35612B]/30 blur-[6px]" />
          </span>
          <span ref={gestes.corps} className="relative block" style={{ transformOrigin: '50% 100%' }}>
            <span ref={fixe} className="block">
              <PetFigure
                pet={pet}
                className="w-full"
                style={{ animation: mood === 'bien' ? 'respire 3s ease-in-out infinite' : undefined, transformOrigin: '50% 100%' }}
                filter={mood === 'deprime' ? 'grayscale(0.75) brightness(0.92)' : mood === 'triste' ? 'saturate(0.5)' : undefined}
              />
            </span>
            {clip && <ClipCompagnon clip={clip} ctrl={ctrl} fixe={fixe} ombre={gestes.ombre} />}
          </span>
        </button>
        {fx.map((e) => (
          <EffectLayer key={e.id} e={e} scale={stage.scale} onDone={() => setFx((all) => all.filter((x) => x.id !== e.id))} />
        ))}
        {grown && (
          <span className="absolute inset-x-0 top-[12%] flex justify-center" style={{ animation: 'pop 0.5s var(--ressort) both' }}>
            <span className="rounded-full bg-white px-4 py-2 font-rond text-titre3 text-teinte-fonce shadow-carte">Il a grandi : {grown.toLowerCase()} !</span>
          </span>
        )}
      </div>

      {mood !== 'bien' && (
        <div className="mt-3 flex gap-3 rounded-[18px] bg-peche-doux px-4 py-3">
          <Frown size={20} strokeWidth={2.3} className="mt-0.5 shrink-0 text-peche-fonce" />
          <p className="text-sous">{mood === 'deprime' ? `${pet.name} déprime : deux jours sans manger. Demain, il s’en va.` : `${pet.name} est triste : il n’a pas mangé hier.`}</p>
        </div>
      )}

      <h2 className="mb-2 mt-4 px-1 font-rond text-titre3">Soins du jour</h2>
      <div className="compagnon-soins">
        <Action
          icon={<CareIcon k="compagnon" size={34} />}
          title={repas ? 'Repas donné' : repasEnCours ? 'Repas en cours…' : family.food ? `Nourrir ${pet.name}` : 'Acheter des croquettes'}
          sub={repas
            ? nourriPar?.id === me.id ? 'Tu lui as donné son repas' : nourriPar ? `Par ${nourriPar.display_name} aujourd’hui` : 'Déjà mangé aujourd’hui'
            : family.food ? `${family.food} repas en réserve · +3 ★` : 'Le placard est vide'}
          done={!!repas}
          disabled={!!repas || repasEnCours}
          urgent={!repas}
          onClick={() => void feed()}
        />
        <Action icon={<HandIcon size={36} />} title="Caresser" sub={petted ? 'Pour le plaisir' : `+1 ★ · +${LOVE.pet} ♥`} onClick={() => void caress()} />
        <Action
          icon={<Art name="shop-friandises" size={36} />}
          title={treats ? 'Donner une friandise' : 'Acheter des friandises'}
          sub={treats ? `${treats} en stock · +${LOVE.treat} ♥` : 'À la supérette'}
          muted={!treats}
          onClick={() => void treat()}
        />
        <Action
          icon={<Art name={toys[0]?.art ?? 'jeu-balle'} size={36} />}
          title="Jouer"
          sub={toys.length ? (played ? 'Pour le plaisir' : `+1 ★ · +${LOVE.play} ♥`) : 'À l’animalerie'}
          muted={!toys.length}
          onClick={() => (toys.length ? void playWith(toys[Math.floor(Math.random() * toys.length)].key) : onShop('animalerie'))}
        />
      </div>
      {toys.length > 1 && (
        <div className="no-bar -mx-4 mt-2.5 flex gap-2 overflow-x-auto px-4">
          {toys.map((t) => (
            <button key={t.key} onClick={() => void playWith(t.key)} className="presse flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-carte pl-1.5 pr-3.5 text-sous font-medium shadow-carte">
              <Art name={t.art} size={32} /> {t.name}
            </button>
          ))}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2 px-1">
        <h2 className="min-w-0 flex-1 font-rond text-titre3">Sa croissance</h2>
        <span className="shrink-0 rounded-full bg-teinte-doux px-3 py-1 text-legende font-semibold text-teinte-fonce">{stage.label}</span>
      </div>
      <div className="mt-2 px-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-note text-brume">
          <span className="flex items-center gap-1 font-semibold text-[#D45D88]">
            <Heart size={13} fill="#E77BA0" strokeWidth={0} /> {pet.love} d’amour
          </span>
          <span>{next ? `${progression} % · encore ${next.min - pet.love} ♥ pour devenir ${next.label.toLowerCase()}` : 'il a tout l’amour du monde'}</span>
        </div>
        <div
          role="progressbar"
          aria-label="Croissance du compagnon"
          aria-valuenow={progression}
          className="mt-1.5 h-[8px] overflow-hidden rounded-full bg-remplissage"
        >
          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${progression}%`, background: 'linear-gradient(90deg, #F5A3BF, #E77BA0)' }} />
        </div>
      </div>

      {/* ses affaires */}
      <Things title="Sa tenue" empty="Nœud, bandana, bonnet, petit pull : à l’animalerie." items={outfits} value={pet.outfit} onPick={(k) => dress({ outfit: k })} onShop={() => onShop('animalerie')} />
      <Things title="Son coin" empty="Coussin, panier, niche ou arbre à grimper : à l’animalerie." items={beds} value={pet.bed} onPick={(k) => dress({ bed: k })} onShop={() => onShop('animalerie')} />

      <button
        onClick={() => {
          tap()
          onShop('animalerie')
        }}
        className="presse groupe mt-5 flex w-full items-center gap-3 px-4 py-3 text-left shadow-carte"
      >
        <img src="./art/centre-commercial.webp" alt="" className="h-11 w-[74px] object-contain" />
        <span className="min-w-0 flex-1">
          <span className="block text-corps font-semibold">L’animalerie</span>
          <span className="block text-note text-brume">Jeux, vêtements, son coin, une gamelle dorée…</span>
        </span>
        <ChevronRight size={17} strokeWidth={2.6} className="text-pale" />
      </button>
      <p className="px-1 pt-4 text-note text-brume">{pet.name} mange une fois par jour : le premier de la famille qui le nourrit lui donne son repas.</p>
    </div>
  )
}

const PETSTAGE_ORDER = ['bebe', 'jeune', 'adulte']

function Action({ icon, title, sub, onClick, done, muted, urgent, disabled }: { icon: ReactNode; title: string; sub: string; onClick: () => void; done?: boolean; muted?: boolean; urgent?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`presse flex items-center gap-3 rounded-[20px] p-3 text-left shadow-carte ${done ? 'bg-remplissage' : urgent ? 'bg-[#fff5e9] ring-1 ring-[#e2bfa0]' : 'bg-carte'}`}
    >
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] ${done ? 'bg-white/70' : 'bg-teinte-doux'} ${muted ? 'opacity-60' : ''}`}>{icon}</span>
      <span className="min-w-0">
        <span className="flex items-center gap-1 text-corps font-semibold">
          {title} {done && <Check size={15} strokeWidth={3} className="text-vert-fonce" />}
        </span>
        <span className="block break-words text-note leading-snug text-brume">{sub}</span>
      </span>
    </button>
  )
}

function Things({ title, empty, items, value, onPick, onShop }: { title: string; empty: string; items: typeof SHOP; value: string | null; onPick: (k: string | null) => void; onShop: () => void }) {
  return (
    <>
      <p className="entete mt-5 !px-1">{title}</p>
      {items.length ? (
        <div className="no-bar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1">
          <Chip on={!value} label="Rien" onClick={() => onPick(null)} />
          {items.map((i) => (
            <Chip key={i.key} on={value === i.key} label={i.name} art={i.art} onClick={() => onPick(i.key)} />
          ))}
        </div>
      ) : (
        <button onClick={onShop} className="presse groupe flex w-full items-center gap-3 px-4 py-3 text-left">
          <p className="min-w-0 flex-1 text-sous text-brume">{empty}</p>
          <ChevronRight size={17} strokeWidth={2.6} className="text-pale" />
        </button>
      )}
    </>
  )
}

function Chip({ on, label, art, onClick }: { on: boolean; label: string; art?: string; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-pressed={on} className={`presse flex w-[84px] shrink-0 flex-col items-center rounded-[18px] px-1 pb-2 pt-2 ${on ? 'bg-teinte-doux ring-[2.5px] ring-teinte' : 'bg-carte shadow-carte'}`}>
      {art ? <Art name={art} size={46} /> : <span className="flex h-[46px] items-center text-titre3 text-pale">—</span>}
      <span className={`mt-1 w-full truncate text-center text-mini ${on ? 'font-semibold text-teinte-fonce' : 'text-brume'}`}>{label}</span>
    </button>
  )
}

/** L'effet d'un geste au-dessus du compagnon : la gamelle, la main, la friandise, le jouet, puis l'amour gagné. */
function EffectLayer({ e, scale, onDone }: { e: Effect; scale: number; onDone: () => void }) {
  const w = 46 * scale
  return (
    <span className="pointer-events-none absolute bottom-[8%] left-1/2 block aspect-square -translate-x-1/2" style={{ width: `${w}%`, animation: 'apparait 2.8s ease both' }} onAnimationEnd={(ev) => ev.target === ev.currentTarget && onDone()}>
      {e.kind === 'repas' && (
        <span className="absolute bottom-[-4%] left-[62%] block w-[46%]" style={{ animation: 'pop 0.45s var(--ressort) both' }}>
          <CareIcon k="compagnon" size="100%" />
        </span>
      )}
      {e.kind === 'caresse' && (
        <span className="absolute left-[14%] top-[-24%] block w-[72%] drop-shadow-[0_2px_4px_rgba(29,26,43,0.3)]" style={{ animation: 'caresse 0.62s ease-in-out 3' }}>
          <HandIcon size="100%" />
        </span>
      )}
      {e.kind === 'friandise' && <img src="./art/shop-friandises.webp" alt="" className="absolute right-[-30%] top-[0%] w-[44%]" style={{ animation: 'pop 0.5s var(--ressort) both' }} />}
      {e.kind === 'jeu' && e.toy && <img src={`./art/${shopItem(e.toy)?.art ?? 'jeu-balle'}.webp`} alt="" className="absolute bottom-[-2%] left-[-34%] w-[42%]" style={{ animation: 'rebond 0.6s var(--ressort) 3' }} />}
      {[0, 1, 2].map((i) => (
        <img key={i} src="./art/geste-coeur.webp" alt="" className="absolute left-[32%] top-[0%] w-[36%]" style={{ animation: `jaillit 1.3s ease-out ${0.7 + i * 0.22}s both`, ['--jx' as string]: `${(i - 1) * 90}%` }} />
      ))}
      {(e.love > 0 || e.stars > 0) && (
        <span className={`absolute ${e.kind === 'caresse' ? 'bottom-[128%]' : 'bottom-[96%]'} left-1/2 flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[14px] font-bold shadow-[0_4px_12px_rgba(29,26,43,0.22)]`} style={{ animation: 'gain 1.8s ease-out 0.9s both' }}>
          {e.love > 0 && (
            <span className="flex items-center gap-0.5 text-[#D45D88]">
              +{e.love} <Heart size={13} fill="#E77BA0" strokeWidth={0} />
            </span>
          )}
          {e.stars > 0 && (
            <span className="flex items-center gap-0.5 text-teinte-fonce">
              +{e.stars} <img src="./art/picto-etoile.webp" alt="" className="h-[15px] w-[15px]" />
            </span>
          )}
        </span>
      )}
    </span>
  )
}
