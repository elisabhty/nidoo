import { useState } from 'react'
import { select, success } from '../lib/haptic'
import type { NomDemo } from '../lib/demos'
import { Demo } from './demo'
import { Btn } from './ui'

// Le tour de bienvenue : une fonctionnalité par écran, montrée sur les vrais écrans (Elisa, 25 déc.).
const STEPS: { demo: NomDemo; title: string }[] = [
  { demo: 'guide-geste', title: 'Un petit geste pour un proche' },
  { demo: 'guide-fil', title: 'Partager avec toute la maison' },
  { demo: 'guide-courses', title: 'Une seule liste de courses' },
]

export default function Guide({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0)
  const step = STEPS[i]
  const last = i === STEPS.length - 1
  const next = () => {
    if (last) {
      success()
      onClose()
    } else {
      select()
      setI(i + 1)
    }
  }

  return (
    <div data-sortie="feuille" className="absolute inset-0 z-65 flex flex-col justify-end" role="dialog" aria-modal="true" aria-label="Comment ça marche">
      <div className="anim-fondu absolute inset-0 bg-black/35 backdrop-blur-md" />
      <div className="anim-monte relative flex max-h-[96%] flex-col overflow-hidden rounded-t-feuille bg-fond px-5 pt-3" style={{ paddingBottom: 'calc(var(--sab) + 18px)' }}>
        <div className="mx-auto h-[5px] w-9 shrink-0 rounded-full bg-pale" />
        <button onClick={onClose} className="presse absolute right-4 top-3 z-10 min-h-9 rounded-full bg-fond/90 px-2 text-corps text-teinte-fonce">Passer</button>
        <div key={i} className="anim-entre -mx-5 min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4 pt-9" style={{ ['--demo-h' as string]: 'clamp(176px, 36vh, 340px)' }}>
          <h2 className="mb-3 text-center font-rond text-titre2 text-balance">{step.title}</h2>
          <Demo nom={step.demo} />
        </div>
        <div className="mb-4 flex shrink-0 justify-center gap-1.5" aria-hidden>
          {STEPS.map((_, k) => (
            <span key={k} className={`h-[7px] rounded-full transition-all duration-300 ${k === i ? 'w-5 bg-teinte' : 'w-[7px] bg-pale'}`} />
          ))}
        </div>
        <Btn onClick={next}>{last ? 'C’est parti' : 'Suivant'}</Btn>
      </div>
    </div>
  )
}
