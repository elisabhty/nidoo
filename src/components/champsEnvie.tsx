import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Check, MessageSquareText, Trash2, UsersRound } from 'lucide-react'
import { select, tap } from '../lib/haptic'
import { IllustrationEnvie, type SceneEnvie } from './CarteEnvieVide'
import { Btn, montrerDans } from './ui'

type Option<K extends string> = { key: K; label: string } & ({ scene: SceneEnvie } | { emoji: string } | { icone: ReactNode })

/** Les catégories, occasions et avis partagent la même sélection au toucher et au clavier. */
export function ChoixEnvie<K extends string>({ titre, options, valeur, choisir, disabled, libellesLongs = false }: {
  titre: string
  options: readonly Option<K>[]
  valeur: K | null
  choisir: (cle: K) => void
  disabled?: boolean
  libellesLongs?: boolean
}) {
  const name = useId()
  const colonnes = options.length === 2 ? 'grid-cols-2'
    : libellesLongs ? 'grid-cols-3 max-[375px]:grid-cols-[0.72fr_1.11fr_1.17fr]' : 'grid-cols-3'
  const disposition = libellesLongs
    ? 'text-note max-[374px]:text-legende max-[350px]:tracking-tight [@media(max-height:665px)]:py-1.5'
    : 'text-note [@media(max-height:665px)]:flex-row'
  const taille = libellesLongs
    ? '[@media(max-height:665px)]:size-8'
    : '[@media(max-height:665px)]:size-6 [@media(max-height:665px)_and_(max-width:359px)]:hidden'
  return (
    <fieldset disabled={disabled} className={`grid min-w-0 gap-2 ${colonnes}`}>
      <legend className="sr-only">{titre}</legend>
      {options.map((option) => (
        <label key={option.key} className="relative min-w-0 cursor-pointer">
          <input type="radio" name={name} className="peer sr-only" value={option.key} checked={valeur === option.key}
            onChange={() => { select(); choisir(option.key) }} />
          <span className={`flex h-full min-h-11 flex-col items-center justify-center gap-1 rounded-groupe bg-carte py-2 text-center font-bold text-brume shadow-carte transition-colors peer-checked:bg-teinte-doux peer-checked:text-teinte-fonce peer-checked:ring-2 peer-checked:ring-inset peer-checked:ring-teinte peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-teinte motion-reduce:transition-none ${disposition}`}>
            {'scene' in option
              ? <IllustrationEnvie scene={option.scene} className={`case-image size-[clamp(44px,7.5svh,60px)] select-none object-cover ${taille}`} />
              : 'icone' in option
                ? <span aria-hidden="true" className={`case-image grid size-[clamp(44px,7.5svh,60px)] place-items-center ${taille}`}>{option.icone}</span>
                : <span aria-hidden="true" className="grid size-12 place-items-center text-[32px] leading-none [@media(max-height:665px)]:size-6 [@media(max-height:665px)]:text-[22px]">{option.emoji}</span>}
            <span className="min-w-0 wrap-anywhere">{option.label}</span>
          </span>
          {valeur === option.key && <span className="anim-pop absolute right-1.5 top-1.5 grid size-[18px] place-items-center rounded-full bg-teinte text-white [@media(max-height:665px)]:hidden" aria-hidden="true"><Check size={12} strokeWidth={3} /></span>}
        </label>
      ))}
    </fieldset>
  )
}

export function DetailsEnvie({ children, disabled, lecture = false }: { children: ReactNode; disabled?: boolean; lecture?: boolean }) {
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-1.5 text-sous font-bold">Détails <span className="font-normal text-brume">(facultatifs)</span></legend>
      <div className={`rounded-2xl bg-carte px-3.5 shadow-carte focus-within:ring-2 focus-within:ring-teinte/40 ${lecture ? 'animate-pulse motion-reduce:animate-none' : ''}`}>
        {children}
      </div>
    </fieldset>
  )
}

export function BasculeEnvie({ children, active, onChange, coeur = false }: {
  children: ReactNode; active: boolean; onChange: (v: boolean) => void; coeur?: boolean
}) {
  return (
    <button type="button" role="switch" aria-checked={active} onClick={() => { tap(); onChange(!active) }}
      className={`presse flex min-h-12 w-full items-center gap-2.5 border-t border-trait text-left text-sous font-semibold ${active && coeur ? 'text-[#A53F65]' : 'text-encre'}`}>
      {children}
      {/* le bouton glisse d'un côté à l'autre, avec un léger rebond, pendant que le fond change de couleur */}
      <span className={`ml-auto flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${active ? (coeur ? 'bg-[#B04B73]' : 'bg-teinte') : 'bg-remplissage'}`} aria-hidden="true">
        <span className={`size-5 rounded-full bg-white shadow-xs transition-transform duration-300 ease-[var(--ressort)] motion-reduce:transition-none ${active ? 'translate-x-4' : ''}`} />
      </span>
    </button>
  )
}

/** « Partager dans le Fil », à l'ajout d'une envie ; allumé, un message pour la publication. Il ne va que dans le Fil : la
 *  note, elle, reste sur la carte (Elisa, 17 déc. : « la note est reliée au texte de la publication, ça devrait être
 *  indépendant »). */
export function PartagerFil({ active, onChange, message, onMessage, disabled }: { active: boolean; onChange: (v: boolean) => void; message: string; onMessage: (v: string) => void; disabled?: boolean }) {
  // allumé : le champ du message arrive en dernier, parfois sous le bouton de la feuille ; on le fait voir
  const champ = useRef<HTMLDivElement>(null)
  useEffect(() => { if (active) montrerDans(champ.current) }, [active])
  return (
    <>
      <BasculeEnvie active={active} onChange={onChange}>
        <UsersRound size={18} className="shrink-0 text-brume" aria-hidden="true" /> Partager dans le fil
      </BasculeEnvie>
      {active && <div ref={champ} className="anim-fondu border-t border-trait"><MessageFil message={message} onMessage={onMessage} disabled={disabled} /></div>}
    </>
  )
}

/** Le message de la publication, vide au départ : jamais repris de la note. */
export function MessageFil({ message, onMessage, disabled, className = '' }: { message: string; onMessage: (v: string) => void; disabled?: boolean; className?: string }) {
  return (
    <label className={`flex min-h-12 items-center gap-2.5 text-brume focus-within:text-teinte ${className}`}>
      <MessageSquareText size={18} className="shrink-0" aria-hidden="true" />
      <input value={message} onChange={(e) => onMessage(e.target.value)} maxLength={200} enterKeyHint="done" disabled={disabled} aria-label="Message dans le fil" placeholder="Ajouter un message"
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur() } }}
        className="min-h-12 min-w-0 flex-1 bg-transparent text-corps text-encre outline-hidden placeholder:text-pale" />
    </label>
  )
}

export function ValiderEnvie({ form, disabled, children }: { form: string; disabled: boolean; children: ReactNode }) {
  // éteint : lavande pâle, texte pâle (Elisa, 15 déc. : un bouton éteint doit se voir éteint) ; prêt : violet plein
  return <Btn form={form} type="submit" disabled={disabled} className="[&_button:disabled]:bg-teinte-doux! [&_button:disabled]:text-teinte/55! [&_button:disabled]:shadow-none!">{children}</Btn>
}

export function RetirerEnvie({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
  return <button type="button" disabled={disabled} onClick={onClick} className="presse mx-auto flex min-h-11 items-center gap-1.5 px-3 text-sous font-semibold text-[#A53F65]"><Trash2 size={16} aria-hidden="true" /> Retirer de la liste</button>
}
