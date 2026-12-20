// Une envie de la Wishlist dans le Fil (Elisa, 17 déc. : « quand on met un truc dans la wishlist, pouvoir le partager
// dans le Fil ») : en l'ajoutant, ou plus tard depuis sa carte. On voit la carte telle qu'elle sera dans le Fil, on
// ajoute un mot si on veut, et on publie.
import { useEffect, useId, useRef, useState } from 'react'
import { ChevronRight, Gift, Link, MapPin, Navigation, Play, Send } from 'lucide-react'
import { AuDessus, Sheet } from './ui'
import { MessageFil, ValiderEnvie } from './champsEnvie'
import { estVideo, IconeUnivers } from './boiteEnvies'
import { useHome } from '../lib/store'
import { ouvrirLieu } from '../lib/plans'
import { ficheDe } from '../lib/liensNotes'
import { AdresseTouche } from './adresse'
import { success, tap } from '../lib/haptic'
import { petille } from '../lib/fete'
import { lireEnvieFil, SORTES, texteEnvie, type EnvieFil, type GenreEnvie } from '../lib/envieFil'
import { blobDeDataUrl } from '../lib/verdictFil'
import { ago, errorText } from '../lib/util'
import { imageEnvie, partagerAilleurs } from '../lib/partageAilleurs'

export type EnvieAPartager = { genre: GenreEnvie; titre: string; adresse?: string; detail?: string; lien?: string; photo?: string | null }

/** Publie une envie dans le Fil. `photos` : celles qu'on vient de choisir (sinon, la photo de la carte). */
export function publierEnvie(api: ReturnType<typeof useHome>['api'], fid: string, moi: string, x: EnvieAPartager & { /** le message de la publication (jamais la note de la carte) */ mot: string }, photos: Blob[] = []): Promise<unknown> {
  const photo = photos[0] ?? blobDeDataUrl(x.photo)
  return api.postMoment(fid, moi, { body: texteEnvie(x), ...(photo ? { blob: photo, photos: photos.slice(1) } : {}) })
}

/** La carte d'une envie dans le Fil : la photo, ce que c'est, son nom, où c'est (ou pour qui), le mot, et de quoi y aller. */
export function CarteEnvieFil({ e, photo, lien, onPhoto, apercu = false }: { e: EnvieFil; photo?: string | null; lien?: string; onPhoto?: (url: string) => void; /** dans la feuille « Partager » : rien ne s'y touche */ apercu?: boolean }) {
  const cadeau = e.genre === 'cadeau'
  const sorte = SORTES[e.genre].nom
  const sous = cadeau ? e.detail : e.adresse
  const grande = !!photo && !cadeau
  const video = !!lien && estVideo(lien)
  const ouEst = [e.titre, e.adresse].filter(Boolean).join(', ')
  const touche = !apercu && !cadeau && e.adresse
  const image = (classe: string) => onPhoto && photo
    ? <button type="button" onClick={() => onPhoto(photo)} aria-label="Voir la photo en grand" className="block size-full"><img src={photo} alt="" loading="lazy" className={`size-full ${classe}`} /></button>
    : <img src={photo!} alt="" className={`size-full ${classe}`} />
  return (
    <section className={`overflow-hidden rounded-[18px] ${apercu ? 'bg-carte shadow-carte' : 'mx-3.5 mt-2 bg-doux'}`} aria-label={`${sorte} : ${e.titre}`}>
      {grande ? (
        <div className={`relative overflow-hidden ${apercu ? 'h-36' : 'h-44'}`}>
          {image('object-cover')}
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/75 via-black/20 to-transparent" />
          <div className="pointer-events-none absolute inset-x-3.5 bottom-3 text-white">
            <p className="text-note font-bold text-white/90">{sorte}</p>
            <p className="line-clamp-2 text-corps font-bold leading-snug">{e.titre}</p>
            {touche ? <AdresseTouche adresse={touche} lieu={ouEst} lien={lien} surPhoto className="text-note leading-snug" /> : sous && <p className="mt-0.5 flex items-start gap-1 text-note leading-snug text-white/85"><MapPin size={13} className="mt-[2px] shrink-0" aria-hidden="true" /><span className="line-clamp-2">{sous}</span></p>}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 px-3.5 pt-3.5">
          {/* un cadeau se voit en entier, sur fond blanc, comme dans la liste */}
          {photo ? <span className="block size-[84px] shrink-0 overflow-hidden rounded-2xl bg-white p-1.5">{image('object-contain')}</span> : <IconeUnivers genre={e.genre} taille={48} />}
          <div className="min-w-0 flex-1">
            <p className="text-note font-bold text-teinte-fonce">{sorte}</p>
            <p className="line-clamp-2 text-corps font-bold leading-snug wrap-break-word">{e.titre}</p>
            {touche ? <AdresseTouche adresse={touche} lieu={ouEst} lien={lien} className="text-note" /> : sous && <p className="mt-0.5 flex items-start gap-1 text-note text-brume">{!cadeau && <MapPin size={13} className="mt-[3px] shrink-0" aria-hidden="true" />}<span className="line-clamp-2">{sous}</span></p>}
          </div>
        </div>
      )}
      {e.mot && <p className={`mx-3.5 mt-3 rounded-2xl px-3.5 py-2.5 text-sous text-encre/85 wrap-break-word ${apercu ? 'bg-doux' : 'bg-carte'}`}>{'«\u00A0'}{e.mot.replace(/ ([?!:;»])/g, '\u00A0$1')}{'\u00A0»'}</p>}
      {!apercu && (!cadeau || lien) && (
        <div className="flex flex-wrap gap-2 px-3.5 pt-3">
          {!cadeau && (
            <button type="button" onClick={() => { tap(); void ouvrirLieu(ouEst, undefined, ficheDe(lien)) }} className="presse flex min-h-10 items-center gap-1.5 rounded-full bg-teinte px-3.5 text-note font-bold text-white">
              <Navigation size={14} strokeWidth={2.6} aria-hidden="true" /> Y aller
            </button>
          )}
          {lien && (
            <a href={lien} target="_blank" rel="noopener noreferrer" className="presse flex min-h-10 items-center gap-1.5 rounded-full bg-carte px-3.5 text-note font-bold text-teinte-fonce shadow-carte">
              {video ? <><Play size={13} strokeWidth={2.6} fill="currentColor" aria-hidden="true" /> La vidéo</> : cadeau ? <><Gift size={14} strokeWidth={2.4} aria-hidden="true" /> Voir le cadeau</> : <><Link size={14} strokeWidth={2.4} aria-hidden="true" /> Le lien</>}
            </a>
          )}
        </div>
      )}
      {/* l'air du bas, seulement s'il y a quelque chose sous la photo (Elisa, 21 déc. : « une bande blanche au niveau de
          la photo ») */}
      {!(grande && !e.mot && (apercu || (cadeau && !lien))) && <div className="h-3.5" aria-hidden="true" />}
    </section>
  )
}

