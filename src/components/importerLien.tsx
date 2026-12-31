// « Depuis un lien » (Elisa, 9 déc.) : on colle une recette, une vidéo TikTok, Instagram ou YouTube, ou une fiche
// produit. La page est lue (fonction lire-lien), et la feuille propose ce qu'on peut en faire : les ingrédients,
// pré-cochés, pour la liste de courses ; ou le cadeau, pour la wishlist. Un toucher pour tout ajouter.
// Un resto, une sortie, un concert : la lecture continue dans leur formulaire (rangerLien.tsx) ; et quand rien n'est
// reconnu, on choisit où ça va, au lieu d'un cul-de-sac (27 déc.).
// Zéro bandeau : ce qui ne marche pas se dit dans la feuille, l'ajout se voit sur le bouton, puis dans la liste.
import { BookOpen, Camera, Check, ChevronRight, ExternalLink, Gift, Link2, Plus, ShoppingCart, Sparkles, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { type Article } from '../lib/courses'
import { OCCASIONS_PROPOSEES, formaterPrixEnvie, labelOccasion, lienEnvie, listesDe, listesMasquees, occasionDuMoment, occasionPersonnalisee, type Envies } from '../lib/envies'
import { select, success, tap, warn } from '../lib/haptic'
import { couleurPuce } from '../lib/puces'
import { MOTS_SOUCI, MOT_TIKTOK_REFUSE, articlesPourCourses, lienDans, lienDurable, nomDuSite, souciDe, type LectureLien, type PourLien, type SouciLien, type VersLien } from '../lib/lienImport'
import { useAutresPartages } from '../lib/useIncomingShare'
import { useHome } from '../lib/store'
import { useTraduction } from '../lib/traduction'
import { blobToDataUrl, compressImage } from '../lib/util'
import { IconeArticle } from './iconeArticle'
import { LigneTraduction } from './traduite'
import { Btn, Sheet } from './ui'

type Etape = { k: 'saisie' } | { k: 'lecture' } | { k: 'lu'; l: LectureLien } | { k: 'souci'; s: SouciLien } | { k: 'quoi'; s?: 'page' | 'rien' | 'limite'; l: LectureLien | null }

/** La vignette d'un lien en photo de cadeau (une image JPEG compressée, comme celles qu'on choisit soi-même). */
export async function photoDuLien(image: string | null): Promise<string | null> {
  if (!image) return null
  const controleur = new AbortController()
  const minuterie = window.setTimeout(() => controleur.abort(), 10000)
  try {
    if (!/^(?:https?:\/\/|data:image\/(?:jpeg|jpg|png|webp|gif);base64,)/i.test(image)) return null
    const response = await fetch(image, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: controleur.signal })
    if (!response.ok || !/^image\/(?:jpeg|jpg|png|webp|gif|avif)(?:;|$)/i.test(response.headers.get('content-type') ?? '')) return null
    if (Number(response.headers.get('content-length')) > 5_000_000) return null
    const blob = await response.blob()
    if (blob.size > 5_000_000) return null
    const data = await blobToDataUrl(await compressImage(blob, 480, 0.65))
    return data.length <= 220000 && data.startsWith('data:image/jpeg;base64,') ? data : null
  } catch {
    return null
  } finally {
    window.clearTimeout(minuterie)
  }
}

/** La lecture d'un lien en cours, avec ce qu'elle dit pendant qu'on attend. */
const ATTENTE = ['Je lis la page…', 'Je regarde ce que c’est…', 'Presque fini…', 'Je lis les photos…']
const OU: { vers: VersLien; mot: string; image: string }[] = [
  { vers: 'recette', mot: 'Une recette', image: 'courses' },
  { vers: 'resto', mot: 'Un resto', image: 'repas' },
  { vers: 'lieu', mot: 'Une sortie', image: 'sortie' },
  { vers: 'cadeau', mot: 'Un cadeau', image: 'cadeau' },
  { vers: 'evenement', mot: 'Une date', image: 'agenda' },
]

