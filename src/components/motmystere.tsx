import { Check, Clock, Share } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { COULEURS_MOT, dejaPartage, MOT_DEFI, texteGrilleMot } from '../lib/defisFil'
import { select, success, tap, warn } from '../lib/haptic'
import { MOT_ESSAIS, motBravo, motPresque, msAvantMot, texteAvantMot, type MotLigne, type MotMoi } from '../lib/parties'
import { useHome } from '../lib/store'
import { animationsCalmes } from '../lib/fete'
import { retenirEnvols } from '../lib/envol'
import { errorText, todayKey } from '../lib/util'
import { Avatar, Page } from './ui'
import { VictoirePanda } from './victoire'
import { CompteurEtoiles } from './stars'

// Le mot mystère du jour : le même mot de 5 lettres pour toute la famille, 6 essais.
// Chacun voit ses lettres ; de la famille, on ne voit que les couleurs (pour ne rien dévoiler).

const COULEUR = COULEURS_MOT
const RANGEES = ['AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN']
const ECART = 6
/** au plus petit (iPhone SE et texte agrandi) : en dessous, la page défile plutôt que de devenir illisible */
const CASE_MIN = 26
const LEGENDE = { '2': 'bien placée', '1': 'ailleurs', '0': 'absente' } as const

/** Tout tient dans l'écran, sans défiler (Elisa, 27 nov. : « tout doit tenir dans l'écran » ; 22 déc. : « il faut que
 *  tout rentre dans une page », la famille comprise) : la page est une colonne, la grille prend ce que les autres
 *  laissent, ses cases rapetissent s'il le faut. */
function useTaillesQuiTiennent() {
  const zone = useRef<HTMLDivElement>(null)
  const [t, setT] = useState({ largeur: 280, touche: 46 })
  useLayoutEffect(() => {
    const z = zone.current
    if (!z) return
    const ajuster = () => {
      const ecran = z.closest('[role=dialog]')?.clientHeight ?? window.innerHeight
      const parLaHauteur = ((z.clientHeight - 5 * ECART) / 6) * 5 + 4 * ECART
      setT({ largeur: Math.floor(Math.max(CASE_MIN * 5 + 4 * ECART, Math.min(320, z.clientWidth * 0.8, parLaHauteur))), touche: ecran < 620 ? 38 : ecran < 740 ? 42 : 48 })
    }
    ajuster()
    const ro = new ResizeObserver(ajuster)
    ro.observe(z)
    return () => ro.disconnect()
  }, [])
  return { zone, ...t }
}

/** Mes lettres du jour, gardées d'une ouverture à l'autre : la grille arrive complète, sans ses couleurs toutes nues d'abord. */
let gardees: { cle: string; moi: MotMoi } | null = null

export function useMotMoi() {
  const { state, api } = useHome()
  const cle = `${state.family.id}·${state.me.id}·${todayKey()}`
  const [moi, setMoi] = useState<MotMoi | null>(() => (gardees?.cle === cle ? gardees.moi : null))
  const ligne = state.mot.find((l) => l.member_id === state.me.id)
  const n = ligne?.motifs.length ?? 0
  useEffect(() => {
    let vivant = true
    api.motMesEssais(state.family.id).then(
      (m) => {
        gardees = { cle, moi: m }
        if (vivant) setMoi(m)
      },
      () => undefined,
    )
    return () => {
      vivant = false
    }
  }, [api, state.family.id, n]) // eslint-disable-line react-hooks/exhaustive-deps
  return { moi, ligne }
}

/** Le temps que les cinq lettres se retournent (jeuTuile : 0,5 s, une toutes les 0,11 s). */
const REVELATION = 0.5 + 4 * 0.11
const pause = (ms: number) => new Promise<void>((ok) => window.setTimeout(ok, ms))
/** L'essai qu'on vient de valider : ses lettres restent en place, puis se retournent ; le reste attend (`revele`). */
type Essai = { rang: number; mot: string; motif: string; trouve: boolean; revele: boolean }

