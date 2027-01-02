// Les catégories des tâches, à l'écran (Elisa, 21 déc. : « oui celles-là + crée les miennes avec filtre ui ux ») : le
// choix sous « Pour qui ? » (devinée d'après le nom, changée d'un toucher), la barre des filtres au-dessus de la liste,
// et la feuille où la maison crée, renomme et retire les siennes.
import { RangeeAvecPlus } from './rangee'
import { Minus, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { CATEGORIES_TACHES, EMOJIS_CATEGORIE, MAX_CATEGORIES_PERSO, clePerso, mochiDe, nomCategorie, nomDuMochi, teinteCategorie, toutesCategories, type CategoriePerso, type CategorieTache } from '../lib/categoriesTaches'
import { choc, select, success, tap } from '../lib/haptic'
import { useHome } from '../lib/store'
import { errorText } from '../lib/util'
import { ajusterNom, Btn, confirmer, Sheet, useFocusPose, Volet } from './ui'

/** L'image d'une catégorie : Mochi en situation (2 janv.) ; un émoji qu'on ne connaît pas reste lui-même. */
export function ImageCategorie({ emoji, taille, className = '' }: { emoji: string; taille: number; className?: string }) {
  const m = mochiDe(emoji)
  return m ? <img src={`./art/mochi/${m}.webp`} alt="" width={taille} height={taille} draggable={false} className={`shrink-0 select-none object-contain ${className}`} style={{ width: taille, height: taille }} />
    : <span aria-hidden="true" className={`grid shrink-0 place-items-center leading-none ${className}`} style={{ width: taille, height: taille, fontSize: taille * 0.72 }}>{emoji}</span>
}

// ce qu'on a déjà lu, par maison : la barre et les choix sont là tout de suite ; relu au plus toutes les 30 s
const lues = new Map<string, { l: CategoriePerso[]; t: number }>()
const EVT = 'nidoo-categories-taches'
const poser = (fid: string, l: CategoriePerso[]) => {
  lues.set(fid, { l, t: Date.now() })
  window.dispatchEvent(new Event(EVT))
}

/** Les catégories de la maison (proposées et créées), tenues à jour entre les écrans. */
export function useCategoriesTaches() {
  const { state, api } = useHome()
  const fid = state.family.id
  const [perso, setPerso] = useState<CategoriePerso[]>(() => lues.get(fid)?.l ?? [])
  useEffect(() => {
    const suivre = () => setPerso(lues.get(fid)?.l ?? [])
    suivre()
    window.addEventListener(EVT, suivre)
    const deja = lues.get(fid)
    if (!deja || Date.now() - deja.t > 30000) void api.categoriesTaches(fid).then((l) => poser(fid, l), () => undefined)
    return () => window.removeEventListener(EVT, suivre)
  }, [api, fid])
  const toutes = useMemo(() => toutesCategories(perso), [perso])
  return { perso, toutes }
}

function useGererCategories() {
  const { state, api, toast, reload } = useHome()
  const fid = state.family.id
  const liste = () => lues.get(fid)?.l ?? []
  const creer = useCallback(async (nom: string, emoji: string): Promise<string | null> => {
    try {
      const c = await api.ajouterCategorieTache(fid, state.me.id, { nom, emoji })
      poser(fid, [...liste().filter((x) => x.id !== c.id), c])
      success()
      return clePerso(c.id)
    } catch (e) {
      toast(errorText(e), 'err')
      return null
    }
  }, [api, fid, state.me.id, toast]) // eslint-disable-line react-hooks/exhaustive-deps
  const modifier = useCallback(async (id: string, nom: string, emoji: string) => {
    try {
      await api.modifierCategorieTache(fid, id, { nom, emoji })
      poser(fid, liste().map((x) => (x.id === id ? { ...x, nom, emoji } : x)))
      success()
      return true
    } catch (e) {
      toast(errorText(e), 'err')
      return false
    }
  }, [api, fid, toast]) // eslint-disable-line react-hooks/exhaustive-deps
  const retirer = useCallback(async (c: CategoriePerso) => {
    if (!(await confirmer({ title: `Retirer « ${c.nom} » ?`, message: 'Ses tâches restent, sans catégorie.', confirm: 'Retirer', destructive: true }))) return false
    choc()
    try {
      await api.retirerCategorieTache(fid, c.id)
      poser(fid, liste().filter((x) => x.id !== c.id))
      // ses tâches n'ont plus de catégorie : la liste se relit
      void reload().catch(() => undefined)
      return true
    } catch (e) {
      toast(errorText(e), 'err')
      return false
    }
  }, [api, fid, toast, reload]) // eslint-disable-line react-hooks/exhaustive-deps
  return { creer, modifier, retirer }
}

/** « Catégorie » : aucune, une des proposées, une des nôtres, ou « Nouvelle ». `devinee` : la catégorie choisie toute
 *  seule d'après le nom (une petite étincelle le dit, tant qu'on n'a pas choisi soi-même). */
export function ChoixCategorie({ valeur, devinee = false, onChange, toutes, grand = false, disabled = false, onPointerDown }: {
  valeur: string | null; devinee?: boolean; onChange: (cle: string | null) => void; toutes: CategorieTache[]
  grand?: boolean
  disabled?: boolean; onPointerDown?: (e: PointerEvent) => void
}) {
  // « Nouvelle » : créée ici même, sous les puces (Elisa, 21 déc. : « ça saute et regarde le défaut visuel ») ; avant,
  // une deuxième feuille montait par-dessus « Modifier la tâche », les deux poignées l'une sur l'autre
  const { perso } = useCategoriesTaches()
  const { creer } = useGererCategories()
  const [nouvelle, setNouvelle] = useState(false)
  const [nom, setNom] = useState('')
  const [emoji, setEmoji] = useState(EMOJIS_CATEGORIE[0])
  const [occupe, setOccupe] = useState(false)
  const champ = useRef<HTMLInputElement>(null)
  const propre = nomCategorie(nom)
  const deja = toutes.some((c) => c.nom.toLowerCase() === propre.toLowerCase())
  const plein = perso.length >= MAX_CATEGORIES_PERSO
  const ouvrir = () => {
    tap()
    if (nouvelle) return fermer()
    setNom('')
    setEmoji(EMOJIS_CATEGORIE[0])
    setNouvelle(true)
    // le champ prend le clavier sans faire défiler ce qu'il y a autour
    window.setTimeout(() => champ.current?.focus({ preventScroll: true }), 60)
  }
  const fermer = () => {
    champ.current?.blur()
    setNouvelle(false)
  }
  const valider = async () => {
    if (!propre || deja || occupe || plein) return
    setOccupe(true)
    const cle = await creer(propre, emoji)
    setOccupe(false)
    if (cle) {
      onChange(cle)
      fermer()
    }
  }
  // (2 janv. : chacune avec son Mochi au-dessus de son nom ; toujours sur une ligne, le + à portée du pouce)
  const une = 'presse flex w-[74px] shrink-0 flex-col items-center rounded-[18px] px-px pb-2 pt-1.5 transition-[background-color,box-shadow] duration-150 motion-reduce:transition-none'
  const nomCase = 'mt-0.5 max-w-full truncate text-[13px] font-semibold'
  const bord = grand ? '-mx-4 px-4 py-1.5' : '-mx-3 my-[-3px] px-3 pb-[5px] pt-[3px]'
  return (
    <>
      <RangeeAvecPlus choisi={valeur ?? ''} contenuCle={toutes.map((c) => c.cle).join('|')} nom="Catégorie" className={bord}
        ajout={plein && !nouvelle ? undefined : { nom: 'Nouvelle catégorie', ferme: 'Ne pas créer de catégorie', actif: nouvelle, disabled: disabled || occupe, onPointerDown, onClick: ouvrir }}>
        <button type="button" role="radio" aria-checked={!valeur} disabled={disabled} onPointerDown={onPointerDown} onClick={() => (select(), onChange(null))} className={`${une} ${valeur ? '' : 'bg-teinte-doux shadow-[inset_0_0_0_1.5px_var(--color-teinte)]'}`}>
          <span className="grid size-[52px] place-items-center" aria-hidden="true"><span className="grid size-9 place-items-center rounded-full border-2 border-dashed border-[#c9c1dd] text-[#8b82a3]"><Minus size={17} strokeWidth={2.6} /></span></span>
          <span ref={ajusterNom} className={`${nomCase} text-[#4a4458]`}>Aucune</span>
        </button>
        {toutes.map((c) => {
          const on = valeur === c.cle
          // la choisie à sa couleur, celle de son étiquette dans la liste
          const t = teinteCategorie(c.cle)
          return (
            <button key={c.cle} type="button" role="radio" aria-checked={on} style={on ? { backgroundColor: t.fond, boxShadow: `inset 0 0 0 1.5px ${t.texte}` } : undefined} disabled={disabled} onPointerDown={onPointerDown} onClick={() => (select(), onChange(c.cle))}
              aria-label={on && devinee ? `${c.nom}, devinée d’après le nom` : c.nom} className={`${une} relative ${on && devinee ? 'choix-pop' : ''}`}>
              <ImageCategorie emoji={c.emoji} taille={52} />
              <span ref={ajusterNom} className={nomCase} style={{ color: on ? t.texte : '#4a4458' }}>{c.nom}</span>
              {on && devinee && <Sparkles size={14} strokeWidth={2.4} className="absolute right-1.5 top-1.5" style={{ color: t.texte }} aria-hidden="true" />}
            </button>
          )
        })}
      </RangeeAvecPlus>
      <Volet ouvert={nouvelle}>
        <div className="mt-2 rounded-2xl bg-fond p-2.5">
          <div className="flex items-center gap-2">
            <span key={emoji} className="anim-pop grid size-11 shrink-0 place-items-center rounded-xl bg-teinte-doux"><ImageCategorie emoji={emoji} taille={38} /></span>
            <input ref={champ} value={nom} onChange={(e) => setNom(e.target.value)} maxLength={24} enterKeyHint="done" disabled={occupe}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); if (propre && !deja) void valider(); else champ.current?.blur() } }}
              placeholder="Son nom" aria-label="Nom de la nouvelle catégorie"
              className="h-11 min-w-0 flex-1 rounded-xl bg-carte px-3 text-corps font-medium outline-hidden ring-1 ring-trait focus:ring-2 focus:ring-teinte/40" />
            <button type="button" onPointerDown={onPointerDown} onClick={() => void valider()} disabled={!propre || deja || occupe}
              className="presse min-h-11 shrink-0 rounded-xl bg-teinte px-3.5 text-note font-bold text-white disabled:bg-teinte/35">{occupe ? '…' : 'Créer'}</button>

          </div>
          {deja && <p role="alert" className="mt-1.5 px-0.5 text-note font-semibold text-peche-fonce">Cette catégorie existe déjà.</p>}
          <div className="no-bar -mx-2.5 mt-2 grid auto-cols-max grid-flow-col grid-rows-2 gap-1.5 overflow-x-auto px-2.5 pb-0.5" role="radiogroup" aria-label="Image de la catégorie">
            {EMOJIS_CATEGORIE.map((e) => (
              <button key={e} type="button" role="radio" aria-checked={emoji === e} aria-label={nomDuMochi(e)} onPointerDown={onPointerDown} onClick={() => (select(), setEmoji(e))}
                className={`presse grid size-12 shrink-0 place-items-center rounded-xl transition-[background-color,box-shadow] duration-150 ${emoji === e ? 'bg-teinte-doux shadow-[inset_0_0_0_2px_var(--color-teinte)]' : 'bg-carte'}`}><ImageCategorie emoji={e} taille={42} /></button>
            ))}
          </div>
        </div>
      </Volet>
    </>
  )
}