export function ImporterLienSheet({
  lienDeDepart,
  partage,
  pour,
  dejaDansLaListe,
  onCourses,
  onWishlist,
  onVers,
  onClose,
}: {
  lienDeDepart?: string
  pour: PourLien
  /** arrivé par « Partager › NIDOO » : d'autres attendent peut-être derrière */
  partage?: boolean
  dejaDansLaListe: (nom: string) => boolean
  /** les articles cochés, à ajouter à la liste (la feuille se referme) */
  onCourses: (articles: Article[]) => void
  /** Après un cadeau enregistré : ouvrir précisément sa collection. */
  onWishlist?: (occasion: string) => void
  /** le lien va ailleurs : dans les recettes, les restos, les sorties, la wishlist ou l'agenda */
  onVers: (vers: VersLien, lien: string, choisi?: boolean) => void
  onClose: () => void
}) {
  const { api, state } = useHome()
  const autres = useAutresPartages()
  const [texte, setTexte] = useState(lienDeDepart ?? '')
  const [etape, setEtape] = useState<Etape>({ k: 'saisie' })
  const [mot, setMot] = useState(0)
  const [choisis, setChoisis] = useState<Set<number>>(new Set())
  const [occasion, setOccasion] = useState(() => occasionDuMoment())
  const [listes, setListes] = useState<Envies | null>(null)
  const [creees, setCreees] = useState<string[]>([])
  const [creation, setCreation] = useState(false)
  const [nomListe, setNomListe] = useState('')
  const [creationEnCours, setCreationEnCours] = useState(false)
  const [erreurListe, setErreurListe] = useState(false)
  const rangeeListes = useRef<HTMLDivElement>(null)
  const [envoi, setEnvoi] = useState<'non' | 'envoi' | 'fait' | 'ferme'>('non')
  const [secousse, setSecousse] = useState(0)
  const vivant = useRef(true)
  const demande = useRef(0)
  const champ = useRef<HTMLInputElement>(null)
  useEffect(() => {
    vivant.current = true
    return () => { vivant.current = false; demande.current++ }
  }, [])
  const lien = lienDans(texte)

  const lire = async (brut?: string) => {
    const u = lienDans(brut ?? texte)
    if (!u) {
      warn()
      setEtape({ k: 'souci', s: 'lien' })
      setSecousse((n) => n + 1)
      return
    }
    tap()
    const n = ++demande.current
    setEtape({ k: 'lecture' })
    setMot(0)
    try {
      const l = await api.lireLien(u, pour)
      if (!vivant.current || n !== demande.current) return
      const articles = articlesPourCourses(l)
      if (l.pour === 'rien' || (l.pour === 'courses' && !articles.length) || (l.pour === 'wishlist' && !l.cadeaux.length)) {
        select()
        if (l.vers) return onVers(l.vers, u)
        return setEtape({ k: 'quoi', s: 'rien', l })
      }
      select()
      // tout est coché, sauf ce qui est déjà dans la liste
      setChoisis(new Set(l.pour === 'courses' ? articles.flatMap((a, i) => (dejaDansLaListe(a.nom) ? [] : [i])) : l.cadeaux.map((_, i) => i)))
      setEtape({ k: 'lu', l })
    } catch (e) {
      if (!vivant.current || n !== demande.current) return
      warn()
      const s = souciDe(e)
      if (s === 'page' || s === 'rien' || s === 'limite') return setEtape({ k: 'quoi', s, l: null })
      setEtape({ k: 'souci', s })
      setSecousse((x) => x + 1)
    }
  }

  // un lien donné en ouvrant (collé dans le champ des courses) : on le lit tout de suite
  useEffect(() => {
    if (!lienDeDepart) return
    const t = window.setTimeout(() => void lire(lienDeDepart), 0)
    return () => window.clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // pendant la lecture : ce qu'on fait, en trois temps
  useEffect(() => {
    if (etape.k !== 'lecture') return
    const a = window.setTimeout(() => setMot(1), 2600)
    const b = window.setTimeout(() => setMot(2), 7000)
    // un diaporama TikTok : ses photos se lisent une à une
    const photos = () => (window.clearTimeout(a), window.clearTimeout(b), setMot(3))
    window.addEventListener('nidoo-lit-photos', photos)
    return () => (window.clearTimeout(a), window.clearTimeout(b), window.removeEventListener('nidoo-lit-photos', photos))
  }, [etape.k])

  const coller = async () => {
    tap()
    try {
      const t = (await navigator.clipboard?.readText())?.trim()
      if (t) {
        setTexte(t.slice(0, 2000))
        void lire(t)
        return
      }
    } catch {
      /* pas d'accès au presse-papiers : on colle à la main */
    }
    champ.current?.focus()
  }

  const lu = etape.k === 'lu' ? etape.l : null
  // des ingrédients que l'appli ne sait pas dire (« gochujang paste ») : l'iPhone les traduit
  const reste = lu?.pour === 'courses' ? [...(lu.titreBrut ? [{ texte: lu.titreBrut, quoi: 'nom' as const }] : []), ...lu.articles.flatMap((a) => (a.brut ? [{ texte: a.brut, quoi: 'nom' as const }] : []))] : []
  const traduction = useTraduction(lu ? `${lu.lien}${demande.current}` : '', lu?.langue, reste, (dits) => setEtape((x) => {
    if (x.k !== 'lu') return x
    const d = new Map(reste.map((r, k) => [r.texte, dits[k]])), l = { ...x.l, titre: d.get(x.l.titreBrut ?? '') ?? x.l.titre, articles: x.l.articles.map((a) => ({ ...a, nom: d.get(a.brut ?? '') ?? a.nom })) }
    // (deux noms traduits pareil n'en font plus qu'un : les coches se refont)
    const neufs = articlesPourCourses(l)
    if (neufs.length !== articlesPourCourses(x.l).length) setChoisis(new Set(neufs.flatMap((a, i) => (dejaDansLaListe(a.nom) ? [] : [i]))))
    return { k: 'lu', l }
  }))
  const articles = useMemo(() => (lu ? articlesPourCourses(lu) : []), [lu])
  const courses = lu?.pour === 'courses'
  const voirRecette = courses && (lu.nbEtapes ?? 0) > 0
  const cadeau = lu?.pour === 'wishlist'
  const masquees = listesMasquees(listes, state.me.id).filter((o) => !creees.includes(o))
  const options = [...new Set([...OCCASIONS_PROPOSEES.map((o) => o.key as string), ...listesDe(listes, state.me.id), ...creees])].filter((o) => !masquees.includes(o))
  useEffect(() => {
    if (!cadeau) return
    let enCours = true
    void api.envies(state.family.id).then((d) => { if (enCours) setListes(d) }).catch(() => undefined)
    return () => { enCours = false }
  }, [cadeau, api, state.family.id, state.me.id])
  useEffect(() => {
    if (cadeau && !options.includes(occasion)) setOccasion(options.includes(occasionDuMoment()) ? occasionDuMoment() : options[0] ?? '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cadeau, occasion, options.join('|')])
  useLayoutEffect(() => {
    const rangee = rangeeListes.current, choisie = rangee?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!rangee || !choisie) return
    // Les coordonnées de mise en page ne changent pas avec l'animation des puces. Ne faire défiler
    // que cette rangée : la feuille et le + restent exactement à leur place.
    const placer = () => {
      const gauche = choisie.offsetLeft, droite = gauche + choisie.offsetWidth
      if (droite > rangee.scrollLeft + rangee.clientWidth) rangee.scrollLeft = droite - rangee.clientWidth
      else if (gauche < rangee.scrollLeft) rangee.scrollLeft = gauche
    }
    placer()
    const frame = requestAnimationFrame(placer)
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [occasion, cadeau, options.join('|')])
  const creerListe = async () => {
    const nom = nomListe.replace(/\|/g, ' ').trim()
    if (!nom || creationEnCours || envoi !== 'non') return
    const egal = (o: string) => labelOccasion(o).trim().toLocaleLowerCase('fr') === nom.toLocaleLowerCase('fr')
    const toutes = [...new Set([...OCCASIONS_PROPOSEES.map((o) => o.key as string), ...listesDe(listes, state.me.id), ...masquees, ...creees])]
    const cle = toutes.find(egal) ?? occasionPersonnalisee(nom)
    setErreurListe(false); setCreationEnCours(true)
    try {
      if (!options.includes(cle)) await api.ecrireListeEnvie(state.family.id, state.me.id, cle, { masquee: false })
      if (!vivant.current) return
      setCreees((l) => [...new Set([...l, cle])])
      setOccasion(cle); setNomListe(''); setCreation(false)
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      success()
      window.dispatchEvent(new Event('nidoo-envies'))
    } catch {
      if (vivant.current) { warn(); setErreurListe(true) }
    } finally { if (vivant.current) setCreationEnCours(false) }
  }
  const [imageEnErreur, setImageEnErreur] = useState<string | null>(null)
  const n = choisis.size
  const basculer = (i: number) => {
    select()
    setChoisis((s) => {
      const x = new Set(s)
      if (x.has(i)) x.delete(i)
      else x.add(i)
      return x
    })
  }
  const total = courses ? articles.length : lu?.cadeaux.length ?? 0

  const ajouter = async () => {
    if (!lu || !n || envoi !== 'non' || (!courses && (!options.includes(occasion) || creation || creationEnCours))) return
    if (courses) {
      success()
      onCourses(articles.filter((_, i) => choisis.has(i)))
      return
    }
    // la wishlist : le cadeau, son prix, la photo de la page et le lien
    setEnvoi('envoi')
    const photo = await photoDuLien(imageEnErreur === lu.image ? null : lu.image)
    try {
      for (const [i, c] of lu.cadeaux.entries()) {
        if (!choisis.has(i)) continue
        await api.ajouterEnvie(state.family.id, { owner_id: state.me.id, occasion, title: c.nom.slice(0, 100), price: formaterPrixEnvie(c.prix) ?? '', link: lienEnvie(lienDurable(lu.lien)), photo: i === 0 ? photo : null, favorite: false })
      }
      if (occasion.startsWith('autre:')) await api.ecrireListeEnvie(state.family.id, state.me.id, occasion, { masquee: false }).catch(() => undefined)
    } catch {
      if (!vivant.current) return
      warn()
      setEnvoi('non')
      setEtape({ k: 'souci', s: 'reseau' })
      setSecousse((x) => x + 1)
      return
    }
    if (!vivant.current) return
    success()
    setEnvoi('fait')
    window.setTimeout(() => vivant.current && setEnvoi('ferme'), 700)
    window.setTimeout(() => vivant.current && (onWishlist ? onWishlist(occasion) : onClose()), 1050)
  }

  // d'où ça vient : la vignette, le nom, le site
  const source = (l: LectureLien | null) => {
    const adresse = l?.lien || lien || '', site = nomDuSite(l?.site || (adresse ? new URL(adresse).hostname : ''))
    return (
      <div className="flex items-center gap-3 rounded-groupe bg-carte p-3 shadow-carte">
        {l?.image && imageEnErreur !== l.image ? (
          <img src={l.image} alt="" onError={() => setImageEnErreur(l.image)} className={`h-16 w-16 shrink-0 rounded-[14px] bg-doux ${l.pour !== 'wishlist' ? 'object-cover' : 'object-contain p-1'}`} />
        ) : (
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-[14px] bg-doux text-brume" aria-hidden="true">
            {l?.pour === 'wishlist' ? <Gift size={26} strokeWidth={1.7} /> : <Link2 size={24} />}
          </span>
        )}
        <span className="min-w-0 flex-1">
          {l?.titre && l.titre !== site && <span className="line-clamp-2 block text-sous font-extrabold leading-snug">{l.titre}</span>}
          <a href={adresse} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-8 items-center gap-1 text-teinte-fonce ${l?.titre && l.titre !== site ? 'mt-0.5 text-note font-semibold' : 'text-corps font-bold'}`}>
            {site} <ExternalLink size={13} aria-hidden="true" />
          </a>
        </span>
      </div>
    )
  }

  const bouton =
    etape.k === 'quoi' ? undefined : etape.k === 'lecture' ? (
      <Btn disabled>
        <span className="h-4 w-4 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" aria-hidden="true" />
        Lecture du lien…
      </Btn>
    ) : lu ? (
      <>
      <Btn disabled={!n || envoi === 'envoi' || (!courses && (!options.includes(occasion) || creation || creationEnCours))} onClick={() => void ajouter()}>
        {envoi === 'fait' || envoi === 'ferme' ? (
          <>
            <Check size={19} strokeWidth={3} className="anim-pop" aria-hidden="true" /> Dans ta wishlist
          </>
        ) : envoi === 'envoi' ? (
          'Ajout…'
        ) : courses ? (
          <><ShoppingCart size={18} strokeWidth={2.2} className="shrink-0" aria-hidden="true" /> {n ? `Ajouter ${n} article${n > 1 ? 's' : ''} aux courses` : 'Coche au moins un article'}</>
        ) : n > 1 ? (
          `Ajouter ${n} cadeaux à ma wishlist`
        ) : (
          'Ajouter à ma wishlist'
        )}
      </Btn>
      {courses && !voirRecette && <Btn kind="teinte" className="mt-2" disabled={envoi !== 'non'} onClick={() => (tap(), onVers('recette', lu.lien || lien || ''))}>
        <BookOpen size={19} strokeWidth={2.2} aria-hidden="true" /> Garder la recette
      </Btn>}
      </>
    ) : (
      <Btn disabled={!lien} onClick={() => void lire()}>
        Lire le lien
      </Btn>
    )

  return (
    <Sheet title={lienDeDepart || pour !== 'courses' ? 'Depuis un lien' : 'Importer une recette'} onClose={onClose} tall={!!courses} basCompact={!courses} cacherBasAuClavier={creation} ferme={envoi === 'ferme'} footer={bouton} sansFilet>
      <div className="pb-2">
        {partage && autres > 0 && <p key={autres} role="status" className="anim-fondu mb-3 px-1 text-center text-note font-semibold text-teinte-fonce">{autres > 1 ? `Encore ${autres} liens après celui-ci` : 'Encore un lien après celui-ci'}</p>}
        <label htmlFor="lien-a-lire" className="sr-only">
          Le lien
        </label>
        <div className="flex min-h-12 items-center gap-2 rounded-2xl border border-trait bg-carte px-3 focus-within:border-teinte focus-within:ring-2 focus-within:ring-teinte/20">
          <Link2 size={18} className="shrink-0 text-brume" aria-hidden="true" />
          <input
            id="lien-a-lire"
            ref={champ}
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            enterKeyHint="go"
            value={texte}
            onChange={(e) => {
              setTexte(e.target.value)
              if (etape.k !== 'lecture' && etape.k !== 'saisie') setEtape({ k: 'saisie' })
            }}
            onPaste={(e) => {
              const t = e.clipboardData.getData('text')
              if (lienDans(t)) window.setTimeout(() => void lire(t), 30)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                void lire()
              }
            }}
            maxLength={2000}
            placeholder="Lien TikTok, Insta, site…"
            className="min-w-0 flex-1 bg-transparent py-3 text-corps outline-hidden"
          />
          {texte ? (
            <button type="button" aria-label="Effacer le lien" className="presse grid h-10 w-10 shrink-0 place-items-center text-brume" onClick={() => (setTexte(''), setEtape({ k: 'saisie' }), demande.current++, champ.current?.focus())}>
              <X size={19} />
            </button>
          ) : (
            <button type="button" className="presse min-h-9 shrink-0 rounded-xl bg-teinte-doux px-2.5 text-note font-bold text-teinte-fonce" onClick={() => void coller()}>
              Coller
            </button>
          )}
        </div>

        {etape.k === 'saisie' && (
          <div className="anim-fondu mt-4 px-1">
            <p className="text-sous text-brume">
              {pour === 'courses' ? <>Une recette : ses ingrédients vont dans les courses.<br />Un resto, une sortie, un cadeau : Nidoo sait où le ranger.</> : <>Un produit : son nom, son prix et sa photo.<br />Une recette : ses ingrédients pour les courses.</>}
            </p>
            {/* la page d'un livre, la fiche de Mamie : elles n'ont pas de lien (Elisa, 27 déc.) */}
            {pour === 'courses' && (
              <button type="button" onClick={() => (tap(), onVers('recette', ''))} className="presse -mx-1 mt-4 flex min-h-[60px] w-[calc(100%+8px)] items-center gap-3 rounded-groupe bg-carte py-2 pl-3 pr-3.5 text-left shadow-carte">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce" aria-hidden="true"><Camera size={19} strokeWidth={2.2} /></span>
                <span className="min-w-0 flex-1 text-corps font-semibold text-encre">Photo, PDF ou texte</span>
                <ChevronRight size={18} className="shrink-0 text-brume" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        {etape.k === 'lecture' && (
          <div className="anim-fondu mt-4" role="status" aria-live="polite">
            <div className="flex gap-3 rounded-groupe bg-carte p-3 shadow-carte">
              <span className="lien-scintille h-16 w-16 shrink-0 rounded-[14px]" aria-hidden="true" />
              <span className="flex min-w-0 flex-1 flex-col justify-center gap-2" aria-hidden="true">
                <span className="lien-scintille h-3.5 w-4/5 rounded-full" />
                <span className="lien-scintille h-3 w-2/5 rounded-full" />
              </span>
            </div>
            <p key={mot} className="anim-fondu mt-3 flex items-center justify-center gap-2 text-sous font-semibold text-brume">
              <Sparkles size={16} className="text-teinte" aria-hidden="true" />
              {ATTENTE[mot]}
            </p>
          </div>
        )}

        {etape.k === 'souci' && (
          <div key={secousse} className="secoue mt-4 rounded-[18px] bg-peche-doux px-4 py-3" role="alert">
            <p className="text-sous font-semibold text-peche-fonce">{MOTS_SOUCI[etape.s]}</p>
            {etape.s !== 'lien' && lien && (
              <button type="button" onClick={() => void lire()} className="presse mt-1 min-h-9 text-note font-bold text-peche-fonce underline underline-offset-2">
                Réessayer
              </button>
            )}
          </div>
        )}

        {etape.k === 'quoi' && (
          <div className="anim-entre mt-4">
            {source(etape.l)}
            <h3 className="mt-6 text-center font-rond text-titre3">Tu veux en faire quoi ?</h3>
            {etape.s && <p role="status" className="mt-1 text-balance text-center text-sous text-brume">{etape.l?.repasIllisibles ? 'Les noms des plats ne sont pas lisibles. Essaie une capture avec les titres.' : etape.s === 'page' && /tiktok\.com/i.test(lien ?? '') ? MOT_TIKTOK_REFUSE : MOTS_SOUCI[etape.s]}</p>}
            <div className="mt-4 grid grid-cols-6 gap-2.5 pb-4">
              {OU.map((o, i) => (
                <button key={o.vers} type="button" onClick={() => (tap(), onVers(o.vers, etape.l?.lien || lien || '', true))}
                  className={`presse flex min-w-0 flex-col items-center gap-1.5 rounded-groupe bg-carte px-1 pb-3 pt-3.5 shadow-carte ${i < 2 ? 'col-span-3' : 'col-span-2'}`}>
                  <img src={`./art/picto-${o.image}.webp`} alt="" draggable={false} className="h-14 w-14 object-contain" />
                  <span className="max-w-full text-sous font-bold text-encre">{o.mot}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {lu && (
          <div className="anim-entre mt-4">
            {source(lu)}

            <LigneTraduction etat={traduction.etat} de={lu.langue} lancer={traduction.lancer} />
            {voirRecette && (
              <button
                type="button"
                disabled={envoi !== 'non'}
                onClick={() => (tap(), onVers('recette', lu.lien || lien || ''))}
                className="presse mt-3 flex min-h-12 w-full items-center gap-2 rounded-[16px] bg-teinte-doux px-3 py-2.5 text-left text-note font-semibold text-teinte-fonce"
              >
                <BookOpen size={17} strokeWidth={2.2} className="shrink-0" aria-hidden="true" />
                <span className="flex-1">Voir la recette</span>
                <span className="font-medium">{lu.nbEtapes === 1 ? '1 étape' : `${lu.nbEtapes} étapes`}</span>
                <ChevronRight size={18} strokeWidth={2.2} className="shrink-0" aria-hidden="true" />
              </button>
            )}
            {courses && lu.nbEtapes === 0 && (
              <div role="status" className="mt-3 flex items-center gap-2 rounded-[16px] bg-creme px-3 py-2.5 text-note font-semibold text-[#7A5A1E]">
                <BookOpen size={17} strokeWidth={2.2} className="shrink-0" aria-hidden="true" />
                <span>Les étapes sont à compléter.</span>
              </div>
            )}
            {lu.devine && (
              <p className="mt-3 rounded-[16px] bg-creme px-3.5 py-2.5 text-note text-[#7A5A1E]">
                La vidéo ne donne pas la liste : voici les ingrédients habituels de ce plat. Vérifie avant d’ajouter.
              </p>
            )}

            <div className="mb-2 mt-5 flex items-baseline justify-between px-1">
              <h3 className="text-note font-bold text-brume">
                {courses ? `${total} ingrédient${total > 1 ? 's' : ''}` : total > 1 ? `${total} cadeaux` : 'Le cadeau'}
              </h3>
              {total > 1 && (
                <button type="button" onClick={() => (select(), setChoisis(n === total ? new Set() : new Set(Array.from({ length: total }, (_, i) => i))))} className="presse min-h-9 px-1 text-note font-bold text-teinte-fonce">
                  {n === total ? 'Tout décocher' : 'Tout cocher'}
                </button>
              )}
            </div>
            <ul className="cascade rounded-groupe bg-carte py-1.5 shadow-carte">
              {courses
                ? articles.map((a, i) => {
                    const pris = choisis.has(i)
                    const deja = dejaDansLaListe(a.nom)
                    return (
                      <li key={`${a.nom}-${i}`}>
                        <button type="button" role="checkbox" aria-checked={pris} onClick={() => basculer(i)} className="presse-ligne flex min-h-[54px] w-full items-center gap-3 px-3 text-left">
                          <IconeArticle nom={a.nom} taille={30} className={`shrink-0 transition-opacity duration-200 ${pris ? '' : 'opacity-45'}`} />
                          <span className="min-w-0 flex-1">
                            <span className={`block truncate text-corps font-semibold transition-colors duration-200 ${pris ? 'text-encre' : 'text-brume'}`}>{a.nom}</span>
                            {deja && <span className="block text-legende text-brume">Déjà dans ta liste</span>}
                          </span>
                          {a.qte && <span className={`shrink-0 rounded-full bg-doux px-2.5 py-1 text-note font-bold tabular-nums transition-opacity duration-200 ${pris ? 'text-encre' : 'text-brume opacity-70'}`}>{a.qte}</span>}
                          <Coche pris={pris} />
                        </button>
                      </li>
                    )
                  })
                : lu.cadeaux.map((c, i) => {
                    const pris = choisis.has(i)
                    return (
                      <li key={`${c.nom}-${i}`}>
                        <button type="button" role="checkbox" aria-checked={pris} onClick={() => basculer(i)} className="presse-ligne flex min-h-[54px] w-full items-center gap-3 px-3 text-left">
                          <span className="min-w-0 flex-1">
                            <span className={`line-clamp-2 block text-corps font-semibold transition-colors duration-200 ${pris ? 'text-encre' : 'text-brume'}`}>{c.nom}</span>
                          </span>
                          {c.prix && <span className="shrink-0 rounded-full bg-doux px-2.5 py-1 text-note font-bold tabular-nums">{c.prix}</span>}
                          <Coche pris={pris} />
                        </button>
                      </li>
                    )
                  })}
            </ul>

            {!courses && (
              <div className="mt-5">
                <h3 className="mb-2 pl-1 text-note font-bold text-brume">Dans ma wishlist</h3>
                <div className="flex min-w-0 items-center gap-2">
                  <div ref={rangeeListes} className="no-bar relative flex min-w-0 shrink gap-2 overflow-x-auto overscroll-x-contain py-0.5" role="group" aria-label="Pour quelle occasion">
                    {options.map((o) => (
                      <button
                        key={o}
                        type="button"
                        title={labelOccasion(o)}
                        aria-pressed={occasion === o}
                        disabled={envoi !== 'non' || creationEnCours}
                        onClick={() => { select(); setOccasion(o); setCreation(false); setErreurListe(false) }}
                        className={`presse btn-fondu min-h-11 max-w-[190px] shrink-0 rounded-full px-4 text-sous font-bold ${couleurPuce(occasion === o, true)}`}
                      >
                        <span className="block truncate">{labelOccasion(o)}</span>
                      </button>
                    ))}
                  </div>
                  <button type="button" aria-label="Nouvelle liste" aria-expanded={creation} disabled={envoi !== 'non' || creationEnCours} onClick={() => { tap(); setCreation((v) => !v); setErreurListe(false) }} className="presse grid h-11 w-11 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce">
                    {creation ? <X size={18} strokeWidth={2.6} aria-hidden="true" /> : <Plus size={20} strokeWidth={2.6} aria-hidden="true" />}
                  </button>
                </div>
                {creation && <div className="mt-2">
                  <div className="flex min-h-12 items-center gap-2 rounded-2xl bg-carte pl-3 pr-1.5 shadow-carte ring-2 ring-inset ring-teinte">
                    <Gift size={18} className="shrink-0 text-teinte" aria-hidden="true" />
                    <input autoFocus aria-label="Nom de la wishlist" value={nomListe} maxLength={40} placeholder="Nom de la wishlist" enterKeyHint="done" disabled={creationEnCours}
                      onChange={(e) => { setNomListe(e.target.value); setErreurListe(false) }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void creerListe() } }}
                      className="min-h-11 min-w-0 flex-1 bg-transparent text-corps text-encre outline-hidden placeholder:text-pale" />
                    <button type="button" disabled={!nomListe.replace(/\|/g, ' ').trim() || creationEnCours} onClick={() => void creerListe()} className="presse min-h-9 shrink-0 rounded-xl bg-teinte px-3 text-note font-bold text-white disabled:bg-teinte-doux disabled:text-teinte-fonce">Créer</button>
                  </div>
                  {erreurListe && <p role="status" className="mt-1 px-1 text-note text-brume">{MOTS_SOUCI.reseau}</p>}
                </div>}
              </div>
            )}
            <button type="button" onClick={() => (tap(), setEtape({ k: 'quoi', l: { ...lu, pour: 'rien' } }))} className="presse mx-auto mt-4 flex min-h-11 items-center gap-1 px-4 text-note font-semibold text-brume">C’est autre chose <ChevronRight size={16} strokeWidth={2.2} aria-hidden="true" /></button>
          </div>
        )}
      </div>
    </Sheet>
  )
}

/** La coche d'une ligne : un rond qui se remplit d'un petit bond. */
function Coche({ pris }: { pris: boolean }) {
  return (
    <span
      className={`grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full transition-[background-color,box-shadow] duration-200 ${pris ? 'bg-teinte text-white' : 'bg-transparent text-transparent shadow-[inset_0_0_0_2px_#CFCBDA]'}`}
      aria-hidden="true"
    >
      <Check key={String(pris)} size={15} strokeWidth={3.2} className={pris ? 'coche-saut' : ''} />
    </span>
  )
}
