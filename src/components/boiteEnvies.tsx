import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, ClipboardPaste, Link, MapPin, MoreHorizontal, Navigation, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import { Art, Avatar, Btn, Segments, Sheet } from './ui'
import { ListesEnvies } from './Envies'
import { useHome } from '../lib/store'
import { cleLienEnvie, lienEnvie, OCCASIONS, UNIVERS, type EnvieLieu, type EnvieLue, type GenreLieu, type Univers } from '../lib/envies'
import { ago, errorText } from '../lib/util'
import { ouvrirLieu } from '../lib/plans'
import { photoDuLien } from './importerLien'
import { petille } from '../lib/fete'
import { success, tap } from '../lib/haptic'

// La boîte à envies de la famille (Elisa, 9 déc. : « tout réunir dans la Wishlist, avec trois univers : Cadeaux,
// Restaurants et Lieux à faire ») : les cadeaux restent la wishlist de chacun ; les restos à tester et les sorties à
// faire sont à toute la famille. Un lien vu sur TikTok ou Instagram s'y range : Nidoo lit son nom et son adresse.

const ESTVIDEO = /(^|\.)(tiktok|instagram|youtube|youtu)\.(com|be)$/i
const surLien = (lien: string) => {
  try {
    return ESTVIDEO.test(new URL(lien).hostname) ? 'Voir la vidéo' : 'Voir le lien'
  } catch {
    return 'Voir le lien'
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
      <div className="mx-4 mb-2 mt-1">
        <Segments value={univers} onChange={choisirUnivers} options={(['cadeau', 'resto', 'lieu'] as const).map((k) => ({ key: k, label: UNIVERS[k].label }))} />
        <button type="button" onClick={() => { tap(); setColler(true) }} className="presse mt-3 flex min-h-12 w-full items-center gap-3 rounded-groupe bg-carte px-3 text-left shadow-carte">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teinte-doux text-teinte-fonce"><Link size={17} strokeWidth={2.4} /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sous font-bold">Coller un lien</span>
            <span className="block truncate text-note text-brume">Une vidéo TikTok, Instagram, un site : je range tout seul</span>
          </span>
          <Sparkles size={17} className="shrink-0 text-teinte" aria-hidden="true" />
        </button>
      </div>
      {univers === 'cadeau' ? (
        <ListesEnvies ouvrirAjout={ouvrirAjout} fermerAjout={fermerAjout} />
      ) : (
        <ListeLieux key={univers} genre={univers} ouvrirAjout={ouvrirAjout} fermerAjout={fermerAjout} />
      )}
      {coller && (
        <GarderEnvieSheet
          onClose={() => setColler(false)}
          onGarde={(u) => {
            setColler(false)
            choisirUnivers(u)
            window.dispatchEvent(new Event('nidoo-envies'))
          }}
        />
      )}
    </div>
  )
}

