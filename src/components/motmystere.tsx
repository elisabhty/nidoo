import { Check, Share } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { COULEURS_MOT, dejaPartage, MOT_DEFI, texteGrilleMot } from '../lib/defisFil'
import { select, success, tap, warn } from '../lib/haptic'
import { MOT_ESSAIS, type MotMoi } from '../lib/parties'
import { useHome } from '../lib/store'
import { animationsCalmes } from '../lib/fete'
import { errorText, todayKey } from '../lib/util'
import { Avatar, Page } from './ui'
import { VictoirePanda } from './victoire'
import { CompteurEtoiles } from './stars'

// Le mot mystère du jour : le même mot de 5 lettres pour toute la famille, 6 essais.
// Chacun voit ses lettres ; de la famille, on ne voit que les couleurs (pour ne rien dévoiler).

const COULEUR = COULEURS_MOT
const RANGEES = ['AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN']
const ECART = 6

/** La grille et le clavier tiennent dans l'écran, sans défiler (Elisa, 27 novembre : « tout doit tenir dans
 *  l'écran ») : la grille prend la place qui reste au-dessus du clavier ; sur un petit écran, les touches rapetissent. */
function useTaillesQuiTiennent(enJeu: boolean) {
  const grille = useRef<HTMLDivElement>(null)
  const [t, setT] = useState({ largeur: 300, touche: 48 })
  useLayoutEffect(() => {
    const g = grille.current
    const boite = g?.closest('.overflow-y-auto') as HTMLElement | null
    if (!g || !boite) return
    const ajuster = () => {
      const haut = g.getBoundingClientRect().top - boite.getBoundingClientRect().top + boite.scrollTop
      // le bas de la page garde la barre du bas de l'iPhone, pas toute la marge prévue pour défiler
      const bas = Math.max(8, parseFloat(getComputedStyle(boite).paddingBottom) - 20)
      const touche = boite.clientHeight < 700 ? 42 : 48
      // sous la grille : le clavier (3 rangées), la légende, les marges
      const dessous = enJeu ? 12 + 3 * touche + 2 * ECART + 12 + 18 : 12 + 18
      const place = boite.clientHeight - haut - bas - dessous
      const parLaHauteur = ((place - 5 * ECART) / 6) * 5 + 4 * ECART
      setT({ largeur: Math.floor(Math.max(170, Math.min(300, boite.clientWidth * 0.78, parLaHauteur))), touche })
    }
    ajuster()
    const ro = new ResizeObserver(ajuster)
    ro.observe(boite)
    return () => ro.disconnect()
  }, [enJeu])
  return { grille, ...t }
}

