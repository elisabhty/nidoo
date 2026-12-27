// « Un petit mot » (Elisa, 25 déc. : « laisser un petit mot ») : on l'écrit, et on le voit tout de suite sur la lettre, dans le
// widget de celui qui la recevra. Pas plus long que ce qu'elle contient (lib/petitMot.ts).
import { useLayoutEffect, useRef, useState } from 'react'
import { longueurDuMot, MOT_MAX, motPropre, MOTS_PRETS } from '../lib/petitMot'
import { prochaineScene } from '../lib/scenesRegles'
import type { Member, Thought } from '../lib/types'
import { select } from '../lib/haptic'
import { WidgetDuGeste } from './scenesGestes'

export function PetitMot({ de, a, gestes, valeur, onChange, onEnvoyer }: { de: Member; a: Member; /** les derniers : la scène est la suivante */ gestes: readonly Thought[]; valeur: string; onChange: (t: string) => void; onEnvoyer: () => void }) {
  const cadre = useRef<HTMLDivElement>(null)
  const champ = useRef<HTMLTextAreaElement>(null)
  const [large, setLarge] = useState(0)
  useLayoutEffect(() => {
    const ecran = cadre.current?.closest('.app-frame')
    // petit iPhone, clavier ouvert : le widget se fait petit, pour qu'on voie ce qu'on écrit
    const mesurer = () => {
      const h = ecran?.clientHeight ?? window.innerHeight
      setLarge(Math.min(364, cadre.current?.clientWidth ?? 0, h < 480 ? Math.max(170, 364 - (480 - h) * 2.2) : 364))
    }
    mesurer()
    const ro = new ResizeObserver(mesurer)
    if (ecran) ro.observe(ecran)
    if (cadre.current) ro.observe(cadre.current)
    champ.current?.focus({ preventScroll: true })
    return () => ro.disconnect()
  }, [])
  const n = longueurDuMot(valeur), plein = n >= MOT_MAX
  return (
    <div ref={cadre}>
      {large > 0 && <WidgetDuGeste large={large} s={{ k: 'mot', de, a, mot: valeur || 'Ton petit mot', n: prochaineScene(gestes, de.id, a.id, 'mot', valeur) }} />}
      <div className="relative mt-4">
        <textarea
          ref={champ}
          rows={2}
          value={valeur}
          onChange={(e) => onChange(motPropre(e.target.value))}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
            e.preventDefault()
            if (valeur.trim()) onEnvoyer()
          }}
          enterKeyHint="send"
          aria-label="Ton petit mot"
          aria-describedby="petit-mot-compte"
          placeholder="Écris ton petit mot"
          className="champ block w-full resize-none bg-carte! pb-7!"
        />
        <span id="petit-mot-compte" className={`pointer-events-none absolute bottom-2 right-3.5 text-legende tabular-nums ${plein ? 'font-bold text-teinte-fonce' : 'text-brume'}`}>{n}/{MOT_MAX}<span className="sr-only"> caractères</span></span>
      </div>
      {/* tous là d'un coup d'œil, plus rien à aller chercher à droite (Elisa, 28 déc.) */}
      <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Des mots tout prêts">
        {MOTS_PRETS.map((m) => (
          <button key={m} type="button" onClick={() => (select(), onChange(m))} aria-pressed={valeur === m} className={`presse min-h-11 min-w-0 text-balance rounded-[16px] px-1 py-1.5 text-note font-semibold leading-tight shadow-carte transition-colors duration-200 ${valeur === m ? 'bg-teinte text-white' : 'bg-carte text-encre'}`}>{m}</button>
        ))}
      </div>
    </div>
  )
}
