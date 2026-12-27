// La langue de NIDOO (Elisa, 27 déc. : « langue possible de changer onboarding ou dans réglage ») : chaque langue écrite
// dans ses propres mots, celle du téléphone reconnue toute seule. Le choix ne vaut que pour ce téléphone.
import { MochiVide } from './mochiVide'
import { Check, Globe } from 'lucide-react'
import { useState } from 'react'
import { changerLangue, langue, langueChoisie, langueDuTelephone, LANGUES, tr, type Langue } from '../langues/parole'
import { select, tap } from '../lib/haptic'
import { PAYS, type Pays } from '../lib/telephone'
import { Sheet } from './ui'

const nomDe = (l: Langue) => LANGUES.find((x) => x.code === l)!.nom

export function LangueSheet({ onClose, change }: { onClose: () => void; /** juste avant que tout se réaffiche */ change?: () => void }) {
  const ici = langue(), tel = langueDuTelephone()
  const [choix, setChoix] = useState(ici)
  const choisir = (l: Langue) => {
    select()
    if (l === ici) { if (!langueChoisie()) void changerLangue(l); return onClose() }
    setChoix(l)
    change?.()
    // la coche se pose, puis tout passe dans cette langue
    window.setTimeout(() => { onClose(); void changerLangue(l) }, 180)
  }
  return (
    <Sheet title="Langue" onClose={onClose}>
      <div className="groupe bg-fond" role="radiogroup" aria-label="Langue">
        {LANGUES.map((l, i) => (
          <button key={l.code} type="button" role="radio" aria-checked={l.code === choix} lang={l.code} onClick={() => choisir(l.code)} className={`presse-ligne flex min-h-[56px] w-full items-center gap-3 px-4 text-left ${i < LANGUES.length - 1 ? 'border-b border-trait' : ''}`}>
            <span className="min-w-0 flex-1">
              <span className="block text-corps font-semibold" translate="no">{l.nom}</span>
              {l.code === tel && <span className="block text-note text-brume" lang={ici}>La langue de ton téléphone</span>}
            </span>
            {l.code === choix && <Check size={20} strokeWidth={3} className="anim-pop shrink-0 text-teinte" aria-hidden="true" />}
          </button>
        ))}
      </div>
      <p className="mt-3 px-1 text-center text-note leading-snug text-brume">Sur ce téléphone seulement : chacun choisit la sienne. Les widgets et Siri suivent.</p>
    </Sheet>
  )
}

/** Sur le premier écran : le globe et la langue, à toucher. */
export function PuceLangue({ className }: { className?: string }) {
  const [ouverte, ouvrir] = useState(false)
  return (
    <>
      <button type="button" className={className} onClick={() => (tap(), ouvrir(true))} aria-label={`${tr('Langue')} : ${nomDe(langue())}`}><Globe aria-hidden="true" /><span translate="no">{nomDe(langue())}</span></button>
      {ouverte && <LangueSheet onClose={() => ouvrir(false)} />}
    </>
  )
}
export const nomLangue = () => nomDe(langue())

/** Le pays : l'indicatif proposé devant un numéro, et les numéros d'urgence. */
export function PaysSheet({ pays, onChoisir, onClose }: { pays: Pays; onChoisir: (p: Pays) => void; onClose: () => void }) {
  const [q, setQ] = useState('')
  const net = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  const cherche = net(q.trim())
  // (le nom lu et le nom français : « Germany » comme « Allemagne »)
  const l = PAYS.map((p) => ({ p, nom: tr(p.nom) })).filter(({ p, nom }) => net(nom).includes(cherche) || net(p.nom).includes(cherche))
  return (
    <Sheet title="Ton pays" onClose={onClose} tall>
      <input className="champ mb-3 w-full" placeholder="Chercher un pays" aria-label="Chercher un pays" enterKeyHint="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="groupe bg-fond" role="radiogroup" aria-label="Ton pays">
        {l.map(({ p, nom }, i) => (
          <button key={p.code} type="button" role="radio" aria-checked={p.code === pays.code} onClick={() => (select(), onChoisir(p), onClose())} className={`presse-ligne flex min-h-[52px] w-full items-center gap-3 px-3.5 text-left ${i < l.length - 1 ? 'border-b border-trait' : ''}`}>
            <span aria-hidden="true" className="text-[22px]">{p.drapeau}</span>
            <span className="min-w-0 flex-1 text-corps font-semibold">{nom}</span>
            {p.code === pays.code && <Check size={19} strokeWidth={3} className="text-teinte" aria-hidden="true" />}
          </button>
        ))}
      </div>
      {!l.length && <MochiVide petit pose="cherche" texte="Ce pays n’est pas dans la liste. Choisis le plus proche." />}
    </Sheet>
  )
}

/** La langue changée depuis les réglages : tout se réaffiche, et on y revient. */
let retour = false
export const revenirAuxReglages = () => { retour = true; window.setTimeout(() => { retour = false }, 4000) }
export const revientAuxReglages = () => retour
