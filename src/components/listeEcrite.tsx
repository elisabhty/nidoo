// Une liste où l'on écrit (Elisa, 21 déc. : « c'est pas naturel, cette façon d'ajouter une tâche » : un champ encadré, un
// gros « + », un « Terminé »). Comme dans Rappels : la dernière ligne attend, vide. On la touche, on écrit ; « suivant »,
// et le texte est déjà à sa place dans la liste, une nouvelle ligne vide sort de dessous. Toucher ailleurs garde ce qu'on
// a écrit, une ligne vide ne laisse rien.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MutableRefObject, type ReactNode, type RefObject } from 'react'
import { Plus, X } from 'lucide-react'
import { select, tap } from '../lib/haptic'
import { enGlissant, suivre } from '../lib/mouvement'
import { plat } from '../lib/orthographe'

/** Le même texte, écrit à peine autrement : la même ligne (une idée touchée voyage jusqu'à elle). */
export const cleLigne = (t: string) => `ligne:${plat(t)}`

/** La ligne vide au bout de la liste. Au repos, un rond en pointillés et son « + » ; touchée, le « + » s'efface et le rond
 *  devient celui des autres lignes : c'est déjà une ligne de la liste. */
export function LigneAEcrire({ champ, nom, dit, valeur, onChange, onValider, onActif, max = 80, petite = false, fin, className = '' }: {
  champ: RefObject<HTMLTextAreaElement>
  /** ce qui se lit dans la ligne vide : « Ajouter une tâche » */
  nom: string
  /** pour VoiceOver */
  dit: string
  valeur: string
  onChange: (v: string) => void
  /** « suivant » sur le clavier, ou toucher ailleurs */
  onValider: (texte: string) => void
  onActif?: (oui: boolean) => void
  max?: number
  /** dans une fiche à remplir : le rond des petites listes */
  petite?: boolean
  /** au bout de la ligne, là où sera le signe de la tâche */
  fin?: ReactNode
  className?: string
}) {
  const [actif, setActif] = useState(false)
  // une tâche longue passe à la ligne, comme elle se lira dans la liste ; ce qui est dessous (pour qui, des idées) reste
  // à l'écran
  const haute = useRef(0)
  useLayoutEffect(() => {
    const el = champ.current
    if (!el) return
    el.style.height = 'auto'
    const h = el.scrollHeight
    el.style.height = `${h}px`
    if (haute.current && h > haute.current && document.activeElement === el) suivre(el.closest<HTMLElement>('[data-glisse="saisie"]'), 220)
    haute.current = h
  }, [valeur, champ])
  const activer = (oui: boolean) => (setActif(oui), onActif?.(oui))
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <label className="flex min-w-0 flex-1 cursor-text items-center gap-3">
        <span className={`rond-ecrire ${petite ? 'rond-ecrire-petit' : ''}`} data-actif={actif || !!valeur} aria-hidden="true"><Plus size={petite ? 14 : 16} strokeWidth={2.8} /></span>
        <textarea
          ref={champ}
          rows={1}
          value={valeur}
          maxLength={max}
          enterKeyHint="next"
          aria-label={dit}
          placeholder={nom}
          onChange={(e) => onChange(e.target.value.replace(/\n/g, ' '))}
          onFocus={() => activer(true)}
          onBlur={() => {
            activer(false)
            if (valeur.trim()) onValider(valeur.trim())
          }}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
            e.preventDefault()
            if (valeur.trim()) onValider(valeur.trim())
            else e.currentTarget.blur()
          }}
          className={`champ-ligne block min-w-0 flex-1 resize-none overflow-hidden bg-transparent leading-snug text-encre outline-hidden ${petite ? 'py-2.5 text-corps' : 'py-3 text-corps font-semibold'}`}
        />
      </label>
      {fin}
    </div>
  )
}

/** Des idées, sur une seule rangée qui défile : un toucher, et l'idée va se poser dans la liste. */
export function Idees({ idees, onChoisir, className = '' }: { idees: readonly string[]; onChoisir: (t: string) => void; className?: string }) {
  return (
    <div className={`no-bar flex gap-1.5 overflow-x-auto ${className}`} role="group" aria-label="Idées">
      {idees.map((t) => (
        <button key={t} type="button" data-glisse={cleLigne(t)} onPointerDown={(e) => e.preventDefault()} onClick={() => (select(), onChoisir(t))} className="presse cible flex min-h-[36px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-doux pl-2.5 pr-3.5 text-sous font-semibold text-encre">
          <Plus size={14} strokeWidth={2.8} className="text-teinte" aria-hidden="true" /> {t}
        </button>
      ))}
    </div>
  )
}