/** « Partager » sur une carte de la Wishlist : la carte telle qu'elle sera dans le Fil, un mot à ajouter, et on publie. */
export function PartagerEnvieSheet({ envie, onClose }: { envie: EnvieAPartager; onClose: () => void }) {
  const { state, api, toast, reload } = useHome()
  // vide au départ : la note de la carte est une chose, le message du Fil une autre (Elisa, 17 déc.)
  const [mot, setMot] = useState('')
  const [busy, setBusy] = useState(false)
  const carte = useRef<HTMLDivElement>(null)
  const formId = useId()
  // déjà partagée ? On le dit, sans empêcher de recommencer
  const deja = state.moments.find((m) => {
    const x = lireEnvieFil(m.body)
    return x?.genre === envie.genre && x.titre === envie.titre.trim()
  })
  const publier = async () => {
    if (busy) return
    setBusy(true)
    try {
      await publierEnvie(api, state.family.id, state.me.id, { ...envie, mot })
      success()
      petille(carte.current)
      toast('Partagé dans le fil')
      void reload().catch(() => undefined)
      window.setTimeout(onClose, 380)
    } catch (e) {
      toast(errorText(e), 'err')
      setBusy(false)
    }
  }
  const e: EnvieFil = { genre: envie.genre, titre: envie.titre, adresse: envie.adresse ?? '', detail: envie.detail ?? '', mot: mot.trim() }
  // hors de Nidoo (Elisa, 21 déc. : « pouvoir partager sur WhatsApp, Messenger, Insta ») : l'image de la carte se
  // prépare dès l'ouverture, pour que le partage parte au toucher
  const [image, setImage] = useState<File | null>(null)
  useEffect(() => {
    let vivant = true
    void imageEnvie({ ...envie }).then((f) => { if (vivant) setImage(f) })
    return () => { vivant = false }
  }, [envie.genre, envie.titre, envie.adresse, envie.detail, envie.photo]) // eslint-disable-line react-hooks/exhaustive-deps
  const ailleurs = async () => {
    tap()
    const r = await partagerAilleurs({ ...envie, mot: mot.trim() }, image)
    if (r === 'copie') toast('Texte copié : colle-le où tu veux')
  }
  return (
    <AuDessus>
      <Sheet title="Partager" onClose={onClose} footer={<ValiderEnvie form={formId} disabled={busy}>{busy ? 'Publication…' : 'Publier dans le fil'}</ValiderEnvie>}>
        <form id={formId} className="-mb-5 space-y-3.5 pt-1" onSubmit={(ev) => { ev.preventDefault(); void publier() }}>
          <div ref={carte}><CarteEnvieFil e={e} photo={envie.photo} apercu /></div>
          <MessageFil className="rounded-2xl bg-carte px-3.5 shadow-carte focus-within:ring-2 focus-within:ring-teinte/40" message={mot} onMessage={setMot} disabled={busy} />
          <p className="px-1 text-note text-brume">{deja ? `Déjà dans le fil · ${ago(deja.created_at)}.` : 'Toute la maison verra cette publication.'}</p>
          {/* hors de la maison : la feuille de partage de l'iPhone, avec l'image de la carte et le mot */}
          <button type="button" onClick={() => void ailleurs()} disabled={busy} className="presse-ligne flex min-h-[60px] w-full items-center gap-3 rounded-2xl bg-carte px-3.5 text-left shadow-carte">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce"><Send size={18} strokeWidth={2.3} aria-hidden="true" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-corps font-semibold">Envoyer à quelqu’un</span>
              <span className="block truncate text-note text-brume">WhatsApp, Messenger, Insta, SMS…</span>
            </span>
            <ChevronRight size={17} className="shrink-0 text-pale" aria-hidden="true" />
          </button>
        </form>
      </Sheet>
    </AuDessus>
  )
}
