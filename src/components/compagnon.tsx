import { Check, ChevronRight, CircleHelp, Heart, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CARACTERES, LOVE, nextStage, PET_COST, petStage, SHOP, shopItem, SPECIES, type Shop } from '../lib/data'
import { select, success, tap } from '../lib/haptic'
import { confettis } from '../lib/fete'
import { rebond } from '../lib/rebond'
import { jouer, precharger, sonCompagnon } from '../lib/sons'
import { useHome } from '../lib/store'
import type { Member, Pet } from '../lib/types'
import { errorText, isToday, todayKey } from '../lib/util'
import { prixCompagnon } from '../lib/collectionCompagnons'
import { anniversaireAdoption, arriveLe, estNuit } from '../lib/compagnonDates'
import { CareIcon, HandIcon, pettedToday, useCare, usePet } from './care'
import type { AchatCible } from './centre'
import { PetFigure, useGestes } from './pet'
import { StarsSheet } from './stars'
import { Art, Avatar, Btn, Etoiles, Page, Sheet, Nombre } from './ui'

// Le compagnon de la famille : on le choisit parmi huit animaux, qui ont chacun leur prénom (Moka, Biscuit, Glaçon…),
// et il grandit avec l'amour qu'on lui donne (bébé, puis jeune, puis adulte).

type Effect = { id: number; kind: 'repas' | 'caresse' | 'friandise' | 'jeu'; love: number; stars: number; toy?: string }

