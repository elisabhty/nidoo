// Le lien de la réunion, dans la fiche d'un événement (Elisa, 18 déc. : « pouvoir mettre le lien d'une réunion dans
// agenda »). On le colle : le lien seul, ou l'invitation entière (Zoom, Teams en mettent plusieurs) ; on garde le lien. Ça se fait tout
// seul, sans le dire (Elisa, 26 déc. : « comment ça toute l'invitation ? ») : l'exemple est dans le champ, et une fois le lien collé, son nom.
import { Check, ClipboardPaste, X } from 'lucide-react'
import { useRef } from 'react'
import { select, tap } from '../lib/haptic'
import { useHome } from '../lib/store'
import { lireVisio, nomVisio } from '../lib/visio'

export function ChampVisio({ valeur, onChange, onValider }: { valeur: string; onChange: (t: string) => void; onValider: () => void }) {
  const { toast } = useHome()
  const champ = useRef<HTMLInputElement>(null)
  const lien = lireVisio(valeur)
  const coller = async () => {
    tap()
    try {
      const l = lireVisio(await navigator.clipboard.readText())
      if (l) (select(), onChange(l))
      else toast('Pas de lien de réunion à coller', 'info')
    } catch {
      // le presse-papiers refusé : on colle dans le champ
      champ.current?.focus()
    }
  }
  return (
    <div>
      <div className="flex items-center gap-2">
        <input
          ref={champ}
          value={valeur}
          onChange={(e) => onChange(e.target.value)}
          // une invitation entière collée : son lien seul
          onPaste={(e) => {
            const t = e.clipboardData.getData('text')
            const l = lireVisio(t)
            if (l && l !== t.trim()) {
              e.preventDefault()
              onChange(l)
            }
          }}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            e.preventDefault()
            if (lien) onChange(lien)
            if (lien || !valeur.trim()) onValider()
          }}
          type="url"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          maxLength={500}
          aria-label="Lien de la réunion"
          placeholder="Lien Zoom, Meet, Teams…"
          className="h-11 min-w-0 flex-1 rounded-[14px] bg-doux px-3.5 text-corps outline-hidden placeholder:text-pale focus:shadow-[0_0_0_2px_rgba(112,80,213,0.35)]"
        />
        {valeur ? (
          <button type="button" onClick={() => (tap(), onChange(''), champ.current?.focus())} aria-label="Retirer le lien" className="presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-doux text-brume">
            <X size={17} strokeWidth={2.6} />
          </button>
        ) : (
          <button type="button" onClick={() => void coller()} className="presse flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-teinte-doux px-4 text-sous font-bold text-teinte-fonce">
            <ClipboardPaste size={16} strokeWidth={2.4} aria-hidden="true" /> Coller
          </button>
        )}
      </div>
      {valeur.trim() && !lien ? (
        <p className="anim-entre mt-2 px-0.5 text-note text-peche-fonce" role="status">Ce n’est pas un lien : il commence par https://</p>
      ) : lien && (
        <p className="anim-entre mt-2 flex items-center gap-1.5 px-0.5 text-note text-brume" role="status"><Check size={14} strokeWidth={2.8} className="shrink-0 text-vert-fonce" aria-hidden="true" /> <span className="min-w-0 truncate">{nomVisio(lien)}</span></p>
      )}
    </div>
  )
}
