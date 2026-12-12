import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, ChevronRight, ExternalLink, Gift, Heart, Link, Pencil, Plus, Trash2, X } from 'lucide-react'
import { Avatar, Btn, choisir, Sheet } from './ui'
import { useHome } from '../lib/store'
import { OCCASIONS, labelOccasion, lienEnvie, cleLienEnvie, titreDepuisLienEnvie, formaterPrixEnvie, occasionPersonnalisee, prochainNoel, type Envie, type Envies, type NouvelleEnvie } from '../lib/envies'
import { anniversaireDe } from '../lib/naissance'
import { blobToDataUrl, compressImage, errorText, joursAvantDate, nextOccurrence } from '../lib/util'
import { petille } from '../lib/fete'
import { tap, success } from '../lib/haptic'
import { photoDuLien } from './importerLien'
import { useApercu } from './CarteLienFil'
import { photoDApercu, titreCourt } from '../lib/apercuLien'
import { liensMedia } from '../lib/lienMedia'

export function ListesEnvies({ ouvrirAjout, fermerAjout }: { ouvrirAjout: boolean; fermerAjout: () => void }) {
  const { state, api, toast } = useHome()
  const fid = state.family.id, me = state.me.id
  const [ownerId, setOwnerId] = useState(me)
  const owner = state.members.find(m => m.id === ownerId) ?? state.me
  const editable = owner.id === me || (!owner.user_id && owner.managed_by === me)
  const [occasion, setOccasion] = useState(new Date().getMonth() === 11 ? 'noel' : 'quotidien')
  const [custom, setCustom] = useState(false)
  const [customTitle, setCustomTitle] = useState('')
  const [extra, setExtra] = useState<string[]>([])
  const [data, setData] = useState<Envies | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState<Envie | null>(null)
  const [deleting, setDeleting] = useState<Envie | null>(null)
  const [adding, setAdding] = useState(false)
  const req = useRef(0)
  const current = useRef(true)
  useEffect(() => { current.current = true; return () => { current.current = false; req.current++ } }, [])
  const reload = useCallback(async () => {
    const version = ++req.current
    try {
      const next = await api.envies(fid)
      if (version === req.current && current.current) { setData(next); setError('') }
    } catch (e) {
      if (version === req.current && current.current) setError(errorText(e))
    }
  }, [api, fid])
  useEffect(() => {
    void reload()
    const interval = window.setInterval(() => { if (!document.hidden) void reload() }, 12000)
    const visible = () => { if (!document.hidden) void reload() }
    const ajoute = () => void reload()
    document.addEventListener('visibilitychange', visible)
    window.addEventListener('nidoo-envies', ajoute)
    return () => { window.clearInterval(interval); document.removeEventListener('visibilitychange', visible); window.removeEventListener('nidoo-envies', ajoute); req.current++ }
  }, [reload])
  useEffect(() => {
    if (!ouvrirAjout) return
    fermerAjout()
    if (!editable) setOwnerId(me)
    setAdding(true)
  }, [ouvrirAjout, fermerAjout, editable, me])
  const change = async (operation: () => Promise<void>, message?: string, element?: Element | null) => {
    if (busy) return false
    setBusy(true)
    try {
      await operation()
      await reload()
      success()
      if (element) petille(element)
      if (message) toast(message)
      return true
    } catch (e) {
      toast(errorText(e), 'err')
      await reload()
      return false
    } finally { if (current.current) setBusy(false) }
  }
  const customs = [...new Set([...(data?.wishes.map(w => w.occasion).filter(o => o.startsWith('autre:')) ?? []), ...extra])]
  const birthday = anniversaireDe(owner, state.events)
  const date = occasion === 'noel' ? prochainNoel() : occasion === 'anniversaire' && birthday ? nextOccurrence(birthday) : null
  const days = date ? joursAvantDate(date) : null
  const wishes = (data?.wishes ?? []).filter(w => w.owner_id === owner.id && w.occasion === occasion).sort((a,b) => Number(a.received)-Number(b.received) || Number(b.favorite)-Number(a.favorite) || b.created_at.localeCompare(a.created_at))
  const selectOwner = (id: string) => { tap(); setOwnerId(id) }
  const occasions = [...OCCASIONS.map(o => o.key as string), ...customs]
  const choisirOccasion = async () => {
    tap()
    const i = await choisir({ title: 'Quelle occasion ?', actions: [...occasions.map(o => ({ label: (o === occasion ? '✓ ' : '') + labelOccasion(o) })), { label: 'Nouvelle occasion…' }] })
    if (i < 0) return
    if (i === occasions.length) { setCustomTitle(''); setCustom(true) } else setOccasion(occasions[i])
  }
  const title = owner.id === me ? 'Ma wishlist' : 'La wishlist de ' + owner.display_name
  return <div className="mx-4 pb-5">
    {/* (Elisa, 11 déc. : « fouillis », « les couleurs, j'aime pas ») : plus de rangée de pastilles ni de bandeau coloré.
        D'abord pour qui, puis le titre de la liste, et l'occasion dans un petit menu à côté */}
    <div className="no-bar -mx-1 mt-4 flex gap-3 overflow-x-auto px-1 py-1" aria-label="La wishlist de">
      {[state.me, ...state.members.filter(m => m.id !== me)].map(m => <button key={m.id} onClick={() => selectOwner(m.id)} aria-pressed={owner.id === m.id} className="presse flex w-[62px] shrink-0 flex-col items-center gap-1">
        <span className={`rounded-full p-0.5 transition-shadow duration-200 ${owner.id === m.id ? 'ring-2 ring-teinte' : 'ring-1 ring-transparent'}`}><Avatar m={m} size={44}/></span>
        <span className={`max-w-full truncate text-note ${owner.id === m.id ? 'font-bold text-teinte-fonce' : 'text-brume'}`}>{m.id === me ? 'Moi' : m.display_name}</span>
      </button>)}
    </div>
    <div className="mb-2.5 mt-4 flex items-end justify-between gap-3 px-1">
      <div className="min-w-0">
        <h3 className="truncate font-rond text-titre2">{title}</h3>
        <p className="mt-0.5 text-note tabular-nums text-brume">{data ? (wishes.length ? wishes.length + (wishes.length > 1 ? ' idées' : ' idée') : 'Aucune idée') : '\u00a0'}{date && days !== null && days >= 0 ? ` · ${days === 0 ? 'c’est aujourd’hui !' : days === 1 ? 'demain' : 'dans ' + days + ' jours'}` : ''}</p>
      </div>
      <button type="button" onClick={() => void choisirOccasion()} aria-label={`Occasion : ${labelOccasion(occasion)}. Changer`} className="presse flex min-h-10 max-w-[48%] shrink-0 items-center gap-1 rounded-full bg-teinte-doux pl-3.5 pr-2.5 text-note font-bold text-teinte-fonce">
        <span className="truncate">{labelOccasion(occasion)}</span><ChevronDown size={16} strokeWidth={2.6} className="shrink-0" aria-hidden="true"/>
      </button>
    </div>
    {error && <div className="groupe p-4 text-sous text-brume" role="alert">Impossible de charger la wishlist.<button className="ml-2 font-bold text-teinte" onClick={() => void reload()}>Réessayer</button></div>}
    {!data && !error && <div role="status" aria-label="Chargement de la wishlist" className="space-y-2">{[0,1].map(n=><div key={n} className="groupe flex items-center gap-3 p-4 shadow-carte" aria-hidden="true"><div className="h-[66px] w-[66px] shrink-0 animate-pulse rounded-2xl bg-teinte-doux motion-reduce:animate-none"/><div className="flex-1 space-y-3"><div className="h-4 w-3/4 animate-pulse rounded-full bg-teinte-doux motion-reduce:animate-none"/><div className="h-3 w-1/3 animate-pulse rounded-full bg-doux motion-reduce:animate-none"/></div></div>)}</div>}
    {data && wishes.length === 0 && <div className="groupe flex flex-col items-center px-6 py-6 text-center shadow-carte">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-teinte-doux text-teinte-fonce" aria-hidden="true"><Gift size={26} strokeWidth={2}/></span>
      <h4 className="mt-3 font-rond text-titre3">Rien dans la wishlist pour l’instant</h4>
      <p className="mt-1 text-sous text-brume">{editable ? 'Une petite idée suffit pour commencer.' : 'Les prochaines idées apparaîtront ici.'}</p>
      {editable && <Btn className="mt-4" onClick={() => setAdding(true)}><Plus size={18}/> Commencer ma wishlist</Btn>}
    </div>}
    <div key={owner.id + occasion} className="space-y-2">
      {wishes.map((w, index) => {
        const reservation = owner.id !== me ? data?.reservations.find(r => r.wish_id === w.id) : undefined
        const mine = reservation?.member_id === me
        return <article key={w.id} className="groupe agenda-entre p-4 shadow-carte" style={{ animationDelay: Math.min(index * 40, 220) + 'ms' }}>
          <div className="flex items-start gap-3">
            {w.photo || !lienEnvie(w.link) ? <VignetteEnvie key={w.photo ?? "vide"} photo={w.photo}/> : <VignetteDuLien url={lienEnvie(w.link)!} envie={w} reparer={editable ? (patch) => void api.modifierEnvie(fid, w.id, patch).then(reload, () => undefined) : undefined}/>}
            <div className="min-w-0 flex-1">
              <p title={w.title} className={`line-clamp-2 wrap-break-word text-sous font-semibold leading-snug ${w.received ? 'text-brume line-through' : ''}`}>{w.title}</p>
              {w.price && <p className="text-legende font-medium tabular-nums text-brume">{w.price}</p>}
              {w.favorite && <p className="mt-0.5 text-note font-semibold text-[#B04B73]">♥ Coup de cœur</p>}
              {w.link && lienEnvie(w.link) && <a href={lienEnvie(w.link)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-note font-semibold text-teinte"><Link size={13}/> Voir le cadeau <ChevronRight size={13}/></a>}
            </div>
            {editable && <button onClick={() => void change(() => api.modifierEnvie(fid, w.id, { favorite: !w.favorite }))} disabled={busy} aria-label={w.favorite ? 'Retirer le coup de cœur' : 'Ajouter un coup de cœur'} aria-pressed={w.favorite} className="presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-doux text-[#B04B73]"><CoeurEnvie size={21} active={w.favorite}/></button>}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            {w.received ? <span className="text-note font-bold text-vert-fonce">✓ Reçu</span> : owner.id !== me && <button disabled={busy || (!!reservation && !mine)} onClick={e => void change(() => api.reserverEnvie(fid, w.id, me, !mine), mine ? 'Réservation annulée' : 'Cadeau réservé en secret', !mine ? e.currentTarget : null)} className={`presse min-h-9 rounded-full px-3 text-note font-bold ${reservation ? 'bg-vert-doux text-vert-fonce' : 'bg-teinte-doux text-teinte-fonce'}`}>{mine ? '✓ Je m’en occupe · Annuler' : reservation ? '✓ Déjà réservé' : 'Réserver en secret'}</button>}
            {editable && <div className="ml-auto flex flex-wrap items-center gap-2">
              <button disabled={busy} onClick={() => setEditing(w)} className="presse min-h-9 px-2 text-note font-semibold text-teinte">Modifier</button>
              <button disabled={busy} onClick={e => void change(() => api.modifierEnvie(fid,w.id,{received:!w.received}), undefined, !w.received ? e.currentTarget : null)} className="presse flex min-h-9 items-center gap-1 rounded-full bg-remplissage px-3 text-note font-semibold"><Check size={15}/>{w.received ? 'Remettre' : 'Reçu'}</button>
            </div>}
          </div>
        </article>
      })}
    </div>
    {editable && wishes.length > 0 && <Btn kind="teinte" className="mt-3" onClick={() => setAdding(true)}><Plus size={18}/> Ajouter à ma wishlist</Btn>}
    <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-note text-brume"><Gift size={15} className="shrink-0"/> Les réservations restent secrètes pour le destinataire.</p>
    {custom && <Sheet title="Nouvelle occasion" onClose={() => setCustom(false)}>
      <form className="space-y-4 px-4 pb-5" onSubmit={e => { e.preventDefault(); const id = occasionPersonnalisee(customTitle); if (!customTitle.trim()) return; setExtra(v => [...new Set([...v,id])]); setOccasion(id); setCustom(false); if (editable) setAdding(true) }}>
        <label className="block text-sous font-semibold">Nom de l’occasion<input className="champ mt-1" placeholder="Ex. Fête des Mères" value={customTitle} maxLength={40} onChange={e => setCustomTitle(e.target.value)} required/></label>
        <Btn type="submit" disabled={!customTitle.trim()}>Créer l’occasion</Btn>
      </form>
    </Sheet>}
    {(editing || adding) && <EnvieSheet initial={editing} ownerId={owner.id} occasion={occasion} autresOccasions={customs} wishes={data?.wishes ?? []} busy={busy} onClose={() => { setEditing(null); setAdding(false) }} onRemove={editing ? () => { setDeleting(editing); setEditing(null) } : undefined} onSave={async wish => {
      let addedId = ''
      const ok = await change(async () => {
        if (editing) await api.modifierEnvie(fid, editing.id, {title:wish.title,price:wish.price,link:wish.link,photo:wish.photo,favorite:wish.favorite})
        else addedId = await api.ajouterEnvie(fid, wish)
      }, editing ? 'Modifié' : undefined)
      if (ok) {
        setOccasion(wish.occasion); setAdding(false); setEditing(null)
        if (addedId) toast('Ajouté à ta wishlist ' + labelOccasion(wish.occasion), 'ok', {label:'Annuler',run:()=>{void change(()=>api.retirerEnvie(fid,addedId),'Ajout annulé')}})
      }
    }}/>}
    {deleting && <Sheet title="Retirer de la wishlist ?" onClose={() => setDeleting(null)}>
      <div className="space-y-3 px-4 pb-5"><p className="text-sous text-brume">{deleting.title}</p><Btn disabled={busy} onClick={() => void change(() => api.retirerEnvie(fid,deleting.id),'Retiré de la wishlist').then(ok => {if(ok)setDeleting(null)})}>Retirer</Btn><Btn kind="gris" onClick={() => setDeleting(null)}>Annuler</Btn></div>
    </Sheet>}
  </div>
}

function CoeurEnvie({ active, size }: { active: boolean; size: number }) {
  const avant = useRef(active)
  const coeur = useRef<SVGSVGElement>(null)
  useEffect(() => {
    if (active && !avant.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      coeur.current?.animate?.([{transform:'scale(1)'},{transform:'scale(1.13)', offset:.42},{transform:'scale(1)'}], {duration:250,easing:'ease-in-out'})
    }
    avant.current = active
  }, [active])
  return <Heart ref={coeur} size={size} fill={active?'currentColor':'none'}/>
}

function VignetteEnvie({ photo }: { photo: string | null }) {
  const source = photo && /^data:image\/jpeg;base64,/.test(photo) ? photo : null
  const [etat, setEtat] = useState<'charge'|'pret'|'echec'>('charge')
  useEffect(() => setEtat('charge'), [source])
  return <div className="relative flex h-[66px] w-[66px] shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-doux">
    {!source || etat === 'echec' ? <Gift size={24} strokeWidth={1.8} className="text-brume" aria-hidden="true"/> : <>
      {etat === 'charge' && <span className="absolute inset-0 animate-pulse bg-teinte-doux motion-reduce:animate-none" aria-hidden="true"/>}
      <img src={source} alt="" className={`absolute inset-0 h-full w-full object-contain p-1 transition-opacity duration-200 motion-reduce:transition-none ${etat==='pret'?'opacity-100':'opacity-0'}`} ref={(el)=>{if(el?.complete&&el.naturalWidth)setEtat('pret')}} onLoad={()=>setEtat('pret')} onError={()=>setEtat('echec')}/>
    </>}
  </div>
}

/** Un cadeau sans photo mais avec un lien : l'image de la page (Elisa, 9 déc. : « pareil, on n'a pas d'aperçu »). */
function VignetteDuLien({ url, envie, reparer }: { url: string; envie: Envie; reparer?: (patch: Partial<Pick<Envie, 'title' | 'photo'>>) => void }) {
  const ici = useRef<HTMLDivElement>(null)
  const apercu = useApercu(url, true, ici)
  // un cadeau ajouté sans aperçu (« Vidéo ou lien TikTok », pas de photo) : sa propriétaire le complète une fois, pour
  // toute la famille
  const repare = useRef(false)
  useEffect(() => {
    if (!apercu || !reparer || repare.current) return
    const patch: Partial<Pick<Envie, 'title' | 'photo'>> = {}
    if (apercu.titre && envie.title === liensMedia(url)[0]?.sousTitre) patch.title = titreCourt(apercu.titre).slice(0, 100)
    const photo = photoDApercu(apercu.image)
    if (!envie.photo && photo) patch.photo = photo
    if (Object.keys(patch).length) (repare.current = true, reparer(patch))
  }, [apercu]) // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={ici} className="shrink-0"><VignetteEnvie key={apercu?.image ?? 'vide'} photo={apercu?.image ?? null}/></div>
}

/** Le site d'un lien, lisible : « ikea.com ». */
const hoteDe = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return '' } }
/** Un titre de page sans le nom du site au bout (« KALLAX Étagère, blanc - IKEA » → « KALLAX Étagère, blanc »). */
const sansSite = (t: string) => t.replace(/\s+[-–—|·:]\s+[^-–—|·:]{2,30}$/, '').trim() || t

