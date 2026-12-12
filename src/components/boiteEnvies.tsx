import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarPlus, Check, ChevronDown, ClipboardPaste, Dices, Gift, Heart, Link, MapPin, MoreHorizontal, Navigation, Paperclip, Pencil, Play, Plus, Sparkles, Ticket, Trash2, UtensilsCrossed, type LucideIcon } from 'lucide-react'
import { Art, Avatar, Btn, Segments, Sheet } from './ui'
import { ListesEnvies } from './Envies'
import { BarreLien } from './lienAgenda'
import { lienDans, type DocumentALire } from '../lib/lienImport'
import { preparerDocument, SOUCIS_DOCUMENT } from '../lib/documentALire'
import { SourcesDocument } from './sourcesDocument'
import { EventSheet } from './sheets'
import { useHome } from '../lib/store'
import { cleLienEnvie, enviesDe, lienEnvie, memeNom, OCCASIONS, UNIVERS, VERDICTS, type EnvieLieu, type EnvieLue, type GenreLieu, type Univers, type Verdict } from '../lib/envies'
import type { FamEvent } from '../lib/types'
import { ago, errorText } from '../lib/util'
import { ouvrirLieu } from '../lib/plans'
import { situerEnvie, type Situe } from '../lib/situerEnvie'
import { photoDuLien } from './importerLien'
import { petille } from '../lib/fete'
import { select, success, tap } from '../lib/haptic'

// La boîte à envies de la famille (Elisa, 9 déc. : « tout réunir dans la Wishlist, avec trois univers : Cadeaux,
// Restaurants et Lieux à faire ») : les cadeaux restent la wishlist de chacun ; les restos à tester et les sorties à
// faire sont à toute la famille. Un lien vu sur TikTok ou Instagram s'y range : Nidoo lit son nom, retrouve son adresse
// sur la carte. Ensuite, la boucle complète (Elisa, 9 déc. : « repérer, classer, décider, planifier, se souvenir ») :
// « Moi aussi » (deux envies : « À deux », en tête), « Choisir pour nous » quand personne ne sait, « Planifier » dans
// l'agenda, et après y être allé, le verdict (Pépite, Sympa, Bof), qu'on peut partager dans le Fil.

const ESTVIDEO = /(^|\.)(tiktok|instagram|youtube|youtu)\.(com|be)$/i
const estVideo = (lien: string) => {
  try {
    return ESTVIDEO.test(new URL(lien).hostname)
  } catch {
    return false
  }
}
const ouEst = (x: Pick<EnvieLieu, 'titre' | 'adresse'>) => [x.titre, x.adresse].filter(Boolean).join(', ')
const mouvementReduit = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Une sortie pré-remplie pour l'agenda : samedi prochain, 20 h pour un resto, 15 h pour une sortie. */
function sortiePourAgenda(x: EnvieLieu): FamEvent {
  const d = new Date()
  const heure = x.genre === 'resto' ? 20 : 15
  const jours = (6 - d.getDay() + 7) % 7
  d.setDate(d.getDate() + (jours === 0 && d.getHours() >= heure - 2 ? 7 : jours))
  d.setHours(heure, 0, 0, 0)
  return {
    id: '',
    family_id: x.family_id,
    title: x.titre.slice(0, 80),
    kind: x.genre === 'resto' ? 'repas' : 'sortie',
    starts_at: d.toISOString(),
    all_day: false,
    yearly: false,
    created_by: null,
    lieu: x.adresse ? `${x.titre}\n${x.adresse}` : x.titre,
    description: [x.note, lienEnvie(x.lien) && (estVideo(x.lien) ? `La vidéo : ${x.lien}` : x.lien)].filter(Boolean).join('\n') || null,
    members: [],
  }
}

export function BoiteEnvies({ ouvrirAjout, fermerAjout }: { ouvrirAjout: boolean; fermerAjout: () => void }) {
  const [univers, setUnivers] = useState<Univers>(() => {
    try {
      const u = sessionStorage.getItem('nidoo-univers')
      return u === 'resto' || u === 'lieu' ? u : 'cadeau'
    } catch {
      return 'cadeau'
    }
  })
  const [coller, setColler] = useState(false)
  // le + de la Wishlist (Elisa, 12 déc. : « ce n'est pas forcément un cadeau, ça peut être un lieu ») : une seule feuille
  // « Ajouter une envie », rangée d'avance dans l'onglet ouvert, où l'on choisit resto, sortie ou cadeau, et où l'on
  // peut donner un lien, une photo, un PDF ou un QR code
  const [ajout, setAjout] = useState(false)
  useEffect(() => {
    if (!ouvrirAjout) return
    fermerAjout()
    setAjout(true)
  }, [ouvrirAjout, fermerAjout])
  const choisirUnivers = (u: Univers) => {
    tap()
    setUnivers(u)
    try {
      sessionStorage.setItem('nidoo-univers', u)
    } catch {
      /* rien */
    }
  }
  return (
    <div>
      {/* les trois univers (Elisa, 11 déc. : « les onglets les plus horribles, c'est fouillis ») : plus une deuxième
          rangée de pastilles sous celle d'Organiser, mais des onglets en texte, soulignés, d'un autre niveau ; puis un
          champ où coller un lien, qui se lit comme un champ */}
      <div className="mx-4 mb-1 mt-1">
        <OngletsUnivers value={univers} onChange={choisirUnivers} />
        <BarreLien className="mt-3.5" icone={Paperclip} texte="Un lien, une photo, une capture…" action="Ranger" onClick={() => setColler(true)} />
      </div>
      {univers === 'cadeau' ? (
        <ListesEnvies ouvrirAjout={false} fermerAjout={fermerAjout} />
      ) : (
        <ListeLieux key={univers} genre={univers} ouvrirAjout={false} fermerAjout={fermerAjout} />
      )}
      {(coller || ajout) && (
        <GarderEnvieSheet
          genre={ajout ? univers : undefined}
          titre={ajout ? 'Ajouter une envie' : undefined}
          onClose={() => (setColler(false), setAjout(false))}
          onGarde={(u) => {
            setColler(false)
            setAjout(false)
            choisirUnivers(u)
            window.dispatchEvent(new Event('nidoo-envies'))
          }}
        />
      )}
    </div>
  )
}

/** Les restos ou les sorties de la famille, tenus à jour (et rechargés quand une feuille en ajoute). */
export function useEnviesLieux() {
  const { state, api } = useHome()
  const fid = state.family.id
  const [liste, setListe] = useState<EnvieLieu[] | null>(null)
  const [erreur, setErreur] = useState(false)
  const req = useRef(0)
  const recharger = useCallback(async () => {
    const v = ++req.current
    try {
      const l = await api.enviesLieux(fid)
      if (v === req.current) { setListe(l); setErreur(false) }
    } catch {
      if (v === req.current) setErreur(true)
    }
  }, [api, fid])
  useEffect(() => {
    void recharger()
    const t = window.setInterval(() => { if (!document.hidden) void recharger() }, 15000)
    const ici = () => void recharger()
    window.addEventListener('nidoo-envies', ici)
    document.addEventListener('visibilitychange', ici)
    return () => { window.clearInterval(t); window.removeEventListener('nidoo-envies', ici); document.removeEventListener('visibilitychange', ici); req.current++ }
  }, [recharger])
  return { liste, setListe, erreur, recharger }
}