export function CompagnonPage({ onClose, onShop, choisir = false }: { choisir?: boolean; onClose: () => void; onShop: (shop: Shop, achat?: AchatCible) => void }) {
  const { state } = useHome()
  // le moment de l'adoption : « Bienvenue dans la famille ! » (Elisa, 21 novembre)
  const [selection, setSelection] = useState(choisir)
  const [bienvenue, setBienvenue] = useState<{ species: string; name: string } | null>(null)
  return (
    <>
      <Page title={state.pet && !selection ? state.pet.name : 'Choisir un compagnon'} onClose={onClose} trailing={<StarsPill />} scrollKey={state.pet && !selection ? 'compagnon' : 'adoption'}>
        {state.pet && !selection ? <PetView pet={state.pet} onShop={onShop} /> : <Adopt onAdopte={(x) => { setSelection(false); setBienvenue(x) }} onActive={() => { if (choisir) onClose(); else setSelection(false) }} />}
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

function Adopt({ onAdopte, onActive }: { onAdopte: (x: { species: string; name: string }) => void; onActive: () => void }) {
  const { state, api, ecrire, reload } = useHome()
  const [species, setSpecies] = useState(state.pet?.species ?? 'chat')
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState('')
  const verrou = useRef(false)
  const actif = state.pet?.species === species
  const acquis = state.pet?.collection?.[species]
  const gratuit = !state.pet && !state.family.pet_adopted_once
  const prix = prixCompagnon(species, state.pet, !!state.family.pet_adopted_once, PET_COST)
  const activer = async () => {
    if (verrou.current || !acquis) return
    verrou.current = true
    setEnvoi(true)
    setErreur('')
    try {
      await ecrire(() => api.adoptPet(state.family.id, species, acquis.name, 0))
      await reload().catch(() => undefined)
      success()
      onActive()
    } catch (e) { setErreur(errorText(e)) }
    finally { verrou.current = false; setEnvoi(false) }
  }
  const sp = SPECIES.find((x) => x.key === species)!
  const c = CARACTERES[species]
  const missing = Math.max(0, prix - state.family.stars)
  // son prénom vient avec lui (Elisa, 26 novembre : « le nom est déjà donné ») ; la famille peut le changer en
  // l'adoptant (Elisa, 3 déc.)
  const shown = actif ? state.pet!.name : acquis?.name ?? sp.prenom
  const figure = useRef<HTMLSpanElement>(null)
  // il vit (Elisa, 3 déc.) : il respire, cligne des yeux, fait ses petits gestes
  const gestes = useGestes(true, 2600)
  const [aide, setAide] = useState<'etoiles' | 'soins' | 'prenom' | null>(null)
  // la maison entière, en petites têtes : il sera le compagnon de toute la famille
  const famille = [state.me, ...state.members.filter((m) => m.id !== state.me.id)].slice(0, 4)
  // leurs petits cris, prêts à partir dès le premier toucher
  useEffect(() => precharger(...SPECIES.map((x) => sonCompagnon(x.key))), [])

  const choisir = (key: string, el: Element) => {
    select()
    setErreur('')
    jouer(sonCompagnon(key))
    rebond(el.querySelector('[data-figure]'), 1)
    setSpecies(key)
    window.requestAnimationFrame(() => sautille(figure.current))
  }

  return (
    <div className="px-4">
      {/* sa fiche : lui en grand, son prénom, une phrase, ses trois traits sur une ligne (Elisa, 3 déc.) */}
      <section className="relative overflow-hidden rounded-[22px] p-3.5 transition-colors duration-300" style={{ background: `linear-gradient(165deg, ${c.fond} 0%, #FFFFFF 135%)` }} aria-live="polite">
        <div className="flex items-center gap-3">
          <span ref={figure} className="compagnon-figure block shrink-0" style={{ transformOrigin: '50% 100%' }}>
            <span ref={gestes.corps} className="block" style={{ transformOrigin: '50% 100%' }}>
              <PetFigure pet={{ species, outfit: null }} yeux="cligne" className="w-full" style={{ animation: 'respire 3.2s ease-in-out infinite', transformOrigin: '50% 100%' }} />
            </span>
          </span>
          <div key={`${species}-${shown}`} className="anim-entre min-w-0 flex-1">
            <div className="flex items-start justify-between gap-1">
              <h2 className="min-w-0 pt-1.5 font-rond text-titre2 leading-tight text-encre">{shown}</h2>
              <button
                type="button"
                onClick={() => {
                  tap()
                  jouer(sonCompagnon(species))
                  sautille(figure.current)
                }}
                className="presse -mr-1 -mt-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/80"
                style={{ color: c.encre }}
                aria-label={`Écouter le ${sp.name.toLowerCase()}`}
              >
                <Volume2 size={18} strokeWidth={2.4} />
              </button>
            </div>
            <p className="mt-0.5 text-sous leading-snug text-encre/75">{c.devise}</p>
            <p className="mt-1.5 text-note font-bold" style={{ color: c.encre }}>
              <span className="sr-only">Son caractère : </span>
              {c.traits.join(' · ')}
            </p>
          </div>
        </div>
        {/* à qui il sera : à toute la maison */}
        <p className="mt-3 flex items-center gap-2 border-t border-black/6 pt-2.5 text-note font-semibold text-encre/75">
          <span className="flex shrink-0 -space-x-1.5" aria-hidden="true">
            {famille.map((m) => (
              <span key={m.id} className="rounded-full ring-2 ring-white">
                <Avatar m={m} size={22} />
              </span>
            ))}
          </span>
          Le compagnon de toute la famille
        </p>
      </section>

      {/* plus de titre « Les compagnons » : la page le dit déjà ; les animaux un peu plus grands */}
      <div className="compagnon-choix mt-4" role="group" aria-label="Les compagnons">
        {SPECIES.map((x) => {
          const on = x.key === species
          const estActif = state.pet?.species === x.key
          const possede = estActif || !!state.pet?.collection?.[x.key]
          const nom = estActif ? state.pet!.name : state.pet?.collection?.[x.key]?.name ?? x.prenom
          return (
            <button
              key={x.key}
              onClick={(e) => choisir(x.key, e.currentTarget)}
              aria-pressed={on}
              aria-label={`${nom}, le ${x.name.toLowerCase()}, ${estActif ? "actif" : possede ? "adopté" : gratuit ? "offert" : PET_COST + " étoiles"}`}
              disabled={envoi}
              className={`presse relative flex flex-col items-center rounded-groupe px-1 pb-2 pt-2 transition-shadow ${on ? 'bg-teinte-doux ring-[2.5px] ring-teinte' : 'bg-carte shadow-carte'}`}
            >
              {possede ? <span className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-vert-fonce text-white" aria-hidden="true"><Check size={13} strokeWidth={3} /></span> : !gratuit && <span className="absolute right-1 top-1 flex items-center gap-0.5 rounded-full bg-carte/95 px-1 py-0.5 text-[10px] font-bold text-teinte-fonce" aria-hidden="true">{PET_COST}<Art name="picto-etoile" size={12} /></span>}
              <span data-figure className="block w-full max-w-[66px]">
                <PetFigure pet={{ species: x.key, outfit: null }} className="w-full" />
              </span>
              {/* son prénom, pas son espèce : on voit bien que c'est un pingouin */}
              <span className={`mt-1 max-w-full truncate text-legende ${on ? 'font-bold text-teinte-fonce' : 'font-semibold text-encre/80'}`}>{nom}</span>
            </button>
          )
        })}
      </div>

      {/* pas encore assez d'étoiles : où l'on en est, ce qu'il manque, et comment en gagner (Elisa, 3 déc. : « le compteur
          16/30 n'explique pas assez ce qu'il manque ») */}
      {actif ? (
        <p className="mt-4 flex min-h-[50px] items-center justify-center gap-2 rounded-full bg-vert-doux px-4 text-sous font-bold text-vert-fonce"><Check size={18} /> {shown} est déjà avec vous</p>
      ) : acquis ? (
        <Btn className="mt-4" disabled={envoi} onClick={() => void activer()}>{envoi ? 'Changement…' : `Choisir ${shown} comme compagnon actif`}</Btn>
      ) : !gratuit ? (
        <section className="mt-4 rounded-groupe bg-carte p-4 shadow-carte" aria-labelledby="compagnon-adoption">
          <div className="flex items-center justify-between gap-2">
            <h2 id="compagnon-adoption" className="font-rond text-titre3">Adopter {shown}</h2>
            <span className="inline-flex shrink-0 items-center gap-1 text-sous font-bold tabular-nums text-encre" aria-label={`${state.family.stars} étoiles sur ${PET_COST}`}>
              <Art name="picto-etoile" size={20} /> <span><Nombre n={state.family.stars} />/{PET_COST}</span>
            </span>
          </div>
          <progress aria-label={`Étoiles de la famille pour adopter ${shown}`} className="etoiles-progression mt-3 block h-2.5 w-full" value={Math.min(state.family.stars, PET_COST)} max={PET_COST} />
          <p className="mt-2.5 text-center text-sous text-encre/75">
            {missing > 0 ? `Plus que ${missing} étoile${missing > 1 ? 's' : ''} pour accueillir ${shown} !` : 'Vous avez assez d’étoiles !'}
          </p>
          {missing > 0 ? <button type="button" onClick={() => (tap(), setAide('etoiles'))} className="presse mt-3 flex min-h-[50px] w-full items-center justify-center rounded-full bg-teinte-doux px-4 text-corps font-bold text-teinte-fonce">
            Comment gagner des étoiles ?
          </button> : <Btn className="mt-3" onClick={() => setAide('prenom')}>Adopter {shown} · {PET_COST} <Art name="picto-etoile" size={20} /></Btn>}
        </section>
      ) : (
        <Btn className="mt-4" onClick={() => setAide('prenom')}>
          {gratuit ? `Accueillir ${shown} gratuitement` : <>Adopter {shown} · {PET_COST} <Art name="picto-etoile" size={20} /></>}
        </Btn>
      )}

      {erreur && <p role="alert" className="mt-2 text-center text-note font-semibold text-rouge">{erreur}</p>}
      {/* un simple lien plutôt qu'un gros encadré */}
      <button type="button" onClick={() => (tap(), setAide('soins'))} className="presse mx-auto mt-3 block min-h-11 px-3 py-2.5 text-center text-sous font-semibold text-encre/70">
        <CircleHelp size={17} strokeWidth={2.3} aria-hidden="true" className="mr-1.5 inline-block -translate-y-px align-middle" />
        Comment prendre soin de mon compagnon ?
      </button>

      {aide === 'etoiles' && <StarsSheet onClose={() => setAide(null)} />}
      {aide === 'soins' && <VieSheet onClose={() => setAide(null)} />}
      {aide === 'prenom' && <PrenomSheet species={species} prix={prix} onClose={() => setAide(null)} onAdopte={onAdopte} />}
    </div>
  )
}

/** « La vie avec ton compagnon » : trois cartes plutôt qu'une notice (Elisa, 3 déc. : « plus chaleureuse, plus ludique
 *  et plus concise »). Ce qu'il reste de repas se voit dans son espace, pas ici. */
function VieSheet({ onClose }: { onClose: () => void }) {
  const cartes: { icone: ReactNode; fond: string; titre: string; texte: string }[] = [
    { icone: <Heart size={28} fill="#E77BA0" strokeWidth={0} />, fond: '#FCE7EF', titre: 'De l’amour', texte: 'Des câlins et des jeux pour le faire grandir.' },
    { icone: <CareIcon k="compagnon" size={36} />, fond: '#FDF0DC', titre: 'Un repas par jour', texte: 'Toute la famille peut le nourrir.' },
    { icone: <Art name="lit-panier" size={38} />, fond: '#EEE8FB', titre: 'Un petit cocon', texte: 'Personnalise son coin avec des accessoires.' },
  ]
  return (
    <Sheet title="La vie avec ton compagnon" onClose={onClose}>
      <ul className="flex flex-col gap-2.5">
        {cartes.map((x, i) => (
          <li key={x.titre} className="ligne-arrive-pop flex items-center gap-3.5 rounded-groupe bg-carte p-3.5 shadow-carte" style={{ animationDelay: `${i * 70}ms` }}>
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[16px]" style={{ background: x.fond }} aria-hidden="true">
              {x.icone}
            </span>
            <span className="min-w-0">
              <span className="block font-rond text-titre3 leading-tight">{x.titre}</span>
              <span className="mt-0.5 block text-sous leading-snug text-brume">{x.texte}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-center text-sous font-semibold text-encre/70">Un compagnon dont toute la famille prend soin 💜</p>
    </Sheet>
  )
}

/** Son prénom, au moment de l'adoption (Elisa, 3 déc.) : le sien d'abord, deux autres idées, ou celui de la famille. */
function PrenomSheet({ species, prix, onClose, onAdopte }: { species: string; prix: number; onClose: () => void; onAdopte: (x: { species: string; name: string }) => void }) {
  const { state, api, ecrire, reload } = useHome()
  const sp = SPECIES.find((x) => x.key === species)!
  const [nom, setNom] = useState(sp.prenom)
  const [envoi, setEnvoi] = useState(false)
  const champ = useRef<HTMLInputElement>(null)
  const propre = nom.trim().replace(/\s+/g, ' ') || sp.prenom
  const verrou = useRef(false)
  const [erreur, setErreur] = useState('')
  const adopter = async () => {
    if (verrou.current) return
    verrou.current = true
    setEnvoi(true)
    setErreur('')
    try {
      await ecrire(() => api.adoptPet(state.family.id, species, propre, prix))
      await reload().catch(() => undefined)
      success()
      onAdopte({ species, name: propre })
    } catch (e) { setErreur(errorText(e)) }
    finally { verrou.current = false; setEnvoi(false) }
  }
  return (
    <Sheet
      title="Son prénom"
      onClose={() => { if (!verrou.current) onClose() }}
      footer={
        <Btn onClick={() => void adopter()} disabled={envoi}>
          {envoi ? "Adoption…" : prix === 0 ? `Accueillir ${propre} gratuitement` : <>Adopter {propre} · {prix} <Art name="picto-etoile" size={20} /></>}
        </Btn>
      }
    >
      {erreur && <p role="alert" className="mb-3 text-center text-sous font-semibold text-rouge">{erreur}</p>}
      <div className="flex flex-col items-center text-center">
        <span className="block w-[112px]">
          <PetFigure pet={{ species, outfit: null }} yeux="cligne" className="w-full" style={{ animation: 'respire 3.2s ease-in-out infinite', transformOrigin: '50% 100%' }} />
        </span>
        <label htmlFor="prenom-compagnon" className="mt-1 text-sous text-brume">
          Comment la famille va-t-elle l’appeler ?
        </label>
      </div>
      <input
        ref={champ}
        id="prenom-compagnon"
        className="champ mt-3 text-center text-titre3! font-semibold"
        maxLength={20}
        autoComplete="off"
        autoCapitalize="words"
        enterKeyHint="done"
        value={nom}
        placeholder={sp.prenom}
        onChange={(e) => setNom(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
      />
      <div className="mt-2.5 flex flex-wrap justify-center gap-2" role="group" aria-label="Des idées de prénom">
        {[sp.prenom, ...sp.idees].map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={propre === n}
            onClick={() => (tap(), setNom(n))}
            className={`presse min-h-10 rounded-full px-3.5 text-sous font-semibold transition-colors ${propre === n ? 'bg-teinte-doux text-teinte-fonce ring-2 ring-teinte' : 'bg-neutre text-encre'}`}
          >
            {n}
          </button>
        ))}
      </div>
    </Sheet>
  )
}

/** « Bienvenue dans la famille ! » : il arrive dans le jardin en sautillant, pousse son petit cri, et des confettis.
 *  Puis il vit (Elisa, 3 déc. : « faire en sorte qu'il bouge ») : il respire, fait ses petits gestes, et saute de joie
 *  quand on le touche (avec son cri et des cœurs). */
function Bienvenue({ species, name, onMaison, onRester }: { species: string; name: string; onMaison: () => void; onRester: () => void }) {
  const c = CARACTERES[species] ?? CARACTERES.chat
  const { corps, ombre, joie } = useGestes(true, 2700)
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
    <div className="anim-fondu absolute inset-0 z-45 flex flex-col" role="dialog" aria-modal="true" aria-label={`Bienvenue dans la famille, ${name} !`} style={{ background: 'linear-gradient(180deg, #D9ECFF 0%, #F1F7FF 52%, #CFEAC0 52.4%, #B5DCA0 100%)' }}>
      <span className="absolute left-[8%] top-[14%] h-[44px] w-[110px] rounded-full bg-white/70 blur-[7px]" />
      <span className="absolute right-[10%] top-[24%] h-[32px] w-[80px] rounded-full bg-white/60 blur-[7px]" />
      <div className="relative flex flex-1 flex-col items-center justify-end pb-[6%]">
        <span className="absolute bottom-[calc(6%-6px)] left-1/2 h-[18px] w-[150px] -translate-x-1/2" style={{ animation: 'arriveOmbre 1.3s ease-out both' }}>
          <span ref={ombre} className="block h-full w-full rounded-[50%] bg-[#1d1a2b]/15 blur-[5px]" />
        </span>
        <button type="button" data-calme onClick={toucher} aria-label={`Caresser ${name}`} className="relative block w-[46%] max-w-[210px]" style={{ animation: 'arriveCompagnon 1.3s cubic-bezier(0.3, 0.6, 0.4, 1) both', transformOrigin: '50% 100%' }}>
          <span ref={corps} className="block" style={{ transformOrigin: '50% 100%' }}>
            <PetFigure pet={{ species, outfit: null }} yeux="cligne" className="w-full" style={{ animation: 'respire 3.2s ease-in-out 1.4s infinite', transformOrigin: '50% 100%' }} />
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
          {name} est très {c.adjectif}. Il s’installe dans votre jardin : toute la famille peut le nourrir, le câliner et jouer avec lui.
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
  // il n'est jamais triste ni malade, et ne part jamais (Elisa, 3 déc. : « par affection, et non par culpabilité ») ;
  // la nuit, il dort (les yeux fermés, de petits « z ») ; un câlin le réveille le temps d'un câlin
  const nuit = useNuit()
  const dort = nuit && fx.length === 0
  // ses petits gestes (Elisa, 3 déc.) ; pas pendant un soin, ni quand il dort
  const gestes = useGestes(!dort && fx.length === 0, 2500)
  const anniv = anniversaireAdoption(pet.adopted_at)
  // les câlins de la famille aujourd'hui : chacun peut lui en faire un (ceux qui ont leur téléphone)
  const caliners = members.filter((m) => m.user_id)
  const ontCaline = new Set(starLog.filter((x) => x.reason === 'caresse' && x.member_id && isToday(x.created_at)).map((x) => x.member_id))
  const calins = caliners.filter((m) => ontCaline.has(m.id)).length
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
      {/* à qui il est, et depuis quand : le souvenir de son arrivée (Elisa, 3 déc.) */}
      <p className="-mt-1 mb-2.5 px-1 text-sous text-brume">
        Le compagnon de toute la famille · {arriveLe(pet.adopted_at)}
      </p>
      {/* chaque année, le jour de son arrivée : sa fête */}
      {anniv > 0 && <AnniversaireAdoption nom={pet.name} ans={anniv} />}
      {/* la scène : il vit, on voit l'effet de chaque geste ; la nuit, il dort sous les étoiles */}
      <div
        className="compagnon-scene relative mt-1 overflow-hidden rounded-[24px] shadow-carte transition-[background] duration-700"
        style={{ background: nuit ? 'linear-gradient(180deg, #1E2353 0%, #3A3F86 54%, #4C7A4A 54.4%, #3C6440 100%)' : 'linear-gradient(180deg, #D9ECFF 0%, #F1F7FF 54%, #CFEAC0 54.4%, #BBDFA6 100%)' }}
      >
        {nuit ? (
          <>
            {/* la lune respire doucement ; de temps en temps, une étoile filante traverse le ciel */}
            <span aria-hidden className="lune-respire absolute right-[9%] top-[11%] block h-[34px] w-[34px] rounded-full bg-[#FFF4C9] shadow-[0_0_24px_6px_rgba(255,240,190,0.45)]" />
            <span aria-hidden className="etoile-filante left-[62%] top-[14%]" />
            {[[8, 30], [26, 36], [44, 12], [58, 26], [70, 40], [86, 50], [48, 44], [34, 22]].map(([x, y], i) => (
              <span key={i} aria-hidden className="absolute block h-[3px] w-[3px] rounded-full bg-white" style={{ left: `${x}%`, top: `${y}%`, opacity: 0.5 + (i % 3) * 0.2, animation: `lueur ${2.4 + (i % 3) * 0.7}s ease-in-out ${i * 0.3}s infinite` }} />
            ))}
            <span className="absolute left-3 top-3 rounded-full bg-white/15 px-3 py-1 text-note font-semibold text-white" role="status">
              {dort ? `${pet.name} dort… chut !` : `${pet.name} se réveille un instant`}
            </span>
          </>
        ) : (
          <>
            <span className="absolute left-[8%] top-[10%] h-[40px] w-[96px] rounded-full bg-white/70 blur-[6px]" />
            <span className="absolute right-[10%] top-[18%] h-[30px] w-[70px] rounded-full bg-white/60 blur-[6px]" />
          </>
        )}
        {/* chacun a son ombre douce sur l'herbe (les images n'en portent plus : elle y était dessinée en gris clair,
            et faisait une tache blanche sous l'animal) */}
        {pet.bed && (
          <span className="absolute bottom-[10%] left-[6%] block w-[30%]" style={nuit ? { filter: 'brightness(0.72) saturate(0.85)' } : undefined}>
            <span aria-hidden className="absolute inset-x-[6%] bottom-[1%] block h-[9%] rounded-[50%] bg-[#35612B]/30 blur-[5px]" />
            <img src={`./art/${pet.bed.replace(':', '-')}.webp`} alt="" className="relative block w-full" />
          </span>
        )}
        {gold && (
          <span className="absolute bottom-[8%] right-[8%] block w-[16%]" style={nuit ? { filter: 'brightness(0.72) saturate(0.85)' } : undefined}>
            <span aria-hidden className="absolute inset-x-[4%] bottom-[1%] block h-[10%] rounded-[50%] bg-[#35612B]/30 blur-xs" />
            <img src="./art/shop-gamelle.webp" alt="" className="relative block w-full" />
          </span>
        )}
        <button
          data-calme
          onClick={() => void caress()}
          className="absolute bottom-[8%] left-1/2 block -translate-x-1/2 transition-[width] duration-700"
          style={{ width: `${46 * stage.scale}%` }}
          aria-label={dort ? `Faire un câlin à ${pet.name}, qui dort` : `Caresser ${pet.name}`}
        >
          <span aria-hidden className="absolute inset-x-[14%] bottom-[0.5%] block h-[8%]">
            <span ref={gestes.ombre} className="block h-full w-full rounded-[50%] bg-[#1C3A18]/35 blur-[6px]" />
          </span>
          <span ref={gestes.corps} className="block" style={{ transformOrigin: '50% 100%' }}>
            <PetFigure
              pet={pet}
              yeux={dort ? 'fermes' : 'cligne'}
              className="w-full"
              style={{ animation: dort ? 'respire 4.6s ease-in-out infinite' : 'respire 3s ease-in-out infinite', transformOrigin: '50% 100%' }}
              filter={nuit ? 'brightness(0.86) saturate(0.92)' : undefined}
            />
          </span>
          {dort && (
            <span aria-hidden className="pointer-events-none absolute right-[6%] top-[2%] block font-rond font-extrabold text-white [text-shadow:0_1px_4px_rgba(20,16,60,0.5)]">
              {[0, 1, 2].map((i) => (
                <span key={i} className="zzz absolute block" style={{ fontSize: 15 + i * 4, animationDelay: `${i}s`, ['--zx' as string]: `${12 + i * 6}px` }}>
                  z
                </span>
              ))}
            </span>
          )}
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

      {caliners.length > 1 && <CalinsDuJour membres={caliners} ont={ontCaline} n={calins} nom={pet.name} />}

      <div className="mt-5 flex flex-wrap items-center gap-2 px-1">
        <h2 className="min-w-0 flex-1 font-rond text-titre3">Sa croissance</h2>
        <span className="shrink-0 text-note font-semibold text-teinte-fonce">{stage.label}</span>
      </div>
      <div className="mt-2 px-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-note text-brume">
          <span className="flex items-center gap-1 font-semibold text-[#D45D88]">
            <Heart size={13} fill="#E77BA0" strokeWidth={0} /> <span><Nombre n={pet.love} /> d’amour</span>
          </span>
          <span>{next ? <><Nombre n={progression} /> % · encore {next.min - pet.love} ♥ pour devenir {next.label.toLowerCase()}</> : 'il a tout l’amour du monde'}</span>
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

/** Il fait nuit (de 21 h à 7 h) : revu chaque minute. */
function useNuit() {
  const [nuit, setNuit] = useState(() => estNuit())
  useEffect(() => {
    const t = window.setInterval(() => setNuit(estNuit()), 60000)
    return () => window.clearInterval(t)
  }, [])
  return nuit
}

/** Chaque année, le jour de son arrivée : sa fête, avec des confettis (une fois par jour sur ce téléphone). */
function AnniversaireAdoption({ nom, ans }: { nom: string; ans: number }) {
  useEffect(() => {
    const cle = `nidoo.compagnon.fete.${new Date().toDateString()}`
    try {
      if (localStorage.getItem(cle)) return
      localStorage.setItem(cle, '1')
    } catch {
      /* la fête a lieu quand même */
    }
    const t = window.setTimeout(() => {
      success()
      confettis()
    }, 600)
    return () => window.clearTimeout(t)
  }, [])
  return (
    <div className="anim-pop mb-3 flex items-center gap-3 rounded-groupe bg-[#FFF4DD] px-3.5 py-3" role="status">
      <Art name="picto-gateau" size={44} />
      <p className="min-w-0 text-sous leading-snug">
        <span className="block font-rond text-titre3 leading-tight">
          {ans} an{ans > 1 ? 's' : ''} dans la famille !
        </span>
        Joyeux anniversaire d’adoption, {nom} 🎉
      </p>
    </div>
  )
}

/** Les câlins de la famille aujourd'hui (Elisa, 3 déc. : « chaque membre peut lui témoigner de l'affection ») : un
 *  petit défi tout doux, sans reproche pour ceux qui n'ont pas encore eu le temps. */
function CalinsDuJour({ membres, ont, n, nom }: { membres: Member[]; ont: Set<string | null>; n: number; nom: string }) {
  const tous = n >= membres.length
  return (
    <section className="mt-3 rounded-groupe bg-carte p-3.5 shadow-carte" aria-labelledby="calins-du-jour">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="calins-du-jour" className="text-corps font-semibold">Les câlins de la famille</h2>
        <span className="shrink-0 text-note font-semibold tabular-nums text-brume">
          <Nombre n={n} />/{membres.length} aujourd’hui
        </span>
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-2.5">
        {membres.map((m) => {
          const fait = ont.has(m.id)
          return (
            <li key={m.id} className="relative" aria-label={`${m.display_name} : ${fait ? 'un câlin aujourd’hui' : 'pas encore'}`}>
              <span className={`block rounded-full transition-[filter,opacity] duration-500 ${fait ? '' : 'opacity-60 grayscale-[0.7]'}`}>
                <Avatar m={m} size={38} />
              </span>
              {fait && (
                <span className="anim-pop absolute -bottom-0.5 -right-1 grid h-[18px] w-[18px] place-items-center rounded-full bg-white shadow-[0_1px_3px_rgba(29,26,43,0.25)]" aria-hidden="true">
                  <Heart size={11} fill="#E77BA0" strokeWidth={0} />
                </span>
              )}
            </li>
          )
        })}
      </ul>
      <p className="mt-2.5 text-note text-brume">{tous ? `Toute la famille a fait un câlin à ${nom} aujourd’hui 💜` : `Un câlin de chacun, et ${nom} est aux anges.`}</p>
    </section>
  )
}

const PETSTAGE_ORDER = ['bebe', 'jeune', 'adulte']

/** urgent : le soin du jour qui reste à donner, mis en avant d'un liseré violet (pas d'orange : l'orange est pour les
 *  avertissements, et le compagnon ne fait jamais de reproche — Elisa, 3 et 4 déc.) */
function Action({ icon, title, sub, onClick, done, muted, urgent, disabled }: { icon: ReactNode; title: string; sub: string; onClick: () => void; done?: boolean; muted?: boolean; urgent?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`presse flex items-center gap-3 rounded-groupe p-3 text-left shadow-carte ${done ? 'bg-remplissage' : urgent ? 'bg-carte ring-2 ring-teinte/30' : 'bg-carte'}`}
    >
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] ${done ? 'bg-white/70' : 'bg-teinte-doux'} ${muted ? 'opacity-60' : ''}`}>{icon}</span>
      <span className="min-w-0">
        <span className="flex items-center gap-1 text-corps font-semibold">
          {title} {done && <Check size={15} strokeWidth={3} className="text-vert-fonce" />}
        </span>
        <span className="block wrap-break-word text-note leading-snug text-brume">{sub}</span>
      </span>
    </button>
  )
}

function Things({ title, empty, items, value, onPick, onShop }: { title: string; empty: string; items: typeof SHOP; value: string | null; onPick: (k: string | null) => void; onShop: () => void }) {
  return (
    <>
      <p className="entete mt-5 px-1!">{title}</p>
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
      {/* le nom entier, sur deux lignes s'il le faut (« Panier douillet ») */}
      <span className={`mt-1 line-clamp-2 w-full text-center text-mini leading-tight ${on ? 'font-semibold text-teinte-fonce' : 'text-brume'}`}>{label}</span>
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