/** Au-dessus de la liste : « Toutes », puis les catégories qui ont des tâches (avec leur nombre), et de quoi les gérer. */
/** Filtrer par catégorie : des puces légères, chacune à sa couleur ; celle qu'on regarde se remplit de sa teinte.
 *  (Gérer les catégories : dans le « … » de la liste, plus ici, où l'icône se lisait comme un filtre de plus.) */
export function FiltreCategories({ utilisees, total, valeur, onChange, onPointerDown }: {
  utilisees: { c: CategorieTache; n: number }[]; /** toutes les tâches de la vue, avec ou sans catégorie */ total: number; valeur: string | null; onChange: (cle: string | null) => void; onPointerDown?: (e: PointerEvent) => void
}) {
  return (
    <div className="no-bar -mx-4 mt-2 flex items-center gap-1.5 overflow-x-auto px-4 py-1" role="radiogroup" aria-label="Filtrer par catégorie">
      <button type="button" role="radio" aria-checked={!valeur} onPointerDown={onPointerDown} onClick={() => (select(), onChange(null))}
        className={`presse flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-note font-bold transition-[background-color,box-shadow,color] duration-200 ${!valeur ? 'bg-encre text-white' : 'bg-carte text-encre shadow-carte'}`}>
        Toutes <span className={`tabular-nums ${!valeur ? 'text-white/70' : 'text-brume'}`}>{total}</span>
      </button>
      {utilisees.map(({ c, n }) => {
        const on = valeur === c.cle
        const t = teinteCategorie(c.cle)
        return (
          <button key={c.cle} type="button" role="radio" aria-checked={on} onPointerDown={onPointerDown} onClick={() => (select(), onChange(on ? null : c.cle))} aria-label={`${c.nom}, ${n} tâche${n > 1 ? 's' : ''}`}
            style={on ? { backgroundColor: t.fond, color: t.texte, boxShadow: `inset 0 0 0 1.5px ${t.texte}` } : undefined}
            className={`presse flex h-9 shrink-0 items-center gap-1.5 rounded-full pl-1.5 pr-3 text-note font-bold transition-[background-color,box-shadow,color] duration-200 ${on ? '' : 'bg-carte text-encre shadow-carte'}`}>
            <ImageCategorie emoji={c.emoji} taille={28} className="-my-1" /> {c.nom}
            <span className="tabular-nums" style={{ color: on ? t.texte : undefined, opacity: on ? 0.7 : undefined }}>{!on ? <span className="text-brume">{n}</span> : n}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Les catégories : celles proposées, les nôtres (renommer, retirer), et en créer une. Une seule feuille, en deux étapes
 *  (Elisa, 3 déc. : « éviter les deux fenêtres superposées »). `depart` : ouverte directement sur « Nouvelle catégorie ». */
export function CategoriesSheet({ onClose, onCree, depart }: { onClose: () => void; onCree?: (cle: string) => void; depart?: 'nouvelle' }) {
  const { perso } = useCategoriesTaches()
  const { creer, modifier, retirer } = useGererCategories()
  const [etape, setEtape] = useState<null | { id?: string }>(depart === 'nouvelle' ? {} : null)
  const [nom, setNom] = useState('')
  const [emoji, setEmoji] = useState(EMOJIS_CATEGORIE[0])
  const [occupe, setOccupe] = useState(false)
  const champ = useFocusPose<HTMLInputElement>(!!etape)
  const plein = perso.length >= MAX_CATEGORIES_PERSO
  const propre = nomCategorie(nom)
  const deja = [...CATEGORIES_TACHES.map((c) => c.nom), ...perso.filter((c) => c.id !== etape?.id).map((c) => c.nom)].some((n) => n.toLowerCase() === propre.toLowerCase())
  const ouvrir = (c?: CategoriePerso) => {
    tap()
    setNom(c?.nom ?? '')
    setEmoji(c?.emoji ?? EMOJIS_CATEGORIE[0])
    setEtape(c ? { id: c.id } : {})
  }
  const valider = async () => {
    if (!propre || deja || occupe) return
    setOccupe(true)
    if (etape?.id) {
      if (await modifier(etape.id, propre, emoji)) setEtape(null)
    } else {
      const cle = await creer(propre, emoji)
      if (cle) {
        if (onCree) onCree(cle)
        else setEtape(null)
      }
    }
    setOccupe(false)
  }

  if (etape)
    return (
      <Sheet title={etape.id ? 'Modifier la catégorie' : 'Nouvelle catégorie'} onClose={onClose} retour={depart === 'nouvelle' && !etape.id ? undefined : () => setEtape(null)}
        footer={<Btn disabled={!propre || deja || occupe} onClick={() => void valider()}>{occupe ? 'Enregistrement…' : etape.id ? 'Enregistrer' : 'Créer la catégorie'}</Btn>}>
        <form className="space-y-4 px-4 pb-4" onSubmit={(e) => { e.preventDefault(); void valider() }}>
          {/* l'aperçu : la puce telle qu'elle sera dans la liste */}
          <div className="flex justify-center pt-1" aria-hidden="true">
            <span key={emoji} className="anim-pop flex min-h-12 items-center gap-2 rounded-full bg-teinte-doux pl-2 pr-4 text-sous font-bold text-teinte-fonce"><ImageCategorie emoji={emoji} taille={42} /> {propre || 'Ma catégorie'}</span>
          </div>
          <label className="block text-sous font-bold">Nom
            <input ref={champ} value={nom} onChange={(e) => setNom(e.target.value)} maxLength={24} enterKeyHint="done" placeholder="Ex. : Potager, Piano, Nounou…" className="mt-2 h-12 w-full rounded-2xl bg-carte px-3.5 text-corps font-medium outline-hidden ring-1 ring-trait focus:ring-2 focus:ring-teinte/40" />
          </label>
          {deja && <p role="alert" className="-mt-2 px-0.5 text-note font-semibold text-peche-fonce">Cette catégorie existe déjà.</p>}
          <div>
            <p className="mb-2 text-sous font-bold">Image</p>
            <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Image de la catégorie">
              {EMOJIS_CATEGORIE.map((e) => (
                <button key={e} type="button" role="radio" aria-checked={emoji === e} aria-label={nomDuMochi(e)} onClick={() => (select(), setEmoji(e))}
                  className={`presse grid aspect-square place-items-center rounded-xl transition-[background-color,box-shadow] duration-150 ${emoji === e ? 'bg-teinte-doux shadow-[inset_0_0_0_2px_var(--color-teinte)]' : 'bg-carte'}`}><ImageCategorie emoji={e} taille={54} /></button>
              ))}
            </div>
          </div>
        </form>
      </Sheet>
    )

  return (
    <Sheet title="Gérer les catégories" onClose={onClose}>
      <div className="space-y-4 px-4 pb-4">
        <section aria-label="Catégories par défaut">
          <h3 className="mb-2 px-0.5 text-note font-bold text-brume">Catégories par défaut</h3>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES_TACHES.map((c) => <span key={c.cle} className="flex min-h-9 items-center gap-1.5 rounded-full bg-carte pl-1.5 pr-3 text-note font-semibold text-encre shadow-carte"><ImageCategorie emoji={c.emoji} taille={30} /> {c.nom}</span>)}
          </div>
          <p className="mt-2 px-0.5 text-note text-brume">Nidoo attribue automatiquement une catégorie à chaque tâche selon son intitulé. Tu peux la modifier à tout moment.</p>
        </section>
        <section aria-label="Catégories personnalisées">
          <h3 className="mb-2 px-0.5 text-note font-bold text-brume">Catégories personnalisées</h3>
          {perso.length > 0 && (
            <ul className="groupe mb-2 divide-y divide-trait shadow-carte">
              {[...perso].sort((a, b) => a.created_at.localeCompare(b.created_at)).map((c) => (
                <li key={c.id} className="flex min-h-[52px] items-center gap-2.5 pl-3.5 pr-1.5">
                  <ImageCategorie emoji={c.emoji} taille={40} />
                  <span className="min-w-0 flex-1 truncate text-corps font-semibold">{c.nom}</span>
                  <button type="button" onClick={() => ouvrir(c)} aria-label={`Modifier ${c.nom}`} className="presse grid size-10 place-items-center rounded-full text-teinte-fonce"><Pencil size={17} strokeWidth={2.3} /></button>
                  <button type="button" onClick={() => void retirer(c)} aria-label={`Retirer ${c.nom}`} className="presse grid size-10 place-items-center rounded-full text-rouge"><Trash2 size={17} strokeWidth={2.3} /></button>
                </li>
              ))}
            </ul>
          )}
          {plein
            ? <p className="px-0.5 text-note text-brume">{MAX_CATEGORIES_PERSO} catégories au plus : retires-en une pour en créer une autre.</p>
            : (
              <button type="button" onClick={() => ouvrir()} className="presse flex min-h-12 w-full items-center justify-center gap-2 rounded-groupe border-[1.5px] border-dashed border-[#CFC4EC] text-sous font-bold text-teinte-fonce">
                <Plus size={17} strokeWidth={2.6} aria-hidden="true" /> Créer une catégorie
              </button>
            )}
          {!perso.length && <p className="mt-2 px-0.5 text-note text-brume">Potager, Piano, Nounou… Toute la maison les voit et peut les utiliser.</p>}
        </section>
      </div>
    </Sheet>
  )
}

/** La catégorie d'une tâche, sous son nom : son image et son nom, discrets. */
/** Sous le nom d'une tâche : une petite étiquette à la couleur de sa catégorie, discrète à côté du nom. */
export function EtiquetteCategorie({ c }: { c: CategorieTache }) {
  const t = teinteCategorie(c.cle)
  return (
    <span className="flex h-[24px] w-fit min-w-0 max-w-full items-center gap-1 rounded-full pl-1 pr-2 text-[12.5px] font-bold leading-[1.35]" style={{ backgroundColor: t.fond, color: t.texte }}>
      <ImageCategorie emoji={c.emoji} taille={22} /> <span className="truncate">{c.nom}</span>
    </span>
  )
}

