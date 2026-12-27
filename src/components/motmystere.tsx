import type { Langue } from '../langues/moteur'
import { langue as langueAppli, LANGUES, rangDe } from '../langues/parole'
import { Check, ChevronRight, Clock, Delete, Globe, HelpCircle, Share } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { COULEURS_MOT, dejaPartage, MOT_DEFI, texteGrilleMot } from '../lib/defisFil'
import { elideDe } from '../lib/elision'
import { select, success, tap, warn } from '../lib/haptic'
import { CLAVIERS, etoilesDuMot, grilleDuJour, langueDuMot, MOT_ESSAIS, motBravo, motCarteTexte, motEquipe, motEssaisTexte, motFini, motJoueursVus, motPresque, msAvantMot, texteAvantMot, tourDuMot, type MotMaison } from '../lib/parties'
import { useHome } from '../lib/store'
import { animationsCalmes, bravo } from '../lib/fete'
import { jouer } from '../lib/sons'
import { retenirEnvols } from '../lib/envol'
import type { Member } from '../lib/types'
import { errorText, todayKey } from '../lib/util'
import { Art, Avatar, Btn, Page, Sheet } from './ui'
import { CartePanda } from './carteFin'
import { CompteurEtoiles } from './stars'

// Le mot mystère du jour, tous ensemble (Elisa, 22 déc. : « chaque jour, un nouveau mot à deviner en famille ! ») : une
// seule grille pour la maison, chacun propose un mot à son tour, six essais en commun. Plus le mot est trouvé vite, plus
// il rapporte d'étoiles : 6 au premier essai, 1 au dernier. Les règles sont dans la base (public.mot_proposer).

const COULEUR = COULEURS_MOT
const ECART = 6
/** de chaque côté de la grille : qui a proposé le mot à gauche, les étoiles à gagner à droite */
const MARGE = 42
/** au plus petit (iPhone SE et texte agrandi) : en dessous, la page défile plutôt que de devenir illisible */
const CASE_MIN = 26
/** la place de la légende, sous la grille, au plus petit */
const LEGENDE_MIN = 32
const LEGENDE = { '2': 'bonne place', '1': 'ailleurs', '0': 'absente' } as const
const VIDE = '     '
/** Les couleurs ne suffisent pas à tout le monde (l'audit du 25 déc.) : un trait dessous, bien placée ; un point dessous,
 *  ailleurs ; barrée, absente. Les mêmes signes sur la grille, le clavier, la légende et les règles (data-signe, index.css). */
const DITES = { '2': 'bien placée', '1': 'ailleurs dans le mot', '0': 'absente du mot' } as const
const RANGS = ['première', 'deuxième', 'troisième', 'quatrième', 'cinquième']
const prenomDe = (m: Member) => m.display_name.split(' ')[0]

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
      const parLaHauteur = ((z.clientHeight - LEGENDE_MIN - 5 * ECART) / 6) * 5 + 4 * ECART
      setT({ largeur: Math.floor(Math.max(CASE_MIN * 5 + 4 * ECART, Math.min(320, z.clientWidth - 2 * MARGE, parLaHauteur))), touche: ecran < 620 ? 38 : ecran < 740 ? 42 : 48 })
    }
    ajuster()
    const ro = new ResizeObserver(ajuster)
    ro.observe(z)
    return () => ro.disconnect()
  }, [])
  return { zone, ...t }
}

/** L'heure, relue de temps en temps (et pile à `a`) : à qui le tour, dans combien de temps. */
function useMaintenant(a?: string | null) {
  const [t, setT] = useState(() => Date.now())
  useEffect(() => {
    const relire = () => setT(Date.now())
    relire()
    const i = window.setInterval(relire, 10000)
    const reste = a ? Date.parse(a) - Date.now() : 0
    const pile = reste > 0 && reste < 2 * 3600000 ? window.setTimeout(relire, reste + 250) : 0
    return () => {
      window.clearInterval(i)
      window.clearTimeout(pile)
    }
  }, [a])
  return t
}

/** Où en est le mot du jour pour moi : la page, la carte de l'accueil, celle des jeux et le fil disent la même chose. */
export function useMot(apres: MotMaison | null = null) {
  const { state } = useHome()
  // la grille que la maison vient de relire, ou celle que mon essai a rendue : la plus avancée des deux
  const lue = grilleDuJour(state.mot)
  const rendue = grilleDuJour(apres)
  const grille = rendue && rendue.mots.length > (lue?.mots.length ?? 0) ? rendue : lue
  const joueurs = useMemo(() => [state.me, ...state.members.filter((m) => m.user_id && m.id !== state.me.id)], [state.me, state.members])
  const maintenant = useMaintenant(grille?.reprise)
  const n = grille?.mots.length ?? 0
  return { grille, joueurs, n, fini: motFini(grille), tour: tourDuMot(grille, state.me.id, joueurs.length, maintenant), maintenant, langue: langueDuMot(grille, state.motLangue) }
}

/** Le temps que les cinq lettres se retournent (jeuTuile : 0,5 s, une toutes les 0,11 s). */
const REVELATION = 0.5 + 4 * 0.11
const pause = (ms: number) => new Promise<void>((ok) => window.setTimeout(ok, ms))

