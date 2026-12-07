import { useState } from 'react'
import { ExternalLink, Link2, Play, X } from 'lucide-react'
import type { InfoLienMedia } from '../lib/lienMedia'

const style = {
  tiktok: 'bg-encre text-white', facebook: 'bg-[#E3EEFB] text-[#2F6FB5]',
  youtube: 'bg-[#FCE7E7] text-[#B91C1C]', instagram: 'bg-[#F6E3EE] text-[#8E3B67]', web: 'bg-teinte-doux text-teinte-fonce',
}

// Aucun contenu tiers ne se charge avant un geste explicite ; le lien externe reste toujours disponible.
export function CarteLienFil({ lien, onRetirer }: { lien: InfoLienMedia; onRetirer?: () => void }) {
  const [lecture, setLecture] = useState(false)
  const src = lien.youtubeId ? `https://www.youtube-nocookie.com/embed/${lien.youtubeId}` :
    lien.tiktokVideoId ? `https://www.tiktok.com/player/v1/${lien.tiktokVideoId}` : null
  return (
    <div className="mt-2 min-w-0 overflow-hidden rounded-[16px] bg-doux ring-1 ring-trait" onClick={(e) => e.stopPropagation()}>
      {lecture && src && !onRetirer && (
        <iframe src={src} title={lien.sousTitre} className={`block w-full border-0 ${lien.youtubeId ? 'aspect-video' : 'h-[440px]'}`} loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      )}
      <div className="flex items-center gap-2.5 p-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${style[lien.plateforme]}`} aria-hidden="true">
          {src ? <Play size={20} strokeWidth={2.4} /> : <Link2 size={20} strokeWidth={2.4} />}
        </span>
        <a href={lien.url} target="_blank" rel="noopener noreferrer" className="presse min-w-0 flex-1 text-left">
          <span className="block truncate text-sous font-bold text-encre">{lien.titrePlateforme}</span>
          <span className="block truncate text-note text-brume">{lien.sousTitre}</span>
          <span className="block truncate text-legende text-brume">{lien.brut}</span>
        </a>
        {onRetirer ? (
          <button type="button" onClick={onRetirer} aria-label="Masquer l’aperçu du lien" className="presse grid h-10 w-10 shrink-0 place-items-center rounded-full bg-carte text-brume"><X size={18} /></button>
        ) : (
          <a href={lien.url} target="_blank" rel="noopener noreferrer" aria-label={`Ouvrir dans ${lien.titrePlateforme}`} className="presse grid h-10 w-10 shrink-0 place-items-center rounded-full bg-carte text-teinte-fonce"><ExternalLink size={18} /></a>
        )}
      </div>
      {src && !onRetirer && (
        <button type="button" onClick={() => setLecture((v) => !v)} aria-expanded={lecture} className="presse mx-3 mb-3 flex min-h-10 w-[calc(100%-1.5rem)] items-center justify-center gap-1.5 rounded-full bg-carte px-3 text-sous font-bold text-teinte-fonce">
          {!lecture && <Play size={16} />} {lecture ? 'Réduire le lecteur' : 'Lire la vidéo'}
        </button>
      )}
    </div>
  )
}
