// Les autres façons de donner un billet, un resto ou un cadeau que le lien (Elisa, 11 déc.) : une photo ou une capture
// d'écran, un PDF, ou un QR code visé à l'appareil photo. Trois tuiles sous le champ ; un QR code qui mène à une page est
// lu comme un lien, les autres (un billet) partent avec la photo.
import { useEffect, useRef, useState } from 'react'
import { FileText, Images, QrCode, ScanBarcode, X } from 'lucide-react'
import { ScanQr } from './scanQr'
import { tap } from '../lib/haptic'

export function SourcesDocument({ onFichier, onQr, onCode, disabled = false, consigneQr, introduction = 'Ou bien', compact = false }: {
  introduction?: string; onFichier: (f: File) => void; onQr: (texte: string) => void; disabled?: boolean; consigneQr: string; compact?: boolean
  /** un cadeau : le scanner lit aussi le code-barres de l'article en boutique (Elisa, 14 déc.), et la tuile dit « Scanner » */
  onCode?: (code: string) => void
}) {
  const photo = useRef<HTMLInputElement>(null)
  const pdf = useRef<HTMLInputElement>(null)
  const [scan, setScan] = useState(false)
  const lecteur = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (scan && compact) lecteur.current?.scrollIntoView({ block: 'start' })
  }, [scan, compact])
  const choisi = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (f) onFichier(f)
  }
  const tuiles = [
    { k: 'photo', Icone: Images, label: compact ? 'Photo' : 'Photo, capture', onClick: () => photo.current?.click() },
    { k: 'pdf', Icone: FileText, label: compact ? 'PDF' : 'PDF, document', onClick: () => pdf.current?.click() },
    { k: 'qr', Icone: compact && scan ? X : onCode ? ScanBarcode : QrCode, label: compact && scan ? 'Fermer' : onCode ? 'Scanner' : 'QR code', onClick: () => setScan(!scan) },
  ]
  return (
    <div ref={lecteur}>
      {introduction && <p className="mb-2 text-note font-semibold text-brume">{introduction}</p>}
      <div className={compact ? 'flex border-t border-trait' : 'grid grid-cols-3 gap-2'}>
        {tuiles.map(({ k, Icone, label, onClick }) => (
          <button key={k} type="button" disabled={disabled} onClick={() => (tap(), onClick())} aria-pressed={k === 'qr' ? scan : undefined}
            aria-label={compact && scan && k === 'qr' ? 'Fermer l’appareil photo' : undefined}
            className={compact
              ? 'presse flex min-h-11 flex-auto items-center justify-center gap-1.5 rounded-xl px-1 text-note font-semibold text-teinte-fonce aria-pressed:bg-teinte-doux disabled:opacity-50'
              : `presse flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-2xl px-1 text-note font-bold disabled:opacity-50 ${k === 'qr' && scan ? 'bg-teinte-doux text-teinte-fonce ring-2 ring-teinte' : 'bg-carte text-encre ring-1 ring-trait'}`}>
            <Icone size={compact ? 17 : 22} strokeWidth={2.1} className="shrink-0 text-teinte-fonce" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
      <input ref={photo} type="file" accept="image/*" className="hidden" onChange={choisi} />
      <input ref={pdf} type="file" accept="application/pdf,image/*" className="hidden" onChange={choisi} />
      {scan && !disabled && (
        <div className={`anim-fondu relative mt-3 ${compact ? 'pb-3' : ''}`}>
          {!compact && <button type="button" onClick={() => (tap(), setScan(false))} aria-label="Fermer l’appareil photo" className="presse absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white">
            <X size={18} strokeWidth={2.6} />
          </button>}
          <ScanQr consigne={consigneQr} codes={!!onCode} onLu={(t, genre) => (setScan(false), genre === 'code' && onCode ? onCode(t) : onQr(t))} />
        </div>
      )}
    </div>
  )
}