function ListeLieux({ genre, ouvrirAjout, fermerAjout }: { genre: GenreLieu; ouvrirAjout: boolean; fermerAjout: () => void }) {
  const { liste, setListe, erreur, recharger } = useEnviesLieux()
  const [ajout, setAjout] = useState<'main' | 'lien' | null>(null)
  const [faitsOuverts, setFaitsOuverts] = useState(false)

  useEffect(() => {
    if (!ouvrirAjout) return
    fermerAjout()
    setAjout('main')
  }, [ouvrirAjout, fermerAjout])

  const miens = (liste ?? []).filter((x) => x.genre === genre)
  // les envies communes d'abord (« À deux »), puis les plus récentes
  const aFaire = miens.filter((x) => !x.fait_at).sort((a, b) => enviesDe(b).length - enviesDe(a).length || b.created_at.localeCompare(a.created_at))
  const faits = miens.filter((x) => x.fait_at).sort((a, b) => (b.fait_at ?? '').localeCompare(a.fait_at ?? ''))

  return (
    <div className="mx-4 pb-5">
      <div className="mb-1 mt-5 px-1">
        <h3 className="font-rond text-titre2">{genre === 'resto' ? 'Restos à tester' : 'Sorties à faire'}</h3>
        <p className="mt-0.5 text-note text-brume">{liste ? (aFaire.length === 0 ? 'Pour toute la maison' : `${aFaire.length} ${genre === 'resto' ? (aFaire.length > 1 ? 'adresses à essayer' : 'adresse à essayer') : aFaire.length > 1 ? 'idées de sortie' : 'idée de sortie'}`) : '\u00a0'}</p>
      </div>
      {aFaire.length >= 2 && <Roulette genre={genre} lieux={aFaire} />}
      {erreur && <div className="groupe mt-3 p-4 text-sous text-brume" role="alert">Impossible de charger la liste.<button className="ml-2 font-bold text-teinte" onClick={() => void recharger()}>Réessayer</button></div>}
      {!liste && !erreur && <div role="status" aria-label="Chargement" className="mt-3 space-y-2">{[0, 1].map((n) => <div key={n} className="groupe flex items-center gap-3 p-3 shadow-carte" aria-hidden="true"><div className="h-[76px] w-[76px] shrink-0 animate-pulse rounded-2xl bg-teinte-doux motion-reduce:animate-none" /><div className="flex-1 space-y-3"><div className="h-4 w-3/4 animate-pulse rounded-full bg-teinte-doux motion-reduce:animate-none" /><div className="h-3 w-1/3 animate-pulse rounded-full bg-doux motion-reduce:animate-none" /></div></div>)}</div>}
      {liste && aFaire.length === 0 && (
        <div className="groupe mt-3 flex flex-col items-center px-6 py-6 text-center shadow-carte">
          <IconeUnivers genre={genre} taille={56} />
          <h4 className="mt-3 font-rond text-titre3">{genre === 'resto' ? 'Aucun resto à tester' : 'Aucune sortie prévue'}</h4>
          <p className="mt-1 text-sous text-brume">{genre === 'resto' ? 'Un resto vu sur TikTok ? Colle le lien : je trouve son nom et son adresse.' : 'Un musée, une balade, une expo vus passer ? Colle le lien, je range.'}</p>
          <div className="mt-4 flex w-full flex-col gap-2">
            <Btn onClick={() => setAjout('lien')}><ClipboardPaste size={18} /> Coller un lien</Btn>
            <Btn kind="gris" onClick={() => setAjout('main')}><Plus size={18} /> Écrire à la main</Btn>
          </div>
        </div>
      )}
      <div className="mt-3 space-y-2">{aFaire.map((x, i) => <CarteLieu key={x.id} lieu={x} index={i} setListe={setListe} recharger={recharger} />)}</div>
      {liste && aFaire.length > 0 && <Btn kind="teinte" className="mt-3" onClick={() => setAjout('main')}><Plus size={18} /> {genre === 'resto' ? 'Ajouter un resto' : 'Ajouter une sortie'}</Btn>}
      {faits.length > 0 && (
        <div className="mt-5">
          <button type="button" onClick={() => { tap(); setFaitsOuverts((o) => !o) }} aria-expanded={faitsOuverts} className="presse flex min-h-11 w-full items-center gap-2 px-1 text-left">
            <span className="flex-1 font-rond text-titre3 font-bold">{genre === 'resto' ? 'Déjà testés' : 'Déjà faites'} <span className="font-sans text-legende font-medium tabular-nums text-brume">{faits.length}</span></span>
            <ChevronDown size={18} className={`text-brume transition-transform motion-reduce:transition-none ${faitsOuverts ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          {faitsOuverts && <div className="mt-1 space-y-2">{faits.map((x, i) => <CarteLieu key={x.id} lieu={x} index={i} setListe={setListe} recharger={recharger} />)}</div>}
        </div>
      )}
      <p className="mt-4 text-center text-note text-brume">Toute la maison voit et complète cette liste.</p>
      {ajout && <GarderEnvieSheet genre={genre} avecLien={ajout === 'lien'} onClose={() => setAjout(null)} onGarde={() => { setAjout(null); void recharger() }} />}
    </div>
  )
}

function CarteLieu({ lieu: x, index: i, setListe, recharger }: { lieu: EnvieLieu; index: number; setListe: (f: (l: EnvieLieu[] | null) => EnvieLieu[] | null) => void; recharger: () => Promise<void> }) {
  const { state, api, toast } = useHome()
  const fid = state.family.id
  const moi = state.me.id
  const [edition, setEdition] = useState(false)
  const [planifier, setPlanifier] = useState(false)
  const [verdict, setVerdict] = useState(false)
  const membre = (id: string | null) => state.members.find((m) => m.id === id) ?? (moi === id ? state.me : null)
  const qui = membre(x.added_by)
  const envies = enviesDe(x)
  const jen = envies.includes(moi)
  const lien = lienEnvie(x.lien)
  const fait = x.genre === 'resto' ? 'Testé' : 'Fait'
  const v = VERDICTS.find((y) => y.cle === x.verdict)

  const aussi = async () => {
    select()
    const oui = !jen
    setListe((l) => l?.map((y) => (y.id === x.id ? { ...y, aussi: oui ? [...new Set([...(y.aussi ?? []), moi])] : (y.aussi ?? []).filter((m) => m !== moi) } : y)) ?? l)
    try {
      await api.envieLieuAussi(fid, x.id, oui)
      if (oui && envies.length >= 1) toast(envies.length === 1 ? 'Vous êtes deux à en avoir envie 🔥' : 'Ton envie est comptée 🔥')
    } catch (e) {
      toast(errorText(e), 'err')
      void recharger()
    }
  }
  const remettre = async () => {
    setListe((l) => l?.map((y) => (y.id === x.id ? { ...y, fait_at: null, verdict: null, avis: '' } : y)) ?? l)
    try {
      await api.modifierEnvieLieu(fid, x.id, { fait_at: null, verdict: null, avis: '' })
    } catch (e) {
      toast(errorText(e), 'err')
      void recharger()
    }
  }

  return (
    <article className={`groupe agenda-entre p-3 shadow-carte ${x.fait_at ? 'opacity-90' : ''}`} style={{ animationDelay: Math.min(i * 40, 220) + 'ms' }}>
      <div className="flex items-start gap-3">
        <div className="flex h-[76px] w-[76px] shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-doux">
          {x.photo ? <img src={x.photo} alt="" className="h-full w-full object-cover" loading="lazy" /> : <IconeUnivers genre={x.genre} taille={44} nu />}
        </div>
        <div className="min-w-0 flex-1">
          <p className={`line-clamp-2 wrap-break-word text-sous font-semibold leading-snug ${x.fait_at ? 'text-brume' : ''}`}>{x.titre}</p>
          {x.adresse && <p className="mt-0.5 flex items-start gap-1 text-legende text-brume"><MapPin size={13} className="mt-[3px] shrink-0" aria-hidden="true" /><span className="line-clamp-2">{x.adresse}</span></p>}
          {(envies.length >= 2 || v) && (
            <p className="mt-0.5 flex flex-wrap gap-x-3">
              {envies.length >= 2 && !x.fait_at && <span className="text-note font-bold text-[#A4431E]">🔥 {envies.length === 2 ? 'À deux' : `À ${envies.length}`}</span>}
              {v && <span className="text-note font-bold" style={{ color: v.encre }}>{v.emoji} {v.label}</span>}
            </p>
          )}
          {x.avis ? <p className="mt-0.5 line-clamp-2 text-legende italic text-brume">« {x.avis} »</p> : x.note ? <p className="mt-0.5 line-clamp-2 text-legende italic text-brume">« {x.note} »</p> : null}
          <p className="mt-1 flex items-center gap-1.5 text-note text-brume">
            {qui && <Avatar m={qui} size={18} />}
            <span className="truncate">{x.fait_at ? `${fait} · ${ago(x.fait_at)}` : `${qui ? (qui.id === moi ? 'Ajouté par toi' : 'Ajouté par ' + qui.display_name) : 'Ajouté'} · ${ago(x.created_at)}`}</span>
          </p>
        </div>
        <div className="-mr-1 -mt-1 flex shrink-0 flex-col items-center">
          <button type="button" onClick={() => setEdition(true)} aria-label={`Modifier ${x.titre}`} className="presse flex h-10 w-10 items-center justify-center rounded-full text-brume"><MoreHorizontal size={19} /></button>
          {!x.fait_at && x.added_by !== moi && (
            <button type="button" onClick={() => void aussi()} aria-pressed={jen} aria-label={jen ? 'Je n’en ai plus envie' : 'Moi aussi j’en ai envie'} className="presse flex h-10 w-10 items-center justify-center rounded-full text-[#C2456E]">
              <Heart size={20} strokeWidth={2.4} fill={jen ? 'currentColor' : 'none'} className={jen ? 'anim-pop' : ''} />
            </button>
          )}
        </div>
      </div>
      {/* un seul bouton plein (« Y aller ») ; les autres en mots, plus une rangée de pastilles (Elisa, 11 déc. : « ça fait
          trop ») */}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        {!x.fait_at && (
          <>
            <button type="button" onClick={() => void ouvrirLieu(ouEst(x))} className="presse flex min-h-9 items-center gap-1.5 rounded-full bg-teinte px-3 text-note font-bold text-white">
              <Navigation size={14} strokeWidth={2.6} aria-hidden="true" /> Y aller
            </button>
            <button type="button" onClick={() => { tap(); setPlanifier(true) }} className="presse flex min-h-11 items-center gap-1.5 text-note font-bold text-teinte-fonce">
              <CalendarPlus size={14} strokeWidth={2.4} aria-hidden="true" /> Planifier
            </button>
          </>
        )}
        {lien && (
          <a href={lien} target="_blank" rel="noopener noreferrer" aria-label={estVideo(lien) ? 'Voir la vidéo' : 'Voir le lien'} className="presse flex min-h-11 min-w-9 items-center justify-center gap-1 text-note font-bold text-teinte-fonce">
            {estVideo(lien) ? <Play size={14} strokeWidth={2.6} fill="currentColor" aria-hidden="true" /> : <Link size={14} aria-hidden="true" />}
            {x.fait_at && (estVideo(lien) ? 'La vidéo' : 'Le lien')}
          </a>
        )}
        {x.fait_at ? (
          <button type="button" onClick={() => void remettre()} className="presse ml-auto flex min-h-11 items-center text-note font-bold text-brume">Remettre</button>
        ) : (
          <button type="button" onClick={() => { tap(); setVerdict(true) }} className="presse ml-auto flex min-h-11 items-center gap-1 text-note font-bold text-vert-fonce">
            <Check size={15} strokeWidth={3} aria-hidden="true" /> {fait}
          </button>
        )}
      </div>
      {edition && <ModifierLieuSheet lieu={x} onClose={() => setEdition(false)} onFini={() => { setEdition(false); void recharger() }} />}
      {planifier && createPortal(<EventSheet modele={sortiePourAgenda(x)} kind={x.genre === 'resto' ? 'repas' : 'sortie'} onClose={() => setPlanifier(false)} />, document.body)}
      {verdict && <VerdictSheet lieu={x} onClose={() => setVerdict(false)} onFini={() => { setVerdict(false); void recharger() }} />}
    </article>
  )
}

/** « On mange où ? » : quand personne ne veut choisir, Nidoo tire au sort parmi les adresses pas encore testées. */
function Roulette({ genre, lieux }: { genre: GenreLieu; lieux: EnvieLieu[] }) {
  const [tirage, setTirage] = useState<EnvieLieu | null>(null)
  const [tourne, setTourne] = useState(false)
  const [planifier, setPlanifier] = useState(false)
  const minuterie = useRef(0)
  useEffect(() => () => window.clearInterval(minuterie.current), [])
  const lancer = () => {
    if (tourne) return
    tap()
    // un tirage au hasard, mais pas deux fois le même d'affilée ; « À deux » a un peu plus de chances
    const urne = lieux.flatMap((x) => (enviesDe(x).length >= 2 ? [x, x] : [x])).filter((x) => x.id !== tirage?.id)
    const final = urne[Math.floor(Math.random() * urne.length)] ?? lieux[0]
    if (mouvementReduit()) {
      setTirage(final)
      success()
      return
    }
    setTourne(true)
    let n = 0
    minuterie.current = window.setInterval(() => {
      n++
      if (n >= 12) {
        window.clearInterval(minuterie.current)
        setTirage(final)
        setTourne(false)
        success()
        return
      }
      select()
      setTirage(lieux[n % lieux.length])
    }, 70 + n * 6)
  }
  return (
    <section className="groupe mt-3 p-3 shadow-carte" aria-label={genre === 'resto' ? 'On mange où ?' : 'Une sortie au hasard'}>
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sous font-bold">{genre === 'resto' ? 'On mange où ?' : 'On fait quoi ?'}</p>
          <p className="text-note text-brume">{genre === 'resto' ? 'Personne n’arrive à choisir ? Je tire au sort.' : 'Une sortie au hasard parmi vos envies.'}</p>
        </div>
        <button type="button" onClick={lancer} disabled={tourne} className="presse flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-teinte px-3.5 text-note font-bold text-white">
          <Dices size={17} strokeWidth={2.4} className={tourne ? 'animate-spin motion-reduce:animate-none' : ''} aria-hidden="true" /> {tirage && !tourne ? 'Relancer' : 'Choisir pour nous'}
        </button>
      </div>
      {tirage && (
        <div className="mt-3 rounded-2xl bg-teinte-doux p-2.5" aria-live="polite">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/60">
              {tirage.photo ? <img src={tirage.photo} alt="" className="h-full w-full object-cover" /> : <IconeUnivers genre={genre} taille={40} nu />}
            </div>
            <div className="min-w-0 flex-1 text-teinte-fonce">
              {!tourne && <p className="text-note font-bold uppercase tracking-wide opacity-80">Le hasard a choisi</p>}
              <p className="truncate text-sous font-extrabold">{tirage.titre}</p>
              {tirage.adresse && <p className="truncate text-note opacity-80">{tirage.adresse}</p>}
            </div>
          </div>
          {!tourne && (
            <div className="anim-entre mt-2.5 flex gap-2">
              <button type="button" onClick={() => void ouvrirLieu(ouEst(tirage))} className="presse flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-teinte text-note font-bold text-white"><Navigation size={14} strokeWidth={2.6} aria-hidden="true" /> Y aller</button>
              <button type="button" onClick={() => setPlanifier(true)} className="presse flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-white text-note font-bold text-teinte-fonce"><CalendarPlus size={14} strokeWidth={2.4} aria-hidden="true" /> Planifier</button>
            </div>
          )}
        </div>
      )}
      {planifier && tirage && createPortal(<EventSheet modele={sortiePourAgenda(tirage)} kind={tirage.genre === 'resto' ? 'repas' : 'sortie'} onClose={() => setPlanifier(false)} />, document.body)}
    </section>
  )
}

/** « Testé ✓ » : alors, c'était comment ? Le verdict, un mot à retenir, et (si on veut) on le raconte dans le Fil. */
function VerdictSheet({ lieu, onClose, onFini }: { lieu: EnvieLieu; onClose: () => void; onFini: () => void }) {
  const { state, api, toast } = useHome()
  const [choix, setChoix] = useState<Verdict | null>(null)
  const [avis, setAvis] = useState('')
  const [partager, setPartager] = useState(true)
  const zone = useRef<HTMLDivElement>(null)
  const [busy, setBusy] = useState(false)
  const enregistrer = async (avecVerdict: boolean, el: Element | null) => {
    if (busy) return
    setBusy(true)
    try {
      const v = avecVerdict ? VERDICTS.find((x) => x.cle === choix) : undefined
      await api.modifierEnvieLieu(state.family.id, lieu.id, { fait_at: new Date().toISOString(), verdict: v?.cle ?? null, avis: avecVerdict ? avis.trim().slice(0, 200) : '' })
      if (v && partager) {
        const ville = lieu.adresse.split(',').pop()?.trim()
        const texte = `${v.emoji} ${v.label} : ${lieu.titre}${ville ? ` (${ville})` : ''}${avis.trim() ? ` — ${avis.trim()}` : ''}`.slice(0, 600)
        const lien = lienEnvie(lieu.lien)
        await api.postMoment(state.family.id, state.me.id, { body: lien ? `${texte}\n${lien}` : texte }).catch(() => toast('Gardé, mais pas pu le raconter dans le Fil', 'err'))
      }
      success()
      if (el) petille(el)
      toast(v ? (partager ? 'Votre avis est dans le Fil' : 'Votre avis est gardé') : lieu.genre === 'resto' ? 'Testé !' : 'Fait !')
      onFini()
    } catch (e) {
      toast(errorText(e), 'err')
      setBusy(false)
    }
  }
  return (
    <Sheet title="Alors, c’était comment ?" onClose={onClose}>
      <div className="space-y-4 px-4 pb-5">
        <p className="text-sous font-semibold">{lieu.titre}</p>
        <div ref={zone} className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Notre verdict">
          {VERDICTS.map((v) => (
            <button key={v.cle} type="button" role="radio" aria-checked={choix === v.cle} onClick={() => { select(); setChoix(v.cle) }} className={`presse flex flex-col items-center gap-1 rounded-2xl py-3 text-note font-bold ${choix === v.cle ? 'ring-2 ring-teinte' : 'ring-1 ring-black/5'}`} style={{ background: v.fond, color: v.encre }}>
              <span className={`text-[28px] leading-none ${choix === v.cle ? 'anim-pop' : ''}`} aria-hidden="true">{v.emoji}</span>
              {v.label}
            </button>
          ))}
        </div>
        <label className="block text-sous font-semibold">À retenir pour la prochaine fois <span className="font-normal text-brume">(facultatif)</span>
          <input className="champ mt-1" value={avis} maxLength={200} placeholder={lieu.genre === 'resto' ? 'Ex. le tiramisu, et réserver avant' : 'Ex. y aller tôt, parking derrière'} onChange={(e) => setAvis(e.target.value)} />
        </label>
        <button type="button" role="switch" aria-checked={partager} onClick={() => { tap(); setPartager((p) => !p) }} className="presse flex min-h-12 w-full items-center gap-2 rounded-2xl bg-doux px-3 text-left text-sous font-semibold">
          <span className="flex-1">Raconter dans le Fil</span>
          <span className={`flex h-6 w-10 items-center rounded-full p-0.5 ${partager ? 'justify-end bg-teinte' : 'justify-start bg-remplissage'}`} aria-hidden="true"><span className="h-5 w-5 rounded-full bg-white shadow-xs" /></span>
        </button>
        <Btn disabled={busy || !choix} onClick={() => void enregistrer(true, zone.current)}>{choix ? 'Garder notre verdict' : 'Choisis un verdict'}</Btn>
        <button type="button" disabled={busy} onClick={() => void enregistrer(false, null)} className="presse mx-auto flex min-h-11 items-center px-3 text-sous font-semibold text-brume">Juste {lieu.genre === 'resto' ? 'testé' : 'fait'}, sans avis</button>
      </div>
    </Sheet>
  )
}

function ModifierLieuSheet({ lieu, onClose, onFini }: { lieu: EnvieLieu; onClose: () => void; onFini: () => void }) {
  const { state, api, toast } = useHome()
  const [titre, setTitre] = useState(lieu.titre)
  const [adresse, setAdresse] = useState(lieu.adresse)
  const [note, setNote] = useState(lieu.note)
  const [genre, setGenre] = useState<GenreLieu>(lieu.genre)
  const [busy, setBusy] = useState(false)
  const [retirer, setRetirer] = useState(false)
  const faire = async (f: () => Promise<void>, msg: string) => {
    if (busy) return
    setBusy(true)
    try {
      await f()
      success()
      toast(msg)
      onFini()
    } catch (e) {
      toast(errorText(e), 'err')
      setBusy(false)
    }
  }
  const enregistrer = async () => {
    const t = titre.trim().slice(0, 80)
    const a = adresse.trim().slice(0, 160)
    // le nom ou l'adresse ont changé : on le cherche de nouveau sur la carte
    const point = t !== lieu.titre || a !== lieu.adresse || genre !== lieu.genre ? await situerEnvie(t, a, genre, 4000) : undefined
    await api.modifierEnvieLieu(state.family.id, lieu.id, { titre: t, adresse: a, note: note.trim().slice(0, 200), genre, ...(point !== undefined ? { lat: point?.lat ?? null, lon: point?.lon ?? null } : {}) })
  }
  return createPortal(
    retirer ? (
      <Sheet title="Retirer de vos envies ?" onClose={onClose}>
        <div className="space-y-3 px-4 pb-5"><p className="text-sous text-brume">{lieu.titre}</p><Btn disabled={busy} onClick={() => void faire(() => api.retirerEnvieLieu(state.family.id, lieu.id), 'Retiré')}><Trash2 size={18} /> Retirer</Btn><Btn kind="gris" onClick={() => setRetirer(false)}>Annuler</Btn></div>
      </Sheet>
    ) : (
      <Sheet title="Modifier" onClose={onClose}>
        <form className="space-y-4 px-4 pb-5" onSubmit={(e) => { e.preventDefault(); if (titre.trim()) void faire(enregistrer, 'Modifié') }}>
          <Segments value={genre} onChange={setGenre} options={[{ key: 'resto' as const, label: 'Resto' }, { key: 'lieu' as const, label: 'Sortie' }]} />
          <label className="block text-sous font-semibold">Nom<input className="champ mt-1" value={titre} maxLength={80} onChange={(e) => setTitre(e.target.value)} required /></label>
          <label className="block text-sous font-semibold">Adresse ou ville<input className="champ mt-1" value={adresse} maxLength={160} placeholder="Ex. 12 rue des Lilas, Lyon" onChange={(e) => setAdresse(e.target.value)} /></label>
          <label className="block text-sous font-semibold">Un mot<input className="champ mt-1" value={note} maxLength={200} placeholder="Ex. réserver le week-end" onChange={(e) => setNote(e.target.value)} /></label>
          <Btn type="submit" disabled={busy || !titre.trim()}><Pencil size={17} /> Enregistrer</Btn>
          <button type="button" onClick={() => setRetirer(true)} className="presse mx-auto flex min-h-11 items-center gap-1.5 px-3 text-sous font-semibold text-peche-fonce"><Trash2 size={16} /> Retirer de la liste</button>
        </form>
      </Sheet>
    ),
    document.body,
  )
}

/** La fiche d'une envie touchée sur la Carte : où c'est, y aller, la vidéo. */
export function FicheEnvieSheet({ lieu, onClose }: { lieu: EnvieLieu; onClose: () => void }) {
  const { state } = useHome()
  const lien = lienEnvie(lieu.lien)
  const qui = state.members.find((m) => m.id === lieu.added_by) ?? (state.me.id === lieu.added_by ? state.me : null)
  const v = VERDICTS.find((y) => y.cle === lieu.verdict)
  return createPortal(
    <Sheet title={lieu.genre === 'resto' ? 'Resto à tester' : 'Sortie à faire'} onClose={onClose}>
      <div className="space-y-4 px-4 pb-5">
        <div className="flex items-start gap-3">
          <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-doux">
            {lieu.photo ? <img src={lieu.photo} alt="" className="h-full w-full object-cover" /> : <IconeUnivers genre={lieu.genre} taille={44} nu />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-corps font-bold">{lieu.titre}</p>
            {lieu.adresse && <p className="mt-0.5 text-sous text-brume">{lieu.adresse}</p>}
            {v && <p className="mt-1 text-note font-bold" style={{ color: v.encre }}>{v.emoji} {v.label}{lieu.avis ? ` · « ${lieu.avis} »` : ''}</p>}
            {qui && <p className="mt-1 text-note text-brume">Ajouté par {qui.id === state.me.id ? 'toi' : qui.display_name}</p>}
          </div>
        </div>
        <div className="flex gap-2">
          <Btn className="flex-1" onClick={() => void ouvrirLieu(ouEst(lieu))}><Navigation size={17} /> Y aller</Btn>
          {lien && <a href={lien} target="_blank" rel="noopener noreferrer" className="presse flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-full bg-teinte-doux text-sous font-bold text-teinte-fonce">{estVideo(lien) ? <><Play size={16} fill="currentColor" aria-hidden="true" /> La vidéo</> : <><Link size={16} aria-hidden="true" /> Le lien</>}</a>}
        </div>
      </div>
    </Sheet>,
    document.body,
  )
}

type QuoiLu = 'lien' | 'photo' | 'pdf' | 'texte'
type Lecture = { e: 'rien' } | { e: 'lecture'; quoi: QuoiLu } | { e: 'lu'; inconnu: boolean } | { e: 'souci'; texte: string }
const LIT_ENVIE: Record<QuoiLu, string> = {
  lien: 'Je regarde le lien… je cherche le nom et l’adresse.',
  photo: 'Je regarde la photo… je cherche le nom, l’adresse ou le prix.',
  pdf: 'Je lis le document… je cherche le nom, l’adresse ou le prix.',
  texte: 'Je lis le texte… je cherche le nom, l’adresse ou le prix.',
}
const SOUCIS: Record<string, string> = {
  lien: 'Ce lien ne s’ouvre pas. Vérifie-le, ou écris à la main.',
  limite: 'Beaucoup de liens lus aujourd’hui : remplis à la main, ça marche aussi.',
}
type Repere = { genre: GenreLieu; titre: string; adresse: string; coche: boolean }

/**
 * « Garder dans nos envies » : un lien (collé, ou venu du Fil) devient un resto, une sortie ou un cadeau. Nidoo lit le
 * lien (son nom, son adresse, sa photo), le retrouve sur la carte, et propose où le ranger ; on peut changer d'univers
 * d'un toucher. Une vidéo « top 3 » : les adresses repérées, cochées, ajoutées d'un coup. Déjà dans la liste (ajouté
 * par un proche) : pas de doublon, « Moi aussi » à la place.
 */
export function GarderEnvieSheet({ lien: lienInitial = '', genre: genreInitial, avecLien = true, momentId = null, titre: titreFeuille, onClose, onGarde }: { lien?: string; genre?: Univers; avecLien?: boolean; momentId?: string | null; titre?: string; onClose: () => void; onGarde: (u: Univers, titre: string) => void }) {
  const { state, api, toast } = useHome()
  const fid = state.family.id
  const moi = state.me.id
  const [url, setUrl] = useState(lienInitial)
  const [lecture, setLecture] = useState<Lecture>({ e: 'rien' })
  const [univers, setUnivers] = useState<Univers | null>(genreInitial ?? null)
  const [titre, setTitre] = useState('')
  const [adresse, setAdresse] = useState('')
  const [prix, setPrix] = useState('')
  const [note, setNote] = useState('')
  const [image, setImage] = useState<string | null>(null)
  const [apercu, setApercu] = useState<string | null>(null)
  const [occasion, setOccasion] = useState(new Date().getMonth() === 11 ? 'noel' : 'quotidien')
  const [deja, setDeja] = useState<{ u: Univers; lieu?: EnvieLieu } | null>(null)
  const [point, setPoint] = useState<(Situe & { pour: string }) | null>(null)
  const [reperes, setReperes] = useState<Repere[]>([])
  const [busy, setBusy] = useState(false)
  const vivant = useRef(true)
  const tour = useRef(0)
  useEffect(() => { vivant.current = true; return () => { vivant.current = false } }, [])

  const cherche = (t: string, a: string, g: GenreLieu) => `${g}|${t.trim()}|${a.trim()}`
  const situer = async (t: string, a: string, g: GenreLieu, n: number) => {
    const p = await situerEnvie(t, a, g)
    if (!p || n !== tour.current || !vivant.current) return
    setPoint({ ...p, pour: cherche(t, a, g) })
    // l'adresse de la carte, plus précise, quand celle de la vidéo n'a pas de rue
    setAdresse((x) => (!/\d/.test(x) || p.adresse.length > x.length ? p.adresse : x))
  }

  const lire = async (brut: string) => {
    const l = lienEnvie(brut.trim())
    if (!l) {
      setLecture({ e: 'souci', texte: SOUCIS.lien })
      return
    }
    const n = ++tour.current
    setUrl(l)
    setApercu(null)
    setLecture({ e: 'lecture', quoi: 'lien' })
    setDeja(null)
    setReperes([])
    setPoint(null)
    // déjà rangé ? (même lien, dans les restos, les sorties ou ma wishlist)
    void Promise.all([api.enviesLieux(fid).catch(() => []), api.envies(fid).catch(() => null)]).then(([lieux, envies]) => {
      if (n !== tour.current || !vivant.current) return
      const cle = cleLienEnvie(l)
      const x = lieux.find((y) => cleLienEnvie(y.lien) === cle)
      if (x) setDeja({ u: x.genre, lieu: x })
      else if (envies?.wishes.some((w) => w.owner_id === moi && cleLienEnvie(w.link) === cle)) setDeja({ u: 'cadeau' })
    })
    try {
      appliquer(await api.lireEnvie(l), n, null)
    } catch (e) {
      if (n !== tour.current || !vivant.current) return
      const m = e instanceof Error ? e.message : ''
      setLecture({ e: 'souci', texte: SOUCIS[m] ?? 'Je n’ai pas pu lire ce lien : remplis à la main, c’est rapide.' })
    }
  }
  /** Ce qui a été lu (un lien, une photo, un PDF, un texte) remplit le formulaire ; une photo devient celle de l'envie. */
  const appliquer = (r: EnvieLue, n: number, photo: string | null) => {
    if (n !== tour.current || !vivant.current) return
    const g = r.genre === 'rien' ? null : r.genre
    // le titre d'une page d'accueil (une vidéo TikTok retirée mène à « TikTok - Make Your Day ») ne dit rien
    const t = /^(tiktok|instagram|youtube|facebook)\b/i.test(r.titre) ? '' : r.titre
    setUnivers((u) => g ?? u)
    setTitre((x) => x || t)
    setAdresse((x) => x || r.adresse)
    setPrix((x) => x || r.prix)
    setImage(r.image ?? photo)
    setLecture({ e: 'lu', inconnu: !g })
    if (r.liste && r.liste.length > 1) setReperes(r.liste.map((x) => ({ ...x, coche: true })))
    else if ((g === 'resto' || g === 'lieu') && t) void situer(t, r.adresse, g, n)
  }
  // Une photo, une capture, un PDF, un QR code ou un texte collé (Elisa, 11 déc. : « c'est pas forcément un lien »)
  const lireDocument = async (doc: DocumentALire, quoi: QuoiLu, photo: string | null, n = ++tour.current) => {
    setLecture({ e: 'lecture', quoi })
    setDeja(null)
    setReperes([])
    setPoint(null)
    try {
      appliquer(await api.lireEnvieDocument(doc), n, photo)
    } catch (e) {
      if (n !== tour.current || !vivant.current) return
      const m = e instanceof Error ? e.message : ''
      setLecture({ e: 'souci', texte: SOUCIS_DOCUMENT[m] ?? 'Je n’ai pas pu le lire : remplis à la main, c’est rapide.' })
    }
  }
  const fichier = async (f: File) => {
    const n = ++tour.current
    setLecture({ e: 'lecture', quoi: /pdf/i.test(f.type) ? 'pdf' : 'photo' })
    try {
      const d = await preparerDocument(f)
      if (n !== tour.current || !vivant.current) return
      setApercu(d.apercu)
      const l = d.qr && /^https?:\/\//i.test(d.qr) ? lienEnvie(d.qr) : ''
      if (l) return void lire(l)
      void lireDocument(d.doc, d.pdf ? 'pdf' : 'photo', d.apercu, n)
    } catch (e) {
      if (n !== tour.current || !vivant.current) return
      const m = e instanceof Error ? e.message : ''
      setLecture({ e: 'souci', texte: SOUCIS_DOCUMENT[m] ?? 'Je n’ai pas pu lire ce fichier : remplis à la main, c’est rapide.' })
    }
  }
  const qr = (t: string) => {
    const l = /^https?:\/\//i.test(t.trim()) ? lienEnvie(t.trim()) : ''
    if (l) return void lire(l)
    setApercu(null)
    void lireDocument({ texte: t }, 'texte', null)
  }
  /** Ce qui est collé ou tapé : un lien s'il y en a un, sinon le texte. */
  const lireSaisie = (brut: string) => {
    const t = brut.trim()
    const l = lienDans(t) ?? lienEnvie(t)
    if (l) return void lire(l)
    if (t.length >= 8) {
      setApercu(null)
      return void lireDocument({ texte: t }, 'texte', null)
    }
    void lire(t)
  }
  useEffect(() => {
    if (lienInitial) void lire(lienInitial)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const collerPressePapiers = async () => {
    try {
      const t = (await navigator.clipboard.readText()).trim()
      const l = t.match(/https?:\/\/\S+/)?.[0]
      if (l) { setUrl(l); void lire(l) } else if (t.length >= 8) { setUrl(t.slice(0, 200)); lireSaisie(t) } else toast('Rien à coller pour l’instant', 'info')
    } catch {
      toast('Colle le lien dans le champ', 'info')
    }
  }

  // le même endroit, déjà ajouté par un proche : on compte mon envie au lieu d'un doublon
  const memeEndroit = (lieux: EnvieLieu[], g: GenreLieu, t: string, l: string) => lieux.find((y) => (l && cleLienEnvie(y.lien) === cleLienEnvie(l) && memeNom(y.titre, t)) || (y.genre === g && !y.fait_at && memeNom(y.titre, t)))
  const ajouterLieu = async (lieux: EnvieLieu[], g: GenreLieu, t: string, a: string, p: Situe | null, photo: string | null, lien: string): Promise<'ajoute' | 'aussi' | 'deja'> => {
    const x = memeEndroit(lieux, g, t, lien)
    if (x) {
      if (enviesDe(x).includes(moi)) return 'deja'
      await api.envieLieuAussi(fid, x.id, true)
      return 'aussi'
    }
    await api.ajouterEnvieLieu(fid, { genre: g, titre: t.slice(0, 80), adresse: (p && !/\d/.test(a) ? p.adresse : a).slice(0, 160), note: note.trim().slice(0, 200), lien, photo, added_by: moi, moment_id: momentId, lat: p?.lat ?? null, lon: p?.lon ?? null })
    return 'ajoute'
  }

  const garder = async () => {
    if (busy) return
    const lien = lienEnvie(url.trim()) ?? ''
    const choisis = reperes.filter((r) => r.coche && r.titre.trim())
    if (reperes.length > 1) {
      if (!choisis.length) return
      setBusy(true)
      try {
        const [photo, lieux] = await Promise.all([photoDuLien(image), api.enviesLieux(fid).catch(() => [] as EnvieLieu[])])
        let n = 0
        for (const r of choisis) {
          const p = await situerEnvie(r.titre, r.adresse, r.genre, 4000)
          if ((await ajouterLieu(lieux, r.genre, r.titre.trim(), r.adresse.trim(), p, photo, lien)) !== 'deja') n++
        }
        success()
        toast(n > 1 ? `${n} adresses ajoutées` : n === 1 ? 'Adresse ajoutée' : 'Déjà toutes dans vos envies')
        onGarde(choisis[0].genre, choisis[0].titre)
      } catch (e) {
        toast(errorText(e), 'err')
        if (vivant.current) setBusy(false)
      }
      return
    }
    if (!univers || !titre.trim()) return
    setBusy(true)
    try {
      const photo = await photoDuLien(image)
      if (univers === 'cadeau') {
        await api.ajouterEnvie(fid, { owner_id: moi, occasion, title: titre.trim().slice(0, 100), price: prix.trim().slice(0, 30), link: lien, photo, favorite: false })
        success()
        toast('Dans ta wishlist')
      } else {
        const t = titre.trim()
        const a = adresse.trim()
        const p = point && point.pour === cherche(t, a, univers) ? point : await situerEnvie(t, a, univers, 4000)
        const lieux = await api.enviesLieux(fid).catch(() => [] as EnvieLieu[])
        const r = await ajouterLieu(lieux, univers, t, a, p, photo, lien)
        success()
        const ou = univers === 'resto' ? 'vos restos à tester' : 'vos sorties à faire'
        toast(r === 'aussi' ? `Déjà dans ${ou} : ton envie est comptée 🔥` : r === 'deja' ? `Déjà dans ${ou}` : `Dans ${ou}`)
      }
      onGarde(univers, titre.trim())
    } catch (e) {
      toast(errorText(e), 'err')
      if (vivant.current) setBusy(false)
    }
  }

  const lit = lecture.e === 'lecture'
  const formulaire = !avecLien || lecture.e === 'lu' || lecture.e === 'souci' || (!!genreInitial && !url)
  const dejaMien = !!deja && (deja.u === 'cadeau' || (!!deja.lieu && enviesDe(deja.lieu).includes(moi)))
  const nbCoches = reperes.filter((r) => r.coche).length
  const surCarte = point && univers && univers !== 'cadeau' && point.pour === cherche(titre, adresse, univers)
  // dans un portail : ouverte depuis une carte du Fil, la feuille ne doit pas rester prise dans la carte
  return createPortal(
    <Sheet title={titreFeuille ? titreFeuille : !lienInitial && genreInitial === 'resto' ? 'Un resto à tester' : !lienInitial && genreInitial === 'lieu' ? 'Une sortie à faire' : 'Garder dans nos envies'} onClose={onClose} tall>
      <form className="space-y-4 px-4 pb-5" onSubmit={(e) => { e.preventDefault(); void garder() }}>
        <div>
          <label htmlFor="envie-lien" className="block text-sous font-semibold">{avecLien ? 'Un lien ou un texte' : 'Lien'} {!avecLien && <span className="font-normal text-brume">(facultatif)</span>}</label>
          <div className="mt-1 flex gap-2">
            <input id="envie-lien" className="champ min-w-0 flex-1" inputMode="url" autoComplete="off" placeholder={avecLien ? 'Un lien, un texte…' : 'https://…'} value={url} onChange={(e) => setUrl(e.target.value)} onBlur={() => { if (url.trim() && url.trim() !== lienInitial && lecture.e === 'rien' && lienEnvie(url.trim())) void lire(url) }} onPaste={(e) => { const t = e.clipboardData.getData('text').trim(); if (/^https?:\/\//.test(t)) { e.preventDefault(); setUrl(t); void lire(t) } else if (avecLien && t.length > 60) { e.preventDefault(); setUrl(t.slice(0, 200)); lireSaisie(t) } }} />
            {url.trim() && lecture.e !== 'lecture' && lecture.e !== 'lu' ? (
              <button type="button" onClick={() => (avecLien ? lireSaisie(url) : void lire(url))} className="presse min-h-12 shrink-0 rounded-2xl bg-teinte px-4 text-sous font-bold text-white">Lire</button>
            ) : (
              !url.trim() && <button type="button" onClick={() => void collerPressePapiers()} aria-label="Coller le lien" className="presse flex min-h-12 shrink-0 items-center gap-1.5 rounded-2xl bg-teinte-doux px-3 text-sous font-bold text-teinte-fonce"><ClipboardPaste size={17} /> Coller</button>
            )}
          </div>
        </div>

        {avecLien && !lit && lecture.e !== 'lu' && !url.trim() && <SourcesDocument onFichier={(f) => void fichier(f)} onQr={qr} consigneQr="Vise le QR code (une affiche, un menu, une étiquette)." />}
        {lit && (
          <div role="status" className="flex items-center gap-3 rounded-groupe bg-teinte-doux p-3">
            {apercu ? (
              <img src={apercu} alt="" className="h-[52px] w-[52px] shrink-0 animate-pulse rounded-xl object-cover motion-reduce:animate-none" />
            ) : (
              <Art name="avatar-panda" size={46} className="shrink-0 animate-pulse motion-reduce:animate-none" />
            )}
            <p className="text-sous font-semibold text-teinte-fonce">{LIT_ENVIE[lecture.quoi]}</p>
          </div>
        )}
        {deja && (
          <p role="status" className="rounded-2xl bg-vert-doux px-3 py-2 text-note font-bold text-vert-fonce">
            ✓ Déjà dans {deja.u === 'cadeau' ? 'ta wishlist' : deja.u === 'resto' ? 'vos restos à tester' : 'vos sorties à faire'}
            {deja.lieu && !dejaMien && <span className="font-semibold"> · ajouté par {state.members.find((m) => m.id === deja.lieu?.added_by)?.display_name ?? 'un proche'}</span>}
          </p>
        )}
        {lecture.e === 'souci' && <p role="status" className="rounded-2xl bg-doux px-3 py-2 text-note text-brume">{lecture.texte}</p>}
        {lecture.e === 'lu' && lecture.inconnu && <p role="status" className="rounded-2xl bg-doux px-3 py-2 text-note text-brume">Je n’ai pas su dire ce que c’est : choisis où le ranger.</p>}

        {deja?.lieu && !dejaMien ? (
          <Btn type="button" disabled={busy} onClick={() => { const x = deja.lieu!; setBusy(true); void api.envieLieuAussi(fid, x.id, true).then(() => { success(); toast(`Ton envie est comptée 🔥 ${enviesDe(x).length + 1 === 2 ? 'À deux' : `À ${enviesDe(x).length + 1}`}`); onGarde(x.genre, x.titre) }, (e) => { toast(errorText(e), 'err'); setBusy(false) }) }}>
            <Heart size={18} /> Moi aussi j’en ai envie
          </Btn>
        ) : reperes.length > 1 ? (
          <>
            <div className="rounded-groupe bg-teinte-doux p-3">
              <p className="flex items-center gap-1.5 text-sous font-bold text-teinte-fonce"><Sparkles size={16} aria-hidden="true" /> {reperes.length} adresses repérées</p>
              <ul className="mt-2 space-y-1.5">
                {reperes.map((r, i) => (
                  <li key={i}>
                    <button type="button" role="checkbox" aria-checked={r.coche} onClick={() => { select(); setReperes((l) => l.map((y, j) => (j === i ? { ...y, coche: !y.coche } : y))) }} className={`presse flex min-h-12 w-full items-center gap-2.5 rounded-xl px-2.5 text-left ${r.coche ? 'bg-carte shadow-xs' : 'bg-carte/50 opacity-60'}`}>
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${r.coche ? 'bg-teinte text-white' : 'border border-trait bg-carte'}`} aria-hidden="true">{r.coche && <Check size={14} strokeWidth={3} />}</span>
                      <IconeUnivers genre={r.genre} taille={28} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sous font-semibold">{r.titre}</span>
                        {r.adresse && <span className="block truncate text-note text-brume">{r.adresse}</span>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <Btn type="submit" disabled={busy || !nbCoches}>{nbCoches > 1 ? `Ajouter les ${nbCoches} adresses` : nbCoches === 1 ? 'Ajouter cette adresse' : 'Coche au moins une adresse'}</Btn>
          </>
        ) : (
          formulaire && (
            <>
              <div>
                <p className="text-sous font-semibold">On le range dans…</p>
                <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Univers">
                  {(['resto', 'lieu', 'cadeau'] as const).map((k) => (
                    <button key={k} type="button" role="radio" aria-checked={univers === k} onClick={() => { tap(); setUnivers(k) }} className={`presse flex flex-col items-center gap-1.5 rounded-2xl px-1 py-3 text-note font-bold transition-[box-shadow,background-color] motion-reduce:transition-none ${univers === k ? 'bg-teinte-doux text-teinte-fonce ring-2 ring-teinte' : 'bg-carte text-encre ring-1 ring-trait'}`}>
                      <IconeUnivers genre={k} taille={36} />
                      {UNIVERS[k].court}
                    </button>
                  ))}
                </div>
              </div>
              {univers && (
                <div className="flex items-start gap-3">
                  {image && <img src={image} alt="" className="anim-pop mt-6 h-[72px] w-[72px] shrink-0 rounded-2xl object-cover" />}
                  <div className="min-w-0 flex-1 space-y-3">
                    <label className="block text-sous font-semibold">{univers === 'cadeau' ? 'Le cadeau' : 'Nom'}<input className="champ mt-1" value={titre} maxLength={univers === 'cadeau' ? 100 : 80} placeholder={univers === 'resto' ? 'Ex. Chez Lulu' : univers === 'lieu' ? 'Ex. Musée des Confluences' : 'Ex. Un joli carnet'} onChange={(e) => setTitre(e.target.value)} required /></label>
                    {univers !== 'cadeau' ? (
                      <label className="block text-sous font-semibold">Adresse ou ville<input className="champ mt-1" value={adresse} maxLength={160} placeholder="Ex. 12 rue des Lilas, Lyon" onChange={(e) => setAdresse(e.target.value)} /></label>
                    ) : (
                      <label className="block text-sous font-semibold">Prix <span className="font-normal text-brume">(facultatif)</span><input className="champ mt-1" value={prix} maxLength={30} inputMode="decimal" placeholder="Ex. 25 €" onChange={(e) => setPrix(e.target.value)} /></label>
                    )}
                    {surCarte && <p className="anim-entre flex items-center gap-1 text-note font-semibold text-vert-fonce"><MapPin size={13} aria-hidden="true" /> Retrouvé sur la carte</p>}
                  </div>
                </div>
              )}
              {univers && univers !== 'cadeau' && <label className="block text-sous font-semibold">Un mot <span className="font-normal text-brume">(facultatif)</span><input className="champ mt-1" value={note} maxLength={200} placeholder={univers === 'resto' ? 'Ex. réserver le week-end' : 'Ex. pour les vacances de février'} onChange={(e) => setNote(e.target.value)} /></label>}
              {univers === 'cadeau' && (
                <div className="nidoo-pills no-bar -mx-1 flex gap-2 overflow-x-auto px-1" aria-label="Dans ma wishlist">
                  {OCCASIONS.map((o) => <button key={o.key} type="button" aria-pressed={occasion === o.key} onClick={() => setOccasion(o.key)} className={`presse min-h-10 shrink-0 whitespace-nowrap rounded-full px-3 text-note font-semibold ${occasion === o.key ? 'bg-teinte text-white' : 'bg-carte text-encre shadow-carte'}`}>{o.label}</button>)}
                </div>
              )}
              <Btn type="submit" disabled={busy || !univers || !titre.trim() || dejaMien}>
                {univers === 'cadeau' ? 'Ajouter à ma wishlist' : univers === 'resto' ? 'Ajouter aux restos' : univers === 'lieu' ? 'Ajouter aux sorties' : 'Choisis où le ranger'}
              </Btn>
            </>
          )
        )}
        {!formulaire && !lit && !reperes.length && <p className="text-center text-note text-brume">Un lien TikTok ou Insta, la photo d’une vitrine, la capture d’un produit, un menu en QR code : je trouve le nom, l’adresse ou le prix.</p>}
      </form>
    </Sheet>,
    document.body,
  )
}

const ICONES: Record<Univers, LucideIcon> = { cadeau: Gift, resto: UtensilsCrossed, lieu: Ticket }

/** L'icône d'un univers, au trait (Elisa, 11 déc. : les objets en pâte « font cheap ») : dans un rond violet pâle, ou
 *  nue (sur une vignette). */
export function IconeUnivers({ genre, taille, nu }: { genre: Univers; taille: number; nu?: boolean }) {
  const I = ICONES[genre]
  if (nu) return <I size={Math.round(taille * 0.5)} strokeWidth={1.8} className="text-brume" aria-hidden="true" />
  return (
    <span className="grid shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce" style={{ width: taille, height: taille }} aria-hidden="true">
      <I size={Math.round(taille * 0.46)} strokeWidth={2} />
    </span>
  )
}

/** Cadeaux, Restos, Sorties : des onglets en texte, soulignés par un trait violet qui glisse. */
function OngletsUnivers({ value, onChange }: { value: Univers; onChange: (u: Univers) => void }) {
  const cles = ['cadeau', 'resto', 'lieu'] as const
  const i = cles.indexOf(value)
  return (
    <div className="relative flex border-b border-trait" role="tablist" aria-label="Envies">
      {cles.map((k) => {
        const I = ICONES[k]
        const on = k === value
        return (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => !on && onChange(k)}
            className={`presse flex min-h-12 flex-1 items-center justify-center gap-1.5 text-sous transition-colors duration-200 motion-reduce:transition-none ${on ? 'font-bold text-encre' : 'font-medium text-brume'}`}
          >
            <I size={17} strokeWidth={on ? 2.4 : 2} className={on ? 'text-teinte' : ''} aria-hidden="true" /> {UNIVERS[k].label}
          </button>
        )
      })}
      <span
        aria-hidden="true"
        className="absolute -bottom-px left-0 h-[3px] w-1/3 rounded-full transition-transform duration-300 motion-reduce:transition-none"
        style={{ translate: `${i * 100}% 0`, transitionTimingFunction: 'var(--ressort)', transitionProperty: 'translate' }}
      >
        <span className="mx-auto block h-full w-14 rounded-full bg-teinte" />
      </span>
    </div>
  )
}
