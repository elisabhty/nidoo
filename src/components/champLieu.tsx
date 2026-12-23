import { Bookmark, Building2, Check, Clock, MapPin, Store, X } from 'lucide-react'
import { memo, useEffect, useId, useRef, useState } from 'react'
import { avecCodePostal, chercherAdresses, laSeule, verifierAdresse, type Suggestion } from '../lib/adresses'
import { cle, endroitNomme, endroitsQuiCollent } from '../lib/endroits'
import { select, tap } from '../lib/haptic'
import type { Endroit } from '../lib/types'
import { IconeEndroit, PastilleEndroit } from './iconeEndroit'
import { BoutonAnnuler } from './gestes'
import { HauteurDouce, montrerDans, Volet, Etage } from './ui'
import { LIEU_VIDE, lieuCourt, lireLieu, type LieuSaisi } from '../lib/lieuEvenement'

const AUCUN: readonly Endroit[] = []
/** « Code postal ajouté » : le temps de s'apercevoir que ce n'est pas la bonne ville. */
const ANNULER_CP = 8000

/** Le lieu d'un événement : en tapant, une liste d'adresses et de lieux (gratuite) ; champ vide, les lieux déjà utilisés
 *  par la famille. Un toucher sur une suggestion la met dans le champ.
 *  `endroits` : nos adresses (« École », « Travail »), proposées d'un toucher à la place de l'adresse à taper.
 *  `onChoisi` : la suggestion qu'on vient de prendre dans la liste, avec son point (pour enregistrer une adresse).
 *  `sansIcone` : la ligne au-dessus a déjà son épingle (Elisa, 3 déc. : « redondance de l'icône épingle ») ;
 *  `remonter` : au toucher, le champ remonte en haut de la fiche, ses suggestions au-dessus du clavier. */
