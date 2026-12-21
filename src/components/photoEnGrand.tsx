import { X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useGlisserPourFermer } from '../lib/glisserFermer'

/** Une photo en grand, et ses voisines (une publication de plusieurs photos, les photos d'un défi) : on glisse de
 *  l'une à l'autre ; un toucher referme. */
export function PhotoEnGrand({ urls, depart = 0, onClose }: { urls: string[]; depart?: number; onClose: () => void }) {
  const [ici, setIci] = useState(depart)
  const rail = useRef<HTMLDivElement>(null)
  // tirer vers le bas : elle se ferme (Elisa, 1er déc.)
  const g = useGlisserPourFermer(onClose)
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  // on ouvre sur la photo touchée, sans glisser jusqu'à elle
  useLayoutEffect(() => {
    const r = rail.current
    if (r) r.scrollLeft = depart * r.clientWidth
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return createPortal(
    <div data-sortie="fondu" className="anim-fondu fixed inset-0 z-90" role="dialog" aria-label={urls.length > 1 ? `Photo ${ici + 1} sur ${urls.length}` : 'La photo en grand'} {...g.gestes}>
      <div className="absolute inset-0 bg-[#0B0A10]" style={g.fond} aria-hidden="true" />
      {/* on glisse d'une photo à l'autre ; un toucher referme ; vers le bas aussi */}
      <div
        ref={rail}
        style={{ touchAction: 'pan-x', ...g.contenu }}
        className="no-bar relative flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
        onScroll={(e) => {
          const r = e.currentTarget
          setIci(Math.round(r.scrollLeft / Math.max(1, r.clientWidth)))
        }}
      >
        {urls.map((u, k) => (
          <button key={u + k} data-calme data-haptique="non" onClick={() => !g.vientDeGlisser() && onClose()} className="flex h-full w-full shrink-0 snap-center items-center justify-center px-3" style={{ paddingTop: 'calc(var(--sat) + 68px)', paddingBottom: 'calc(var(--sab) + 40px)' }} aria-label="Fermer la photo">
            <img src={u} alt="" loading={Math.abs(k - depart) <= 1 ? 'eager' : 'lazy'} className="max-h-full max-w-full rounded-[14px] object-contain" />
          </button>
        ))}
      </div>
      {urls.length > 1 && (
        <>
          <p className="pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-3 py-1.5 text-sous font-bold tabular-nums text-white ring-1 ring-white/20 backdrop-blur-md" style={{ top: 'calc(var(--sat) + 18px)' }} aria-hidden="true">
            {ici + 1} / {urls.length}
          </p>
          <div className="pointer-events-none absolute inset-x-0 flex justify-center gap-1.5" style={{ bottom: 'calc(var(--sab) + 16px)' }} aria-hidden="true">
            {urls.map((u, k) => (
              <span key={u + k} className={`h-1.5 rounded-full transition-all duration-200 ${k === ici ? 'w-5 bg-white' : 'w-1.5 bg-white/40'}`} />
            ))}
          </div>
        </>
      )}
      <button onClick={onClose} className="absolute right-4 flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-white shadow-[0_4px_14px_rgba(0,0,0,0.35)] ring-1 ring-white/30 backdrop-blur-md" style={{ top: 'calc(var(--sat) + 12px)' }} aria-label="Fermer">
        <X size={22} />
      </button>
    </div>,
    document.body,
  )
}