/** Ce qu'on sait déjà d'un cadeau (lu depuis un lien, une capture, un texte), pour préremplir la feuille. */
export type BrouillonCadeau = { link?: string; title?: string; price?: string; photo?: string | null }

/**
 * La seule feuille pour ajouter un cadeau à ma wishlist (Elisa, 12 déc. : « fusionne les redondances ») : la feuille
 * « Ajouter une envie » (le + de la Wishlist, la barre « Ranger », un lien gardé depuis le Fil) lui passe la main dès
 * qu'il s'agit d'un cadeau, avec ce qu'elle a déjà lu.
 */
export function AjouterCadeauSheet({ brouillon, onClose, onAjoute }: { brouillon?: BrouillonCadeau; onClose: () => void; onAjoute: (titre: string) => void }) {
  const { state, api, toast } = useHome()
  const fid = state.family.id
  const [data, setData] = useState<Envies | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { void api.envies(fid).then(setData).catch(() => undefined) }, [api, fid])
  const autres = [...new Set(data?.wishes.map((w) => w.occasion).filter((o) => o.startsWith('autre:')) ?? [])]
  return createPortal(
    <EnvieSheet initial={null} brouillon={brouillon} ownerId={state.me.id} occasion={new Date().getMonth() === 11 ? 'noel' : 'quotidien'} autresOccasions={autres} wishes={data?.wishes ?? []} busy={busy} onClose={onClose} onSave={async (wish) => {
      if (busy) return
      setBusy(true)
      try {
        const id = await api.ajouterEnvie(fid, wish)
        success()
        toast('Ajouté à ta wishlist ' + labelOccasion(wish.occasion), 'ok', { label: 'Annuler', run: () => { void api.retirerEnvie(fid, id).then(() => { toast('Ajout annulé'); window.dispatchEvent(new Event('nidoo-envies')) }).catch((e) => toast(errorText(e), 'err')) } })
        onAjoute(wish.title)
      } catch (e) {
        toast(errorText(e), 'err')
        setBusy(false)
      }
    }} />,
    document.body,
  )
}

