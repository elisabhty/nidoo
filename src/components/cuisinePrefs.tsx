// Les questions de la cuisine (Elisa, 14 déc., d'après les applis de menus) : une question par écran, une barre qui
// avance, de grandes réponses à cocher, un seul bouton en bas dont le texte suit la réponse (« Aucune allergie » tant
// que rien n'est coché, « Continuer » ensuite). Pour qui on cuisine, les régimes, les allergies, les aliments à éviter,
// les appareils, le style (dont le batch cooking). Les réponses sont partagées avec la famille (lib/cuisine.ts).
import { moinsDe } from '../lib/reperesRecettes'
import { Baby, Blend, Carrot, Check, ChevronDown, ChevronLeft, CookingPot, Fish, Flame, Ham, MilkOff, Minus, PiggyBank, Plus, Salad, Scale, Search, Smile, Sprout, Users, WheatOff, Wind, X, Zap } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { animationsCalmes } from '../lib/fete'
import { select, success, tap } from '../lib/haptic'
import { cle } from '../lib/courses'
import { ALLERGENES, APPAREILS, estLibre, EVITER, labelEviter, libre, nomAllergie, REGIMES_MAISON, useCuisine, type Appareil, type PrefsCuisine, type Style } from '../lib/cuisine'
import { LES_RECETTES } from '../lib/recettes'
import type { Regime } from '../lib/regimes'
import { useHome } from '../lib/store'
import { AllergiesParPersonne } from './allergies'
import { Repli } from './gestes'
import { Btn, Etage } from './ui'

const ICONE_REGIME: Partial<Record<Regime, ReactNode>> = {
  vegetarien: <Carrot />, vegan: <Sprout />, pescetarien: <Fish />, sansporc: <Ham />, sansgluten: <WheatOff />, sanslactose: <MilkOff />, grossesse: <Baby />, lowcarb: <Scale />,
}
const ICONE_APPAREIL: Record<Appareil, ReactNode> = { four: <Flame />, mixeur: <Blend />, friteuse: <Wind /> }
const STYLES: { key: Style | 'batch'; label: string; aide: string; icone: ReactNode }[] = [
  { key: 'equilibre', label: 'Repas équilibrés', aide: 'Poisson 2 fois, légumineuses, viande rouge sans excès', icone: <Salad /> },
  { key: 'rapide', label: 'Rapide en semaine', aide: '30 min au plus du lundi au vendredi', icone: <Zap /> },
  { key: 'budget', label: 'Petit budget', get aide() { return `${moinsDe(2)} par personne` }, icone: <PiggyBank /> },
  { key: 'enfants', label: 'Les enfants adorent', aide: 'Rien de piquant, des plats simples', icone: <Smile /> },
  { key: 'batch', label: 'Batch cooking', aide: 'Cuisiner le dimanche pour toute la semaine', icone: <CookingPot /> },
]

