import { Check, CircleHelp, Volume2 } from 'lucide-react'
import { elideDe } from '../lib/elision'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CARACTERES, PET_COST, SPECIES } from '../lib/data'
import { select, success, tap } from '../lib/haptic'
import { confettis } from '../lib/fete'
import { rebond } from '../lib/rebond'
import { jouer, precharger, sonCompagnon } from '../lib/sons'
import { useHome } from '../lib/store'
import { errorText } from '../lib/util'
import { prixCompagnon } from '../lib/collectionCompagnons'
import { CareIcon } from './care'
import type { Rayon } from './compagnonBoutique'
import { VieCompagnon } from './compagnonVie'
import { PetFigure, useGestes } from './pet'
import { StarsSheet } from './stars'
import { Art, Avatar, Btn, Etoiles, Page, Sheet, Nombre } from './ui'

// Le compagnon de la famille : on le choisit parmi huit animaux, qui ont chacun leur prénom (Moka, Biscuit, Glaçon…),
// et il grandit avec l'amour qu'on lui donne (bébé, puis jeune, puis adulte).

export function CompagnonPage({ onClose, choisir = false }: { choisir?: boolean; onClose: () => void }) {
  const { state } = useHome()
  // le moment de l'adoption : « Bienvenue dans la famille ! » (Elisa, 21 novembre)
  const [selection, setSelection] = useState(choisir)
  const [bienvenue, setBienvenue] = useState<{ species: string; name: string } | null>(null)
  const [rayon, setRayon] = useState<Rayon | null>(null)
  const avecLui = !!state.pet && !selection
  return (
    <>
      <Page title={avecLui ? state.pet!.name : 'Choisir un compagnon'} onClose={onClose} immersif={avecLui} scrollKey={avecLui ? 'compagnon' : 'adoption'}
        trailing={avecLui ? <button type="button" onClick={() => (tap(), setRayon('superette'))} className="presse rounded-full" aria-label={`${state.family.stars} étoiles. Ouvrir la boutique ${elideDe(state.pet!.name)}`}><StarsPill /></button> : <StarsPill />}>
        {avecLui ? <VieCompagnon pet={state.pet!} rayon={rayon} ouvrir={setRayon} /> : <Adopt onAdopte={(x) => { setSelection(false); setBienvenue(x) }} onActive={() => { if (choisir) onClose(); else setSelection(false) }} />}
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
              {possede ? <span className="absolute right-1 top-1 z-10 grid h-5 w-5 place-items-center rounded-full bg-vert-fonce text-white" aria-hidden="true"><Check size={13} strokeWidth={3} /></span> : !gratuit && <span className="absolute right-1 top-1 z-10 flex items-center gap-0.5 rounded-full bg-carte/95 px-1 py-0.5 text-[10px] font-bold text-teinte-fonce" aria-hidden="true">{PET_COST}<Art name="picto-etoile" size={12} /></span>}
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
    { icone: <Art name="picto-coeur" size={34} />, fond: '#FCE7EF', titre: 'De l’amour', texte: 'Des câlins et des jeux pour le faire grandir.' },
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
    <div data-sortie="fondu" className="anim-fondu absolute inset-0 z-45 flex flex-col" role="dialog" aria-modal="true" aria-label={`Bienvenue dans la famille, ${name} !`} style={{ background: 'linear-gradient(180deg, #D9ECFF 0%, #F1F7FF 52%, #CFEAC0 52.4%, #B5DCA0 100%)' }}>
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