export function MotPage({ onClose }: { onClose: () => void }) {
  const { state, api, reload, run } = useHome()
  const { moi, ligne } = useMotMoi()
  // la grille, partagée dans le fil : les couleurs seulement, jamais les lettres (Elisa, 4 déc.)
  const [partage, setPartage] = useState(false)
  const partagee = dejaPartage(state.moments, state.me.id, MOT_DEFI, todayKey(), (iso) => todayKey(new Date(iso)))
  const partager = async () => {
    if (!ligne?.motifs.length || partage) return
    tap()
    setPartage(true)
    const ok = await run((a) => a.postMoment(state.family.id, state.me.id, { body: texteGrilleMot(ligne.motifs, ligne.trouve), challenge: MOT_DEFI }))
    setPartage(false)
    if (ok) success()
  }
  const [saisie, setSaisie] = useState('')
  const [busy, setBusy] = useState(false)
  // le mot, dès que le dernier essai le dévoile (avant que la page le relise)
  const [solution, setSolution] = useState<string | null>(null)
  const [fete, setFete] = useState(false)
  // la rangée du mot trouvé saute de joie, une lettre après l'autre
  const [joie, setJoie] = useState<number | null>(null)
  // « Valider » trop tôt, ou un essai qui ne part pas : la rangée tremble, et l'explication s'écrit sous la grille
  // (la relecture du 6 déc. : pas de bannière)
  const [refus, setRefus] = useState<{ texte: string | null; n: number } | null>(null)
  const rangee = useRef<HTMLDivElement>(null)
  const refuser = (texte: string | null) => {
    warn()
    setRefus((r) => ({ texte, n: (r?.n ?? 0) + 1 }))
    const r = rangee.current
    if (!r) return
    r.classList.remove('secoue')
    void r.offsetWidth
    r.classList.add('secoue')
  }
  // Valider effaçait la rangée, puis la page se relisait, puis les lettres revenaient se retourner : un flash blanc avant
  // la révélation (Elisa, 22 déc.). L'essai se garde ici dès la réponse, avec ses lettres et ses couleurs : la rangée ne
  // se vide plus, et ce que la maison relit entre-temps ne change rien à ce qu'on voit.
  const [essai, setEssai] = useState<Essai | null>(null)
  const luMotifs = ligne?.motifs ?? []
  const luMots = moi?.mots ?? []
  const avecEssai = (lus: string[], v?: string) => (essai && v !== undefined && lus.length <= essai.rang ? [...lus, ...Array<string>(essai.rang - lus.length).fill('     '), v] : lus)
  const motifs = avecEssai(luMotifs, essai?.motif)
  const mots = avecEssai(luMots, essai?.mot)
  const enRevelation = !!essai && !essai.revele
  // la page a tout relu : elle se suffit de nouveau à elle-même
  useEffect(() => {
    if (essai?.revele && luMotifs.length > essai.rang && luMots.length > essai.rang) setEssai(null)
  }, [essai, luMotifs.length, luMots.length])
  const trouve = !!ligne?.trouve || !!essai?.trouve
  const fini = !enRevelation && (trouve || motifs.length >= MOT_ESSAIS || !!moi?.solution)
  // la famille, au-dessus, ne dit pas « Trouvé » avant les lettres
  const maLigne = useRef(ligne)
  if (!enRevelation) maLigne.current = ligne
  const present = useRef(true)
  const lacher = useRef(() => {})
  useEffect(() => {
    present.current = true
    return () => { present.current = false; lacher.current() }
  }, [])

  // le clavier se colore quand la rangée a fini de se retourner, pas avant (il ne dévoile plus la réponse en avance)
  const vusAuClavier = enRevelation ? essai.rang : mots.length
  const touches = useMemo(() => {
    const t: Record<string, string> = {}
    mots.slice(0, vusAuClavier).forEach((w, i) =>
      [...w].forEach((ch, k) => {
        const v = motifs[i]?.[k] ?? '0'
        if (!t[ch] || v > t[ch]) t[ch] = v
      }),
    )
    return t
  }, [mots, motifs, vusAuClavier])

  const tape = (ch: string) => {
    if (fini || busy) return
    select()
    setRefus(null)
    setSaisie((s) => (s.length < 5 ? s + ch : s))
  }
  const efface = () => {
    tap()
    setSaisie((s) => s.slice(0, -1))
  }
  const valide = async () => {
    if (busy || fini) return
    if (saisie.length !== 5) return refuser(saisie.length ? `Encore ${5 - saisie.length} lettre${5 - saisie.length > 1 ? 's' : ''}` : null)
    setBusy(true)
    // les étoiles du mot trouvé attendent, elles aussi, que les lettres se soient retournées
    lacher.current = retenirEnvols()
    const rang = mots.length
    try {
      const r = await api.motEssai(state.family.id, saisie)
      setEssai({ rang, mot: saisie, motif: r.motif, trouve: r.trouve, revele: false })
      setSaisie('')
      setRefus(null)
      await Promise.all([reload(), pause(animationsCalmes() ? 0 : REVELATION * 1000 + 120)])
      if (r.solution && !r.trouve) setSolution(r.solution)
      setEssai((e) => e && { ...e, revele: true })
      lacher.current()
      // trouvé : les étoiles filent en haut à droite, puis Panda fait sa danse (avec le carillon et les confettis)
      if (r.trouve) {
        setJoie(rang)
        await pause(animationsCalmes() ? 0 : 950)
        if (present.current) setFete(true)
      }
    } catch (e) {
      refuser(errorText(e))
    } finally {
      // (même si la page n'a pas pu se relire : l'essai, lui, est parti)
      setEssai((e) => (e && !e.revele ? { ...e, revele: true } : e))
      lacher.current()
      setBusy(false)
    }
  }
  // le clavier de l'ordinateur marche aussi
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) return
      if (e.key === 'Enter') void valide()
      else if (e.key === 'Backspace') efface()
      else if (/^[a-zA-Z]$/.test(e.key)) tape(e.key.toUpperCase())
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })

  const lignes = Array.from({ length: MOT_ESSAIS }, (_, i) => i)
  const { zone, largeur, touche } = useTaillesQuiTiennent()
  const tuile = (largeur - 4 * ECART) / 5

  return (
    // les étoiles de la maison en haut à droite : les 2 du mot trouvé y volent depuis « Valider » (Elisa, 19 déc.)
    <Page title="Mot mystère" onClose={onClose} compact trailing={<CompteurEtoiles />}>
      {fete && (
        <VictoirePanda
          prenom={state.me.display_name.split(' ')[0]}
          titre={
            <>
              Mot <em>trouvé</em> !
            </>
          }
          sous={motBravo(motifs.length)}
          etoiles={2}
          onClose={() => setFete(false)}
        />
      )}
      {/* la règle, tant qu'on joue ; la grille finie, quand vient le prochain mot */}
      {fini ? <ProchainMot onArrive={reload} /> : <p className="shrink-0 text-balance px-5 pt-1 text-center text-note text-brume">Le même mot pour toute la famille, en six essais.</p>}
      <FamilleDuMot maLigne={maLigne.current} />
      {/* la grille, au milieu de la place qui reste */}
      <div ref={zone} className="grid flex-1 place-items-center" style={{ minHeight: 6 * CASE_MIN + 5 * ECART }}>
      {/* (data-sans-place : les cases ont leurs propres mouvements, pas ceux de lib/apparitions.ts) */}
      <div data-sans-place="" className="relative grid gap-1.5" style={{ width: largeur }}>
        {lignes.map((i) => {
          const w = i < mots.length ? mots[i] : i === mots.length && !fini ? saisie.padEnd(5, ' ') : '     '
          const m = motifs[i]
          const enCours = i === mots.length && !fini
          return (
            // la rangée qu'on écrit tremble si on valide trop tôt
            <div key={i} ref={enCours ? rangee : undefined} className="grid grid-cols-5 gap-1.5">
              {[...w].map((ch, k) => (
                <span
                  // une lettre tapée se pose d'un petit pop dans sa case ; validée, la même case se retourne (jamais une autre)
                  key={k}
                  className="flex aspect-square items-center justify-center rounded-[10px] font-rond font-bold"
                  style={{
                    fontSize: Math.round(Math.min(24, tuile * 0.46)),
                    ['--mot-fond' as string]: m ? COULEUR[m[k]] : undefined,
                    ['--mot-encre' as string]: m ? (m[k] === '0' ? '#5E5A70' : '#fff') : undefined,
                    background: m ? COULEUR[m[k]] : '#FFFFFF',
                    color: m ? (m[k] === '0' ? '#5E5A70' : '#fff') : '#2B2540',
                    boxShadow: m ? 'inset 0 -3px 0 rgba(0,0,0,0.1)' : ch.trim() ? 'inset 0 0 0 2px #B9A6F5' : 'inset 0 0 0 1.5px #E4E0EE',
                    animation: m && i === joie ? `motJoie 0.55s ease-out ${k * 0.07}s both` : m && i === essai?.rang ? `jeuTuile 0.5s ease-in-out ${k * 0.11}s both` : enCours && busy && ch.trim() ? `motAttend 0.9s ease-in-out ${0.25 + k * 0.07}s infinite` : enCours && ch.trim() ? 'lettrePose 0.16s ease-out' : undefined,
                  }}
                >
                  {ch.trim()}
                </span>
              ))}
            </div>
          )
        })}
      </div>
      </div>
      <style>{'@keyframes jeuTuile { 0%, 49.99% { background: #fff; color: #2B2540; box-shadow: inset 0 0 0 2px #B9A6F5; } 50%, 100% { background: var(--mot-fond); color: var(--mot-encre); box-shadow: inset 0 -3px 0 rgba(0,0,0,0.1); } 0% { transform: rotateX(0); } 50% { transform: rotateX(90deg); } 100% { transform: rotateX(0); } } @keyframes motJoie { 0%, 100% { transform: none; } 35% { transform: translateY(-11px) scale(1.04); } 65% { transform: translateY(2px) scale(0.98); } } @keyframes motAttend { 0%, 60%, 100% { transform: none; } 30% { transform: translateY(-3px); } } @keyframes lettrePose { 0% { transform: scale(0.82); } 60% { transform: scale(1.08); } 100% { transform: none; } } @media (prefers-reduced-motion: reduce) { [style*="lettrePose"], [style*="motAttend"], [style*="motJoie"], [style*="jeuTuile"] { animation: none !important; } }'}</style>
      {/* juste au-dessus du clavier : ce que disent les couleurs ; un essai refusé s'explique à la même place, rien ne bouge */}
      {!fini && <div className="grid min-h-6 shrink-0 place-items-center px-4 py-2">
        {refus?.texte ? (
          <p key={refus.n} role="status" className="anim-fondu text-center text-note font-semibold leading-tight text-peche-fonce">{refus.texte}</p>
        ) : (
          <p className="flex flex-wrap justify-center gap-x-3 text-mini leading-tight text-brume">
            {(['2', '1', '0'] as const).map((c) => <span key={c} className="flex items-center gap-1"><span className="h-3 w-3 rounded-[4px]" style={{ background: COULEUR[c] }} aria-hidden="true" /> {LEGENDE[c]}</span>)}
          </p>
        )}
      </div>}

      {/* le clavier ; une fois fini, la carte du mot, à la même place (la grille ne bouge pas) */}
      <div className="flex shrink-0 flex-col justify-center gap-1.5 px-2" style={{ minHeight: 3 * touche + 2 * ECART + (fini ? 32 : 0) }}>
        {fini ? (
          <CarteFinie
            motifs={motifs}
            trouve={trouve}
            solution={solution ?? moi?.solution ?? null}
            partagee={partagee}
            partage={partage}
            onPartager={() => void partager()}
          />
        ) : RANGEES.map((r, ri) => (
          // vingt colonnes, deux par lettre : les trois rangées s'arrêtent au même bord
          <div key={r} className="grid gap-x-1" style={{ gridTemplateColumns: 'repeat(20, minmax(0, 1fr))' }}>
            {ri === 2 && (
              // « Valider » plutôt qu'« Entrée » (Elisa, 29 nov. : « je préfère un bouton confirmer ou valider »)
              // toujours touchable : trop tôt, la rangée tremble (au lieu d'un bouton grisé qui ne dit rien)
              <button onClick={() => void valide()} disabled={busy} aria-label={saisie.length === 5 ? 'Valider le mot' : `Valider le mot (encore ${5 - saisie.length} lettre${5 - saisie.length > 1 ? 's' : ''})`} style={{ height: touche, fontSize: 'clamp(10.5px, 3.1vw, 13px)' }} className={`presse btn-fondu col-span-4 rounded-[10px] font-bold text-white disabled:opacity-40 ${saisie.length === 5 ? 'bg-teinte' : 'bg-[#B9A6F5]'}`}>
                VALIDER
              </button>
            )}
            {[...r].map((ch) => (
              <button
                key={ch}
                onClick={() => tape(ch)}
                className="presse touche-mot col-span-2 rounded-[10px] text-sous font-bold"
                style={{ height: touche, background: touches[ch] ? COULEUR[touches[ch]] : '#FFFFFF', color: touches[ch] && touches[ch] !== '0' ? '#fff' : touches[ch] === '0' ? '#8A869A' : '#2B2540', boxShadow: '0 2px 0 rgba(0,0,0,0.08)' }}
              >
                {ch}
              </button>
            ))}
            {ri === 2 && (
              <button onClick={efface} disabled={!saisie || busy} aria-label="Effacer une lettre" style={{ height: touche, fontSize: 'clamp(10.5px, 3.1vw, 13px)' }} className="presse col-span-4 rounded-[10px] bg-white font-bold text-encre shadow-[0_2px_0_rgba(0,0,0,0.08)] disabled:opacity-40">
                EFFACER
              </button>
            )}
          </div>
        ))}
      </div>
    </Page>
  )
}