export function MotPage({ onClose }: { onClose: () => void }) {
  const { state, api, reload, run } = useHome()
  const moi = state.me.id
  // la grille que mon essai a rendue, le temps que la maison se relise
  const [apres, setApres] = useState<MotMaison | null>(null)
  const { grille, joueurs, n, fini: grilleFinie, tour, maintenant, langue } = useMot(apres)
  const seul = joueurs.length <= 1
  const mots = grille?.mots ?? []
  const motifs = grille?.motifs ?? []
  const auteurs = grille?.auteurs ?? []
  const qui = (id?: string) => state.members.find((m) => m.id === id)

  // ── un mot arrive, le mien ou celui d'un proche : ses lettres se retournent d'abord ; tout le reste (à qui le tour, le
  // clavier, les étoiles, Panda) attend qu'elles aient fini
  const vus = useRef(n)
  const [revelation, setRevelation] = useState<number | null>(null)
  const enRevelation = revelation !== null || n > vus.current
  // la rangée du mot trouvé saute de joie, une lettre après l'autre
  const [joie, setJoie] = useState<number | null>(null)
  const lignes = useRef<HTMLDivElement>(null)
  const lacher = useRef(() => {})
  const suite = useRef<number[]>([])
  useLayoutEffect(() => {
    if (n < vus.current) {
      // minuit est passé : une grille neuve
      vus.current = n
      setJoie(null)
    }
    if (n === vus.current) return
    vus.current = n
    const rang = n - 1
    const trouve = !!grille?.trouve
    lacher.current()
    lacher.current = retenirEnvols()
    setRevelation(rang)
    suite.current.forEach((t) => window.clearTimeout(t))
    suite.current = [window.setTimeout(() => {
      setRevelation(null)
      lacher.current()
      if (!trouve) return
      // trouvé : tout se fête dans la page (Elisa, 23 déc. : « je veux pas ça », de l'écran violet qui la recouvrait). La
      // rangée saute, des confettis en jaillissent, les étoiles filent en haut à droite, et la carte du mot dit bravo.
      setJoie(rang)
      success()
      suite.current.push(window.setTimeout(() => {
        bravo(lignes.current?.children[rang])
        jouer('etoiles', 0.6)
      }, 260))
    }, animationsCalmes() ? 0 : REVELATION * 1000 + 120)]
  }, [n]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => {
    suite.current.forEach((t) => window.clearTimeout(t))
    lacher.current()
  }, [])
  const ligne = enRevelation ? n - 1 : n
  const fini = grilleFinie && !enRevelation
  const etapeVraie = grilleFinie ? 'fini' : tour === 'moi' ? 'clavier' : 'attente'
  const etapeVue = useRef(etapeVraie)
  if (!enRevelation) etapeVue.current = etapeVraie
  const etape = etapeVue.current
  const tourVu = etape === 'fini' ? 'fini' : etape === 'clavier' ? 'moi' : 'autres'

  // la grille, partagée dans le fil : les couleurs seulement, jamais les lettres (Elisa, 4 déc.) ; une fois pour la maison
  const [partage, setPartage] = useState(false)
  const partagee = state.members.some((m) => dejaPartage(state.moments, m.id, MOT_DEFI, todayKey(), (iso) => todayKey(new Date(iso))))
  const partager = async () => {
    if (!grille || partage) return
    tap()
    setPartage(true)
    const ok = await run((a) => a.postMoment(state.family.id, moi, { body: texteGrilleMot(grille.motifs, grille.trouve, new Set(grille.auteurs).size > 1), challenge: MOT_DEFI }))
    setPartage(false)
    if (ok) success()
  }

  const [saisie, setSaisie] = useState('')
  const [busy, setBusy] = useState(false)
  // la maison change la langue du mot : le clavier change, ce que j'écrivais ne vaut plus
  useEffect(() => setSaisie(''), [langue])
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

  // le clavier se colore quand la rangée a fini de se retourner, pas avant (il ne dévoile plus la réponse en avance)
  const touches = useMemo(() => {
    const t: Record<string, string> = {}
    mots.slice(0, ligne).forEach((w, i) =>
      [...w].forEach((ch, k) => {
        const v = motifs[i]?.[k] ?? '0'
        if (!t[ch] || v > t[ch]) t[ch] = v
      }),
    )
    return t
  }, [grille, ligne]) // eslint-disable-line react-hooks/exhaustive-deps

  const peutTaper = etape === 'clavier' && !grilleFinie && !busy
  const tape = (ch: string) => {
    if (!peutTaper) return
    select()
    setRefus(null)
    setSaisie((s) => (s.length < 5 ? s + ch : s))
  }
  const efface = () => {
    if (!peutTaper) return
    tap()
    setSaisie((s) => s.slice(0, -1))
  }
  const valide = async () => {
    if (!peutTaper || enRevelation) return
    if (saisie.length !== 5) return refuser(saisie.length ? `Encore ${5 - saisie.length} lettre${5 - saisie.length > 1 ? 's' : ''}` : null)
    if (mots.includes(saisie)) return refuser('Ce mot est déjà dans la grille.')
    setBusy(true)
    // les étoiles du mot trouvé attendent, elles aussi, que les lettres se soient retournées
    const libere = retenirEnvols()
    try {
      // la grille rendue s'affiche aussitôt : les lettres restent dans leurs cases, et se retournent
      setApres(await api.motProposer(state.family.id, saisie, n, langue))
      setSaisie('')
      setRefus(null)
      await Promise.all([reload(), pause(animationsCalmes() ? 0 : REVELATION * 1000)])
    } catch (e) {
      // un proche a joué entre-temps : sa ligne arrive, et mon mot reste écrit
      void reload()
      refuser(errorText(e))
    } finally {
      libere()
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

  // les règles, au premier jour de la grille commune, puis d'un toucher sur « ? »
  const [regles, setRegles] = useState(false)
  useEffect(() => {
    let vues = false
    try { vues = localStorage.getItem(REGLES_VUES) === '1' } catch { vues = true }
    if (vues || grilleFinie) return
    const t = window.setTimeout(() => setRegles(true), 450)
    return () => window.clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const fermerRegles = () => {
    try { localStorage.setItem(REGLES_VUES, '1') } catch { /* rien */ }
    setRegles(false)
  }

  const { zone, largeur, touche } = useTaillesQuiTiennent()
  const tuile = (largeur - 4 * ECART) / 5
  const autres = joueurs.slice(1)
  // qui peut jouer maintenant : moi, ou le proche dont c'est le tour (à deux) ; à plusieurs, n'importe qui d'autre
  const attendu = fini || enRevelation ? undefined : tour === 'moi' ? state.me : autres.length === 1 ? autres[0] : undefined
  const trouveur = grille?.trouve ? qui(auteurs[n - 1]) : undefined

  return (
    // les étoiles de la maison en haut à droite : celles du mot trouvé y volent (Elisa, 19 déc.)
    <Page
      title="Mot mystère"
      onClose={onClose}
      compact
      trailing={<CompteurEtoiles />}
      // tant qu'on joue, ce qu'on fait là (un toucher : les règles) ; la grille finie, quand vient le prochain mot
      tete={fini ? <ProchainMot onArrive={reload} /> : (
        <button type="button" onClick={() => (tap(), setRegles(true))} aria-label="Comment on joue" className="presse cible relative mx-auto block text-balance px-4 pt-3 text-center text-note text-[#4d475f] [@media(max-height:739px)]:pt-1.5">
          {/* le mot n'est pas dans la langue de mon appli : on le dit avant que je cherche */}
          {langue !== langueAppli() ? EN_LANGUE[langue] : <>{seul ? 'Chaque jour, un nouveau mot à deviner' : 'Un mot par jour, à trouver ensemble'}{'\u00A0'}!</>}{'\u00A0'}<HelpCircle size={15} strokeWidth={2.5} className="inline-block align-[-2.5px] text-teinte-fonce" aria-hidden="true" />
        </button>
      )}
    >
      {regles && <ReglesDuMot seul={seul} langue={langue} commencee={n > 0} onClose={fermerRegles} />}
      <EquipeDuMot joueurs={joueurs} auteurs={auteurs.slice(0, ligne)} fini={fini} trouveur={fini ? trouveur?.id : undefined} tour={tourVu} />
      {/* la grille : autant de place au-dessus qu'au-dessous, et la légende au milieu de celle du dessous (Elisa, 23 déc.) */}
      <div ref={zone} className="flex flex-1 flex-col items-center" style={{ minHeight: 6 * CASE_MIN + 5 * ECART + LEGENDE_MIN }}>
      <div className="min-h-0 flex-1" aria-hidden="true" />
      {/* (data-sans-place : les cases ont leurs propres mouvements, pas ceux de lib/apparitions.ts) */}
      <div ref={lignes} data-sans-place="" className="relative grid shrink-0 gap-1.5" style={{ width: largeur }}>
        {Array.from({ length: MOT_ESSAIS }, (_, i) => {
          const enCours = i === n && etape === 'clavier'
          const w = i < n ? mots[i] : enCours ? saisie.padEnd(5, ' ') : VIDE
          const m = motifs[i]
          const auteur = i < n ? qui(auteurs[i]) : i === ligne ? attendu : undefined
          return (
            <div key={i} className="relative">
              {/* à gauche, la tête de qui a proposé le mot ; sur la ligne à remplir, celle de qui on attend */}
              {auteur && !seul && (
                <span key={auteur.id} title={auteur.display_name} className={`mot-auteur ${i < n ? '' : 'mot-auteur-attendu'}`}>
                  <span className="sr-only">{i < n ? `${prenomDe(auteur)} : ${w}` : `Au tour ${elideDe(prenomDe(auteur))}`}</span>
                  <Avatar m={auteur} size={24} />
                </span>
              )}
              {/* la rangée qu'on écrit tremble si on valide trop tôt */}
              <div ref={enCours ? rangee : undefined} className="grid grid-cols-5 gap-1.5">
                {[...w].map((ch, k) => (
                  <span
                    // une lettre tapée se pose d'un petit pop dans sa case ; validée, la même case se retourne (jamais une autre)
                    key={k}
                    className="flex aspect-square items-center justify-center rounded-[10px] font-rond font-bold"
                    data-signe={m?.[k]}
                    data-revele={m && i === revelation && i !== joie ? '' : undefined}
                    role={m ? 'img' : undefined}
                    aria-label={m ? `${ch}, ${RANGS[k]} lettre, ${DITES[m[k] as keyof typeof DITES]}` : undefined}
                    style={{
                      ['--mot-delai' as string]: `${k * 0.11}s`,
                      fontSize: Math.round(Math.min(24, tuile * 0.46)),
                      ['--mot-fond' as string]: m ? COULEUR[m[k]] : undefined,
                      ['--mot-encre' as string]: m ? (m[k] === '0' ? '#5E5A70' : '#fff') : undefined,
                      background: m ? COULEUR[m[k]] : '#FFFFFF',
                      color: m ? (m[k] === '0' ? '#5E5A70' : '#fff') : '#2B2540',
                      boxShadow: m ? 'inset 0 -3px 0 rgba(0,0,0,0.1)' : ch.trim() ? 'inset 0 0 0 2px #B9A6F5' : 'inset 0 0 0 1.5px #E4E0EE',
                      animation: m && i === joie ? `motJoie 0.55s ease-out ${k * 0.07}s both` : m && i === revelation ? `jeuTuile 0.5s ease-in-out ${k * 0.11}s both` : enCours && busy && ch.trim() ? `motAttend 0.9s ease-in-out ${0.25 + k * 0.07}s infinite` : enCours && ch.trim() ? 'lettrePose 0.16s ease-out' : undefined,
                    }}
                  >
                    {ch.trim()}
                  </span>
                ))}
              </div>
              {/* à droite, ce que rapporte le mot s'il est trouvé à cette ligne : on voit les étoiles filer essai après essai */}
              <span className={`mot-gain ${grille?.trouve && !enRevelation && i === n - 1 ? 'mot-gain-gagne' : !fini && i === ligne ? 'mot-gain-enjeu' : i < ligne || fini ? 'mot-gain-perdu' : ''}`}>
                <span className="sr-only">Essai {i + 1} : </span>{grille?.trouve && !enRevelation && i === n - 1 ? grille.etoiles : etoilesDuMot(i)}<img src="./art/picto-etoile.webp" alt=" étoiles" draggable={false} />
              </span>
            </div>
          )
        })}
      </div>
      {/* entre la grille et le clavier, au milieu : ce que disent les couleurs ; un essai refusé s'explique à la même place, rien
          ne bouge. La grille finie, la place reste (la carte du mot s'y avance) : la grille ne bouge pas. */}
      <div className="grid w-full place-items-center px-4" style={{ flex: '1 1 12px' /* les 12 px sous l'équipe, en face */, minHeight: LEGENDE_MIN }}>
        {fini ? null : refus?.texte ? (
          <p key={refus.n} role="status" className="anim-fondu text-balance text-center text-note font-semibold leading-tight text-peche-fonce">{refus.texte}</p>
        ) : (
          <p className="flex flex-wrap justify-center gap-x-3 text-mini leading-tight text-brume">
            {(['2', '1', '0'] as const).map((c) => <span key={c} className="flex items-center gap-1"><span className="mot-legende" data-signe={c} style={{ background: COULEUR[c], color: c === '0' ? '#5E5A70' : '#fff' }} aria-hidden="true">A</span> {LEGENDE[c]}</span>)}
          </p>
        )}
      </div>
      </div>
      <style>{'@keyframes jeuTuile { 0%, 49.99% { background: #fff; color: #2B2540; box-shadow: inset 0 0 0 2px #B9A6F5; } 50%, 100% { background: var(--mot-fond); color: var(--mot-encre); box-shadow: inset 0 -3px 0 rgba(0,0,0,0.1); } 0% { transform: rotateX(0); } 50% { transform: rotateX(90deg); } 100% { transform: rotateX(0); } } @keyframes motJoie { 0%, 100% { transform: none; } 35% { transform: translateY(-11px) scale(1.04); } 65% { transform: translateY(2px) scale(0.98); } } @keyframes motAttend { 0%, 60%, 100% { transform: none; } 30% { transform: translateY(-3px); } } @keyframes lettrePose { 0% { transform: scale(0.82); } 60% { transform: scale(1.08); } 100% { transform: none; } } @media (prefers-reduced-motion: reduce) { [style*="lettrePose"], [style*="motAttend"], [style*="motJoie"], [style*="jeuTuile"] { animation: none !important; } }'}</style>
      {/* le clavier ; mon mot posé, à qui le tour ; une fois fini, la carte du mot : à la même place (la grille ne bouge pas) */}
      <div className="flex shrink-0 flex-col justify-center gap-1.5 px-2" style={{ minHeight: 3 * touche + 2 * ECART + (fini ? LEGENDE_MIN : 0), marginTop: fini ? -LEGENDE_MIN : 0 }}>
        {fini && grille ? (
          <CarteFinie grille={grille} seul={seul} partagee={partagee} partage={partage} onPartager={() => void partager()} />
        ) : etape === 'attente' ? (
          <CarteAttente autres={autres} dans={grille?.reprise ? Date.parse(grille.reprise) - maintenant : 0} />
        ) : CLAVIERS[langue].map((r, ri) => (
          // vingt colonnes, deux par lettre : les trois rangées s'arrêtent au même bord (une rangée de neuf lettres se centre ;
          // sept lettres en bas, et les deux boutons se serrent)
          <div key={r} className={`grid gap-x-1 ${r.length === 9 ? 'mot-neuf' : ''}`} style={{ gridTemplateColumns: ri === 2 && r.length > 6 ? `minmax(0, 3.7fr) repeat(${r.length}, minmax(0, 1.8fr)) minmax(0, 3.7fr)` : 'repeat(20, minmax(0, 1fr))' }}>
            {ri === 2 && (
              // « Valider » plutôt qu'« Entrée » (Elisa, 29 nov. : « je préfère un bouton confirmer ou valider »)
              // toujours touchable : trop tôt, la rangée tremble (au lieu d'un bouton grisé qui ne dit rien)
              <button onClick={() => void valide()} disabled={busy} aria-label={saisie.length === 5 ? 'Valider le mot' : `Valider le mot (encore ${5 - saisie.length} lettre${5 - saisie.length > 1 ? 's' : ''})`} style={{ height: touche, fontSize: 'clamp(10.5px, 3.1vw, 13px)' }} className={`presse btn-fondu ${r.length > 6 ? '' : 'col-span-4'} rounded-[10px] font-bold text-white disabled:opacity-40 ${saisie.length === 5 ? 'bg-teinte' : 'bg-[#B9A6F5]'}`}>
                VALIDER
              </button>
            )}
            {[...r].map((ch) => (
              <button
                key={ch}
                onClick={() => tape(ch)}
                className={`presse touche-mot ${ri === 2 && r.length > 6 ? '' : 'col-span-2'} rounded-[10px] text-sous font-bold`}
                data-signe={touches[ch]}
                aria-label={touches[ch] ? `${ch}, ${DITES[touches[ch] as keyof typeof DITES]}` : undefined}
                style={{ height: touche, background: touches[ch] ? COULEUR[touches[ch]] : '#FFFFFF', color: touches[ch] && touches[ch] !== '0' ? '#fff' : touches[ch] === '0' ? '#8A869A' : '#2B2540', boxShadow: '0 2px 0 rgba(0,0,0,0.08)' }}
              >
                {ch}
              </button>
            ))}
            {ri === 2 && (
              <button onClick={efface} disabled={!saisie || busy} aria-label="Effacer une lettre" style={{ height: touche, fontSize: 'clamp(10.5px, 3.1vw, 13px)' }} className={`presse ${r.length > 6 ? 'grid place-items-center' : 'col-span-4'} rounded-[10px] bg-white font-bold text-encre shadow-[0_2px_0_rgba(0,0,0,0.08)] disabled:opacity-40`}>
                {r.length > 6 ? <Delete size={21} strokeWidth={2.3} aria-hidden="true" /> : 'EFFACER'}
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
function CarteFinie({ grille, seul, partagee, partage, onPartager }: { grille: MotMaison; seul: boolean; partagee: boolean; partage: boolean; onPartager: () => void }) {
  return (
    <CartePanda
      gagne={grille.trouve}
      titre={grille.trouve ? 'Bravo, trouvé !' : grille.solution ? <>C’était <span className="text-teinte-fonce" translate="no">{grille.solution}</span></> : 'Grille finie'}
      texte={grille.trouve ? motBravo(grille.mots.length, seul) : motPresque(grille.motifs)}
      etoiles={grille.trouve ? grille.etoiles : undefined}
    >
      {/* le même bouton, partagé ou non : il change d'état sans que rien ne bouge */}
      <button type="button" onClick={onPartager} disabled={partage || partagee} aria-live="polite"
        className={`mt-3 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-4 text-sous font-bold transition-colors duration-300 ${partagee ? 'bg-white/75 text-vert-fonce' : 'presse ios-primary btn-fondu text-white'}`}>
        {partagee ? <Check size={18} strokeWidth={3} aria-hidden="true" /> : <Share size={18} strokeWidth={2.4} aria-hidden="true" />}
        {partagee ? 'La grille est dans le fil familial' : partage ? 'Partage…' : 'Partager la grille'}
      </button>
    </CartePanda>
  )
}

/** Mon mot est posé : à qui le tour, et quand je reprends la main si personne ne joue. Un petit signe, une fois, pour dire
 *  aux autres que la grille les attend. */
function CarteAttente({ autres, dans }: { autres: Member[]; dans: number }) {
  const { state, run } = useHome()
  const [signe, setSigne] = useState<'non' | 'part' | 'fait'>('non')
  const un = autres.length === 1 ? prenomDe(autres[0]) : null
  const faireSigne = async () => {
    if (signe !== 'non') return
    tap()
    setSigne('part')
    const ok = await run((a) => a.sendThoughts(state.family.id, state.me.id, autres.map((m) => m.id), 'mot', 'À toi de proposer un mot au mot mystère ! 🔍'))
    setSigne(ok ? 'fait' : 'non')
    if (ok) success()
  }
  return (
    <div className="mot-carte mot-attente anim-entre">
      <div className="flex items-center gap-3">
        <span className="mot-attente-tetes" aria-hidden="true">
          {autres.slice(0, 3).map((m) => <span key={m.id}><Avatar m={m} size={autres.length === 1 ? 54 : 42} /></span>)}
        </span>
        <div className="min-w-0 flex-1" role="status">
          <p className="font-rond text-titre3 font-extrabold leading-[1.12] text-encre [text-wrap:balance]">{un ? `Au tour ${elideDe(un)}` : 'Au tour des autres'}</p>
          <p className="mt-1 text-note leading-snug text-brume [text-wrap:pretty]">Si {un ? `${un} ne joue pas` : 'personne ne joue'}, tu reprends la main {texteAvantMot(Math.max(0, dans))}.</p>
        </div>
      </div>
      <button type="button" onClick={() => void faireSigne()} disabled={signe !== 'non'} aria-live="polite"
        className={`mot-attente-signe mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-white/80 px-4 text-sous font-bold transition-colors duration-300 ${signe === 'fait' ? 'text-vert-fonce' : 'presse text-teinte-fonce'}`}>
        {signe === 'fait' && <Check size={18} strokeWidth={3} aria-hidden="true" />}
        {signe === 'fait' ? 'C’est envoyé' : signe === 'part' ? 'Un instant…' : un ? `Faire signe à ${un}` : 'Faire signe à la famille'}
      </button>
    </div>
  )
}

const REGLES_VUES = 'nidoo.mot-ensemble'

/** Ce que disent les couleurs, avec les mots d'Elisa. */
const INDICES = [
  ['2', 'M', 'Violet', '#5B3CC4', 'La lettre est à la bonne place.'],
  ['1', 'O', 'Corail', '#B9402F', 'La lettre est dans le mot, mais ailleurs.'],
  ['0', 'T', 'Gris', '#5E5A70', 'La lettre ne fait pas partie du mot.'],
] as const

/** Comment on joue, avec les mots d'Elisa (23 déc.) ; seul dans la maison, les mêmes, dits à une personne. */
function ReglesDuMot({ seul, langue, commencee, onClose }: { seul: boolean; langue: Langue; commencee: boolean; onClose: () => void }) {
  const { state } = useHome()
  const [choix, setChoix] = useState(false)
  // celle de la maison ; la grille commencée peut encore être dans une autre
  const maison = state.motLangue?.langue ?? langue
  return (
    // le bouton reste en bas, toujours en vue : on commence sans avoir à défiler
    <Sheet title="Mot mystère" onClose={onClose} footer={<Btn onClick={onClose}>C’est parti{'\u00A0'}!</Btn>}>
      <div className="mot-regles">
        <img src="./art/jeu-mot-carre.webp" alt="" className="mot-regles-image mx-auto h-[68px] w-[68px] object-contain" draggable={false} />
        <p className="mx-auto mt-1 text-center font-rond text-titre3 text-encre [text-wrap:balance]">{seul ? 'Un mot par jour, à\u00A0trouver\u00A0!' : 'Un mot par jour, à\u00A0trouver ensemble\u00A0!'}</p>
        <p className="mx-auto mt-1.5 max-w-[340px] text-center text-sous leading-snug text-brume [text-wrap:pretty]">
          {seul
            ? 'Tu disposes de 6\u00A0essais pour découvrir le mot du jour. Propose un mot et aide-toi des indices pour trouver la réponse. Invite des proches : vous partagerez la même grille.'
            : 'Vous partagez une même grille et disposez de 6\u00A0essais pour découvrir le mot du jour. À tour de rôle, proposez un mot et aidez-vous des indices pour trouver la réponse.'}
        </p>
        <section className="mt-3.5 rounded-[22px] bg-carte px-4 py-3.5 shadow-carte">
          <h3 className="flex items-start gap-1.5 font-rond text-appel font-extrabold leading-tight text-encre"><img src="./art/picto-etoile.webp" alt="" className="-mt-0.5 h-[21px] w-[21px] shrink-0" draggable={false} />{seul ? 'À toi' : 'À vous'} de décrocher les 6 étoiles{'\u00A0'}!</h3>
          <p className="mt-1 text-note leading-snug text-brume [text-wrap:pretty]">{seul ? 'Moins tu utilises d’essais, plus tu gagnes d’étoiles pour ta maison.' : 'Moins vous utilisez d’essais, plus vous gagnez d’étoiles pour votre maison.'}</p>
          <ol className="mt-3 grid grid-cols-6 gap-1.5" aria-label="Les étoiles à gagner, essai par essai">
            {Array.from({ length: MOT_ESSAIS }, (_, i) => (
              <li key={i} className="flex min-w-0 flex-col items-center rounded-[12px] pb-2 pt-1.5 text-[#6b4300]" style={{ background: `rgba(255, 201, 74, ${0.5 - i * 0.075})` }}>
                <span className="text-center text-[11px] font-semibold leading-[1.15]">{i + 1}{rangDe(i + 1) === '.' ? '.' : <sup className="text-[8px]">{rangDe(i + 1)}</sup>}<br />essai</span>
                <span className="mt-1 flex items-center gap-0.5 font-rond text-appel font-extrabold leading-none">{etoilesDuMot(i)}<img src="./art/picto-etoile.webp" alt={i < MOT_ESSAIS - 1 ? ' étoiles' : ' étoile'} className="h-4 w-4" draggable={false} /></span>
              </li>
            ))}
          </ol>
        </section>
        <section className="mt-2.5 rounded-[22px] bg-carte px-4 py-3.5 shadow-carte">
          <h3 className="font-rond text-appel font-extrabold leading-tight text-encre">Comment lire les indices{'\u00A0'}?</h3>
          <ul className="mt-2 grid gap-2">
            {INDICES.map(([c, l, nom, encre, t]) => (
              <li key={c} className="flex items-center gap-3">
                <span data-signe={c} className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] font-rond text-appel font-bold" style={{ background: COULEUR[c], color: c === '0' ? '#5E5A70' : '#fff', boxShadow: 'inset 0 -3px 0 rgba(0,0,0,0.1)' }} aria-hidden="true">{l}</span>
                <span className="min-w-0 leading-snug"><b className="block text-note font-extrabold leading-tight" style={{ color: encre }}>{nom}</b><span className="block text-note text-encre [text-wrap:pretty]">{t}</span></span>
              </li>
            ))}
          </ul>
        </section>
        <button type="button" onClick={() => (tap(), setChoix(true))} className="presse mt-2.5 flex min-h-[52px] w-full items-center gap-2.5 rounded-[22px] bg-carte px-4 py-2 text-left shadow-carte">
          <Globe size={19} strokeWidth={2.3} className="shrink-0 text-teinte-fonce" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block font-rond text-appel font-extrabold leading-tight text-encre">Langue du mot</span>
            {maison !== langue && <span className="block text-note leading-snug text-brume">Dès le prochain mot</span>}
          </span>
          <span key={maison} className="anim-fondu shrink-0 text-sous text-brume" translate="no">{nomLangue(maison)}</span>
          <ChevronRight size={18} strokeWidth={2.4} className="-mr-1 shrink-0 text-brume" aria-hidden="true" />
        </button>
      </div>
      {choix && <LangueDuMot seul={seul} langue={maison} commencee={commencee} onClose={() => setChoix(false)} />}
    </Sheet>
  )
}

const nomLangue = (l: Langue) => LANGUES.find((x) => x.code === l)!.nom
const EN_LANGUE: Record<Langue, string> = { fr: 'Le mot du jour est en français', en: 'Le mot du jour est en anglais', es: 'Le mot du jour est en espagnol', pt: 'Le mot du jour est en portugais', it: 'Le mot du jour est en italien', de: 'Le mot du jour est en allemand' }

/** La langue du mot (Elisa, 27 déc. : « comment ça le mot mystère reste en français ») : la même pour toute la maison, puisqu'on
 *  remplit la même grille. Une grille commencée se termine dans la sienne. */
function LangueDuMot({ seul, langue, commencee, onClose }: { seul: boolean; langue: Langue; commencee: boolean; onClose: () => void }) {
  const { state, run } = useHome()
  const [choix, setChoix] = useState(langue)
  const choisir = async (l: Langue) => {
    if (choix !== langue) return
    select()
    if (l === langue) return onClose()
    setChoix(l)
    // la coche se pose, puis la feuille se referme sur la nouvelle langue
    const [ok] = await Promise.all([run((a) => a.motChoisirLangue(state.family.id, l)), pause(260)])
    if (ok) onClose()
    else setChoix(langue)
  }
  return (
    <Sheet title="Langue du mot" onClose={onClose}>
      <div className="groupe bg-fond" role="radiogroup" aria-label="Langue du mot">
        {LANGUES.map((l, i) => (
          <button key={l.code} type="button" role="radio" aria-checked={l.code === choix} lang={l.code} onClick={() => void choisir(l.code)} className={`presse-ligne flex min-h-[54px] w-full items-center gap-3 px-4 text-left ${i < LANGUES.length - 1 ? 'border-b border-trait' : ''}`}>
            <span className="min-w-0 flex-1 text-corps font-semibold" translate="no">{l.nom}</span>
            {l.code === choix && <Check size={20} strokeWidth={3} className="anim-pop shrink-0 text-teinte" aria-hidden="true" />}
          </button>
        ))}
      </div>
      {!(seul && !commencee) && (
        <p className="mt-3 px-1 text-center text-note leading-snug text-brume [text-wrap:balance]">
          {seul ? 'La grille commencée se termine dans sa langue. Le\u00A0changement arrive avec le prochain mot.' : commencee ? 'La même pour toute la maison. Le\u00A0changement arrive avec le prochain mot.' : 'La même pour toute la maison : vous cherchez le même mot.'}
        </p>
      )}
    </Sheet>
  )
}

/** La grille finie : « Rendez-vous dans 9 h 12 pour un nouveau mot » ; à minuit, il arrive tout seul. */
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
    <p className="anim-fondu flex shrink-0 items-center justify-center gap-1.5 px-5 pt-3 text-note text-[#4d475f] [@media(max-height:739px)]:pt-1.5">
      <Clock size={14} strokeWidth={2.4} aria-hidden="true" /> Rendez-vous {texteAvantMot(ms)} pour un nouveau mot
    </p>
  )
}

/** Combien de personnes tiennent côte à côte au-dessus de la grille, sans défiler. */
const placesEquipe = () => (window.innerWidth < 360 || document.documentElement.classList.contains('grand-texte') ? 4 : 5)

/** L'équipe du jour, en une rangée au-dessus de la grille : chacun par sa tête (Elisa, 19 déc.), ses mots proposés en
 *  pastille, et à qui le tour ; moi d'abord. Une grande famille tient aussi : qui a trouvé et qui vient de jouer restent
 *  devant, les autres sont ensemble au bout, et un toucher montre tout le monde. */
function EquipeDuMot({ joueurs, auteurs, fini, trouveur, tour }: { joueurs: Member[]; auteurs: string[]; fini: boolean; trouveur?: string; tour: 'fini' | 'moi' | 'autres' }) {
  const { state } = useHome()
  const [liste, setListe] = useState(false)
  if (joueurs.length <= 1) return <p className="shrink-0 px-5 pb-1 pt-0.5 text-center text-note text-brume">Invite des proches pour chercher ensemble.</p>
  const dernier = auteurs[auteurs.length - 1]
  const { devant, autres } = motEquipe(joueurs.map((m) => m.id), auteurs, trouveur, placesEquipe())
  const membre = (id: string) => joueurs.find((m) => m.id === id)!
  const infos = (m: Member) => {
    const moi = m.id === state.me.id
    const n = auteurs.filter((a) => a === m.id).length
    const aTrouve = trouveur === m.id
    const vientDeJouer = !fini && m.id === dernier && !(moi && tour === 'moi')
    // à deux, c'est à l'un ou à l'autre ; à plusieurs, tous ceux qui n'ont pas joué le dernier mot peuvent jouer
    const aSonTour = !fini && !vientDeJouer && (moi ? tour === 'moi' : joueurs.length === 2 && tour === 'autres')
    const mots = `${n} mot${n > 1 ? 's' : ''}`
    const etat = fini ? (aTrouve ? (moi ? 'J’ai trouvé !' : 'A trouvé !') : n ? mots : 'Pas joué') : vientDeJouer ? (moi ? 'J’ai joué' : 'A joué') : aSonTour ? (moi ? 'À toi !' : 'À son tour') : 'Peut jouer'
    return { moi, n, aTrouve, aSonTour, etat, mots, nom: moi ? 'Moi' : prenomDe(m) }
  }
  const tete = (m: Member, taille: number) => {
    const { n, aTrouve, aSonTour } = infos(m)
    return (
      <span className={`relative shrink-0 rounded-full ${aSonTour ? 'mot-a-son-tour' : ''}`} aria-hidden="true">
        <Avatar m={m} size={taille} />
        {(n > 0 || aTrouve) && (
          <span key={`${n}-${aTrouve}`} className={`anim-pop absolute -bottom-1 -right-2.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-extrabold tabular-nums ring-2 ring-carte ${aTrouve ? 'bg-vert-fonce text-white' : 'bg-teinte text-white'}`}>
            {aTrouve ? <Check size={12} strokeWidth={3.8} /> : n}
          </span>
        )}
      </span>
    )
  }
  const ontJoue = autres.filter((id) => auteurs.includes(id)).length
  const etatAutres = fini ? (ontJoue ? `${ontJoue} ${ontJoue > 1 ? 'ont' : 'a'} joué` : 'Pas joué') : 'Peuvent jouer'
  return (
    <>
      <ul className="mx-4 mb-3 mt-2.5 flex shrink-0 rounded-[20px] bg-carte px-1.5 pb-2 pt-2.5 shadow-carte [@media(max-height:619px)]:mb-2 [@media(max-height:619px)]:mt-1.5 [@media(max-height:619px)]:pb-1 [@media(max-height:619px)]:pt-2" aria-label="L’équipe du jour">
        {devant.map((id) => {
          const m = membre(id)
          const { n, aTrouve, aSonTour, etat, mots, nom } = infos(m)
          return (
            <li key={id} className="flex min-w-0 flex-1 basis-0 flex-col items-center text-center" aria-label={`${nom} : ${etat}${!fini && n ? `, ${mots} proposé${n > 1 ? 's' : ''}` : ''}`}>
              {tete(m, 36)}
              <span className="mt-1 w-full truncate px-0.5 text-mini font-bold leading-tight" aria-hidden="true">{nom}</span>
              <span className={`w-full truncate px-0.5 text-mini leading-tight [@media(max-height:619px)]:hidden ${aTrouve ? 'font-bold text-vert-fonce' : aSonTour ? 'font-bold text-teinte-fonce' : 'text-brume'}`} aria-hidden="true">{etat}</span>
            </li>
          )
        })}
        {autres.length > 0 && (
          <li className="flex min-w-0 flex-1 basis-0">
            <button type="button" onClick={() => (tap(), setListe(true))} aria-label={`${autres.length} autres : ${etatAutres}. Voir toute l’équipe`} className="presse cible relative flex min-w-0 flex-1 flex-col items-center text-center">
              <span className="mot-equipe-tas" aria-hidden="true">
                {autres.slice(0, 3).map((id) => <span key={id}><Avatar m={membre(id)} size={24} /></span>)}
              </span>
              <span className="mt-1 w-full truncate px-0.5 text-mini font-bold leading-tight text-teinte-fonce" aria-hidden="true">+{autres.length} autres</span>
              <span className="w-full truncate px-0.5 text-mini leading-tight text-brume [@media(max-height:619px)]:hidden" aria-hidden="true">Voir tout</span>
            </button>
          </li>
        )}
      </ul>
      {liste && (
        <Sheet title="L’équipe du jour" onClose={() => setListe(false)}>
          <ul className="groupe shadow-carte">
            {[...devant, ...autres].map((id, i) => {
              const m = membre(id)
              const { n, aTrouve, aSonTour, etat, mots, nom } = infos(m)
              return (
                <li key={id} className={`flex min-h-[58px] items-center gap-3.5 px-4 py-2 ${i ? 'border-t border-trait' : ''}`}>
                  {tete(m, 38)}
                  <span className="min-w-0 flex-1 truncate pl-1 text-corps font-semibold text-encre">{nom === 'Moi' ? 'Moi' : m.display_name}</span>
                  <span className={`shrink-0 text-note ${aTrouve ? 'font-bold text-vert-fonce' : aSonTour ? 'font-bold text-teinte-fonce' : 'text-brume'}`}>{!fini && n && etat === 'Peut jouer' ? mots : etat}</span>
                </li>
              )
            })}
          </ul>
        </Sheet>
      )}
    </>
  )
}

/** Où en est la grille, en quelques mots (la carte des jeux, celle de l'accueil). */
export function etatDuMot(m: ReturnType<typeof useMot>, seul: string): string {
  const { grille, n, fini, tour, joueurs } = m
  if (fini) return grille?.trouve ? `Trouvé en ${n} essai${n > 1 ? 's' : ''}` : 'Pas trouvé, à demain !'
  if (!n) return joueurs.length > 1 ? 'À trouver ensemble' : seul
  if (tour === 'autres') return joueurs.length === 2 ? `Au tour ${elideDe(prenomDe(joueurs[1]))}` : 'Au tour des autres'
  return `À toi : ${n === MOT_ESSAIS - 1 ? 'dernier essai' : `${MOT_ESSAIS - n} essais restants`}`
}

/** L'inconnu : la silhouette de la personne qui n'a pas encore joué (Elisa, 23 déc. : « genre avec l'inconnu »). */
function Inconnu({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className="block" aria-hidden="true">
      <defs><clipPath id="mot-inconnu"><circle cx="12" cy="12" r="12" /></clipPath></defs>
      <g clipPath="url(#mot-inconnu)">
        <rect width="24" height="24" fill="#E3DAFF" />
        <circle cx="12" cy="9.6" r="6" fill="#8C6BE8" />
        <ellipse cx="12" cy="24.4" rx="10" ry="8" fill="#8C6BE8" />
      </g>
      <text x="12" y="16.6" textAnchor="middle" fill="#fff" style={{ font: '800 13.5px var(--font-rond)' }}>?</text>
    </svg>
  )
}

/** Qui a commencé, qui a joué en dernier, puis l'inconnu tant que le mot n'est pas trouvé (sera-ce toi ?). Le mot trouvé,
 *  l'inconnu s'en va et une coche dit qui l'a trouvé. */
export function TetesDuMot({ mot, size = 24 }: { mot: ReturnType<typeof useMot>; size?: number }) {
  const { state } = useHome()
  const auteurs = mot.grille?.auteurs ?? []
  const trouveur = mot.grille?.trouve ? auteurs[mot.n - 1] : undefined
  return (
    <span className="mot-essais-tetes" aria-hidden="true">
      {motJoueursVus(auteurs).map((id) => {
        const m = state.members.find((x) => x.id === id)
        return (
          <span key={id} className="mot-essais-tete" style={id === trouveur ? { zIndex: 1 } : undefined}>
            {m ? <Avatar m={m} size={size} /> : <Inconnu size={size} />}
            {id === trouveur && <span className="mot-essais-coche"><Check size={9} strokeWidth={4.4} /></span>}
          </span>
        )
      })}
      {!mot.fini && <span key="inconnu" className={`mot-essais-tete ${mot.tour === 'moi' ? 'mot-essais-appel' : ''}`}><Inconnu size={size} /></span>}
    </span>
  )
}

/** Sur la carte de l'accueil : ces têtes, et le nombre d'essais (en chiffres sur un tout petit écran). */
export function EssaisDuMot({ mot }: { mot: ReturnType<typeof useMot> }) {
  return (
    <span className="mot-essais" aria-hidden="true">
      <TetesDuMot mot={mot} />
      <span className="mot-essais-nombre"><span className="mot-essais-long">{motEssaisTexte(mot.n, mot.fini)}</span><span className="mot-essais-court">{mot.n}/{MOT_ESSAIS}</span></span>
    </span>
  )
}

/** Et ce qu'elle dit : qui a commencé, à qui le tour. */
export function texteCarteMot(mot: ReturnType<typeof useMot>, membres: Member[], moi: string): string {
  if (mot.fini) return etatDuMot(mot, '')
  const auteurs = mot.grille?.auteurs ?? []
  const premier = membres.find((m) => m.id === auteurs[0])
  return motCarteTexte({
    n: mot.n,
    seul: mot.joueurs.length <= 1,
    premier: auteurs[0] === moi ? 'moi' : premier ? prenomDe(premier) : 'Un proche',
    tour: mot.tour,
    jeViensDeJouer: auteurs[auteurs.length - 1] === moi,
    tourDe: mot.joueurs.length === 2 ? elideDe(prenomDe(mot.joueurs[1])) : undefined,
    sonTour: mot.joueurs.length === 2 && auteurs[0] === mot.joueurs[1].id,
  })
}

/** L'entrée du mot mystère, en haut des jeux. */
export function MotCarte({ onOpen }: { onOpen: () => void }) {
  const mot = useMot()
  const gain = mot.fini ? mot.grille?.etoiles ?? 0 : etoilesDuMot(mot.n)
  return (
    <button
      onClick={() => {
        tap()
        onOpen()
      }}
      className="presse jour-carte maison-defi-mot"
    >
      <img src="./art/jeu-mot-carre.webp" alt="" />
      {gain > 0 && <span className="jour-gain">+{gain} <Art name="picto-etoile" size={16} /></span>}
      <b>Mot mystère</b>
      <small className={mot.tour === 'moi' ? 'font-semibold' : ''}>{etatDuMot(mot, 'Le mot du jour t’attend')}</small>
    </button>
  )
}
