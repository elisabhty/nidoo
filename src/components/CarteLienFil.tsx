import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { ExternalLink, Globe, Play, X } from 'lucide-react'
import { titreAdresse, type InfoLienMedia, type PlateformeMedia } from '../lib/lienMedia'
import { apercuGarde, chargerApercu, siteIntrouvable, type ApercuLien } from '../lib/apercuLien'
import { useHome } from '../lib/store'
import { tap } from '../lib/haptic'
import { Volet } from './ui'

const themes: Record<PlateformeMedia, { icone: string }> = {
  tiktok: { icone: 'bg-[#161616] text-white shadow-[2px_0_0_#25F4EE,-2px_0_0_#FE2C55]' },
  facebook: { icone: 'bg-[#1762C5] text-white' },
  youtube: { icone: 'bg-[#C90015] text-white' },
  instagram: { icone: 'bg-linear-to-tr from-[#BA4A12] via-[#C22770] to-[#7838A8] text-white' },
  x: { icone: 'bg-[#171717] text-white' },
  spotify: { icone: 'bg-[#167648] text-white' },
  web: { icone: 'bg-teinte-doux text-teinte-fonce' },
}

function PictoPlateforme({ plateforme }: { plateforme: PlateformeMedia }) {
  switch (plateforme) {
    case 'tiktok': return <span className="text-[29px] font-black leading-none [text-shadow:1px_1px_#FE2C55,-1px_-1px_#25F4EE]">♪</span>
    case 'youtube': return <Play size={21} fill="currentColor" strokeWidth={1.8} />
    case 'instagram': return (
      <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    )
    case 'x': return <span className="text-[24px] font-bold leading-none">𝕏</span>
    case 'facebook': return <span className="font-sans text-[28px] font-extrabold leading-none">f</span>
    case 'spotify': return (
      <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2.2">
        <path d="M3 8c6-2 12-1.5 18 2M5 12c4.8-1.4 9.6-.9 14 1.6M7 16c3.8-.9 7-.5 10 1.2" />
      </svg>
    )
    default: return <Globe size={22} strokeWidth={2.2} />
  }
}

/** Le titre, l'auteur et la vignette du lien (Elisa, 9 déc.), demandés quand la carte approche de l'écran, une fois
 *  par appareil. undefined : en chemin ; null : rien à montrer. Sert aussi à la wishlist. */
export function useApercu(url: string, actif: boolean, carte: RefObject<HTMLElement | null>): ApercuLien | null | undefined {
  const { api } = useHome()
  const [apercu, setApercu] = useState<ApercuLien | null | undefined>(() => (actif ? apercuGarde(url) : null))
  useEffect(() => {
    if (!actif) return
    const garde = apercuGarde(url)
    setApercu(garde)
    if (garde !== undefined) return
    let vivant = true
    let minuterie: ReturnType<typeof setTimeout> | undefined
    // un court délai : un lien en train d'être tapé, ou une carte vite dépassée, ne coûte rien
    const lancer = () => {
      minuterie = setTimeout(() => void chargerApercu(url, (u) => api.apercuLien(u)).then((a) => vivant && setApercu(a)), 450)
    }
    const el = carte.current
    const obs = el && typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver((vus) => vus.some((v) => v.isIntersecting) && (obs?.disconnect(), lancer()), { rootMargin: '600px 0px' })
      : null
    if (obs && el) obs.observe(el)
    else lancer()
    return () => {
      vivant = false
      obs?.disconnect()
      clearTimeout(minuterie)
    }
  }, [url, actif, api, carte])
  return apercu
}

// Aucun contenu tiers ne se charge avant un geste explicite : l'aperçu (titre, vignette) vient de notre serveur, qui
// va le chercher lui-même ; le lien externe reste toujours disponible.
/** action : un bouton rond à droite (garder le lien dans nos envies) ; il prend la place de la flèche « ouvrir », la
 *  carte entière ouvrant déjà le lien (Elisa, 11 déc. : « deux badges pour un post, ça fait trop »). */