/** La fin de la grille (Elisa, 22 déc. : « mettre bravo, trouvé… de manière UI UX ») : Panda tend les étoiles gagnées, le
 *  bravo dit comment on l'a trouvé, et le partage est juste dessous. Pas trouvé : le mot, et un mot gentil. */
function CarteFinie({ motifs, trouve, solution, partagee, partage, onPartager }: {
  motifs: string[]; trouve: boolean; solution: string | null; partagee: boolean; partage: boolean; onPartager: () => void
}) {
  return (
    <div className="mot-carte anim-entre">
      <div className="flex items-center gap-3">
        <span className="mot-carte-panda" aria-hidden="true">
          <img src="./art/porte-panda.webp" alt="" width={316} height={386} draggable={false} />
          {trouve && <img className="mot-carte-etoile" src="./art/picto-etoile.webp" alt="" draggable={false} />}
        </span>
        <div className="min-w-0 flex-1" role="status">
          <p className="font-rond text-titre2 font-extrabold leading-[1.08] text-encre [text-wrap:balance]">
            {trouve ? 'Bravo, trouvé !' : solution ? <>C’était <span className="text-teinte-fonce">{solution}</span></> : 'Grille finie'}
          </p>
          <p className="mt-1 text-note leading-snug text-brume [text-wrap:balance]">{trouve ? motBravo(motifs.length) : motPresque(motifs)}</p>
          {trouve && (
            <p className="mot-carte-gain">+2 <img src="./art/picto-etoile.webp" alt="étoiles" className="h-[17px] w-[17px]" /> pour la maison</p>
          )}
        </div>
      </div>
      {!!motifs.length && (
        // le même bouton, partagé ou non : il change d'état sans que rien ne bouge
        <button type="button" onClick={onPartager} disabled={partage || partagee} aria-live="polite"
          className={`mt-3 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-4 text-sous font-bold transition-colors duration-300 ${partagee ? 'bg-white/75 text-vert-fonce' : 'presse ios-primary btn-fondu text-white'}`}>
          {partagee ? <Check size={18} strokeWidth={3} aria-hidden="true" /> : <Share size={18} strokeWidth={2.4} aria-hidden="true" />}
          {partagee ? 'Ta grille est dans le fil' : partage ? 'Partage…' : 'Partager ma grille'}
        </button>
      )}
    </div>
  )
}

