import { useLayoutEffect, useRef, useState, type ComponentProps } from 'react'
import { tap } from '../lib/haptic'
import { encadrerFocus, Page } from './ui'

type Sortie = {
  message: string
  // Sans abandon (grille du jour), les essais validés restent dans la maison.
  garder?: () => boolean
  quitter?: () => boolean | Promise<boolean>
  occupe?: boolean
}

export function useSortieJeu(fermer: () => void, sortie?: Sortie, pastel = false) {
  const [ouverte, ouvrir] = useState(false)
  const [attente, attendre] = useState(false)
  const [erreur, dire] = useState('')
  const cadre = useRef<HTMLDivElement>(null)
  const verrou = useRef(false)
  const visible = ouverte && !!sortie
  const rester = () => { if (!verrou.current) ouvrir(false) }
  useLayoutEffect(() => {
    if (!visible) { ouvrir(false); return }
    const el = cadre.current
    if (!el) return
    const jeu = el.previousElementSibling
    const bloquer = jeu instanceof HTMLElement && jeu.getAttribute('role') === 'dialog' && !jeu.hasAttribute('inert')
    if (bloquer) jeu.setAttribute('inert', '')
    const restaurer = encadrerFocus(el, el, rester)
    return () => {
      if (bloquer) jeu.removeAttribute('inert')
      restaurer()
    }
  }, [visible])
  const demander = () => {
    if (!sortie) return fermer()
    dire('')
    ouvrir(true)
  }
  const partir = async (garder: boolean) => {
    if (!sortie || verrou.current || sortie.occupe) return
    verrou.current = true
    attendre(true)
    dire('')
    try {
      const ok = garder ? sortie.garder?.() : await sortie.quitter?.()
      if (ok) { ouvrir(false); fermer() }
      else dire(garder ? 'Impossible de sauvegarder sur ce téléphone.' : 'Impossible de quitter la partie. Réessaie.')
    } catch {
      dire('Impossible de quitter la partie. Réessaie.')
    } finally {
      verrou.current = false
      attendre(false)
    }
  }
  const bloque = attente || sortie?.occupe
  const question = visible && sortie && (
    <div ref={cadre} tabIndex={-1} role="alertdialog" aria-modal="true" aria-labelledby="titre-sortie-jeu" aria-describedby="effet-sortie-jeu"
      data-sans-place="" className={`absolute inset-0 z-[65] flex overflow-y-auto px-6 outline-hidden anim-fondu ${pastel ? 'bg-[#31224e]/30' : 'bg-black/40'}`}
      style={{ paddingTop: 'calc(var(--sat) + 16px)', paddingBottom: 'calc(var(--sab) + 16px)' }}
      onClick={e => { if (e.target === e.currentTarget) rester() }}>
      <div className={`dialogue-entre m-auto w-full max-w-[320px] px-5 pt-6 text-center ${pastel ? 'rounded-[26px] border border-[#E6DDF4] bg-[#F9F6FF] pb-5 shadow-[0_6px_24px_rgba(74,49,133,0.12)]' : 'jeu-dialogue pb-3'}`}>
        <h2 id="titre-sortie-jeu" className={`font-rond text-[22px] font-extrabold leading-tight ${pastel ? 'text-encre' : 'text-[#111]'}`}>Tu veux quitter la partie ?</h2>
        <p id="effet-sortie-jeu" className={`mt-2 text-sous font-semibold ${pastel ? 'text-brume' : 'text-[#55505f]'}`}>{sortie.message}</p>
        {erreur && <p role="alert" className="mt-2 text-note text-[#a62d31]">{erreur}</p>}
        <div className="mt-5 grid gap-3">
          <button type="button" className={pastel ? 'presse btn-fondu min-h-12 rounded-full bg-[#E9E0FA] px-4 py-2.5 text-corps font-bold text-teinte-fonce ring-1 ring-inset ring-[#DCD0F1] disabled:opacity-50' : 'jeu-dialogue-bouton bg-[#fde047]'} disabled={attente} onClick={rester}>Continuer à jouer</button>
          {sortie.garder && <button type="button" className={pastel ? 'presse btn-fondu min-h-12 rounded-full border border-[#E6DDF4] bg-white px-4 py-2.5 text-corps font-bold text-teinte-fonce disabled:opacity-50' : 'jeu-dialogue-bouton mb-1 bg-white disabled:opacity-50'} disabled={bloque} onClick={() => void partir(true)}>Reprendre plus tard</button>}
          {sortie.quitter && <button type="button" className="presse min-h-11 rounded-full text-sous font-bold text-[#ad3035] disabled:opacity-50" disabled={bloque} onClick={() => void partir(false)}>{attente ? 'Un instant…' : 'Quitter la partie'}</button>}
        </div>
      </div>
    </div>
  )
  return { demander, question, visible }
}

/** La croix, le geste de retour et Échap suivent le même chemin. */
export function PagePartie({ sortie, onClose, pastel = false, ...page }: ComponentProps<typeof Page> & { sortie?: Sortie; pastel?: boolean }) {
  const { demander, question } = useSortieJeu(onClose, sortie, pastel)
  return <>
    <Page {...page} croixJeu={pastel ? 'pastel' : true} onClose={demander} />
    {question}
  </>
}

export function AutresJeux({ ouvrir, disabled }: { ouvrir: () => void; disabled?: boolean }) {
  return <button type="button" disabled={disabled} onClick={() => { tap(); ouvrir() }}
    className="presse mt-1 min-h-11 w-full rounded-full text-sous font-bold text-[#493883] disabled:opacity-50">Voir les autres jeux</button>
}
