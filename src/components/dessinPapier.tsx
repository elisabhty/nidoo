import { useEffect, useRef, useState } from 'react'
import { dessinDejaRogne, dessinRogne, type DessinRogne } from '../lib/dessinRogne'

/** undefined tant qu'on le prépare ; null si l'on garde la feuille entière. */
function useDessinRogne(src: string | null | undefined): DessinRogne | null | undefined {
  const [etat, setEtat] = useState<{ src: string; d: DessinRogne | null } | null>(() => {
    const d = src ? dessinDejaRogne(src) : undefined
    return src && d !== undefined ? { src, d } : null
  })
  useEffect(() => {
    if (!src || (etat?.src === src)) return
    let vivant = true
    void dessinRogne(src).then((d) => vivant && setEtat({ src, d }))
    return () => {
      vivant = false
    }
  }, [src]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!src) return null
  return etat?.src === src ? etat.d : undefined
}

/** Une note dessinée posée sur du papier : seulement ce qui est dessiné (lib/dessinRogne.ts), au centre, qui
 *  arrive en glissant un peu. Le cadre (taille, coins) vient de l'appelant ; tant qu'on prépare le dessin, le papier
 *  est déjà là, à sa taille : rien ne bouge autour. */
export function DessinSurPapier({ src, className = '', fond = 'bg-[#FFFBEF]', marge = 'p-2.5', alt = '' }: { src: string; className?: string; fond?: string; marge?: string; alt?: string }) {
  const d = useDessinRogne(src)
  // il arrive en glissant seulement s'il n'était pas déjà prêt (revu, rouvert : il est là tout de suite)
  const attendu = useRef(d === undefined).current
  const arrive = attendu ? 'dessin-arrive' : ''
  return (
    <span className={`relative block overflow-hidden ${fond} ${className}`} role={alt ? 'img' : undefined} aria-label={alt || undefined}>
      {d === undefined ? null : d ? (
        <img src={d.url} alt="" draggable={false} className={`${arrive} absolute inset-0 h-full w-full object-contain ${marge}`} />
      ) : (
        // illisible (ou vide) : la feuille entière, son blanc fondu dans le papier
        <img src={src} alt="" draggable={false} className={`${arrive} absolute inset-0 h-full w-full object-contain mix-blend-multiply`} />
      )}
    </span>
  )
}
