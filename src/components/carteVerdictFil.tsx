import { Link, MapPin, Navigation, Play } from 'lucide-react'
import { VERDICTS } from '../lib/envies'
import { ouvrirLieu } from '../lib/plans'
import { tap } from '../lib/haptic'
import type { VerdictLu } from '../lib/verdictFil'
import { estVideo, IconeUnivers } from './boiteEnvies'

/**
 * Le verdict d'un resto ou d'une sortie, dans le Fil (Elisa, 15 déc. : « un souvenir convivial et utile ») : la photo de
 * l'adresse avec le verdict dessus, son nom et son adresse, l'avis mis en avant, et de quoi y aller ou revoir la vidéo.
 * Sans photo (ou sans avis), la carte se resserre.
 */
export function CarteVerdictFil({ v, photo, lien, onPhoto }: { v: VerdictLu; photo?: string | null; lien?: string; onPhoto?: (url: string) => void }) {
  const meta = VERDICTS.find((x) => x.cle === v.verdict) ?? VERDICTS[1]
  const ouEst = [v.titre, v.adresse].filter(Boolean).join(', ')
  const video = !!lien && estVideo(lien)
  return (
    <section className="mx-3.5 mt-2 overflow-hidden rounded-[18px] bg-doux" aria-label={`${meta.label} : ${v.titre}`}>
      {photo ? (
        <div className="relative h-44 overflow-hidden">
          <button type="button" onClick={() => onPhoto?.(photo)} aria-label="Voir la photo en grand" className="block size-full">
            <img src={photo} alt="" loading="lazy" className="size-full object-cover" />
          </button>
          {/* un voile en bas, pour lire le nom sur la photo */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/70 via-black/15 to-transparent" />
          <span className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-note font-bold shadow-[0_2px_8px_rgba(0,0,0,0.18)] backdrop-blur-xs" style={{ background: meta.plein, color: meta.surPlein }}>
            <span aria-hidden="true">{meta.emoji}</span> {meta.label}
          </span>
          <div className="pointer-events-none absolute inset-x-3 bottom-2.5 text-white">
            <p className="truncate text-corps font-bold leading-snug">{v.titre}</p>
            {v.adresse && <p className="mt-0.5 flex items-center gap-1 text-note text-white/85"><MapPin size={13} className="shrink-0" aria-hidden="true" /><span className="truncate">{v.adresse}</span></p>}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 px-3.5 pt-3">
          <IconeUnivers genre={v.genre ?? 'resto'} taille={44} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-corps font-bold leading-snug">{v.titre}</p>
            {v.adresse && <p className="mt-0.5 flex items-center gap-1 text-note text-brume"><MapPin size={13} className="shrink-0" aria-hidden="true" /><span className="truncate">{v.adresse}</span></p>}
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-note font-bold" style={{ background: meta.fond, color: meta.encre, borderColor: meta.bord }}>
            <span aria-hidden="true">{meta.emoji}</span> {meta.label}
          </span>
        </div>
      )}
      {v.avis && <p className="mx-3.5 mt-3 rounded-2xl bg-carte px-3.5 py-2.5 text-sous text-encre/85 wrap-break-word">« {v.avis} »</p>}
      <div className="flex flex-wrap gap-2 px-3.5 pb-3.5 pt-3">
        <button type="button" onClick={() => { tap(); void ouvrirLieu(ouEst) }} className="presse flex min-h-10 items-center gap-1.5 rounded-full bg-teinte px-3.5 text-note font-bold text-white">
          <Navigation size={14} strokeWidth={2.6} aria-hidden="true" /> Y aller
        </button>
        {lien && (
          <a href={lien} target="_blank" rel="noopener noreferrer" className="presse flex min-h-10 items-center gap-1.5 rounded-full bg-carte px-3.5 text-note font-bold text-teinte-fonce shadow-carte">
            {video ? <><Play size={13} strokeWidth={2.6} fill="currentColor" aria-hidden="true" /> La vidéo</> : <><Link size={14} strokeWidth={2.4} aria-hidden="true" /> Le lien</>}
          </a>
        )}
      </div>
    </section>
  )
}