/** « Prochain mot dans 41 min » ; à minuit, il arrive tout seul. */
function ProchainMot({ onArrive }: { onArrive: () => unknown }) {
  const [ms, setMs] = useState(() => msAvantMot())
  const arrive = useRef(onArrive)
  arrive.current = onArrive
  useEffect(() => {
    let avant = msAvantMot()
    const t = window.setInterval(() => {
      const n = msAvantMot()
      if (n > avant) arrive.current()
      avant = n
      setMs(n)
    }, 5000)
    return () => window.clearInterval(t)
  }, [])
  return (
    <p className="anim-fondu flex shrink-0 items-center justify-center gap-1.5 px-5 pt-1 text-note text-brume">
      <Clock size={14} strokeWidth={2.4} aria-hidden="true" /> Prochain mot {texteAvantMot(ms)}
    </p>
  )
}

/** Qui a joué aujourd'hui, en une rangée au-dessus de la grille : chacun par sa tête (Elisa, 19 déc.), ses essais en
 *  pastille sur son avatar, la coche verte pour qui l'a trouvé ; moi d'abord. Jamais les lettres. Une grande famille
 *  défile sur le côté. */
function FamilleDuMot({ maLigne }: { maLigne?: MotLigne }) {
  const { state } = useHome()
  const autres = state.members.filter((m) => m.user_id && m.id !== state.me.id)
  if (!autres.length) return <p className="shrink-0 px-5 pb-1 pt-0.5 text-center text-note text-brume">Invite des proches pour jouer au même mot.</p>
  return (
    <ul className="no-bar mx-4 mb-3 mt-2.5 flex shrink-0 overflow-x-auto rounded-[20px] bg-carte px-1.5 pb-2 pt-2.5 shadow-carte [@media(max-height:619px)]:mb-2 [@media(max-height:619px)]:mt-1.5 [@media(max-height:619px)]:pb-1 [@media(max-height:619px)]:pt-2" aria-label="La famille aujourd’hui">
      {[state.me, ...autres].map((m) => {
        const l = m.id === state.me.id ? maLigne : state.mot.find((x) => x.member_id === m.id)
        const n = l?.motifs.length ?? 0
        const trouve = !!l?.trouve
        const rate = !trouve && n >= MOT_ESSAIS
        const qui = m.id === state.me.id ? 'Moi' : m.display_name.split(' ')[0]
        const etat = !n ? 'Pas encore joué' : trouve ? `Trouvé en ${n} essai${n > 1 ? 's' : ''}` : rate ? 'Pas trouvé' : `${n} essai${n > 1 ? 's' : ''} sur ${MOT_ESSAIS}`
        return (
          <li key={m.id} className="flex min-w-[76px] flex-1 flex-col items-center text-center" aria-label={`${qui} : ${etat}`}>
            <span className={`relative transition-opacity duration-300 ${n ? '' : 'opacity-50'}`} aria-hidden="true">
              <Avatar m={m} size={36} />
              {n > 0 && (
                <span key={`${n}-${trouve}`} className={`anim-pop absolute -bottom-1 -right-2.5 flex h-5 min-w-5 items-center justify-center gap-px rounded-full px-1 text-[11px] font-extrabold tabular-nums ring-2 ring-carte ${trouve ? 'bg-vert-fonce text-white' : rate ? 'bg-[#DEDAE8] text-encre/65' : 'bg-teinte text-white'}`}>
                  {trouve && <Check size={11} strokeWidth={3.8} />}{n}
                </span>
              )}
            </span>
            <span className="mt-1 w-full truncate px-0.5 text-mini font-bold leading-tight" aria-hidden="true">{qui}</span>
            <span className={`w-full truncate px-0.5 text-mini leading-tight [@media(max-height:619px)]:hidden ${trouve ? 'font-bold text-vert-fonce' : 'text-brume'}`} aria-hidden="true">{!n ? 'Pas encore' : trouve ? 'Trouvé' : rate ? 'Pas trouvé' : 'En cours'}</span>
          </li>
        )
      })}
    </ul>
  )
}

