import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, Check, ChevronRight, Gift, Heart, Link, Plus, Trash2, X } from 'lucide-react'
import { Art, Avatar, Btn, Sheet } from './ui'
import { useHome } from '../lib/store'
import { OCCASIONS, labelOccasion, lienEnvie, occasionPersonnalisee, prochainNoel, type Envie, type Envies, type NouvelleEnvie } from '../lib/envies'
import { anniversaireDe } from '../lib/naissance'
import { blobToDataUrl, compressImage, errorText, joursAvantDate, nextOccurrence } from '../lib/util'
import { coeurs, petille } from '../lib/fete'
import { tap, success } from '../lib/haptic'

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
    document.addEventListener('visibilitychange', visible)
    return () => { window.clearInterval(interval); document.removeEventListener('visibilitychange', visible); req.current++ }
  }, [reload])
  useEffect(() => {
    if (!ouvrirAjout) return
    fermerAjout()
    if (!editable) setOwnerId(me)
    setAdding(true)
  }, [ouvrirAjout, fermerAjout, editable, me])
  const change = async (operation: () => Promise<void>, message?: string, element?: Element | null, heart = false) => {
    if (busy) return false
    setBusy(true)
    try {
      await operation()
      await reload()
      success()
      if (element) (heart ? coeurs : petille)(element)
      if (message) toast(message)
      return true
    } catch (e) {
      toast(errorText(e), 'err')
      await reload()
      return false
    } finally { if (current.current) setBusy(false) }
  }
  const customs = [...new Set([...(data?.wishes.map(w => w.occasion).filter(o => o.startsWith('autre:')) ?? []), ...extra])]
  const theme = OCCASIONS.find(o => o.key === occasion) ?? { key: occasion, label: labelOccasion(occasion), art: 'picto-cadeau', color: '#FCEFD9', ink: '#855B29' }
  const birthday = anniversaireDe(owner, state.events)
  const date = occasion === 'noel' ? prochainNoel() : occasion === 'anniversaire' && birthday ? nextOccurrence(birthday) : null
  const days = date ? joursAvantDate(date) : null
  const wishes = (data?.wishes ?? []).filter(w => w.owner_id === owner.id && w.occasion === occasion).sort((a,b) => Number(a.received)-Number(b.received) || Number(b.favorite)-Number(a.favorite))
  const selectOwner = (id: string) => { tap(); setOwnerId(id) }
  const selectOccasion = (id: string) => { tap(); setOccasion(id) }
  const title = owner.id === me ? 'Mes envies' : 'Les envies de ' + owner.display_name
  return <div className="mx-4 pb-5">
    <div className="no-bar flex gap-2 overflow-x-auto pb-2" aria-label="Occasions">
      {[...OCCASIONS.map(o => o.key), ...customs].map(o => <button key={o} aria-pressed={occasion === o} onClick={() => selectOccasion(o)} className={`presse min-h-9 shrink-0 rounded-full px-3 text-note font-semibold ${occasion === o ? 'bg-teinte text-white' : 'bg-carte text-encre shadow-carte'}`}>{labelOccasion(o)}</button>)}
      <button aria-label="Créer une occasion" onClick={() => { setCustomTitle(''); setCustom(true) }} className="presse flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-carte text-teinte shadow-carte"><Plus size={18}/></button>
    </div>
    <div key={occasion} className="agenda-entre relative mt-1 flex min-h-[112px] items-center overflow-hidden rounded-groupe px-4 py-4" style={{ background: theme.color, color: theme.ink }}>
      <div className="min-w-0 flex-1">
        <h2 className="font-rond text-titre2 font-extrabold">{occasion === 'noel' ? 'Sous le sapin' : occasion === 'anniversaire' ? 'Jour de fête' : theme.label}</h2>
        {date && <p className="mt-1 text-sous font-semibold">{date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}{days !== null && days >= 0 ? (days === 0 ? ' · C’est aujourd’hui !' : ' · J-' + days) : ''}</p>}
        {!date && <p className="mt-1 text-sous">{occasion === 'anniversaire' ? 'La date vient de l’agenda familial' : 'De petites envies à partager'}</p>}
      </div>
      <Art name={theme.art} size={84} className="anim-pop shrink-0"/>
    </div>
    <div className="no-bar -mx-1 mt-4 flex gap-3 overflow-x-auto px-1 py-1" aria-label="Membres de la famille">
      {[state.me, ...state.members.filter(m => m.id !== me)].map(m => <button key={m.id} onClick={() => selectOwner(m.id)} aria-pressed={owner.id === m.id} className="presse flex w-[62px] shrink-0 flex-col items-center gap-1">
        <span className={`rounded-full p-0.5 ${owner.id === m.id ? 'ring-2 ring-teinte' : 'ring-1 ring-transparent'}`}><Avatar m={m} size={44}/></span>
        <span className={`max-w-full truncate text-note ${owner.id === m.id ? 'font-bold text-teinte-fonce' : 'text-brume'}`}>{m.id === me ? 'Moi' : m.display_name}</span>
      </button>)}
    </div>
    <div className="mb-2 mt-5 flex items-center justify-between gap-2">
      <h3 className="font-rond text-titre2">{title}</h3>
      <span className="shrink-0 text-note text-brume">{data ? wishes.length + (wishes.length > 1 ? ' idées' : ' idée') : ''}</span>
    </div>
    {error && <div className="groupe p-4 text-sous text-brume" role="alert">Impossible de charger les envies.<button className="ml-2 font-bold text-teinte" onClick={() => void reload()}>Réessayer</button></div>}
    {!data && !error && <p className="py-6 text-center text-sous text-brume">Chargement…</p>}
    {data && wishes.length === 0 && <div className="groupe flex flex-col items-center px-6 py-6 text-center shadow-carte">
      <Art name="picto-cadeau" size={70} className="anim-pop"/>
      <h4 className="mt-2 font-rond text-titre2">Pas encore d’envie</h4>
      <p className="mt-1 text-sous text-brume">{editable ? 'Une petite idée suffit pour commencer.' : 'Les prochaines idées apparaîtront ici.'}</p>
      {editable && <Btn className="mt-4" onClick={() => setAdding(true)}><Plus size={18}/> Ajouter une envie</Btn>}
    </div>}
    <div key={owner.id + occasion} className="space-y-2">
      {wishes.map((w, index) => {
        const reservation = owner.id !== me ? data?.reservations.find(r => r.wish_id === w.id) : undefined
        const mine = reservation?.member_id === me
        return <article key={w.id} className="groupe agenda-entre p-3 shadow-carte" style={{ animationDelay: Math.min(index * 40, 220) + 'ms' }}>
          <div className="flex items-start gap-3">
            <div className="flex h-[62px] w-[62px] shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-remplissage">
              {w.photo && /^data:image\/jpeg;base64,/.test(w.photo) ? <img src={w.photo} alt="" className="h-full w-full object-cover"/> : <Art name="picto-cadeau" size={44}/>}
            </div>
            <div className="min-w-0 flex-1">
              <p className={`break-words text-corps font-bold ${w.received ? 'text-brume line-through' : ''}`}>{w.title}</p>
              {w.price && <p className="text-sous text-brume">{w.price}</p>}
              {w.favorite && <p className="mt-0.5 text-note font-semibold text-[#B04B73]">♥ Coup de cœur</p>}
              {w.link && lienEnvie(w.link) && <a href={lienEnvie(w.link)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-note font-semibold text-teinte"><Link size={13}/> Voir le cadeau <ChevronRight size={13}/></a>}
            </div>
            {editable && <button onClick={e => void change(() => api.modifierEnvie(fid, w.id, { favorite: !w.favorite }), undefined, !w.favorite ? e.currentTarget : null, true)} disabled={busy} aria-label={w.favorite ? 'Retirer le coup de cœur' : 'Ajouter un coup de cœur'} aria-pressed={w.favorite} className="presse flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-remplissage text-[#B04B73]"><Heart size={21} fill={w.favorite ? 'currentColor' : 'none'}/></button>}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            {w.received ? <span className="rounded-full bg-vert-doux px-3 py-1 text-note font-bold text-vert-fonce">✓ Reçu</span> : owner.id !== me && <button disabled={busy || (!!reservation && !mine)} onClick={e => void change(() => api.reserverEnvie(fid, w.id, me, !mine), mine ? 'Réservation annulée' : 'Cadeau réservé en secret', !mine ? e.currentTarget : null)} className={`presse min-h-9 rounded-full px-3 text-note font-bold ${reservation ? 'bg-vert-doux text-vert-fonce' : 'bg-teinte-doux text-teinte-fonce'}`}>{mine ? '✓ Je m’en occupe · Annuler' : reservation ? '✓ Déjà réservé' : 'Réserver en secret'}</button>}
            {editable && <div className="ml-auto flex flex-wrap items-center gap-2">
              <button disabled={busy} onClick={() => setEditing(w)} className="presse min-h-9 px-2 text-note font-semibold text-teinte">Modifier</button>
              <button disabled={busy} onClick={e => void change(() => api.modifierEnvie(fid,w.id,{received:!w.received}), undefined, !w.received ? e.currentTarget : null)} className="presse flex min-h-9 items-center gap-1 rounded-full bg-remplissage px-3 text-note font-semibold"><Check size={15}/>{w.received ? 'Remettre' : 'Reçu'}</button>
            </div>}
          </div>
        </article>
      })}
    </div>
    {editable && wishes.length > 0 && <Btn kind="teinte" className="mt-3" onClick={() => setAdding(true)}><Plus size={18}/> Ajouter une envie</Btn>}
    <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-note text-brume"><Gift size={15} className="shrink-0"/> Les réservations restent secrètes pour le destinataire.</p>
    {custom && <Sheet title="Nouvelle occasion" onClose={() => setCustom(false)}>
      <form className="space-y-4 px-4 pb-5" onSubmit={e => { e.preventDefault(); const id = occasionPersonnalisee(customTitle); if (!customTitle.trim()) return; setExtra(v => [...new Set([...v,id])]); setOccasion(id); setCustom(false); if (editable) setAdding(true) }}>
        <label className="block text-sous font-semibold">Nom de l’occasion<input className="mt-1 w-full rounded-2xl bg-remplissage p-3 text-corps" placeholder="Ex. Fête des Mères" value={customTitle} maxLength={40} onChange={e => setCustomTitle(e.target.value)} required/></label>
        <Btn type="submit" disabled={!customTitle.trim()}>Créer l’occasion</Btn>
      </form>
    </Sheet>}
    {(editing || adding) && <EnvieSheet initial={editing} ownerId={owner.id} occasion={occasion} busy={busy} onClose={() => { setEditing(null); setAdding(false) }} onRemove={editing ? () => { setDeleting(editing); setEditing(null) } : undefined} onSave={async wish => {
      const ok = await change(() => editing ? api.modifierEnvie(fid, editing.id, {title:wish.title,price:wish.price,link:wish.link,photo:wish.photo,favorite:wish.favorite}) : api.ajouterEnvie(fid, wish), editing ? 'Envie modifiée' : 'Envie ajoutée')
      if (ok) { setAdding(false); setEditing(null) }
    }}/>}
    {deleting && <Sheet title="Retirer cette envie ?" onClose={() => setDeleting(null)}>
      <div className="space-y-3 px-4 pb-5"><p className="text-sous text-brume">{deleting.title}</p><Btn disabled={busy} onClick={() => void change(() => api.retirerEnvie(fid,deleting.id),'Envie retirée').then(ok => {if(ok)setDeleting(null)})}>Retirer</Btn><Btn kind="gris" onClick={() => setDeleting(null)}>Annuler</Btn></div>
    </Sheet>}
  </div>
}

function EnvieSheet({ initial, ownerId, occasion, busy, onClose, onRemove, onSave }: { initial: Envie | null; ownerId: string; occasion: string; busy: boolean; onClose: () => void; onRemove?: () => void; onSave: (wish: NouvelleEnvie) => void }) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [price, setPrice] = useState(initial?.price ?? '')
  const [link, setLink] = useState(initial?.link ?? '')
  const [photo, setPhoto] = useState(initial?.photo ?? null)
  const [favorite, setFavorite] = useState(initial?.favorite ?? false)
  const [loadingPhoto, setLoadingPhoto] = useState(false)
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const photoFile = async (file?: File) => {
    if (!file) return
    setLoadingPhoto(true); setError('')
    try { const data = await blobToDataUrl(await compressImage(file, 480, 0.65)); if (data.length > 220000) throw new Error('Photo trop volumineuse'); setPhoto(data) }
    catch { setError('Impossible d’ajouter cette photo. Essaie une autre image.') }
    finally { setLoadingPhoto(false) }
  }
  return <Sheet title={initial ? 'Modifier l’envie' : 'Nouvelle envie'} onClose={onClose}>
    <form className="space-y-4 px-4 pb-6" onSubmit={e => { e.preventDefault(); if (!title.trim()) return; if (link.trim() && !lienEnvie(link)) { setError('Ce lien n’est pas valide.'); return }; onSave({owner_id:ownerId,occasion,title:title.trim(),price:price.trim(),link:lienEnvie(link),photo,favorite}) }}>
      <div className="flex items-center gap-3">
        <button type="button" disabled={loadingPhoto} onClick={() => input.current?.click()} className="presse relative flex h-[76px] w-[76px] shrink-0 flex-col items-center justify-center overflow-hidden rounded-2xl bg-remplissage text-teinte">{photo ? <img src={photo} alt="Photo du cadeau" className="h-full w-full object-cover"/> : <><Camera size={23}/><span className="text-note">Photo</span></>}</button>
        <input ref={input} type="file" accept="image/*" className="hidden" onChange={e => void photoFile(e.target.files?.[0])}/>
        <span className="flex-1 text-sous text-brume">{loadingPhoto ? 'Préparation…' : 'Une photo (facultatif)'}</span>
        {photo && <button type="button" aria-label="Retirer la photo" onClick={() => setPhoto(null)}><X size={20}/></button>}
      </div>
      <label className="block text-sous font-semibold">Nom du cadeau<input autoFocus required value={title} onChange={e=>setTitle(e.target.value)} maxLength={100} placeholder="Ex. Un atelier de céramique" className="mt-1 w-full rounded-2xl bg-remplissage p-3 text-corps"/></label>
      <label className="block text-sous font-semibold">Prix indicatif <span className="font-normal text-brume">(facultatif)</span><input value={price} onChange={e=>setPrice(e.target.value)} maxLength={40} placeholder="Ex. 35 €" className="mt-1 w-full rounded-2xl bg-remplissage p-3 text-corps"/></label>
      <label className="block text-sous font-semibold">Lien <span className="font-normal text-brume">(facultatif)</span><input inputMode="url" value={link} onChange={e=>setLink(e.target.value)} maxLength={2000} placeholder="https://…" className="mt-1 w-full rounded-2xl bg-remplissage p-3 text-corps"/></label>
      <button type="button" aria-pressed={favorite} onClick={e => {if(!favorite)coeurs(e.currentTarget);setFavorite(!favorite)}} className="presse flex min-h-11 items-center gap-2 text-corps font-semibold text-[#B04B73]"><Heart fill={favorite?'currentColor':'none'} size={22}/> Coup de cœur</button>
      {error && <p role="alert" className="text-sous text-[#B04B73]">{error}</p>}
      <Btn type="submit" disabled={!title.trim() || busy || loadingPhoto}>{initial ? 'Enregistrer' : 'Ajouter à la liste'}</Btn>
      {onRemove && <button type="button" onClick={onRemove} className="flex min-h-10 w-full items-center justify-center gap-2 text-sous font-bold text-[#B04B73]"><Trash2 size={16}/> Retirer cette envie</button>}
    </form>
  </Sheet>
}
