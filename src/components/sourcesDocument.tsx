// Les autres façons de donner un billet, un resto ou un cadeau que le lien (Elisa, 11 déc.) : une photo ou une capture
// d'écran, un PDF, ou un QR code visé à l'appareil photo. Trois tuiles sous le champ ; un QR code qui mène à une page est
// lu comme un lien, les autres (un billet) partent avec la photo.
import { useRef, useState } from 'react'
import { FileText, Images, QrCode, X } from 'lucide-react'
import { ScanQr } from './scanQr'
import { tap } from '../lib/haptic'

export function SourcesDocument({ onFichier, onQr, disabled = false, consigneQr, introduction = 'Ou bien' }: { introduction?: string; onFichier: (f: File) => void; onQr: (texte: string) => void; disabled?: boolean; consigneQr: string }) {
  const photo = useRef<HTMLInputElement>(null)
  const pdf = useRef<HTMLInputElement>(null)
  const [scan, setScan] = useState(false)
  const choisi = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (f) onFichier(f)
  }
  const tuiles = [
    { k: 'photo', Icone: Images, label: 'Photo, capture', onClick: () => photo.current?.click() },
    { k: 'pdf', Icone: FileText, label: 'PDF, document', onClick: () => pdf.current?.click() },
    { k: 'qr', Icone: QrCode, label: 'QR code', onClick: () => setScan(true) },
  ]
  return (
    <div>
      {introduction && <p className="mb-2 text-note font-semibold text-brume">{introduction}</p>}
      <div className="grid grid-cols-3 gap-2">
        {tuiles.map(({ k, Icone, label, onClick }) => (
          <button key={k} type="button" disabled={disabled} onClick={() => (tap(), onClick())} aria-pressed={k === 'qr' ? scan : undefined} className={`presse flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-2xl px-1 text-note font-bold disabled:opacity-50 ${k === 'qr' && scan ? 'bg-teinte-doux text-teinte-fonce ring-2 ring-teinte' : 'bg-carte text-encre ring-1 ring-trait'}`}>
            <Icone size={22} strokeWidth={2.1} className="text-teinte-fonce" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
      <input ref={photo} type="file" accept="image/*" className="hidden" onChange={choisi} />
      <input ref={pdf} type="file" accept="application/pdf,image/*" className="hidden" onChange={choisi} />
      {scan && !disabled && (
        <div className="anim-fondu relative mt-3">
          <button type="button" onClick={() => (tap(), setScan(false))} aria-label="Fermer l’appareil photo" className="presse absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white">
            <X size={18} strokeWidth={2.6} />
          </button>
          <ScanQr consigne={consigneQr} onLu={(t) => (setScan(false), onQr(t))} />
        </div>
      )}
    </div>
  )
}