/** L'entrée du mot mystère, en haut des jeux. */
export function MotCarte({ onOpen }: { onOpen: () => void }) {
  const { state } = useHome()
  const moi = state.mot.find((l) => l.member_id === state.me.id)
  const trouves = state.mot.filter((l) => l.trouve && l.member_id !== state.me.id).length
  const statut = !moi ? 'Le mot du jour t’attend' : moi.trouve ? `Trouvé en ${moi.motifs.length} essai${moi.motifs.length > 1 ? 's' : ''}` : moi.motifs.length >= MOT_ESSAIS ? 'Pas trouvé aujourd’hui' : `${moi.motifs.length} essai${moi.motifs.length > 1 ? 's' : ''} sur ${MOT_ESSAIS}`
  return (
    <button
      onClick={() => {
        tap()
        onOpen()
      }}
      className="presse mx-4 mt-4 flex w-[calc(100%-2rem)] items-center gap-3 rounded-[26px] p-3.5 text-left shadow-carte"
      style={{ background: 'linear-gradient(160deg, #F3EEFF, #FFF1EC)' }}
    >
      <img src="./art/jeu-mot.webp" alt="" className="h-14 w-14 shrink-0 object-contain" />
      <span className="min-w-0 flex-1">
        <span className="block font-rond text-titre3">Mot mystère du jour</span>
        <span className={`block text-note ${!moi ? 'font-semibold text-teinte' : 'text-brume'}`}>
          {statut}
          {trouves > 0 && ` · ${trouves} proche${trouves > 1 ? 's l’ont' : ' l’a'} trouvé`}
        </span>
      </span>
    </button>
  )
}