function EnvieSheet({ initial, brouillon, ownerId, occasion, autresOccasions, wishes, busy, onClose, onRemove, onSave }: { initial: Envie | null; brouillon?: BrouillonCadeau; ownerId: string; occasion: string; autresOccasions: string[]; wishes: Envie[]; busy: boolean; onClose: () => void; onRemove?: () => void; onSave: (wish: NouvelleEnvie) => void }) {
  const [title, setTitle] = useState(initial?.title ?? brouillon?.title?.slice(0, 100) ?? '')
  const [price, setPrice] = useState(initial?.price ?? (brouillon?.price ? formaterPrixEnvie(brouillon.price) ?? brouillon.price : ''))
  const [link, setLink] = useState(initial?.link ?? brouillon?.link ?? '')
  const [destination, setDestination] = useState(initial?.occasion ?? occasion)
  const [photo, setPhoto] = useState(initial?.photo ?? (brouillon?.photo?.startsWith('data:') ? brouillon.photo : null))
  const [favorite, setFavorite] = useState(initial?.favorite ?? false)
  const [loadingPhoto, setLoadingPhoto] = useState(false)
  // la photo d'un brouillon (l'image d'une page, une capture) : gardée chez nous, comme une photo choisie
  useEffect(() => {
    const source = brouillon?.photo
    if (!source || source.startsWith('data:')) return
    let encore = true
    setLoadingPhoto(true)
    void photoDuLien(source).then((ph) => { if (encore && ph) setPhoto((x) => x ?? ph) }).finally(() => { if (encore) setLoadingPhoto(false) })
    return () => { encore = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [error, setError] = useState('')
  const [lienTouche, setLienTouche] = useState(false)
  // un lien collé (Elisa, 9 déc. : « Depuis un lien ») : la page est lue, et ce qui est vide se remplit tout seul —
  // le nom, le prix, la photo ; ce qu'on a déjà écrit n'est jamais remplacé
  const { api } = useHome()
  const [lecture, setLecture] = useState(false)
  const [echec, setEchec] = useState(false)
  const [remplis, setRemplis] = useState<string[]>(() => brouillon?.link && lienEnvie(brouillon.link) ? [brouillon.title && 'le nom', brouillon.price && 'le prix', brouillon.photo && 'la photo'].filter((x): x is string => !!x) : [])
  const ajouterRemplis = (x: string[]) => { if (x.length) (setRemplis((r) => [...new Set([...r, ...x])]), setRempli((n) => n + 1)) }
  // ce que l'aperçu a mis : la lecture complète (plus lente) peut le remplacer par mieux
  const carteLien = useRef<HTMLDivElement>(null)
  const [rempli, setRempli] = useState(0)
  const [photoBroken, setPhotoBroken] = useState(false)
  const [urlPhotoOuverte, setUrlPhotoOuverte] = useState(false)
  const [urlPhoto, setUrlPhoto] = useState('')
  const auto = useRef<{ title?: string; price?: string; photo?: string }>({})
  const choixPhoto = useRef(0)
  useEffect(() => setPhotoBroken(false), [photo])
  // un brouillon déjà lu (la feuille « Ajouter une envie » a lu le lien) : on ne relit pas le même lien
  const luPour = useRef(initial ? lienEnvie(initial.link) : brouillon?.title ? lienEnvie(brouillon.link ?? '') : '')
  const actuel = useRef({ title, price, photo })
  actuel.current = { title, price, photo }
  const input = useRef<HTMLInputElement>(null)
  const urlInput = useRef<HTMLInputElement>(null)
  const titleInput = useRef<HTMLInputElement>(null)
  const photoFile = async (file?: File) => {
    if (!file) return
    choixPhoto.current++
    setLoadingPhoto(true); setError('')
    try { const data = await blobToDataUrl(await compressImage(file, 480, 0.65)); if (data.length > 220000) throw new Error('Photo trop volumineuse'); setPhoto(data) }
    catch { setError('Impossible d’ajouter cette photo. Essaie une autre image.') }
    finally { setLoadingPhoto(false) }
  }
  const chargerPhotoUrl = async () => {
    const source = lienEnvie(urlPhoto)
    if (!source) { setError('Indique une adresse d’image valide.'); return }
    choixPhoto.current++
    setLoadingPhoto(true); setError('')
    try {
      const ph = await photoDuLien(source)
      if (!ph) { setError('Cette image ne se laisse pas charger. Essaie une photo enregistrée sur ton téléphone.'); return }
      setPhoto(ph); setPhotoBroken(false); setUrlPhoto(''); setUrlPhotoOuverte(false)
    } finally { setLoadingPhoto(false) }
  }
  const url = lienEnvie(link)
  const nouveau = !!url && url !== (initial ? lienEnvie(initial.link) : '')
  // l'aperçu du lien (1 à 3 s) : la carte, puis le nom et la photo s'ils sont vides
  const apercu = useApercu(url ?? '', !!url, carteLien)
  const suggestion = !lecture && !remplis.length && apercu === null ? titreDepuisLienEnvie(link) : ''
  useEffect(() => {
    if (url === luPour.current) return
    // Quand le lien change (notamment de coloris), ne pas conserver les anciennes valeurs automatiques,
    // mais ne jamais effacer les corrections manuelles.
    const precedents = auto.current
    if (precedents.title && actuel.current.title === precedents.title) setTitle('')
    if (precedents.price && actuel.current.price === precedents.price) setPrice('')
    if (precedents.photo && actuel.current.photo === precedents.photo) setPhoto(null)
    auto.current = {}
    setLecture(false); setEchec(false); setRemplis([])
    if (!url) { luPour.current = ''; return }
    let encore = true
    const t = window.setTimeout(async () => {
      luPour.current = url
      const photoAuDepart = choixPhoto.current
      setLecture(true)
      try {
        const l = await api.lireLien(url, 'wishlist')
        if (!encore) return
        const c = l.cadeaux[0]
        const remplis: string[] = []
        if (c) {
          const nom = actuel.current.title
          if (!nom.trim() || nom === titreDepuisLienEnvie(url) || nom === auto.current.title) { const t = c.nom.slice(0,100); auto.current.title = t; setTitle(t); remplis.push('le nom') }
          const p = c.prix ? formaterPrixEnvie(c.prix) : null
          if (!actuel.current.price.trim() && p) { auto.current.price = p; setPrice(p); remplis.push('le prix') }
          if (!actuel.current.photo && l.image && choixPhoto.current === photoAuDepart) {
            const ph = await photoDuLien(l.image)
            if (!encore) return
            if (ph && !actuel.current.photo && choixPhoto.current === photoAuDepart) { auto.current.photo = ph; setPhoto(ph); remplis.push('la photo') }
          }
        }
        setLecture(false)
        setEchec(!c)
        ajouterRemplis(remplis)
      } catch {
        if (encore) { setLecture(false); setEchec(true) }
      }
    }, 450)
    return () => {
      encore = false
      window.clearTimeout(t)
    }
  }, [url]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!apercu || !url || !nouveau) return
    const fait: string[] = []
    const t = sansSite(apercu.titre).slice(0, 100)
    if (t && (!actuel.current.title.trim() || actuel.current.title === titreDepuisLienEnvie(url))) (setTitle(t), (auto.current.title = t), fait.push('le nom'))
    ajouterRemplis(fait)
  }, [apercu]) // eslint-disable-line react-hooks/exhaustive-deps
  const dire = (x: string[]) => (x.length > 1 ? `${x.slice(0, -1).join(', ')} et ${x[x.length - 1]}` : x[0])
  const duplicate = !!url && wishes.some(w => w.id !== initial?.id && w.owner_id === ownerId && w.occasion === destination && cleLienEnvie(w.link) === cleLienEnvie(url))
  const field = 'mt-1 min-h-12 w-full rounded-2xl border border-trait bg-carte px-3 py-2.5 text-corps outline-hidden focus:border-teinte focus:ring-2 focus:ring-teinte/20'
  const formId = 'nouvelle-envie-form'
  return <Sheet title={initial ? 'Modifier' : 'Ajouter à ma wishlist'} onClose={onClose} cacherBasAuClavier footer={<Btn disabled={busy || loadingPhoto || lecture || !title.trim()} type="submit" form={formId}>{busy ? 'Enregistrement…' : initial ? 'Enregistrer' : `Ajouter à ${labelOccasion(destination)}`}</Btn>}>
    <form id={formId} noValidate className="space-y-3 px-4 pb-4" onSubmit={e => {
      e.preventDefault(); if (busy || loadingPhoto || lecture) return
      if (!title.trim()) { setError('Ajoute un nom pour ce cadeau.'); titleInput.current?.focus(); return }
      if (link.trim() && !url) { setLienTouche(true); urlInput.current?.focus(); return }
      const montant = price === initial?.price ? price : formaterPrixEnvie(price)
      if (montant === null) { setError('Indique un prix positif ou laisse le champ vide.'); return }
      setError(''); onSave({owner_id:ownerId,occasion:destination,title:title.trim(),price:montant,link:url,photo:photoBroken?null:photo,favorite})
    }}>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={e => {void photoFile(e.target.files?.[0]);e.target.value=''}}/>
      <label className="flex items-center justify-between gap-2 rounded-2xl bg-teinte-doux px-3 py-2 text-sous font-semibold text-teinte-fonce">Ajouter à
        {initial ? <span>{labelOccasion(destination)}</span> : <select value={destination} onChange={e => setDestination(e.target.value)} className="max-w-[65%] rounded-lg bg-carte px-2 py-1 text-appel font-bold">{[...OCCASIONS.map(o => o.key), ...autresOccasions].map(o => <option key={o} value={o}>{labelOccasion(o)}</option>)}</select>}
      </label>
      <div>
        <label htmlFor="envie-lien" className="block text-sous font-semibold">Lien du cadeau <span className="font-normal text-brume">(facultatif)</span></label>
        <div className="mt-1 flex min-h-12 items-center gap-2 rounded-2xl border border-trait bg-carte px-3 focus-within:border-teinte focus-within:ring-2 focus-within:ring-teinte/20">
          <Link size={18} className="shrink-0 text-brume"/>
          <input id="envie-lien" ref={urlInput} inputMode="url" autoCapitalize="none" autoCorrect="off" value={link} onChange={e => {setLink(e.target.value); setLienTouche(false); setError('')}} onBlur={() => {setLienTouche(true); if (url) setLink(url)}} maxLength={2000} placeholder="https://…" className="min-w-0 flex-1 bg-transparent py-3 text-corps outline-hidden"/>
          {link ? <button type="button" aria-label="Effacer le lien" className="presse grid h-10 w-10 shrink-0 place-items-center text-brume" onClick={() => {setLink(''); setLienTouche(false); urlInput.current?.focus()}}><X size={19}/></button> : <button type="button" className="presse min-h-9 rounded-xl bg-teinte-doux px-2.5 text-note font-bold text-teinte-fonce" onClick={async () => {try {const t=await navigator.clipboard?.readText(); if(t) setLink(t.trim().slice(0,2000)); else urlInput.current?.focus()} catch {urlInput.current?.focus()}}}>Coller</button>}
        </div>
        {/* l'aperçu du lien (Elisa, 9 déc.) : l'image et le titre de la page ; on touche pour l'ouvrir */}
        {/* l'aperçu du lien porte aussi la photo du cadeau (Elisa, 12 déc. : « pas besoin de mettre 2 fois la photo ») :
            le petit crayon la change */}
        {url && apercu !== null && <div ref={carteLien} key={url} className="anim-fondu mt-2 flex min-h-[72px] items-center gap-3 rounded-2xl bg-carte p-2 pr-1 ring-1 ring-trait">
          <button type="button" disabled={apercu === undefined || loadingPhoto} onClick={() => input.current?.click()} aria-label={photo && !photoBroken ? 'Changer la photo du cadeau' : 'Ajouter une photo du cadeau'} className="presse relative h-14 w-14 shrink-0">
            <span className="grid h-full w-full place-items-center overflow-hidden rounded-xl bg-doux ring-1 ring-trait">
              {apercu === undefined || loadingPhoto ? <span className="absolute inset-0 animate-pulse rounded-xl bg-teinte-doux motion-reduce:animate-none" aria-hidden="true"/>
                : photo && !photoBroken ? <img key={photo} src={photo} alt="" className="anim-fondu h-full w-full bg-white object-contain p-1" onError={() => setPhotoBroken(true)}/>
                : <Gift size={22} strokeWidth={1.8} className="text-brume" aria-hidden="true"/>}
            </span>
            {apercu !== undefined && !loadingPhoto && <span className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full bg-carte text-teinte-fonce shadow-[0_1px_4px_rgba(36,16,110,0.25)] ring-1 ring-trait" aria-hidden="true"><Pencil size={12} strokeWidth={2.5}/></span>}
          </button>
          <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Ouvrir ${apercu?.titre || hoteDe(url)}`} className="presse flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-xl pr-2">
          <span className="min-w-0 flex-1">
            {apercu === undefined ? <span className="block space-y-2" aria-hidden="true"><span className="block h-3.5 w-4/5 animate-pulse rounded-full bg-teinte-doux motion-reduce:animate-none"/><span className="block h-3 w-1/3 animate-pulse rounded-full bg-teinte-doux motion-reduce:animate-none"/></span>
              : <><span className="anim-fondu line-clamp-2 text-sous font-semibold leading-snug text-encre wrap-anywhere">{sansSite(apercu.titre) || hoteDe(url)}</span>
                <span className="block truncate text-legende font-medium text-brume">{hoteDe(url)}</span></>}
          </span>
          <ExternalLink size={16} className="shrink-0 text-teinte" aria-hidden="true"/>
          </a>
        </div>}
        {url && apercu === null && <a href={url} target="_blank" rel="noopener noreferrer" className="mt-1 flex min-h-9 items-center justify-between gap-2 px-1 text-note font-semibold text-teinte-fonce"><span className="truncate">{hoteDe(url)}</span><span className="flex shrink-0 items-center gap-1">Ouvrir <ExternalLink size={14}/></span></a>}
        {(lecture || remplis.length > 0) && <p role="status" className={`anim-fondu mt-1 flex min-h-8 items-center gap-1.5 px-1 text-note font-semibold ${remplis.length ? 'text-vert-fonce' : 'text-brume'}`}>
          {remplis.length ? <><Check size={15} strokeWidth={3} aria-hidden="true"/>Rempli depuis le lien : {dire(['le nom', 'le prix', 'la photo'].filter((x) => remplis.includes(x)).map((x) => x.replace(/^(le|la) /, '')))}</> : 'Je regarde le lien…'}
          {lecture && <span className="ml-1 h-3.5 w-3.5 shrink-0 rounded-full border-2 border-current border-t-transparent opacity-70 motion-safe:animate-spin" aria-hidden="true"/>}
        </p>}
        {echec && <p role="status" className="mt-1 px-1 text-note text-brume">Impossible de remplir ce lien. Tu peux renseigner le cadeau à la main.</p>}
        {lienTouche && link.trim() && !url && <p role="alert" className="mt-1 text-note text-[#B04B73]">Ce lien ne semble pas valide.</p>}
        {duplicate && <p role="status" className="rounded-xl bg-peche-doux px-3 py-2 text-note text-peche-fonce">Ce lien figure déjà dans cette liste.</p>}
      </div>
      <label className="block text-sous font-semibold">Nom du cadeau<input key={remplis.includes('le nom') ? `n${rempli}` : 'n'} ref={titleInput} required value={title} onChange={e=>{setTitle(e.target.value);setError('')}} maxLength={100} placeholder="Ex. Un atelier de céramique" className={`${field} ${remplis.includes('le nom') ? 'champ-rempli' : ''}`}/></label>
      {suggestion && suggestion.toLowerCase() !== title.trim().toLowerCase() && <div className="flex items-center justify-between gap-2 rounded-xl bg-teinte-doux px-3 py-2 text-note text-teinte-fonce"><span className="min-w-0 wrap-break-word">Suggestion : {suggestion}</span><button type="button" className="presse shrink-0 rounded-lg bg-carte px-2 py-1.5 font-bold" onClick={()=>setTitle(suggestion)}>Utiliser</button></div>}
      <label className="block text-sous font-semibold">Prix indicatif <span className="font-normal text-brume">(facultatif)</span><input key={remplis.includes('le prix') ? `p${rempli}` : 'p'} inputMode="decimal" value={price} onChange={e=>{setPrice(e.target.value);setError('')}} onBlur={()=>{const val=formaterPrixEnvie(price);if(val!==null)setPrice(val)}} maxLength={40} placeholder="Ex. 35,00 €" className={`${field} ${remplis.includes('le prix') ? 'champ-rempli' : ''}`}/></label>
      {/* sans aperçu de lien : la photo a son propre bloc */}
      {!(url && apercu !== null) && <div className="rounded-2xl border border-trait bg-carte p-3">
        <div className="flex items-center gap-3">
          <button type="button" aria-label={photo && !photoBroken?'Changer la photo':'Ajouter une photo'} disabled={loadingPhoto} onClick={() => input.current?.click()} className="presse relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-trait bg-doux text-brume">
            {photo && !photoBroken ? <img key={photo} src={photo} alt="Aperçu du cadeau" className="h-full w-full object-contain p-1" onError={() => setPhotoBroken(true)}/> : <Gift size={26} strokeWidth={1.7}/>}
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-sous font-semibold">Photo <span className="font-normal text-brume">(facultatif)</span></p>
            <button type="button" disabled={loadingPhoto} onClick={()=>input.current?.click()} className="presse min-h-9 text-note font-bold text-teinte-fonce">{loadingPhoto?'Préparation…':photo && !photoBroken?'Changer la photo':'Ajouter une photo'}</button>
            <button type="button" disabled={loadingPhoto} aria-expanded={urlPhotoOuverte} onClick={() => setUrlPhotoOuverte(v=>!v)} className="block min-h-8 text-note text-brume underline underline-offset-2">Depuis une URL</button>
          </div>
          {photo && <button type="button" aria-label="Retirer la photo" disabled={loadingPhoto} className="presse grid h-10 w-10 shrink-0 place-items-center text-brume" onClick={() => {choixPhoto.current++;setPhoto(null);setPhotoBroken(false)}}><X size={20}/></button>}
        </div>
        {urlPhotoOuverte && <div className="mt-2 flex items-center gap-2">
          <label htmlFor="envie-photo-url" className="sr-only">URL de l’image</label>
          <input id="envie-photo-url" value={urlPhoto} onChange={e=>setUrlPhoto(e.target.value)} inputMode="url" autoCapitalize="none" autoCorrect="off" maxLength={2000} placeholder="URL de l’image" className="champ min-w-0 flex-1"/>
          <button type="button" disabled={loadingPhoto || !lienEnvie(urlPhoto)} onClick={()=>void chargerPhotoUrl()} className="presse min-h-11 shrink-0 rounded-xl bg-teinte-doux px-3 text-note font-bold text-teinte-fonce">Valider</button>
        </div>}
      </div>}
      <button type="button" role="switch" aria-checked={favorite} onClick={() => {tap();setFavorite(!favorite)}} className={`presse flex min-h-12 w-full items-center gap-2 rounded-2xl border px-3 text-corps font-semibold ${favorite?'border-[#EBC7D5] bg-[#FCEEF4] text-[#A53F65]':'border-trait bg-carte text-encre'}`}><CoeurEnvie size={22} active={favorite}/> Coup de cœur <span className={`ml-auto flex h-6 w-10 items-center rounded-full p-0.5 ${favorite?'justify-end bg-[#B04B73]':'justify-start bg-remplissage'}`} aria-hidden="true"><span className="h-5 w-5 rounded-full bg-white shadow-xs"/></span></button>
      {error && <p role="alert" className="text-sous text-[#B04B73]">{error}</p>}
      {onRemove && <button type="button" onClick={onRemove} className="flex min-h-10 w-full items-center justify-center gap-2 text-sous font-bold text-[#B04B73]"><Trash2 size={16}/> Retirer de la wishlist</button>}
    </form>
  </Sheet>
}