/** Une réponse à cocher : son icône, son nom (et une ligne d'aide), le rond qui se remplit. */
function Reponse({ on, onClick, icone, label, aide, petit = false }: { on: boolean; onClick: () => void; icone?: ReactNode; label: string; aide?: string; petit?: boolean }) {
  return (
    <button type="button" role="checkbox" aria-checked={on} onClick={() => (select(), onClick())}
      className={`presse choix-pop flex w-full items-center gap-3 rounded-[18px] bg-carte text-left transition-shadow duration-200 ${petit ? 'min-h-[54px] px-3.5 py-2 max-[385px]:gap-2 max-[350px]:gap-1.5 max-[350px]:pl-3 max-[350px]:pr-2.5' : 'min-h-[62px] px-4 py-2.5'} ${on ? 'shadow-[inset_0_0_0_2px_#6840CC]' : 'shadow-[inset_0_0_0_1.5px_rgba(60,56,82,0.13)]'}`}>
      {icone && <span className={`grid h-6 w-6 shrink-0 place-items-center [&>svg]:h-[22px] [&>svg]:w-[22px] ${on ? 'text-teinte' : 'text-encre'}`} aria-hidden="true">{icone}</span>}
      <span className="min-w-0 flex-1">
        <span className={`block font-bold leading-snug ${petit ? 'text-[15px] max-[385px]:text-[14.5px] max-[350px]:text-[13.5px]' : 'text-[16.5px]'}`}>{label}</span>
        {aide && <span className="mt-0.5 block text-note leading-snug text-brume">{aide}</span>}
      </span>
      <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full transition-colors duration-200 ${petit ? 'max-[350px]:h-5 max-[350px]:w-5' : ''} ${on ? 'bg-teinte text-white' : 'shadow-[inset_0_0_0_1.5px_rgba(60,56,82,0.25)]'}`} aria-hidden="true">
        {on && <Check size={14} strokeWidth={3.2} />}
      </span>
    </button>
  )
}

/** Un nombre qu'on monte et qu'on descend (les adultes, les enfants). */
function Compteur({ icone, label, aide, n, min, set }: { icone: ReactNode; label: string; aide: string; n: number; min: number; set: (n: number) => void }) {
  const rond = 'presse grid h-12 w-12 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce disabled:opacity-35'
  return (
    <div className="flex items-center gap-3 rounded-[20px] bg-carte p-3.5 shadow-carte">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-neutre text-encre [&>svg]:h-[22px] [&>svg]:w-[22px]" aria-hidden="true">{icone}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16.5px] font-bold leading-snug">{label}</span>
        <span className="block text-note text-brume">{aide}</span>
      </span>
      <button type="button" className={rond} disabled={n <= min} onClick={() => (select(), set(n - 1))} aria-label={`${label} : un de moins`}><Minus size={20} strokeWidth={2.8} /></button>
      <span key={n} className="anim-pop min-w-8 whitespace-nowrap text-center font-rond text-[28px] font-bold tabular-nums text-teinte-fonce" aria-live="polite" aria-label={`${n} ${label.toLowerCase()}`}>{n}</span>
      <button type="button" className={rond} disabled={n >= 12} onClick={() => (select(), set(n + 1))} aria-label={`${label} : un de plus`}><Plus size={20} strokeWidth={2.8} /></button>
    </div>
  )
}

/** Les réponses à cocher d'une question (régimes, allergies, aliments à éviter) : dans les questions de la cuisine, et à
 *  l'accueil d'une maison (Elisa, 17 déc. : « demander les préférences de la maison au niveau des plats, allergies »). */
export function ReponsesCuisine({ etape, p, setP, compact = false }: { /** les régimes sur deux colonnes, comme les allergies (la page en pose une autre dessous) */ compact?: boolean; etape: 'regimes' | 'allergies' | 'eviter'; p: PrefsCuisine; setP: (f: (x: PrefsCuisine) => PrefsCuisine) => void }) {
  const basculer = <K extends 'regimes' | 'allergies' | 'eviter'>(k: K, v: PrefsCuisine[K][number]) =>
    setP((x) => ({ ...x, [k]: (x[k] as unknown[]).includes(v) ? (x[k] as unknown[]).filter((y) => y !== v) : [...(x[k] as unknown[]), v] }))

  // « Autre aliment » : on cherche dans les ingrédients des recettes
  const [q, setQ] = useState('')
  const ingredients = useMemo(() => [...new Set(LES_RECETTES.filter((r) => r.cat !== 'liste').flatMap((r) => r.ingredients.map((x) => x.nom)))].sort((a, b) => a.localeCompare(b, 'fr')), [])
  const idees = useMemo(() => {
    const m = cle(q)
    if (m.length < 2) return []
    const deja = new Set(p.eviter.filter(estLibre).map((k) => cle(labelEviter(k))))
    return ingredients.filter((n) => cle(n).includes(m) && !deja.has(cle(n))).slice(0, 5)
  }, [q, ingredients, p.eviter])
  const ajouterLibre = (nom: string) => {
    if (!nom.trim()) return
    select()
    setP((x) => (x.eviter.some((k) => cle(labelEviter(k)) === cle(nom)) ? x : { ...x, eviter: [...x.eviter, libre(nom)] }))
    setQ('')
  }

  return (
    <>
      {etape === 'regimes' && (
        <div className={compact ? 'grid grid-cols-2 gap-2.5' : 'space-y-2.5'} role="group" aria-label="Régimes">
          {REGIMES_MAISON.map((r) => (
            <Reponse key={r.key} petit={compact} on={p.regimes.includes(r.key)} onClick={() => basculer('regimes', r.key)} icone={compact ? undefined : ICONE_REGIME[r.key]} label={r.label}
              aide={r.key === 'grossesse' && !compact ? 'Sans les aliments à éviter enceinte' : undefined} />
          ))}
        </div>
      )}

      {etape === 'allergies' && (
        <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Allergies">
          {ALLERGENES.map((a) => <Reponse key={a.key} petit on={p.allergies.includes(a.key)} onClick={() => basculer('allergies', a.key)} label={a.label} />)}
        </div>
      )}

      {etape === 'eviter' && (
        <>
          <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Aliments à éviter">
            {EVITER.map((a) => <Reponse key={a.key} petit on={p.eviter.includes(a.key)} onClick={() => basculer('eviter', a.key)} label={a.label} />)}
            {p.eviter.filter(estLibre).map((k) => <Reponse key={k} petit on onClick={() => basculer('eviter', k)} label={labelEviter(k)} />)}
          </div>
          <div className="relative mt-3">
            <Search size={18} strokeWidth={2.5} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brume" aria-hidden="true" />
            <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={30} enterKeyHint="done" autoComplete="off" autoCorrect="off" placeholder="Un autre aliment…" aria-label="Chercher un autre aliment à éviter"
              onKeyDown={(e) => { if (e.key === 'Enter' && q.trim()) (e.preventDefault(), ajouterLibre(idees[0] ?? q)) }}
              className="h-[54px] w-full rounded-[18px] bg-carte pl-11 pr-4 text-[16px] font-semibold shadow-[inset_0_0_0_1.5px_rgba(60,56,82,0.13)] outline-hidden placeholder:font-medium placeholder:text-brume focus:shadow-[inset_0_0_0_2px_#6840CC]" />
          </div>
          {q.trim().length >= 2 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {idees.map((n) => (
                <button key={n} type="button" onClick={() => ajouterLibre(n)} className="presse flex min-h-10 items-center gap-1.5 rounded-full bg-teinte-doux px-3.5 text-note font-bold text-teinte-fonce">
                  <Plus size={14} strokeWidth={3} aria-hidden="true" />{n}
                </button>
              ))}
              {!idees.some((n) => cle(n) === cle(q)) && (
                <button type="button" onClick={() => ajouterLibre(q)} className="presse flex min-h-10 items-center gap-1.5 rounded-full bg-neutre px-3.5 text-note font-bold text-encre">
                  <Plus size={14} strokeWidth={3} aria-hidden="true" />« {q.trim()} »
                </button>
              )}
            </div>
          )}
        </>
      )}
    </>
  )
}

const ETAPES = ['qui', 'regimes', 'allergies', 'eviter', 'appareils', 'style'] as const
export type EtapeCuisine = (typeof ETAPES)[number]
type Etape = EtapeCuisine
const ONGLETS: Record<Etape, string> = { qui: 'Pour qui', regimes: 'Régimes', allergies: 'Allergies', eviter: 'À éviter', appareils: 'Cuisine', style: 'Style' }

/** Les allergies, dans les préférences de la maison (Elisa, 25 déc. : « c'est à mettre dans les préférences de la maison ») :
 *  qui a quoi, depuis la fiche de chacun ; dessous, repliées, celles qu'on note pour tous sans dire qui. */
function EtapeAllergies({ p, setP }: { p: PrefsCuisine; setP: (f: (x: PrefsCuisine) => PrefsCuisine) => void }) {
  const [ouvert, setOuvert] = useState(p.allergies.length > 0)
  const suite = useRef<HTMLDivElement>(null)
  return (
    <>
      <AllergiesParPersonne />
      <button type="button" aria-expanded={ouvert} onClick={() => { select(); setOuvert((v) => !v); if (!ouvert) window.setTimeout(() => suite.current?.scrollIntoView({ behavior: animationsCalmes() ? 'auto' : 'smooth', block: 'start' }), 360) }}
        className="presse mt-5 flex min-h-12 w-full items-center gap-2 px-1 text-left">
        <span className="min-w-0 flex-1"><span className="block text-sous font-bold">Pour toute la maison</span><span className="block text-note text-brume">{p.allergies.length ? p.allergies.map(nomAllergie).join(', ') : 'Écarter un aliment sans dire pour qui'}</span></span>
        <ChevronDown size={20} strokeWidth={2.5} className={`shrink-0 text-brume transition-transform duration-300 ${ouvert ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <Repli ferme={!ouvert}><div ref={suite} className="scroll-mt-3 pt-2"><ReponsesCuisine etape="allergies" p={p} setP={setP} /></div></Repli>
    </>
  )
}

/** `etape` : on vient changer une réponse (depuis un filtre de « Ma semaine ») : la question s'ouvre directement, les
 *  autres sont à un toucher (les onglets du haut) et le bouton enregistre. Sans `etape` : le parcours, une question
 *  après l'autre. */
export function QuestionsCuisine({ depart, premiere, etape: etapeDepart, onClose, onFini }: { depart: PrefsCuisine; premiere: boolean; etape?: EtapeCuisine; onClose: () => void; onFini: (p: PrefsCuisine) => void }) {
  const { state, api } = useHome()
  const { fiches } = useCuisine(api, state.family.id)
  const notees = fiches.filter((f) => !f.masquee && f.statut === 'liste').length
  const edition = !!etapeDepart
  const [p, setP] = useState<PrefsCuisine>(depart)
  const [i, setI] = useState(etapeDepart ? ETAPES.indexOf(etapeDepart) : 0)
  const [sens, setSens] = useState<1 | -1>(1)
  const etape: Etape = ETAPES[i]
  const titre = useRef<HTMLHeadingElement>(null)
  const corps = useRef<HTMLDivElement>(null)
  useEffect(() => {
    titre.current?.focus({ preventScroll: true })
    corps.current?.scrollTo({ top: 0 })
  }, [i])
  const basculer = <K extends 'appareils' | 'styles'>(k: K, v: PrefsCuisine[K][number]) =>
    setP((x) => ({ ...x, [k]: (x[k] as unknown[]).includes(v) ? (x[k] as unknown[]).filter((y) => y !== v) : [...(x[k] as unknown[]), v] }))
  const suite = () => {
    if (!edition && i < ETAPES.length - 1) {
      tap()
      setSens(1)
      setI(i + 1)
    } else {
      success()
      onFini({ ...p, fait: true })
    }
  }
  const retour = () => {
    tap()
    if (i === 0 || edition) return onClose()
    setSens(-1)
    setI(i - 1)
  }

  const QUESTIONS: Record<Etape, { titre: string; sous: string; bouton: string }> = {
    qui: { titre: 'Pour qui cuisines-tu ?', sous: 'Les portions et les courses s’adaptent, et les plats aussi quand il y a des enfants.', bouton: 'Continuer' },
    regimes: { titre: 'Des régimes particuliers ?', sous: 'Nidoo ne proposera que des plats qui conviennent.', bouton: p.regimes.length ? 'Continuer' : 'Aucun régime' },
    allergies: { titre: 'Des allergies ?', sous: 'Nidoo écarte les plats qui en contiennent. Vérifie toujours les étiquettes : les marques varient.', bouton: p.allergies.length + fiches.length ? 'Continuer' : 'Passer' },
    eviter: { titre: 'Des aliments à éviter ?', sous: 'Ce que vous n’aimez pas ou ne mangez pas. Plusieurs choix possibles.', bouton: p.eviter.length ? 'Continuer' : 'On mange de tout' },
    appareils: { titre: 'Qu’as-tu dans ta cuisine ?', sous: 'Tout est coché : décoche ce que tu n’as pas.', bouton: 'Continuer' },
    style: { titre: 'Vos repas, plutôt…', sous: 'Plusieurs choix possibles.', bouton: premiere ? 'Composer ma semaine' : 'Enregistrer' },
  }
  const Q = QUESTIONS[etape]
  const personnes = p.adultes + p.enfants + p.petits
  const onglets = useRef<HTMLDivElement>(null)
  useEffect(() => {
    onglets.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: animationsCalmes() ? 'auto' : 'smooth' })
  }, [i])

  // ce qui est choisi dans chaque onglet : les régimes, les allergies, les aliments écartés, les appareils qu'on n'a pas,
  // les styles (et le batch) ; « Pour qui » n'a pas de compteur
  const compte: Record<Etape, number> = { qui: 0, regimes: p.regimes.length, allergies: p.allergies.length + notees, eviter: p.eviter.length, appareils: 3 - Math.min(3, p.appareils.length), style: p.styles.length + (p.batch ? 1 : 0) }
  return (
    <div data-sortie="fondu" role="dialog" aria-modal="true" aria-label="Les préférences cuisine de la maison" className="anim-fondu absolute inset-0 z-[70] flex flex-col bg-fond" style={{ paddingTop: 'var(--sat)' }}>
      <div className="flex shrink-0 items-center gap-3.5 px-5 pb-1 pt-3">
        <button type="button" onClick={retour} aria-label={i === 0 || edition ? 'Fermer' : 'Question précédente'} className="presse grid h-11 w-11 shrink-0 place-items-center rounded-full bg-neutre text-encre">
          {i === 0 || edition ? <X size={20} strokeWidth={2.6} /> : <ChevronLeft size={22} strokeWidth={2.6} />}
        </button>
        {edition ? (
          <p className="flex-1 text-center font-rond text-[17px] font-bold">Préférences repas</p>
        ) : (
          <div className="h-[6px] flex-1 overflow-hidden rounded-full bg-neutre" role="progressbar" aria-label="Questions" aria-valuemin={1} aria-valuemax={ETAPES.length} aria-valuenow={i + 1}>
            <div className="h-full rounded-full bg-teinte transition-[width] duration-300 ease-out" style={{ width: `${((i + 1) / ETAPES.length) * 100}%` }} />
          </div>
        )}
        <span className="w-11 shrink-0 text-right text-note font-bold tabular-nums text-brume" aria-hidden="true">{edition ? '' : `${i + 1}/${ETAPES.length}`}</span>
      </div>
      {/* on change une réponse : toutes les questions, à un toucher */}
      {edition && (
        <div ref={onglets} role="tablist" aria-label="Questions" className="no-bar flex shrink-0 gap-1.5 overflow-x-auto px-5 pb-1 pt-2">
          {ETAPES.map((e, k) => (
            <button key={e} type="button" role="tab" aria-selected={k === i} onClick={() => { select(); setSens(k > i ? 1 : -1); setI(k) }}
              className={`presse flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-note font-bold transition-colors duration-200 ${k === i ? 'bg-teinte text-white' : 'bg-neutre text-encre'}`}>
              {ONGLETS[e]}
              {/* combien de choix sont faits dans cet onglet (maquette d'Elisa, 14 déc.) */}
              {compte[e] > 0 && <span className={`grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[11px] font-bold tabular-nums leading-none ${k === i ? 'bg-white/25 text-white' : 'bg-teinte-doux text-teinte-fonce'}`} aria-label={`${compte[e]} choisi${compte[e] > 1 ? 's' : ''}`}>{compte[e]}</span>}
            </button>
          ))}
        </div>
      )}

      <div ref={corps} className="no-bar min-h-0 flex-1 overflow-y-auto px-5 pb-6">
        <div key={etape} className={sens === 1 ? 'question-suite' : 'question-retour'}>
          <h1 ref={titre} tabIndex={-1} className="mt-4 font-rond text-[29px] font-bold leading-[1.12] tracking-[-0.01em] outline-hidden">{Q.titre}</h1>
          <p className="mt-2 text-sous leading-snug text-brume">{Q.sous}</p>

          {etape === 'qui' && (
            <div className="mt-6 space-y-3">
              <Compteur icone={<Users />} label="Adultes" aide="Et les ados" n={p.adultes} min={1} set={(n) => setP((x) => ({ ...x, adultes: n }))} />
              <Compteur icone={<Smile />} label="Enfants" aide="De 4 à 10 ans" n={p.enfants} min={0} set={(n) => setP((x) => ({ ...x, enfants: n }))} />
              <Compteur icone={<Baby />} label="Tout-petits" aide="De 1 à 3 ans" n={p.petits} min={0} set={(n) => setP((x) => ({ ...x, petits: n }))} />
              {/* ce que ça change, dit tout de suite */}
              <Etage ouvert={!!(p.enfants + p.petits > 0)}>{p.enfants + p.petits > 0 && (
                <p key={p.petits > 0 ? 'petits' : 'enfants'} className="anim-fondu rounded-[16px] bg-teinte-doux px-3.5 py-3 text-note font-semibold leading-snug text-teinte-fonce">
                  {p.petits > 0
                    ? 'Avec un tout-petit : rien de piquant ni de cru, pas d’alcool, et pas de fruits à coque entiers. Sa part est toute petite.'
                    : 'Avec des enfants : rien de piquant ni de cru, pas d’alcool. Ils mangent une plus petite part.'}
                </p>
              )}</Etage>
              <p className="px-1 pt-1 text-note leading-snug text-brume">
                {personnes === 1 ? 'Chaque plat est prévu pour une personne.' : `Chaque plat est prévu pour ${personnes} personnes.`} Tu pourras changer pour un repas (des invités, un absent). Un bébé de moins d’un an ? Ses recettes sont dans Recettes, genre « Bébé », par âge.
              </p>
            </div>
          )}

          {etape === 'allergies' && <div className="mt-6"><EtapeAllergies p={p} setP={setP} /></div>}
          {(etape === 'regimes' || etape === 'eviter') && <div className="mt-6"><ReponsesCuisine etape={etape} p={p} setP={setP} /></div>}

          {etape === 'appareils' && (
            <div className="mt-6 space-y-2.5" role="group" aria-label="Appareils">
              {APPAREILS.map((a) => <Reponse key={a.key} on={p.appareils.includes(a.key)} onClick={() => basculer('appareils', a.key)} icone={ICONE_APPAREIL[a.key]} label={a.label} aide={a.aide} />)}
              <p className="px-1 pt-1 text-note leading-snug text-brume">Les plaques de cuisson, on compte dessus.</p>
            </div>
          )}

          {etape === 'style' && (
            <div className="mt-6 space-y-2.5" role="group" aria-label="Style des repas">
              {STYLES.map((s) => (
                <Reponse key={s.key} icone={s.icone} label={s.label} aide={s.aide}
                  on={s.key === 'batch' ? p.batch : p.styles.includes(s.key)}
                  onClick={() => (s.key === 'batch' ? setP((x) => ({ ...x, batch: !x.batch })) : basculer('styles', s.key))} />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="shrink-0 border-t border-trait bg-fond px-5 pt-3" style={{ paddingBottom: 'calc(var(--sab) + 14px)' }}>
        <Btn onClick={suite}>{edition ? 'Enregistrer' : Q.bouton}</Btn>
      </div>
    </div>
  )
}