export const ChampLieu = memo(function ChampLieu({ value, onChange, placeholder, recents, autoFocus = false, endroits = AUCUN, onChoisi, label = 'Lieu', sansIcone = false, remonter = false, dansEnvie = false, surCarte = false }: {
  value: string; onChange: (v: string) => void; placeholder: string; recents: string[]; autoFocus?: boolean
  endroits?: readonly Endroit[]; onChoisi?: (s: Suggestion) => void; label?: string; sansIcone?: boolean; remonter?: boolean; dansEnvie?: boolean; surCarte?: boolean
}) {
  const [focus, setFocus] = useState(false)
  const [choisi, setChoisi] = useState(false)
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [cherche, setCherche] = useState(false)
  const [indisponible, setIndisponible] = useState(false)
  const [actif, setActif] = useState(-1)
  const listeId = useId()
  const champ = useRef<HTMLInputElement>(null)
  const cadre = useRef<HTMLDivElement>(null)
  const tape = useRef(false)
  // « valider » sur le clavier sans avoir choisi : la liste reste là, clavier rangé, pour toucher la bonne (Elisa, 17 déc. :
  // « trop brutal quand on appuie sur valider » : tout disparaissait, et l'adresse n'était pas prise)
  const [garde, setGarde] = useState(false)
  /** « valider » pendant la recherche : la réponse est prise dès qu'elle arrive, s'il n'y en a qu'une. */
  const attend = useRef(false)
  /** Ce à quoi la liste répond (pendant qu'on tape, celle d'avant reste : elle ne clignote plus). */
  const [repondu, setRepondu] = useState('')
  const bloc = useRef<HTMLDivElement>(null)
  const ouvert = (focus || garde) && !choisi && value.trim().length >= 3 && (!dansEnvie || tape.current)
  // ouvert depuis la fiche d'un événement : le clavier vient tout de suite (après l'arrivée du champ)
  useEffect(() => {
    if (!autoFocus) return
    const t = window.setTimeout(() => champ.current?.focus(), 120)
    return () => window.clearTimeout(t)
  }, [autoFocus])

  useEffect(() => {
    const q = value.trim()
    setActif(-1)
    setIndisponible(false)
    if (q.length < 3) {
      setSuggestions([])
      setRepondu('')
    }
    if (!ouvert) {
      setCherche(false)
      return
    }
    const ctrl = new AbortController()
    setCherche(true)
    const t = window.setTimeout(() => {
      const afficher = (liste: Suggestion[]) => {
        if (!ctrl.signal.aborted) setSuggestions(liste)
      }
      chercherAdresses(q, ctrl.signal, afficher)
        .then((liste) => {
          afficher(liste)
          if (ctrl.signal.aborted) return
          setRepondu(q)
          const s = attend.current ? laSeule(q, liste) : null
          attend.current = false
          if (s) prendre(s.texte, s)
        })
        .catch(() => { if (!ctrl.signal.aborted) (setIndisponible(true), setSuggestions([]), setRepondu(q)) })
        .finally(() => !ctrl.signal.aborted && setCherche(false))
    }, 220)
    return () => {
      ctrl.abort()
      window.clearTimeout(t)
    }
  }, [value, ouvert, dansEnvie]) // eslint-disable-line react-hooks/exhaustive-deps
  // la liste gardée se referme quand on touche ailleurs (au « clic », pas au toucher : rien ne bouge sous le doigt)
  useEffect(() => {
    if (!garde) return
    const ailleurs = (e: MouseEvent) => { if (!bloc.current?.contains(e.target as Node)) setGarde(false) }
    document.addEventListener('click', ailleurs)
    return () => document.removeEventListener('click', ailleurs)
  }, [garde])

  // Le clavier peut arriver avant ou après les résultats. Ne déplacer la fiche que si le bas est masqué.
  const defileALaMain = useRef(false)
  // pendant qu'on tape, la coche « localisée sur la carte » ne s'allume et ne s'éteint plus à chaque lettre (Elisa,
  // 14 déc. : « ça clignote ») : l'épingle reste, et la coche revient une fois l'adresse choisie ou le champ quitté
  const [edite, setEdite] = useState(false)
  useEffect(() => {
    const ligne = cadre.current
    const zone = ligne?.closest('.nidoo-sheet-scroll')
    if (!dansEnvie || !focus || choisi || !ligne || !zone) return
    const ajuster = () => {
      // on fait défiler la liste à la main pour voir toutes les adresses : la fiche ne se replace plus toute seule (Elisa,
      // 14 déc. : « quand on veut descendre pour voir toutes, ça saute ») ; elle se replacera quand on tapera de nouveau
      if (document.activeElement !== champ.current || defileALaMain.current) return
      const place = zone.getBoundingClientRect().bottom - ligne.getBoundingClientRect().bottom
      if (place < 135) montrerDans(ligne.closest('fieldset') ?? ligne, 'start')
    }
    const main = () => { defileALaMain.current = true }
    zone.addEventListener('touchmove', main, { passive: true })
    zone.addEventListener('wheel', main, { passive: true })
    ajuster()
    const suivi = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(ajuster)
    suivi?.observe(zone)
    return () => {
      suivi?.disconnect()
      zone.removeEventListener('touchmove', main)
      zone.removeEventListener('wheel', main)
    }
  }, [dansEnvie, focus, choisi, suggestions.length])
  useEffect(() => { defileALaMain.current = false }, [value, focus])
  useEffect(() => {
    if (actif >= 0) montrerDans(document.getElementById(`${listeId}-${actif}`), 'nearest', false)
  }, [actif, listeId])

  // une adresse tapée sans code postal (Elisa, 21 novembre : « détecter les codes postaux, pour ne pas se tromper
  // avec la même adresse dans deux villes ») : en quittant le champ, on cherche sa ville. Une seule : le code postal
  // s'ajoute tout seul (on peut annuler) ; plusieurs : « Dans quelle ville ? »
  const [villes, setVilles] = useState<Suggestion[]>([])
  const [ajoutCp, setAjoutCp] = useState<{ avant: string; apres: string; ville: string } | null>(null)
  const verifie = useRef('')
  useEffect(() => {
    if (!ajoutCp || focus) return
    const t = window.setTimeout(() => setAjoutCp(null), ANNULER_CP)
    return () => window.clearTimeout(t)
  }, [ajoutCp, focus])
  useEffect(() => {
    const q = value.trim()
    if (dansEnvie || focus || garde || choisi || !tape.current || !q || verifie.current === q || ajoutCp?.apres === value) return
    const ctrl = new AbortController()
    const t = window.setTimeout(() => {
      verifie.current = q
      void verifierAdresse(q, ctrl.signal).then((r) => {
        if (ctrl.signal.aborted || !r) return
        if (r.sure?.cp && r.sure.ville) {
          const apres = avecCodePostal(value, r.sure.cp, r.sure.ville)
          setAjoutCp({ avant: value, apres, ville: `${r.sure.cp} ${r.sure.ville}` })
          verifie.current = apres.trim()
          onChange(apres)
          onChoisi?.({ ...r.sure, texte: apres })
        } else if (r.choix.length > 1) setVilles(r.choix)
      })
    }, 350)
    return () => {
      ctrl.abort()
      window.clearTimeout(t)
    }
  }, [dansEnvie, focus, garde, choisi, value]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (focus) setVilles([])
  }, [focus])
  const choisirVille = (v: Suggestion) => {
    select()
    const apres = avecCodePostal(value, v.cp!, v.ville!)
    verifie.current = apres.trim()
    setVilles([])
    onChange(apres)
    onChoisi?.({ ...v, texte: apres })
    cadre.current?.animate?.([{ boxShadow: '0 0 0 3px rgba(112, 80, 213, 0.4)' }, { boxShadow: '0 0 0 3px rgba(112, 80, 213, 0)' }], { duration: 900, easing: 'ease-out' })
  }

  const prendre = (texte: string, suggestion?: Suggestion) => {
    select()
    // Dans la wishlist, le parent sépare le nom et l'adresse de l'établissement choisi.
    if (!dansEnvie || !suggestion || !onChoisi) onChange(texte)
    if (suggestion) onChoisi?.(suggestion)
    setChoisi(true)
    setGarde(false)
    setEdite(false)
    // le champ s'éclaire (sans être recréé : sur iPhone, le recréer pendant la saisie perdait le toucher)
    if (!dansEnvie) cadre.current?.animate?.([{ boxShadow: '0 0 0 3px rgba(112, 80, 213, 0.4)', transform: 'scale(1.015)' }, { boxShadow: '0 0 0 3px rgba(112, 80, 213, 0)', transform: 'none' }], { duration: 900, easing: 'ease-out' })
    champ.current?.blur()
  }
  /** La touche « valider » du clavier : la seule adresse possible est prise ; sinon la liste reste, pour choisir. */
  const valider = () => {
    const s = actif >= 0 ? suggestions[actif] : laSeule(value, suggestions)
    if (ouvert && s) return prendre(s.texte, s)
    attend.current = ouvert && cherche
    if (ouvert) setGarde(true)
    champ.current?.blur()
  }
  // Toucher une adresse la met dans le champ (Elisa, 21 novembre : « quand on clique sur une adresse ça ne la met
  // pas ») : on la prend dès qu'on lève le doigt (un vrai toucher, pas un glissé), sans attendre le « clic » d'iOS,
  // qui se perdait quand le clavier se fermait. On peut toujours faire défiler la liste en glissant dessus.
  const garder = (e: React.PointerEvent) => e.preventDefault() // effacer garde le clavier
  const appui = useRef<{ x: number; y: number } | null>(null)
  const pris = useRef(0)
  const toucher = (texte: string, suggestion?: Suggestion) => ({
    onPointerDown: (e: React.PointerEvent) => {
      appui.current = { x: e.clientX, y: e.clientY }
    },
    onPointerUp: (e: React.PointerEvent) => {
      const a = appui.current
      appui.current = null
      if (!a || Math.hypot(e.clientX - a.x, e.clientY - a.y) > 12) return
      pris.current = Date.now()
      prendre(texte, suggestion)
    },
    onPointerCancel: () => {
      appui.current = null
    },
    // le clavier ou un lecteur d'écran : le clic seul (pas deux fois après un toucher)
    onClick: () => {
      if (Date.now() - pris.current > 700) {
        prendre(texte, suggestion)
      }
    },
  })
  // nos adresses : toutes quand le champ est vide, celles dont le nom colle quand on tape (sauf celle déjà écrite)
  const nommee = endroits.length ? endroitNomme(value, endroits) : null
  const ecrite = nommee && cle(nommee.nom) === cle(value) ? nommee : null
  const noms = endroitsQuiCollent(value, endroits).filter((e) => e !== ecrite).slice(0, 6)
  // un lieu déjà utilisé qui est une de nos adresses a sa puce plus haut : pas deux fois
  const deja = recents.filter((r) => r.trim().toLowerCase() !== value.trim().toLowerCase() && !endroitNomme(r, endroits)).slice(0, 6)
  const Icone = ({ s }: { s: Suggestion }) => (s.genre === 'lieu' ? <Store size={17} strokeWidth={2.3} /> : s.genre === 'ville' ? <Building2 size={17} strokeWidth={2.3} /> : <MapPin size={17} strokeWidth={2.3} />)

  return (
    <div ref={bloc}>
      <div ref={cadre} className={dansEnvie
        ? 'flex items-center gap-2.5 rounded-[14px] text-brume focus-within:text-teinte'
        : 'flex items-center gap-2.5 rounded-[14px] bg-doux pl-3.5 pr-1 transition-shadow focus-within:shadow-[0_0_0_2px_rgba(112,80,213,0.35)]'}>
        {/* une de nos adresses écrite : sa pastille, comme sur la Carte (Elisa, 1er déc.) */}
        {dansEnvie ? (
          <span className="relative grid size-[18px] shrink-0 place-items-center" role="status">
            {surCarte && value.trim() && !edite ? (
              <span className="coche-saut adresse-localisee absolute grid h-[22px] w-[30px] place-items-center rounded-full bg-vert-doux text-vert-fonce">
                <Check size={16} strokeWidth={3.2} aria-hidden="true" />
                <span className="sr-only">Adresse localisée sur la carte</span>
              </span>
            ) : <MapPin size={18} aria-hidden="true" />}
          </span>
        ) : ecrite ? <PastilleEndroit nom={ecrite.nom} size={26} vivante /> : !sansIcone && <MapPin size={18} className="shrink-0 text-teinte" aria-hidden="true" />}
        <input
          ref={champ}
          className="h-12 min-w-0 flex-1 text-ellipsis bg-transparent text-corps text-encre outline-hidden placeholder:text-pale"
          placeholder={placeholder}
          maxLength={dansEnvie ? 160 : 200}
          value={value}
          onChange={(e) => {
            setChoisi(false)
            setEdite(true)
            if (dansEnvie && e.target.value !== value) setCherche(e.target.value.trim().length >= 3)
            setAjoutCp(null)
            setGarde(false)
            attend.current = false
            tape.current = true
            onChange(e.target.value)
          }}
          onFocus={() => {
            setFocus(true)
            // le clavier arrive : le champ remonte avec son titre (« Lieu »), ses suggestions restent visibles
            if (remonter) window.setTimeout(() => {
              if (document.activeElement === champ.current) montrerDans(cadre.current?.closest('[data-remonter]') ?? cadre.current, 'start')
            }, 320)
          }}
          // la liste reste un instant après avoir quitté le champ : le toucher en cours peut encore la prendre
          onBlur={() => window.setTimeout(() => { if (document.activeElement !== champ.current) { setFocus(false); setEdite(false) } }, 250)}
          enterKeyHint="done"
          autoComplete={dansEnvie ? 'off' : 'street-address'}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return
            if (ouvert && suggestions.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
              e.preventDefault()
              setActif((i) => e.key === 'ArrowDown' ? (i + 1) % suggestions.length : (i <= 0 ? suggestions.length : i) - 1)
            } else if (e.key === 'Enter') {
              e.preventDefault()
              valider()
            } else if (ouvert && e.key === 'Escape') {
              e.preventDefault()
              setGarde(false)
              setFocus(false)
              champ.current?.blur()
            }
          }}
          role={dansEnvie ? 'combobox' : undefined}
          aria-expanded={dansEnvie ? ouvert && suggestions.length > 0 : undefined}
          aria-controls={ouvert && suggestions.length ? listeId : undefined}
          aria-activedescendant={actif >= 0 && ouvert ? `${listeId}-${actif}` : undefined}
          aria-label={label}
          aria-autocomplete="list"
        />
        {value && (
          <button type="button" onPointerDown={garder} onClick={() => (tap(), onChange(''), setChoisi(false), champ.current?.focus())} aria-label={label === 'Lieu' ? 'Effacer le lieu' : `Effacer : ${label}`} className="presse anim-pop flex h-9 w-9 shrink-0 items-center justify-center">
            <span className="flex h-[19px] w-[19px] items-center justify-center rounded-full bg-[rgba(60,56,82,0.32)] text-white"><X size={11} strokeWidth={3.4} /></span>
          </button>
        )}
      </div>

      {/* nos adresses (Elisa, 26 novembre : « ne pas mettre l'adresse complète mais école ») : d'un toucher */}
      <Etage ouvert={!!(focus && !choisi && noms.length > 0)}>{focus && !choisi && noms.length > 0 && (
        <div className="mt-2">
          <p className="mb-1.5 flex items-center gap-1 px-1 text-note font-semibold text-brume"><Bookmark size={13} aria-hidden="true" /> Nos lieux</p>
          {/* une seule rangée, qui défile (deux lignes passaient sous le clavier) */}
          <div className="no-bar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-0.5">
            {noms.map((e, i) => (
              <button key={e.id} type="button" {...toucher(e.nom)} className="presse anim-pop flex shrink-0 items-center gap-1.5 rounded-full bg-doux py-1.5 pl-1.5 pr-3 text-note font-semibold text-encre" style={{ animationDelay: `${i * 35}ms` }}>
                {/* la même pastille que dans « Nos lieux » de la Carte (Elisa, 1er déc.) */}
                <PastilleEndroit nom={e.nom} size={26} />
                <span className="whitespace-nowrap">{e.nom}</span>
              </button>
            ))}
          </div>
        </div>
      )}</Etage>
      {/* une de nos adresses est écrite : son adresse en dessous, pour savoir de laquelle on parle */}
      <Etage ouvert={!!(!focus && ecrite?.adresse)}>{!focus && ecrite?.adresse && (
        <p className="mt-1.5 flex items-center gap-1.5 px-1 text-note text-brume">
          <IconeEndroit nom={ecrite.nom} size={14} />
          <span className="min-w-0 flex-1 truncate">{ecrite.adresse}</span>
        </p>
      )}</Etage>

      {/* champ vide : les lieux déjà utilisés par la famille */}
      <Etage ouvert={!!(focus && !value.trim() && deja.length > 0)}>{focus && !value.trim() && deja.length > 0 && (
        <div className="mt-2">
          <p className="mb-1.5 flex items-center gap-1 px-1 text-note font-semibold text-brume"><Clock size={13} aria-hidden="true" /> Déjà utilisés</p>
          <div className="no-bar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-0.5">
            {deja.map((r, i) => (
              <button key={r} type="button" {...toucher(r)} className="presse anim-pop max-w-[75%] shrink-0 truncate rounded-full bg-doux px-3 py-2 text-note font-semibold text-encre" style={{ animationDelay: `${i * 35}ms` }}>
                {r}
              </button>
            ))}
          </div>
        </div>
      )}</Etage>

      {/* le code postal trouvé tout seul */}
      <Volet ouvert={!focus && !!ajoutCp && ajoutCp.apres === value}>
        {ajoutCp && <p className="flex pt-1.5 items-center gap-1.5 px-1 text-note text-brume">
          <Check size={14} strokeWidth={2.8} className="text-vert-fonce" />
          <span className="min-w-0 flex-1 truncate">Code postal ajouté : <span className="font-semibold text-encre">{ajoutCp.ville}</span></span>
          <BoutonAnnuler dit={`Code postal ajouté : ${ajoutCp.ville}`} duree={ANNULER_CP} onClick={() => { verifie.current = ajoutCp.avant.trim(); onChange(ajoutCp.avant); setAjoutCp(null) }} />
        </p>}
      </Volet>
      {/* la même adresse dans plusieurs villes : laquelle ? */}
      <Volet ouvert={!focus && villes.length > 1} guider="contenu">
        <div className="mt-2 rounded-[14px] bg-peche-doux p-2.5" role="group" aria-label="Dans quelle ville ?">
          <p className="mb-1.5 px-1 text-note font-semibold text-peche-fonce">Cette adresse existe dans plusieurs villes : laquelle ?</p>
          <div className="flex flex-col gap-1.5">
            {villes.map((v, i) => (
              <button key={`${v.cp}${v.ville}`} type="button" onClick={() => choisirVille(v)} className="presse ligne-arrive-pop flex min-h-11 items-center gap-2.5 rounded-[12px] bg-carte px-3 text-left" style={{ animationDelay: `${i * 40}ms` }}>
                <span className="shrink-0 rounded-full bg-[#E3F0FF] px-2 py-0.5 text-note font-bold tabular-nums text-[#2F6FD6]">{v.cp}</span>
                <span className="min-w-0 flex-1 truncate text-sous font-semibold text-encre">{v.detail || v.ville}</span>
              </button>
            ))}
          </div>
        </div>
      </Volet>

      {/* en tapant : adresses et lieux */}
      {dansEnvie && focus && !choisi && value.trim().length < 3 && <p className="pb-2 pl-7 text-note text-brume">Tape au moins 3 caractères pour rechercher.</p>}
      <Volet ouvert={ouvert && (cherche || suggestions.length > 0 || !!repondu)}>
        <div className={dansEnvie ? 'border-t border-trait' : 'pt-2'}>
          <HauteurDouce className={dansEnvie ? '' : 'rounded-[14px] bg-carte shadow-[inset_0_0_0_1px_rgba(60,56,82,0.1)]'}>
            {/* clavier rangé sans avoir choisi : on dit quoi faire */}
            {garde && suggestions.length > 1 && <p role="status" className={`anim-fondu pb-0.5 pt-2.5 text-note font-semibold text-teinte-fonce ${dansEnvie ? 'px-1' : 'px-4'}`}>Laquelle ? Touche la bonne.</p>}
            <div id={listeId} role="listbox" aria-label="Suggestions de lieux" aria-busy={cherche && !suggestions.length}>
              {suggestions.map((s, i) => (
                <button
                  key={s.texte}
                  id={`${listeId}-${i}`}
                  type="button"
                  role="option"
                  tabIndex={dansEnvie ? -1 : undefined}
                  aria-selected={actif === i}
                  {...toucher(s.texte, s)}
                  className={`presse-ligne anim-fondu flex min-h-11 w-full items-center gap-3 text-left aria-selected:bg-teinte-doux ${dansEnvie ? 'rounded-xl px-1' : 'pl-4'}`}
                  style={{ animationDelay: `${i * 25}ms` }}
                >
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${dansEnvie ? 'bg-teinte-doux text-teinte-fonce' : s.genre === 'lieu' ? 'bg-peche-doux text-peche-fonce' : 'bg-[#E3F0FF] text-[#2F6FD6]'}`}>
                    <Icone s={s} />
                  </span>
                  <span className={`min-w-0 flex-1 ${dansEnvie ? 'py-2' : 'py-2.5 pr-4'} ${i < suggestions.length - 1 ? 'border-b border-trait' : ''}`}>
                    <span className={dansEnvie ? 'block text-sous font-semibold wrap-anywhere' : 'line-clamp-2 wrap-break-word text-corps leading-snug'}>{s.titre}</span>
                    {(s.detail || s.cp) && (
                      <span className="mt-px flex items-center gap-1.5 text-note text-brume">
                        {s.cp && s.genre !== 'ville' && <span className={`shrink-0 rounded-full px-1.5 text-mini font-bold tabular-nums leading-[18px] ${dansEnvie ? 'bg-teinte-doux text-teinte-fonce' : 'bg-[#E3F0FF] text-[#2F6FD6]'}`}>{s.cp}</span>}
                        <span className={dansEnvie ? 'min-w-0 wrap-anywhere' : 'min-w-0 truncate'}>{s.genre === 'lieu' && s.cp ? s.detail.replace(`${s.cp} `, '') : s.detail}</span>
                      </span>
                    )}
                  </span>
                </button>
              ))}
            </div>
            {!suggestions.length && (cherche || !repondu ? (
              <p role="status" className={`flex items-center gap-2 py-3 text-note text-brume ${dansEnvie ? 'pl-7' : 'px-4'}`}>
                <span className="points-attente" aria-hidden="true"><i /><i /><i /></span> {dansEnvie ? 'Recherche en cours…' : 'Je cherche…'}
              </p>
            ) : (
              <p role="status" className={`py-3 text-note text-brume text-pretty ${dansEnvie ? 'pl-7' : 'px-4'}`}>
                {indisponible ? 'Recherche indisponible. Tu peux saisir l’adresse toi-même.' : 'Aucun résultat. Vérifie le nom de la rue ou précise la ville.'}
              </p>
            ))}
            {suggestions.length > 0 && <p className={`border-t border-trait py-1.5 text-mini text-brume ${dansEnvie ? 'px-2' : 'px-4'}`}>
              {dansEnvie ? 'Géoplateforme (IGN) · © OpenStreetMap' : 'Adresses : Géoplateforme (IGN) · Lieux : © OpenStreetMap'}
            </p>}
          </HauteurDouce>
        </div>
      </Volet>
    </div>
  )
})

/** Le lieu d'un événement en trois champs (Elisa, 3 déc.) : son nom, son adresse (cherchée dans la liste), un
 *  complément (résidence, étage) qui ne se perd plus quand on choisit une adresse ; et, d'un toucher, un de nos lieux
 *  ou un lieu déjà utilisé. Un nom seul (« Chez Mamie ») suffit : il n'y aura simplement pas d'itinéraire. */
export function ChampsLieu({ valeur, onChange, endroits, deja, onValider, placeholderNom = 'Ex. : Chez Mamie' }: {
  valeur: LieuSaisi
  onChange: (l: LieuSaisi) => void
  endroits: readonly Endroit[]
  /** les lieux déjà utilisés par la famille (le texte gardé), les plus récents d'abord */
  deja: readonly string[]
  onValider?: () => void
  placeholderNom?: string
}) {
  const ecrit = !!(valeur.nom.trim() || valeur.adresse.trim() || valeur.complement.trim())
  // un de nos lieux choisi par son nom : son adresse se lit en gris dans le champ de l'adresse
  const nomme = endroitNomme(valeur.nom, endroits)
  const prises = new Set(endroits.map((e) => cle(e.nom)))
  const anciens = deja.filter((t) => !prises.has(cle(lieuCourt(t)))).slice(0, 6)
  const champ = 'h-11 w-full rounded-[12px] bg-doux px-3.5 text-corps text-encre outline-hidden transition-shadow placeholder:text-pale focus:shadow-[0_0_0_2px_rgba(112,80,213,0.35)]'
  const etiquette = 'mb-1 block px-0.5 text-note font-semibold text-brume'
  return (
    <div>
      <label className="block">
        <span className={etiquette}>Nom du lieu</span>
        <input value={valeur.nom} onChange={(e) => onChange({ ...valeur, nom: e.target.value })} maxLength={60} enterKeyHint="next" placeholder={placeholderNom} className={champ} />
      </label>
      <div className="mt-2.5">
        <span className={etiquette} aria-hidden="true">Adresse</span>
        <ChampLieu
          value={valeur.adresse}
          onChange={(adresse) => onChange({ ...valeur, adresse })}
          placeholder={nomme?.adresse ?? 'Rechercher une adresse'}
          recents={[]}
          label="Adresse"
          sansIcone
          remonter
        />
      </div>
      <label className="mt-2.5 block">
        <span className={etiquette}>Complément d’adresse</span>
        <input value={valeur.complement} onChange={(e) => onChange({ ...valeur, complement: e.target.value })} maxLength={80} enterKeyHint="done" placeholder="Résidence, étage, appartement…" className={champ} />
      </label>
      {(endroits.length > 0 || anciens.length > 0) && (
        <div className="mt-3">
          <p className="mb-1.5 flex items-center gap-1 px-0.5 text-note font-semibold text-brume"><Bookmark size={13} aria-hidden="true" /> Choisir un lieu enregistré</p>
          <div className="no-bar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-0.5">
            {endroits.map((e) => {
              const on = cle(valeur.nom) === cle(e.nom)
              return (
                <button key={e.id} type="button" aria-pressed={on} onClick={() => (select(), onChange({ nom: e.nom, adresse: '', complement: valeur.complement }))} className={`presse flex shrink-0 items-center gap-1.5 rounded-full py-1.5 pl-1.5 pr-3 text-note font-semibold ${on ? 'bg-teinte-doux text-teinte-fonce shadow-[inset_0_0_0_1.5px_#7050D5]' : 'bg-doux text-encre'}`}>
                  <PastilleEndroit nom={e.nom} size={26} />
                  <span className="whitespace-nowrap">{e.nom}</span>
                </button>
              )
            })}
            {anciens.map((t) => (
              <button key={t} type="button" onClick={() => (select(), onChange(lireLieu(t)))} className="presse max-w-[70%] shrink-0 truncate rounded-full bg-doux px-3 py-2 text-note font-semibold text-encre">
                <Clock size={12} strokeWidth={2.6} className="-mt-0.5 mr-1 inline text-brume" aria-hidden="true" />
                {lieuCourt(t)}
              </button>
            ))}
          </div>
        </div>
      )}
      {(onValider || ecrit) && (
        <div className="mt-3 flex items-center justify-between gap-2">
          {ecrit ? (
            <button type="button" onClick={() => (tap(), onChange({ ...LIEU_VIDE }))} className="presse min-h-11 px-1 text-sous font-semibold text-brume">Effacer</button>
          ) : <span />}
          {onValider && (
            <button type="button" onClick={() => (tap(), onValider())} className="presse flex min-h-11 items-center gap-1.5 rounded-full bg-teinte-doux px-4 text-sous font-bold text-teinte-fonce">
              <Check size={16} strokeWidth={3} aria-hidden="true" /> Valider le lieu
            </button>
          )}
        </div>
      )}
    </div>
  )
}
