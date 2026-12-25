import { Check } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useAnnonce } from '../lib/annoncesAlbum'
import { useHome } from '../lib/store'
import { devant } from '../lib/personnes'
import { folderArt, gradientOf } from '../lib/folders'
import type { Folder } from '../lib/types'
import { Avatar } from './ui'

/** Couverture d'un dossier : sa photo, sinon un fond pastel et une illustration 3D choisie selon son nom. Elle change en
 *  fondu : l'ancienne reste dessous jusqu'à ce que la nouvelle soit prête et l'ait recouverte (Elisa, 25 déc. : un vide
 *  pendant qu'on change la couverture). */
export function FolderCover({ folder, url, size = 'md' }: { folder: Pick<Folder, 'id' | 'name'>; url: string | null; size?: TailleCouverture }) {
  const [couches, setCouches] = useState<{ n: number; url: string | null }[]>([{ n: 0, url }])
  const dessus = couches[couches.length - 1]
  useEffect(() => {
    if (dessus.url === url) return
    let fini = false
    const poser = () => { if (!fini) setCouches((l) => [...l.slice(-1), { n: l[l.length - 1].n + 1, url }]) }
    if (!url) poser()
    else {
      const img = new Image()
      img.src = url
      void img.decode().catch(() => undefined).then(poser)
    }
    return () => { fini = true }
  }, [url, dessus.url])
  // la nouvelle a tout recouvert : l'ancienne peut partir
  useEffect(() => {
    if (couches.length < 2) return
    const t = window.setTimeout(() => setCouches((l) => l.slice(-1)), 480)
    return () => window.clearTimeout(t)
  }, [couches])
  return <>{couches.map((c, k) => (
    <span key={c.n} className={`absolute inset-0 overflow-hidden ${k ? 'couverture-arrive' : ''}`} aria-hidden="true">
      {c.url ? <img src={c.url} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} /> : <SansPhoto folder={folder} size={size} />}
    </span>
  ))}</>
}

type TailleCouverture = 'sm' | 'md' | 'lg' | 'wide'
function SansPhoto({ folder, size }: { folder: Pick<Folder, 'id' | 'name'>; size: TailleCouverture }) {
  const place = {
    wide: 'right-[3%] top-[8%] w-[36%]',
    sm: 'right-[27%] top-[10%] w-[46%]',
    md: 'right-[9%] top-[8%] w-[50%]',
    lg: 'right-[7%] top-[calc(var(--sat)+58px)] w-[34%]',
  }[size]
  return (
    <span className="absolute inset-0 block overflow-hidden" style={{ background: gradientOf(folder.id) }}>
      <span className="absolute left-[-18%] top-[-28%] h-[85%] w-[85%] rounded-full bg-white/45 blur-2xl" />
      <img
        src={`./art/${folderArt(folder.name)}.webp`}
        alt=""
        draggable={false}
        className={`absolute aspect-square object-contain ${place}`}
        style={{ transform: 'rotate(-7deg)', filter: 'drop-shadow(0 12px 16px rgba(29,26,43,0.16))' }}
      />
    </span>
  )
}

/** Le nom de l'album : changé, le nouveau se précise à la place de l'ancien. `sur` : avec ou sans photo dessous (sans, il
 *  laisse la place au dessin et passe parfois sur deux lignes : il se précise aussi à ce moment-là, au lieu de sauter). */
export function NomAlbum({ nom, sur }: { nom: string; sur: boolean }) {
  const cle = `${sur ? 'photo' : 'dessin'}:${nom}`
  const depart = useRef<string | null>(cle)
  if (depart.current !== cle) depart.current = null
  return <span key={cle} className={depart.current ? undefined : 'nom-change'}>{nom}</span>
}

/** La ligne sous le nom de l'album : ce qu'il contient ; pendant un changement, ce qui se passe, puis que c'est fait. Les
 *  deux sont à la même place : rien ne bouge autour. */
export function LigneAlbum({ id, texte, className = '' }: { id: string; texte: string; className?: string }) {
  const annonce = useAnnonce(id)
  // en s'effaçant, elle garde ses mots
  const derniere = useRef(annonce)
  if (annonce) derniere.current = annonce
  const dite = annonce ?? derniere.current
  return (
    <span className={`grid ${className}`}>
      <span className="col-start-1 row-start-1 min-w-0 truncate transition-opacity duration-200" style={{ opacity: annonce ? 0 : 1 }} aria-hidden={!!annonce}>{texte}</span>
      <span role="status" className="col-start-1 row-start-1 flex min-w-0 items-center gap-1.5 font-semibold transition-opacity duration-200" style={{ opacity: annonce ? 1 : 0 }}>
        {dite && (
          <>
            {dite.fait ? <Check key="fait" size={14} strokeWidth={3.4} className="anim-pop shrink-0" aria-hidden="true" /> : <span key="cours" className="rond-envoi shrink-0" aria-hidden="true" />}
            <span className="min-w-0 truncate">{annonce ? annonce.texte : dite.texte}</span>
          </>
        )}
      </span>
    </span>
  )
}

/** Avatars qui se chevauchent, avec « +N » au-delà de max. Moi d'abord : dans un « +7 », on ne savait pas si on y était. */
export function MemberStack({ ids, size = 28, max = 4, ring = 'white', pop = false }: { ids: string[]; size?: number; max?: number; ring?: string; /** une tête qui arrive rebondit */ pop?: boolean }) {
  const { state } = useHome()
  const people = devant(ids.map((id) => state.members.find((m) => m.id === id)).filter((m): m is NonNullable<typeof m> => !!m), state.me.id)
  const shown = people.slice(0, max)
  const extra = people.length - shown.length
  return (
    <span className="flex items-center">
      {shown.map((m, i) => (
        <span key={m.id} className={`flex shrink-0 rounded-full ${pop ? 'anim-pop' : ''}`} style={{ marginLeft: i ? -size * 0.3 : 0, boxShadow: `0 0 0 2px ${ring}` }}>
          <Avatar m={m} size={size} />
        </span>
      ))}
      {extra > 0 && (
        <span
          className="flex items-center justify-center rounded-full bg-remplissage font-semibold text-encre"
          style={{ width: size, height: size, marginLeft: -size * 0.3, fontSize: size * 0.38, boxShadow: `0 0 0 2px ${ring}`, background: '#ECE8F4' }}
        >
          +{extra}
        </span>
      )}
    </span>
  )
}