/** Une liste de quelques mots, gardée par la fiche qu'on remplit (ce qu'il faut préparer, ce qu'on glisse dans le sac) :
 *  chaque ligne se retouche sur place, vidée elle s'en va. `enAttente` : ce qui est encore en train de s'écrire, pour ne
 *  pas le perdre quand on enregistre la fiche sans quitter la ligne. */
export function ListeEcrite({ lignes, onChange, idees = [], nom, dit, max = 80, maxi = 40, enAttente }: {
  lignes: readonly string[]
  onChange: (l: string[]) => void
  idees?: readonly string[]
  nom: string
  dit: string
  max?: number
  maxi?: number
  enAttente?: MutableRefObject<string>
}) {
  const [texte, setTexte] = useState('')
  const champ = useRef<HTMLTextAreaElement>(null)
  const racine = useRef<HTMLDivElement>(null)
  const saisie = useRef<HTMLDivElement>(null)
  // chaque ligne garde sa clé quand on la retouche (son texte change, pas elle)
  const cles = useRef<string[]>([])
  while (cles.current.length < lignes.length) cles.current.push(`${cleLigne(lignes[cles.current.length])}:${cles.current.length}`)
  cles.current.length = lignes.length
  useEffect(() => { if (enAttente) enAttente.current = texte.trim() })

  const poser = useCallback((t: string, idee: boolean) => {
    const propre = t.trim().slice(0, max)
    if (!propre || lignes.length >= maxi) return
    // déjà dans la liste : elle fait signe, on ne la note pas deux fois
    const k = lignes.findIndex((x) => plat(x) === plat(propre))
    if (k >= 0) {
      setTexte('')
      const el = racine.current?.querySelector<HTMLElement>(`[data-glisse="${CSS.escape(cles.current[k])}"]`)
      el?.classList.remove('ligne-signe')
      void el?.offsetWidth
      el?.classList.add('ligne-signe')
      return
    }
    tap()
    const cle = idee ? cleLigne(propre) : `${cleLigne(propre)}:${Date.now()}`
    enGlissant(racine.current, () => {
      cles.current = [...cles.current, cle]
      if (!idee) setTexte('')
      onChange([...lignes, propre])
    }, idee ? {} : { poses: new Set([cle]), naissant: 'saisie' })
    if (document.activeElement === champ.current) suivre(saisie.current)
  }, [lignes, max, maxi, onChange])

  const retirer = (k: number, vers?: 'avant') => {
    const avant = vers && racine.current?.querySelectorAll<HTMLInputElement>('input')[k - 1]
    enGlissant(racine.current, () => {
      cles.current = cles.current.filter((_, i) => i !== k)
      onChange(lignes.filter((_, i) => i !== k))
    })
    if (vers) (avant ?? champ.current)?.focus({ preventScroll: true })
  }

  return (
    <div ref={racine}>
      {lignes.map((t, k) => (
        <div key={cles.current[k]} data-glisse={cles.current[k]} className="flex min-h-11 items-center gap-3 rounded-[12px]">
          <span className="h-6 w-6 shrink-0 rounded-full border-2 border-[rgba(60,56,82,0.32)]" aria-hidden="true" />
          <input
            value={t}
            maxLength={max}
            enterKeyHint="next"
            aria-label={`Modifier ${t}`}
            onChange={(e) => onChange(lignes.map((x, i) => (i === k ? e.target.value : x)))}
            onBlur={() => { if (!t.trim()) retirer(k) }}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return
              if (e.key === 'Enter') {
                e.preventDefault()
                champ.current?.focus({ preventScroll: true })
              } else if (e.key === 'Backspace' && !t) {
                e.preventDefault()
                retirer(k, 'avant')
              }
            }}
            className="min-w-0 flex-1 bg-transparent py-2.5 text-corps text-encre outline-hidden"
          />
          <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => (tap(), retirer(k))} aria-label={`Retirer ${t}`} className="presse cible -mr-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-brume"><X size={15} strokeWidth={2.6} /></button>
        </div>
      ))}
      <div ref={saisie} data-glisse="saisie">
        {lignes.length < maxi && <LigneAEcrire champ={champ} nom={nom} dit={dit} valeur={texte} onChange={setTexte} onValider={(t) => poser(t, false)} max={max} petite />}
        {idees.length > 0 && <Idees idees={idees} onChoisir={(t) => poser(t, true)} className="-mx-4 px-4 pb-1 pt-1" />}
      </div>
    </div>
  )
}
