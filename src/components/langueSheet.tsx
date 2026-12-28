// La langue de NIDOO (Elisa, 27 déc. : « langue possible de changer onboarding ou dans réglage ») : chaque langue écrite
// dans ses propres mots, celle du téléphone reconnue toute seule. Le choix ne vaut que pour ce téléphone.
import { MochiVide } from './mochiVide'
import { Check, Globe } from 'lucide-react'
import { useState } from 'react'
import { changerLangue, langue, langueChoisie, langueDuTelephone, LANGUES, tr, type Langue } from '../langues/parole'
import { select, tap } from '../lib/haptic'
import { fondreVers } from '../lib/passage'
import { PAYS, type Pays } from '../lib/telephone'
import { Sheet } from './ui'

const nomDe = (l: Langue) => LANGUES.find((x) => x.code === l)!.nom

export function LangueSheet({ onClose, change }: { onClose: () => void; /** juste avant que tout se réaffiche */ change?: () => void }) {
  const ici = langue(), tel = langueDuTelephone()
  const [choix, setChoix] = useState(ici)
  const choisir = (l: Langue) => {
    if (choix !== ici) return
    select()
    if (l === ici) { if (!langueChoisie()) void changerLangue(l); return onClose() }
    setChoix(l)
    change?.()
    // la coche se pose pendant que les mots se lisent, puis tout passe dans cette langue, en fondu, la feuille avec
    const pose = new Promise((r) => window.setTimeout(r, 180))
    void changerLangue(l, (f) => pose.then(() => fondreVers(() => { onClose(); f() }, auMemeEndroit)))
      .catch(() => setChoix(ici))
  }
  return (
    <Sheet title="Langue" onClose={onClose}>
      <div data-sans-place="" className="groupe shadow-carte" role="radiogroup" aria-label="Langue">
        {LANGUES.map((l, i) => {
          const choisie = l.code === choix
          return (
            <button key={l.code} type="button" role="radio" aria-checked={choisie} lang={l.code} onClick={() => choisir(l.code)} className={`presse-ligne group relative flex min-h-[60px] w-full items-center gap-3 px-3.5 py-2 text-left transition-colors duration-150 ${choisie ? 'bg-[#F7F3FE]' : ''}`}>
              <span aria-hidden="true" translate="no" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-note font-extrabold tracking-wide transition-transform duration-150 group-active:scale-95 ${choisie ? 'bg-teinte text-white' : 'bg-teinte-doux text-teinte-fonce'}`}>{l.code.toUpperCase()}</span>
              <span className="min-w-0 flex-1">
                <span className={`block text-corps ${choisie ? 'font-extrabold' : 'font-semibold'}`} translate="no">{l.nom}</span>
                {l.code === tel && <span className="block text-note text-brume" lang={ici}>La langue de ton téléphone</span>}
              </span>
              {choisie && <span aria-hidden="true" className="anim-pop flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white shadow-verre"><Check size={16} strokeWidth={3.5} className="text-teinte" /></span>}
              {i < LANGUES.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-[66px] right-0 border-b border-trait" />}
            </button>
          )
        })}
      </div>
      <p className="-mb-3 mt-3.5 px-1 text-left text-sous leading-snug text-brume">Sur ce téléphone seulement : chacun choisit la sienne. Les widgets et Siri suivent.</p>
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
      <div className="groupe shadow-carte" role="radiogroup" aria-label="Ton pays">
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
let retour = false, hauteur = 0
const page = () => document.querySelector<HTMLElement>('[data-tab="famille"] .nidoo-screen-scroll')
export const revenirAuxReglages = () => { retour = true; hauteur = page()?.scrollTop ?? 0; window.setTimeout(() => { retour = false }, 15000) }
const auMemeEndroit = () => { if (retour && hauteur) page()?.scrollTo(0, hauteur) }
export const revientAuxReglages = () => retour