export function useMotMoi() {
  const { state, api } = useHome()
  const [moi, setMoi] = useState<MotMoi | null>(null)
  const ligne = state.mot.find((l) => l.member_id === state.me.id)
  const n = ligne?.motifs.length ?? 0
  useEffect(() => {
    let vivant = true
    api.motMesEssais(state.family.id).then(
      (m) => vivant && setMoi(m),
      () => undefined,
    )
    return () => {
      vivant = false
    }
  }, [api, state.family.id, n])
  return { moi, ligne }
}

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
  const [bulle, setBulle] = useState<string | null>(null)
  const [fete, setFete] = useState(false)
  // « Valider » trop tôt, ou un essai qui ne part pas : la rangée tremble, et l'explication s'écrit sous la grille
  // (la relecture du 6 déc. : pas de bannière)
  const [refus, setRefus] = useState<{ texte: string | null; n: number } | null>(null)
  const refuser = (texte: string | null) => {
    warn()
    setRefus((r) => ({ texte, n: (r?.n ?? 0) + 1 }))
  }
  const motifs = ligne?.motifs ?? []
  const mots = moi?.mots ?? []
  const fini = !!ligne?.trouve || motifs.length >= MOT_ESSAIS || !!moi?.solution

  // le clavier se colore quand la rangée a fini de se retourner, pas avant (il ne dévoile plus la réponse en avance)
  const [vusAuClavier, setVusAuClavier] = useState(mots.length)
  useEffect(() => {
    if (mots.length <= vusAuClavier) return setVusAuClavier(mots.length)
    const t = window.setTimeout(() => setVusAuClavier(mots.length), animationsCalmes() ? 0 : 1050)
    return () => window.clearTimeout(t)
  }, [mots.length]) // eslint-disable-line react-hooks/exhaustive-deps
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
    try {
      const r = await api.motEssai(state.family.id, saisie)
      setSaisie('')
      await reload()
      // trouvé : Panda fait sa danse de victoire (avec le carillon et les confettis)
      if (r.trouve) setFete(true)
      else if (r.solution) setBulle(`Le mot était ${r.solution}`)
    } catch (e) {
      refuser(errorText(e))
    } finally {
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

  const autres = state.members.filter((m) => m.user_id && m.id !== state.me.id)
  const lignes = Array.from({ length: MOT_ESSAIS }, (_, i) => i)
  const { grille, largeur, touche } = useTaillesQuiTiennent(!fini)
  const tuile = (largeur - 4 * ECART) / 5

  return (
    // les étoiles de la maison en haut à droite : les 2 du mot trouvé y volent depuis « Valider » (Elisa, 19 déc.)
    <Page title="Mot mystère" onClose={onClose} trailing={<CompteurEtoiles />}>
      {fete && (
        <VictoirePanda
          prenom={state.me.display_name.split(' ')[0]}
          titre={
            <>
              Mot <em>trouvé</em> !
            </>
          }
          sous={`En ${motifs.length} essai${motifs.length > 1 ? 's' : ''} sur ${MOT_ESSAIS}`}
          etoiles={2}
          onClose={() => setFete(false)}
        />
      )}
      <p className="-mt-1 px-5 text-sous text-brume">Le même mot de 5 lettres pour toute la famille. Six essais pour le trouver.</p>
      <div ref={grille} className="relative mx-auto mt-4 grid gap-1.5" style={{ width: largeur }}>
        {lignes.map((i) => {
          const w = i < mots.length ? mots[i] : i === mots.length && !fini ? saisie.padEnd(5, ' ') : '     '
          const m = motifs[i]
          const enCours = i === mots.length && !fini
          return (
            // la rangée qu'on écrit tremble si on valide trop tôt
            <div key={enCours && refus ? `essai-${refus.n}` : i} className={`grid grid-cols-5 gap-1.5 ${enCours && refus ? 'secoue' : ''}`}>
              {[...w].map((ch, k) => (
                <span
                  // une lettre tapée se pose d'un petit pop dans sa case
                  key={enCours ? `${k}-${ch}` : k}
                  className="flex aspect-square items-center justify-center rounded-[10px] font-rond font-bold"
                  style={{
                    fontSize: Math.round(Math.min(24, tuile * 0.46)),
                    background: m ? COULEUR[m[k]] : '#FFFFFF',
                    color: m ? (m[k] === '0' ? '#5E5A70' : '#fff') : '#2B2540',
                    boxShadow: m ? 'inset 0 -3px 0 rgba(0,0,0,0.1)' : ch.trim() ? 'inset 0 0 0 2px #B9A6F5' : 'inset 0 0 0 1.5px #E4E0EE',
                    animation: m && i === mots.length - 1 ? `jeuTuile 0.5s ease-in-out ${k * 0.11}s both` : enCours && ch.trim() ? 'lettrePose 0.16s ease-out' : undefined,
                  }}
                >
                  {ch.trim()}
                </span>
              ))}
            </div>
          )
        })}
        {bulle && <p className="anim-pop pointer-events-none absolute left-1/2 top-1/2 z-10 w-max max-w-[92%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-teinte px-4 py-2 text-center text-sous font-semibold text-white shadow-[0_10px_26px_-8px_rgba(102,70,204,0.6)]">{bulle}</p>}
      </div>
      <style>{'@keyframes jeuTuile { 0%, 49.9% { background: #fff; color: #2B2540; box-shadow: inset 0 0 0 2px #B9A6F5; } 0% { transform: rotateX(0); } 50% { transform: rotateX(90deg); } 100% { transform: rotateX(0); } } @keyframes lettrePose { 0% { transform: scale(0.82); } 60% { transform: scale(1.08); } 100% { transform: none; } } @media (prefers-reduced-motion: reduce) { [style*="lettrePose"] { animation: none !important; } }'}</style>
      {refus?.texte && !fini && <p key={refus.n} role="status" className="anim-entre mt-2 text-center text-note font-semibold text-peche-fonce">{refus.texte}</p>}
      {fini && !bulle && <p className="mt-3 text-center text-sous font-semibold text-teinte-fonce">{ligne?.trouve ? `Trouvé en ${motifs.length} essai${motifs.length > 1 ? 's' : ''} !` : moi?.solution ? `Le mot était ${moi.solution}` : 'Grille finie'} Nouveau mot demain.</p>}
      {fini && !!motifs.length && (
        <div className="mt-3 flex justify-center">
          {partagee ? (
            <p className="flex min-h-11 items-center gap-1.5 text-note font-semibold text-brume" role="status">
              <Check size={15} strokeWidth={3} aria-hidden="true" /> Ta grille est dans le fil
            </p>
          ) : (
            <button type="button" onClick={() => void partager()} disabled={partage} className="presse flex min-h-11 items-center gap-2 rounded-full bg-teinte-doux px-4 text-sous font-semibold text-teinte-fonce disabled:opacity-60">
              <Share size={17} strokeWidth={2.4} aria-hidden="true" /> {partage ? 'Partage…' : 'Partager ma grille dans le fil'}
            </button>
          )}
        </div>
      )}

      {!fini && (
        <div className="mx-2 mt-3 flex flex-col gap-1.5">
          {RANGEES.map((r, ri) => (
            <div key={r} className="flex justify-center gap-1">
              {ri === 2 && (
                // « Valider » plutôt qu'« Entrée » (Elisa, 29 nov. : « je préfère un bouton confirmer ou valider »)
                // toujours touchable : trop tôt, la rangée tremble (au lieu d'un bouton grisé qui ne dit rien)
                <button onClick={() => void valide()} disabled={busy} aria-label={saisie.length === 5 ? 'Valider le mot' : `Valider le mot (encore ${5 - saisie.length} lettre${5 - saisie.length > 1 ? 's' : ''})`} style={{ height: touche }} className={`presse btn-fondu flex items-center gap-1 rounded-[10px] px-2.5 text-mini font-bold text-white disabled:opacity-40 ${saisie.length === 5 ? 'bg-teinte' : 'bg-[#B9A6F5]'}`}>
                  <Check size={14} strokeWidth={3.2} aria-hidden="true" /> VALIDER
                </button>
              )}
              {[...r].map((ch) => (
                <button
                  key={ch}
                  onClick={() => tape(ch)}
                  className="presse touche-mot w-[8.6vw] max-w-[38px] rounded-[10px] text-sous font-bold"
                  style={{ height: touche, background: touches[ch] ? COULEUR[touches[ch]] : '#FFFFFF', color: touches[ch] && touches[ch] !== '0' ? '#fff' : touches[ch] === '0' ? '#8A869A' : '#2B2540', boxShadow: '0 2px 0 rgba(0,0,0,0.08)' }}
                >
                  {ch}
                </button>
              ))}
              {ri === 2 && (
                <button onClick={efface} disabled={!saisie || busy} aria-label="Effacer une lettre" style={{ height: touche }} className="presse rounded-[10px] bg-white px-2.5 text-mini font-bold text-encre shadow-[0_2px_0_rgba(0,0,0,0.08)] disabled:opacity-40">
                  EFFACER
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="mx-5 mt-3 flex justify-center gap-3 text-mini text-brume">
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-[4px]" style={{ background: COULEUR['2'] }} /> bien placée</span>
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-[4px]" style={{ background: COULEUR['1'] }} /> ailleurs</span>
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-[4px]" style={{ background: COULEUR['0'] }} /> absente</span>
      </div>

      {/* chacun par sa tête (Elisa, 19 déc.) : ses essais en pastille sur son avatar, la coche verte pour qui l'a trouvé ;
          moi d'abord. Jamais les lettres. */}
      <p className="entete mt-6">La famille aujourd’hui</p>
      <div className="groupe mx-4 mb-6 px-1.5 pb-3 pt-3.5 shadow-carte">
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(70px,1fr))] gap-y-3">
          {[state.me, ...autres].map((m) => {
            const l = state.mot.find((x) => x.member_id === m.id)
            const n = l?.motifs.length ?? 0
            const trouve = !!l?.trouve
            const rate = !trouve && n >= MOT_ESSAIS
            const qui = m.id === state.me.id ? 'Moi' : m.display_name.split(' ')[0]
            const etat = !n ? 'Pas encore joué' : trouve ? `Trouvé en ${n} essai${n > 1 ? 's' : ''}` : rate ? 'Pas trouvé' : `${n} essai${n > 1 ? 's' : ''} sur ${MOT_ESSAIS}`
            return (
              <li key={m.id} className="flex min-w-0 flex-col items-center gap-1 text-center" aria-label={`${qui} : ${etat}`}>
                <span className={`relative transition-opacity duration-300 ${n ? '' : 'opacity-45'}`} aria-hidden="true">
                  <Avatar m={m} size={46} />
                  {n > 0 && (
                    <span key={`${n}-${trouve}`} className={`anim-pop absolute -bottom-1 -right-2 flex h-[22px] min-w-[22px] items-center justify-center gap-px rounded-full px-1.5 text-mini font-extrabold tabular-nums ring-2 ring-carte ${trouve ? 'bg-vert text-white' : rate ? 'bg-[#DEDAE8] text-encre/65' : 'bg-teinte text-white'}`}>
                      {trouve && <Check size={12} strokeWidth={3.6} />}{n}
                    </span>
                  )}
                </span>
                <span className="w-full truncate px-0.5 text-note font-semibold" aria-hidden="true">{qui}</span>
                <span className={`-mt-1 w-full truncate px-0.5 text-mini ${trouve ? 'font-bold text-vert-fonce' : 'text-brume'}`} aria-hidden="true">{!n ? 'Pas encore' : trouve ? 'Trouvé' : rate ? 'Pas trouvé' : 'En cours'}</span>
              </li>
            )
          })}
        </ul>
        {autres.length === 0 && <p className="px-2.5 pt-3 text-note text-brume">Invite des proches pour jouer au même mot.</p>}
      </div>
    </Page>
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