export function CarteLienFil({ lien, onRetirer, titre, image, action }: { lien: InfoLienMedia; onRetirer?: () => void; titre?: string; image?: string | null; action?: ReactNode }) {
  const carte = useRef<HTMLDivElement>(null)
  // un titre et une photo choisis par l'auteur du message passent avant ceux du lien
  const distant = useApercu(lien.url, !(titre && image), carte)
  const imageVue = image || distant?.image || null
  // une page qui ne dit rien (un site qui bloque, une adresse qui n'existe pas) : ce que dit son adresse, plus « Lien partagé »
  const titreVu = titre || distant?.titre || (lien.plateforme === 'web' ? titreAdresse(lien.url) : lien.sousTitre)
  const site = new URL(lien.url).hostname.replace(/^www\./, '')
  // aucun site à cette adresse : on ne propose pas de l'ouvrir
  const introuvable = lien.plateforme === 'web' && distant === null && siteIntrouvable(lien.url)
  const auteur = lien.auteur || distant?.auteur
  const video = lien.plateforme === 'tiktok' || lien.plateforme === 'youtube' || lien.typeContenu === 'Reel' || lien.typeContenu === 'Vidéo'
  const [imageEtat, setImageEtat] = useState<'charge'|'pret'|'echec'>('charge')
  useLayoutEffect(() => setImageEtat('charge'), [imageVue])
  const [lecture, setLecture] = useState(false)
  const src = lien.youtubeId ? `https://www.youtube-nocookie.com/embed/${lien.youtubeId}` :
    lien.tiktokVideoId ? `https://www.tiktok.com/player/v1/${lien.tiktokVideoId}` : null
  const theme = themes[lien.plateforme]
  return (
    <div ref={carte} className="mt-2 min-w-0 overflow-hidden rounded-2xl bg-carte ring-1 ring-trait" onClick={(e) => e.stopPropagation()}>
      {lecture && src && !onRetirer && (
        <iframe src={src} title={lien.sousTitre} className={`block w-full border-0 ${lien.youtubeId ? 'aspect-video' : 'h-[440px]'}`} loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      )}
      <div className={`flex min-w-0 items-center gap-2 p-3 ${onRetirer ? 'pr-2' : ''}`}>
        <a href={lien.url} target="_blank" rel="noopener noreferrer" onClick={() => tap()} aria-label={introuvable ? `${titreVu} : site introuvable` : `Ouvrir sur ${lien.titrePlateforme} : ${titreVu}`} className="group flex min-w-0 flex-1 items-center gap-2.5 rounded-xl text-left focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-teinte">
          <span className={`relative grid h-[68px] w-[68px] shrink-0 place-items-center overflow-hidden rounded-[13px] motion-safe:transition-transform motion-safe:duration-150 motion-safe:group-active:scale-110 ${theme.icone}`} aria-hidden="true">
            <PictoPlateforme plateforme={lien.plateforme} />
            {imageVue && imageEtat !== 'echec' && <>
              {imageEtat === 'charge' && <span className="absolute inset-0 animate-pulse bg-teinte-doux motion-reduce:animate-none" />}
              <img src={imageVue} alt="" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 motion-reduce:transition-none ${imageEtat === 'pret' ? 'opacity-100' : 'opacity-0'}`} onLoad={() => setImageEtat('pret')} onError={() => setImageEtat('echec')} loading="lazy"/>
              {/* une vidéo : un petit triangle sur la vignette */}
              {video && imageEtat === 'pret' && <span className="anim-pop absolute bottom-1 right-1 grid h-[22px] w-[22px] place-items-center rounded-full bg-[rgba(0,0,0,0.5)] text-white"><Play size={11} fill="currentColor" strokeWidth={0} className="ml-px" /></span>}
            </>}
          </span>
          <span className="min-w-0 flex-1">
            {/* la plateforme en simple texte (la vignette et son picto la montrent déjà) : plus de pastille noire */}
            <span className="block truncate text-legende font-bold text-brume">{[lien.plateforme === 'web' ? 'Lien web' : lien.titrePlateforme, lien.typeContenu].filter(Boolean).join(' · ')}</span>
            <span key={titreVu} title={titreVu} className={`mt-0.5 line-clamp-2 min-w-0 text-sous font-semibold leading-snug text-encre wrap-anywhere ${!titre && distant?.titre ? 'anim-fondu' : ''}`}>{titreVu}</span>
            {/* le site, en couleur, avec sa petite flèche : on voit qu'on peut l'ouvrir (Elisa, 23 déc. : « on ne peut pas
                lire les liens web »). Pas pendant qu'on écrit la publication. */}
            <span className={`min-w-0 items-center gap-1 text-legende font-medium text-brume ${onRetirer && !auteur && titreVu === site ? 'hidden' : 'flex'}`}>
              {auteur && <span className="min-w-0 truncate">{auteur} ·</span>}
              <span className={`flex min-w-0 items-center gap-1 ${onRetirer || introuvable ? '' : 'font-bold text-teinte-fonce'}`}>
                <span className="truncate">{!onRetirer && introuvable ? 'Site introuvable' : !onRetirer && titreVu === site ? 'Ouvrir le site' : site}</span>
                {!onRetirer && !introuvable && action && <ExternalLink size={13} strokeWidth={2.6} className="shrink-0" aria-hidden="true" />}
              </span>
            </span>
          </span>
          {!onRetirer && !action && <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce" aria-hidden="true">
            <ExternalLink size={18} strokeWidth={2.3} className="motion-safe:transition-transform motion-safe:duration-150 motion-safe:group-active:-translate-y-0.5 motion-safe:group-active:translate-x-0.5" />
          </span>}
        </a>
        {!onRetirer && action}
        {onRetirer && (
          <button type="button" onClick={() => (tap(), onRetirer())} aria-label="Masquer l’aperçu du lien" className="presse grid h-11 w-11 shrink-0 place-items-center rounded-full text-brume">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-carte" aria-hidden="true"><X size={17} strokeWidth={2.4} /></span>
          </button>
        )}
      </div>
      {/* pendant qu'on écrit : la page ne se lit pas (une faute dans l'adresse, un site qui bloque), on le dit avant de publier */}
      {onRetirer && !titre && distant === null && lien.plateforme === 'web' && (
        <p role="status" className="anim-entre -mt-1 px-3 pb-3 text-note text-brume">{introuvable ? 'Ce site n’existe pas. Vérifie l’adresse.' : 'Nidoo n’arrive pas à lire cette page. Vérifie l’adresse, ou donne-lui un titre.'}</p>
      )}
      {src && !onRetirer && (
        <button type="button" onClick={() => (tap(), setLecture((v) => !v))} aria-expanded={lecture} className="presse mx-3 mb-3 flex min-h-10 w-[calc(100%-1.5rem)] items-center justify-center gap-1.5 rounded-full bg-carte px-3 text-sous font-bold text-teinte-fonce">
          {!lecture && <Play size={16} />} {lecture ? 'Réduire le lecteur' : 'Lire la vidéo'}
        </button>
      )}
    </div>
  )
}

/** Le dernier aperçu reste en place pendant le repli du volet, sans pouvoir être touché. */
export function ApercuLienCompose({ lien, onRetirer, className = '', titre, image }: { lien: InfoLienMedia | null; onRetirer: () => void; className?: string; titre?: string; image?: string | null }) {
  const precedent = useRef<InfoLienMedia | null>(null)
  useLayoutEffect(() => { if (lien) precedent.current = lien }, [lien])
  const contenu = lien ?? precedent.current
  return (
    <Volet ouvert={!!lien} className={className}>
      {contenu && <div className="px-px pb-3 pt-px"><CarteLienFil key={contenu.url} lien={contenu} onRetirer={onRetirer} titre={titre} image={image} /></div>}
    </Volet>
  )
}