function ListeLieux({ genre, ouvrirAjout, fermerAjout }: { genre: GenreLieu; ouvrirAjout: boolean; fermerAjout: () => void }) {
  const { state, api, toast } = useHome()
  const fid = state.family.id
  const u = UNIVERS[genre]
  const [liste, setListe] = useState<EnvieLieu[] | null>(null)
  const [erreur, setErreur] = useState(false)
  const [ajout, setAjout] = useState<'main' | 'lien' | null>(null)
  const [edition, setEdition] = useState<EnvieLieu | null>(null)
  const [faitsOuverts, setFaitsOuverts] = useState(false)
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
  useEffect(() => {
    if (!ouvrirAjout) return
    fermerAjout()
    setAjout('main')
  }, [ouvrirAjout, fermerAjout])

  const miens = (liste ?? []).filter((x) => x.genre === genre)
  const aFaire = miens.filter((x) => !x.fait_at)
  const faits = miens.filter((x) => x.fait_at).sort((a, b) => (b.fait_at ?? '').localeCompare(a.fait_at ?? ''))
  const membre = (id: string | null) => state.members.find((m) => m.id === id) ?? (state.me.id === id ? state.me : null)
  const fait = genre === 'resto' ? 'Testé' : 'Fait'

  const marquer = async (x: EnvieLieu, el: Element | null) => {
    const avant = liste
    const fait_at = x.fait_at ? null : new Date().toISOString()
    setListe((l) => l?.map((y) => (y.id === x.id ? { ...y, fait_at } : y)) ?? l)
    try {
      await api.modifierEnvieLieu(fid, x.id, { fait_at })
      if (fait_at) {
        success()
        if (el) petille(el)
        toast(genre === 'resto' ? 'Testé ! Rangé dans vos souvenirs' : 'Fait ! Rangé dans vos souvenirs', 'ok', { label: 'Annuler', run: () => void api.modifierEnvieLieu(fid, x.id, { fait_at: null }).then(recharger) })
      }
    } catch (e) {
      setListe(avant)
      toast(errorText(e), 'err')
    }
  }

  const carte = (x: EnvieLieu, i: number) => {
    const qui = membre(x.added_by)
    const lien = lienEnvie(x.lien)
    return (
      <article key={x.id} className={`groupe agenda-entre p-3 shadow-carte ${x.fait_at ? 'opacity-80' : ''}`} style={{ animationDelay: Math.min(i * 40, 220) + 'ms' }}>
        <div className="flex items-start gap-3">
          <div className="flex h-[76px] w-[76px] shrink-0 items-center justify-center overflow-hidden rounded-2xl" style={{ background: u.fond }}>
            {x.photo ? <img src={x.photo} alt="" className="h-full w-full object-cover" loading="lazy" /> : <Art name={u.art} size={52} />}
          </div>
          <div className="min-w-0 flex-1">
            <p className={`line-clamp-2 break-words text-sous font-semibold leading-snug ${x.fait_at ? 'text-brume' : ''}`}>{x.titre}</p>
            {x.adresse && <p className="mt-0.5 flex items-start gap-1 text-legende text-brume"><MapPin size={13} className="mt-[3px] shrink-0" aria-hidden="true" /><span className="line-clamp-2">{x.adresse}</span></p>}
            {x.note && <p className="mt-0.5 line-clamp-2 text-legende italic text-brume">« {x.note} »</p>}
            <p className="mt-1 flex items-center gap-1.5 text-note text-brume">
              {qui && <Avatar m={qui} size={18} />}
              <span className="truncate">{x.fait_at ? `${fait} · ${ago(x.fait_at)}` : `${qui ? (qui.id === state.me.id ? 'Ajouté par toi' : 'Ajouté par ' + qui.display_name) : 'Ajouté'} · ${ago(x.created_at)}`}</span>
            </p>
          </div>
          <button type="button" onClick={() => setEdition(x)} aria-label={`Modifier ${x.titre}`} className="presse -mr-1 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-brume"><MoreHorizontal size={19} /></button>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {!x.fait_at && (
            <button type="button" onClick={() => void ouvrirLieu([x.titre, x.adresse].filter(Boolean).join(', '))} className="presse flex min-h-9 items-center gap-1.5 rounded-full bg-teinte px-3 text-note font-bold text-white">
              <Navigation size={14} strokeWidth={2.6} aria-hidden="true" /> Y aller
            </button>
          )}
          {lien && <a href={lien} target="_blank" rel="noopener noreferrer" className="presse flex min-h-9 items-center gap-1 rounded-full bg-teinte-doux px-3 text-note font-bold text-teinte-fonce"><Link size={13} aria-hidden="true" /> {surLien(lien)}</a>}
          <button type="button" onClick={(e) => void marquer(x, e.currentTarget)} aria-pressed={!!x.fait_at} className={`presse ml-auto flex min-h-9 items-center gap-1 rounded-full px-3 text-note font-bold ${x.fait_at ? 'bg-remplissage text-encre' : 'bg-vert-doux text-vert-fonce'}`}>
            {x.fait_at ? 'Remettre' : <><Check size={15} strokeWidth={3} aria-hidden="true" /> {fait}</>}
          </button>
        </div>
      </article>
    )
  }

  return (
    <div className="mx-4 pb-5">
      <div className="agenda-entre relative mt-2 flex min-h-[104px] items-center overflow-hidden rounded-groupe px-4 py-4" style={{ background: u.fond, color: u.encre }}>
        <div className="min-w-0 flex-1">
          <h2 className="font-rond text-titre2 font-extrabold">{genre === 'resto' ? 'Restos à tester' : 'Sorties à faire'}</h2>
          <p className="mt-1 text-sous font-semibold">{liste ? (aFaire.length === 0 ? 'Pour toute la famille' : `${aFaire.length} ${genre === 'resto' ? (aFaire.length > 1 ? 'adresses à essayer' : 'adresse à essayer') : aFaire.length > 1 ? 'idées de sortie' : 'idée de sortie'}`) : ' '}</p>
        </div>
        <Art name={u.art} size={80} className="anim-pop shrink-0" />
      </div>
      {erreur && <div className="groupe mt-3 p-4 text-sous text-brume" role="alert">Impossible de charger la liste.<button className="ml-2 font-bold text-teinte" onClick={() => void recharger()}>Réessayer</button></div>}
      {!liste && !erreur && <div role="status" aria-label="Chargement" className="mt-3 space-y-2">{[0, 1].map((n) => <div key={n} className="groupe flex items-center gap-3 p-3 shadow-carte" aria-hidden="true"><div className="h-[76px] w-[76px] shrink-0 animate-pulse rounded-2xl bg-teinte-doux motion-reduce:animate-none" /><div className="flex-1 space-y-3"><div className="h-4 w-3/4 animate-pulse rounded-full bg-teinte-doux motion-reduce:animate-none" /><div className="h-3 w-1/3 animate-pulse rounded-full bg-doux motion-reduce:animate-none" /></div></div>)}</div>}
      {liste && aFaire.length === 0 && (
        <div className="groupe mt-3 flex flex-col items-center px-6 py-6 text-center shadow-carte">
          <Art name={u.art} size={66} className="anim-pop" />
          <h4 className="mt-2 font-rond text-titre2">{genre === 'resto' ? 'Aucun resto à tester' : 'Aucune sortie prévue'}</h4>
          <p className="mt-1 text-sous text-brume">{genre === 'resto' ? 'Un resto vu sur TikTok ? Colle le lien : je trouve son nom et son adresse.' : 'Un musée, une balade, une expo vus passer ? Colle le lien, je range.'}</p>
          <div className="mt-4 flex w-full flex-col gap-2">
            <Btn onClick={() => setAjout('lien')}><ClipboardPaste size={18} /> Coller un lien</Btn>
            <Btn kind="gris" onClick={() => setAjout('main')}><Plus size={18} /> Écrire à la main</Btn>
          </div>
        </div>
      )}
      <div className="mt-3 space-y-2">{aFaire.map(carte)}</div>
      {liste && aFaire.length > 0 && <Btn kind="teinte" className="mt-3" onClick={() => setAjout('main')}><Plus size={18} /> {genre === 'resto' ? 'Ajouter un resto' : 'Ajouter une sortie'}</Btn>}
      {faits.length > 0 && (
        <div className="mt-5">
          <button type="button" onClick={() => { tap(); setFaitsOuverts((o) => !o) }} aria-expanded={faitsOuverts} className="presse flex min-h-11 w-full items-center gap-2 px-1 text-left">
            <span className="flex-1 font-rond text-titre3 font-bold">{genre === 'resto' ? 'Déjà testés' : 'Déjà faites'} <span className="font-sans text-legende font-medium tabular-nums text-brume">{faits.length}</span></span>
            <ChevronDown size={18} className={`text-brume transition-transform motion-reduce:transition-none ${faitsOuverts ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          {faitsOuverts && <div className="mt-1 space-y-2">{faits.map(carte)}</div>}
        </div>
      )}
      <p className="mt-4 text-center text-note text-brume">Toute la famille voit et complète cette liste.</p>
      {ajout && <GarderEnvieSheet genre={genre} avecLien={ajout === 'lien'} onClose={() => setAjout(null)} onGarde={() => { setAjout(null); void recharger() }} />}
      {edition && <ModifierLieuSheet lieu={edition} onClose={() => setEdition(null)} onFini={() => { setEdition(null); void recharger() }} />}
    </div>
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
  if (retirer)
    return (
      <Sheet title="Retirer de vos envies ?" onClose={onClose}>
        <div className="space-y-3 px-4 pb-5"><p className="text-sous text-brume">{lieu.titre}</p><Btn disabled={busy} onClick={() => void faire(() => api.retirerEnvieLieu(state.family.id, lieu.id), 'Retiré')}><Trash2 size={18} /> Retirer</Btn><Btn kind="gris" onClick={() => setRetirer(false)}>Annuler</Btn></div>
      </Sheet>
    )
  return (
    <Sheet title="Modifier" onClose={onClose}>
      <form className="space-y-4 px-4 pb-5" onSubmit={(e) => { e.preventDefault(); if (titre.trim()) void faire(() => api.modifierEnvieLieu(state.family.id, lieu.id, { titre: titre.trim().slice(0, 80), adresse: adresse.trim().slice(0, 160), note: note.trim().slice(0, 200), genre }), 'Modifié') }}>
        <Segments value={genre} onChange={setGenre} options={[{ key: 'resto' as const, label: 'Resto' }, { key: 'lieu' as const, label: 'Sortie' }]} />
        <label className="block text-sous font-semibold">Nom<input className="champ mt-1" value={titre} maxLength={80} onChange={(e) => setTitre(e.target.value)} required /></label>
        <label className="block text-sous font-semibold">Adresse ou ville<input className="champ mt-1" value={adresse} maxLength={160} placeholder="Ex. 12 rue des Lilas, Lyon" onChange={(e) => setAdresse(e.target.value)} /></label>
        <label className="block text-sous font-semibold">Un mot<input className="champ mt-1" value={note} maxLength={200} placeholder="Ex. réserver le week-end" onChange={(e) => setNote(e.target.value)} /></label>
        <Btn type="submit" disabled={busy || !titre.trim()}><Pencil size={17} /> Enregistrer</Btn>
        <button type="button" onClick={() => setRetirer(true)} className="presse mx-auto flex min-h-11 items-center gap-1.5 px-3 text-sous font-semibold text-peche-fonce"><Trash2 size={16} /> Retirer de la liste</button>
      </form>
    </Sheet>
  )
}

type Lecture = { e: 'rien' } | { e: 'lecture' } | { e: 'lu'; inconnu: boolean } | { e: 'souci'; texte: string }
const SOUCIS: Record<string, string> = {
  lien: 'Ce lien ne s’ouvre pas. Vérifie-le, ou écris à la main.',
  limite: 'Beaucoup de liens lus aujourd’hui : remplis à la main, ça marche aussi.',
}

/**
 * « Garder dans nos envies » : un lien (collé, ou venu du Fil) devient un resto, une sortie ou un cadeau. Nidoo lit le
 * lien (son nom, son adresse, sa photo) et propose où le ranger ; on peut changer d'univers d'un toucher.
 */
export function GarderEnvieSheet({ lien: lienInitial = '', genre: genreInitial, avecLien = true, momentId = null, onClose, onGarde }: { lien?: string; genre?: Univers; avecLien?: boolean; momentId?: string | null; onClose: () => void; onGarde: (u: Univers, titre: string) => void }) {
  const { state, api, toast } = useHome()
  const fid = state.family.id
  const [url, setUrl] = useState(lienInitial)
  const [lecture, setLecture] = useState<Lecture>({ e: 'rien' })
  const [univers, setUnivers] = useState<Univers | null>(genreInitial ?? null)
  const [titre, setTitre] = useState('')
  const [adresse, setAdresse] = useState('')
  const [prix, setPrix] = useState('')
  const [note, setNote] = useState('')
  const [image, setImage] = useState<string | null>(null)
  const [occasion, setOccasion] = useState(new Date().getMonth() === 11 ? 'noel' : 'quotidien')
  const [deja, setDeja] = useState<Univers | null>(null)
  const [busy, setBusy] = useState(false)
  const vivant = useRef(true)
  const tour = useRef(0)
  useEffect(() => () => { vivant.current = false }, [])

  const lire = async (brut: string) => {
    const l = lienEnvie(brut.trim())
    if (!l) {
      setLecture({ e: 'souci', texte: SOUCIS.lien })
      return
    }
    const n = ++tour.current
    setUrl(l)
    setLecture({ e: 'lecture' })
    setDeja(null)
    // déjà rangé ? (même lien, dans les restos, les sorties ou ma wishlist)
    void Promise.all([api.enviesLieux(fid).catch(() => []), api.envies(fid).catch(() => null)]).then(([lieux, envies]) => {
      if (n !== tour.current || !vivant.current) return
      const cle = cleLienEnvie(l)
      const x = lieux.find((y) => cleLienEnvie(y.lien) === cle)
      if (x) setDeja(x.genre)
      else if (envies?.wishes.some((w) => w.owner_id === state.me.id && cleLienEnvie(w.link) === cle)) setDeja('cadeau')
    })
    try {
      const r: EnvieLue = await api.lireEnvie(l)
      if (n !== tour.current || !vivant.current) return
      const g = r.genre === 'rien' ? null : r.genre
      setUnivers((u) => g ?? u)
      // le titre d'une page d'accueil (une vidéo TikTok retirée mène à « TikTok - Make Your Day ») ne dit rien
      setTitre((t) => t || (/^(tiktok|instagram|youtube|facebook)\b/i.test(r.titre) ? '' : r.titre))
      setAdresse((a) => a || r.adresse)
      setPrix((p) => p || r.prix)
      setImage(r.image)
      setLecture({ e: 'lu', inconnu: !g })
    } catch (e) {
      if (n !== tour.current || !vivant.current) return
      const m = e instanceof Error ? e.message : ''
      setLecture({ e: 'souci', texte: SOUCIS[m] ?? 'Je n’ai pas pu lire ce lien : remplis à la main, c’est rapide.' })
    }
  }
  useEffect(() => {
    if (lienInitial) void lire(lienInitial)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const collerPressePapiers = async () => {
    try {
      const t = (await navigator.clipboard.readText()).trim()
      const l = t.match(/https?:\/\/\S+/)?.[0]
      if (l) { setUrl(l); void lire(l) } else toast('Aucun lien dans le presse-papiers', 'info')
    } catch {
      toast('Colle le lien dans le champ', 'info')
    }
  }

  const garder = async () => {
    if (!univers || !titre.trim() || busy) return
    setBusy(true)
    try {
      const photo = await photoDuLien(image)
      const lien = lienEnvie(url.trim()) ?? ''
      if (univers === 'cadeau') {
        await api.ajouterEnvie(fid, { owner_id: state.me.id, occasion, title: titre.trim().slice(0, 100), price: prix.trim().slice(0, 30), link: lien, photo, favorite: false })
      } else {
        await api.ajouterEnvieLieu(fid, { genre: univers, titre: titre.trim().slice(0, 80), adresse: adresse.trim().slice(0, 160), note: note.trim().slice(0, 200), lien, photo, added_by: state.me.id, moment_id: momentId })
      }
      success()
      toast(univers === 'cadeau' ? 'Dans ta wishlist' : univers === 'resto' ? 'Dans vos restos à tester' : 'Dans vos sorties à faire')
      onGarde(univers, titre.trim())
    } catch (e) {
      toast(errorText(e), 'err')
      if (vivant.current) setBusy(false)
    }
  }

  const lit = lecture.e === 'lecture'
  const formulaire = !avecLien || lecture.e === 'lu' || lecture.e === 'souci' || (!!genreInitial && !url)
  // dans un portail : ouverte depuis une carte du Fil, la feuille ne doit pas rester prise dans la carte
  return createPortal(
    <Sheet title={!lienInitial && genreInitial === 'resto' ? 'Un resto à tester' : !lienInitial && genreInitial === 'lieu' ? 'Une sortie à faire' : 'Garder dans nos envies'} onClose={onClose} tall>
      <form className="space-y-4 px-4 pb-5" onSubmit={(e) => { e.preventDefault(); void garder() }}>
        <div>
          <label htmlFor="envie-lien" className="block text-sous font-semibold">Lien {!avecLien && <span className="font-normal text-brume">(facultatif)</span>}</label>
          <div className="mt-1 flex gap-2">
            <input id="envie-lien" className="champ min-w-0 flex-1" inputMode="url" autoComplete="off" placeholder="https://www.tiktok.com/…" value={url} onChange={(e) => setUrl(e.target.value)} onBlur={() => { if (url.trim() && url.trim() !== lienInitial && lecture.e !== 'lecture' && lienEnvie(url.trim()) && lecture.e === 'rien') void lire(url) }} onPaste={(e) => { const t = e.clipboardData.getData('text').trim(); if (/^https?:\/\//.test(t)) { e.preventDefault(); setUrl(t); void lire(t) } }} />
            {url.trim() && lecture.e !== 'lecture' && lecture.e !== 'lu' ? (
              <button type="button" onClick={() => void lire(url)} className="presse min-h-12 shrink-0 rounded-2xl bg-teinte px-4 text-sous font-bold text-white">Lire</button>
            ) : (
              !url.trim() && <button type="button" onClick={() => void collerPressePapiers()} aria-label="Coller le lien" className="presse flex min-h-12 shrink-0 items-center gap-1.5 rounded-2xl bg-teinte-doux px-3 text-sous font-bold text-teinte-fonce"><ClipboardPaste size={17} /> Coller</button>
            )}
          </div>
        </div>

        {lit && (
          <div role="status" className="flex items-center gap-3 rounded-groupe bg-teinte-doux p-3">
            <Art name="avatar-panda" size={46} className="shrink-0 animate-pulse motion-reduce:animate-none" />
            <p className="text-sous font-semibold text-teinte-fonce">Je regarde le lien… je cherche le nom et l’adresse.</p>
          </div>
        )}
        {deja && <p role="status" className="rounded-2xl bg-vert-doux px-3 py-2 text-note font-bold text-vert-fonce">✓ Déjà dans {deja === 'cadeau' ? 'ta wishlist' : deja === 'resto' ? 'vos restos à tester' : 'vos sorties à faire'}</p>}
        {lecture.e === 'souci' && <p role="status" className="rounded-2xl bg-doux px-3 py-2 text-note text-brume">{lecture.texte}</p>}
        {lecture.e === 'lu' && lecture.inconnu && <p role="status" className="rounded-2xl bg-doux px-3 py-2 text-note text-brume">Je n’ai pas su dire ce que c’est : choisis où le ranger.</p>}

        {formulaire && (
          <>
            <div>
              <p className="text-sous font-semibold">On le range dans…</p>
              <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Univers">
                {(['resto', 'lieu', 'cadeau'] as const).map((k) => (
                  <button key={k} type="button" role="radio" aria-checked={univers === k} onClick={() => { tap(); setUnivers(k) }} className={`presse flex flex-col items-center gap-1 rounded-2xl px-1 py-2.5 text-note font-bold transition-shadow motion-reduce:transition-none ${univers === k ? 'ring-2 ring-teinte' : 'ring-1 ring-black/5'}`} style={{ background: UNIVERS[k].fond, color: UNIVERS[k].encre }}>
                    <Art name={UNIVERS[k].art} size={38} />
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
                </div>
              </div>
            )}
            {univers && univers !== 'cadeau' && <label className="block text-sous font-semibold">Un mot <span className="font-normal text-brume">(facultatif)</span><input className="champ mt-1" value={note} maxLength={200} placeholder={univers === 'resto' ? 'Ex. réserver le week-end' : 'Ex. pour les vacances de février'} onChange={(e) => setNote(e.target.value)} /></label>}
            {univers === 'cadeau' && (
              <div className="nidoo-pills no-bar -mx-1 flex gap-2 overflow-x-auto px-1" aria-label="Dans ma wishlist">
                {OCCASIONS.map((o) => <button key={o.key} type="button" aria-pressed={occasion === o.key} onClick={() => setOccasion(o.key)} className={`presse min-h-10 shrink-0 whitespace-nowrap rounded-full px-3 text-note font-semibold ${occasion === o.key ? 'bg-teinte text-white' : 'bg-carte text-encre shadow-carte'}`}>{o.label}</button>)}
              </div>
            )}
            <Btn type="submit" disabled={busy || !univers || !titre.trim() || !!deja}>
              {univers === 'cadeau' ? 'Ajouter à ma wishlist' : univers === 'resto' ? 'Ajouter aux restos' : univers === 'lieu' ? 'Ajouter aux sorties' : 'Choisis où le ranger'}
            </Btn>
          </>
        )}
        {!formulaire && !lit && <p className="text-center text-note text-brume">Colle un lien de TikTok, Instagram ou d’un site : je trouve le nom, l’adresse et la photo.</p>}
      </form>
    </Sheet>,
    document.body,
  )
}
