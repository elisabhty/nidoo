import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Check, Plus, RotateCcw } from 'lucide-react'
import {
  AMBIANCES_DIRECT, DEUX_TEMPS, LONGUEURS, RANGS, chaos, dansLaPartie, demarrer, manches, prochaine, suivanteDansPartie, thermo, titreClasse, unite,
  type ActionDirect, type ContenuDirect, type JeuDirect, type ReponseDirect, type SalonDirect,
} from '../lib/soireesDirect'
import { useHome } from '../lib/store'
import { select, success, tap } from '../lib/haptic'
import type { Member } from '../lib/types'
import { Avatar, Page, Sheet } from './ui'
import { usePrevenir } from './salle'
import { ReactionsJeu } from './reactionsJeu'
import { JEUX_FAMILLE, JouerDilemme, JouerProbable, JouerTrio, QuestionFamille, VerdictDilemme, VerdictProbable, VerdictTrio, bulleFamille } from './jeuxDirectFamille'
import {
  JouerConnait, JouerEcrit, JouerVerites, ValiderConnait, VerdictConnait, VerdictEcrit, VerdictVerites, VoterEcrit, VoterVerites, bulleDeux,
} from './jeuxDirectDeux'
import { CompteurEtoiles } from './stars'

// Les jeux de soirée en direct (Elisa, 10 déc. : ses maquettes « T’avoues ou pas ? », « Classe-moi ça ! »,
// « Donne les rôles », « Grave à combien ? », et « Temps réel ») : chacun répond sur son téléphone, on voit qui a
// répondu, et tout le monde découvre les réponses en même temps. Un jeu = une tuile, comme les autres (pas de barre
// pour passer de l'un à l'autre). Le style BD des autres jeux de soirée, avec le Panda à la place de la mascotte.

export const jeuxDirect = [
  { id: 'probable', couleurs: { '--s0': '#f5a524', '--s1': '#f7b53e', '--s2': '#e0910f', '--accent': '#6b21a8' }, name: 'Qui est le plus susceptible de…', hint: 'Désignez-vous en secret.', art: 'stickers/panda-rire', haut: 'LE PLUS', bas: 'SUSCEPTIBLE…', sous: 'désigne quelqu’un en secret.' },
  { id: 'trio', couleurs: { '--s0': '#13a36f', '--s1': '#17b27a', '--s2': '#0f8f61', '--accent': '#be185d' }, name: 'Garde, échange ou zappe ?', hint: 'Trois choses, trois décisions.', art: 'stickers/panda-amour', haut: 'GARDE, ÉCHANGE', bas: 'OU ZAPPE ?', sous: 'une chose de chaque.' },
  { id: 'dilemme', couleurs: { '--s0': '#e2502b', '--s1': '#ea6440', '--s2': '#c8411f', '--accent': '#1e3a8a' }, name: 'Tu préfères ?', hint: 'Deux choix, un seul possible.', art: 'stickers/panda-nostalgique', haut: 'TU', bas: 'PRÉFÈRES ?', sous: 'deux choix, un seul possible.' },
  { id: 'avoues', couleurs: { '--s0': '#e03a85', '--s1': '#ea4b93', '--s2': '#cc2c75', '--accent': '#6b21a8' }, name: 'T’avoues ou pas ?', hint: 'Avoue ou nie, en direct.', art: 'stickers/emo-timide', haut: 'T’AVOUES', bas: 'OU PAS ?', sous: 'avoue ou nie. découvre ce que la famille avoue.' },
  { id: 'classe', couleurs: { '--s0': '#7c3aed', '--s1': '#8a4ff0', '--s2': '#6d2ad8', '--accent': '#0f766e' }, name: 'Classe-moi ça !', hint: 'Du moins pire au pire.', art: 'stickers/emo-reflechit', haut: 'CLASSE-MOI', bas: 'ÇA !', sous: 'du moins pire au pire. qui pense comme toi ?' },
  { id: 'roles', couleurs: { '--s0': '#f0a20c', '--s1': '#f6b021', '--s2': '#de920a', '--accent': '#b91c1c' }, name: 'Donne les rôles', hint: 'Trois rôles, à qui ?', art: 'stickers/couronne', haut: 'DONNE', bas: 'LES RÔLES 👑', sous: 'répartis les 3 rôles. révélation en direct.' },
  { id: 'grave', couleurs: { '--s0': '#0e9bb5', '--s1': '#13acc7', '--s2': '#0b879f', '--accent': '#c2410c' }, name: 'Grave à combien ?', hint: 'Note de 0 à 10.', art: 'stickers/panda-stresse', haut: 'GRAVE À', bas: 'COMBIEN ? 🌡️', sous: 'note de 0 à 10. découvre la moyenne.' },
  { id: 'ecrit', couleurs: { '--s0': '#f97316', '--s1': '#fa8434', '--s2': '#e3620b', '--accent': '#1e3a8a' }, name: 'Qui l’a écrit ?', hint: 'Devine qui a écrit quoi.', art: 'stickers/lettre', haut: 'QUI L’A', bas: 'ÉCRIT ? ✍️', sous: 'réponds en secret. démasque les auteurs.' },
  { id: 'verites', couleurs: { '--s0': '#dc2626', '--s1': '#e43a3a', '--s2': '#c41e1e', '--accent': '#581c87' }, name: 'Deux vérités, un mensonge', hint: 'Trouve le mensonge.', art: 'stickers/emo-coquin', haut: 'DEUX VÉRITÉS', bas: 'UN MENSONGE 🤥', sous: 'tout le monde écrit en même temps. puis on vote.' },
  { id: 'connait', couleurs: { '--s0': '#a21caf', '--s1': '#b42ac2', '--s2': '#8f159b', '--accent': '#0f766e' }, name: 'Qui me connaît ?', hint: 'Devine la réponse de la vedette.', art: 'stickers/etoile', haut: 'QUI ME', bas: 'CONNAÎT ? ⭐', sous: 'devine la réponse de la vedette.' },
] as const satisfies readonly { id: JeuDirect; couleurs: Record<string, string>; name: string; hint: string; art: string; haut: string; bas: string; sous: string }[]
type Def = (typeof jeuxDirect)[number]

// le nom dans la barre, entier : les plus longs étaient coupés (« Qui est le plus susc… »)
const TITRE_COURT: Partial<Record<JeuDirect, string>> = { probable: 'Le plus susceptible', trio: 'Garde ou zappe ?', verites: 'Deux vérités…' }

export function JeuDirectPage({ jeu, fermer }: { jeu: Def; fermer: () => void }) {
  return (
    <Page title={TITRE_COURT[jeu.id] ?? jeu.name} back="Jeux" onClose={fermer} compact jeu soleil={[jeu.couleurs['--s0'], jeu.couleurs['--s1'], jeu.couleurs['--s2']]} trailing={<CompteurEtoiles jeu />}>
      <div className="flex grow flex-col">
        <Salon jeu={jeu} />
      </div>
    </Page>
  )
}

const nomDe = (m: Member | undefined, moi: string) => (!m ? 'Quelqu’un' : m.id === moi ? 'Toi' : m.display_name)

function Salon({ jeu }: { jeu: Def }) {
  const { state, api } = useHome()
  const moi = state.me
  const fid = moi.family_id
  const rpc = api.soiree
  const gens = useMemo(() => new Map([state.me, ...state.members].map((m) => [m.id, m])), [state.me, state.members])
  const [s, setS] = useState<SalonDirect | null>(null)
  const [erreur, setErreur] = useState('')
  const [creer, setCreer] = useState(false)
  const ref = useRef<SalonDirect | null>(null)
  const verrou = useRef(false)
  // « Qui l'a écrit ? » : ma réponse, pour reconnaître ma carte au moment de voter
  const monTexte = useRef<string | null>(null)
  // « Qui me connaît ? » : la vedette tourne parmi les joueurs du salon
  const avecVedette = (c: ContenuDirect, changer = false): ContenuDirect => {
    if (jeu.id !== 'connait') return c
    const js = ref.current?.joueurs ?? [moi.id]
    const ved = ref.current?.contenu.vedette
    const i = ved ? js.indexOf(ved) : -1
    return { ...c, vedette: changer || i < 0 ? js[(i + 1) % js.length] ?? moi.id : ved }
  }
  const appliquer = useCallback((v: SalonDirect) => {
    const c = ref.current
    if (c && c.id === v.id && v.revision < c.revision) return
    ref.current = v
    setS(v)
  }, [])
  const lire = useCallback(async () => {
    const c = ref.current
    if (!rpc || !c) return
    try { appliquer(await rpc(fid, jeu.id, 'lire', c.id)) } catch { /* la prochaine mise à jour rattrapera */ }
  }, [rpc, fid, jeu.id, appliquer])

  useEffect(() => {
    if (!rpc) return
    let fini = false
    let arreter: (() => void) | undefined
    let minuteur = 0
    rpc(fid, jeu.id, 'entrer', null, null, jeu.id === 'connait' ? { ...prochaine(jeu.id, null), vedette: moi.id } : prochaine(jeu.id, null))
      .then((v) => {
        if (fini) return
        appliquer(v)
        arreter = api.suivreSoiree?.(v.id, () => void lire())
        minuteur = window.setInterval(() => void lire(), 12000)
      })
      .catch(() => setErreur('Impossible d’ouvrir le salon. Vérifie ta connexion.'))
    return () => {
      fini = true
      arreter?.()
      window.clearInterval(minuteur)
      const c = ref.current
      if (c) void rpc(fid, jeu.id, 'quitter', c.id).catch(() => undefined)
    }
  }, [rpc, api, fid, jeu.id, appliquer, lire])

  const agir = async (action: Exclude<ActionDirect, 'entrer' | 'lire' | 'quitter'>, valeur?: unknown) => {
    const c = ref.current
    if (!rpc || !c || verrou.current) return
    verrou.current = true
    try {
      appliquer(await rpc(fid, jeu.id, action, c.id, c.manche, valeur))
      setErreur('')
    } catch {
      setErreur('Ça n’est pas passé. Réessaie.')
    } finally {
      verrou.current = false
    }
  }
  const repondre = (v: ReponseDirect) => {
    success()
    if (jeu.id === 'ecrit' && typeof v === 'string') monTexte.current = v
    void (async () => {
      await agir('repondre', v)
      // seul dans le salon : pas de bouton « Révéler », ça se dévoile tout de suite (Elisa, 12 déc.). À plusieurs, la
      // base le fait dès que tout le monde a répondu.
      const c = ref.current
      if (c && !c.reponses && c.joueurs.length < 2 && !(DEUX_TEMPS.includes(jeu.id) && (c.etape ?? 1) === 1)) await agir('reveler')
    })()
  }

  const amb = s?.contenu.amb
  const deux = DEUX_TEMPS.includes(jeu.id)
  const etape = s?.etape ?? 1
  // une partie : 10, 15 ou 20 manches tirées au hasard ; sans total, on est aux réglages
  const enPartie = !!s?.contenu.total
  const k = s?.contenu.k ?? 0
  const total = s?.contenu.total ?? 0
  const derniere = enPartie && k + 1 >= total
  // connait, étape 2 : seule la vedette vote ; les autres la regardent choisir
  const phase = !s ? 'charge' : !enPartie ? 'reglages' : s.reponses ? 'revele' : s.ma_reponse != null ? 'attente' : etape === 2 ? 'vote' : 'jeu'
  const vedette = s?.contenu.vedette
  const joueurs = s?.joueurs ?? []
  const seul = joueurs.length < 2
  // les proches qui ne sont pas dans le salon : on les prévient d'un toucher (ils rejoignent depuis l'invitation)
  const { prevenir, prevenu } = usePrevenir(jeu.id, jeu.name)
  const absents = state.members.filter((m) => m.user_id && m.id !== moi.id && !joueurs.includes(m.id)).map((m) => m.id)
  const aPrevenir = absents.filter((id) => !prevenu(id))

  // les réglages, sur mon téléphone, jusqu'au « C'est parti »
  const ambiances = AMBIANCES_DIRECT[jeu.id]
  const [ambChoix, setAmbChoix] = useState<string | null>(null)
  const [longueur, setLongueur] = useState<number>(10)
  const ambReglee = ambChoix ?? (amb && ambiances.some((a) => a.cle === amb) ? amb : ambiances[0].cle)
  const dispo = manches(jeu.id, ambReglee).length
  const choixLongueur = [...new Set(LONGUEURS.map((n) => Math.min(n, dispo)))]
  const lancer = (a: string, n: number) => { select(); void agir('suivante', avecVedette(demarrer(jeu.id, a, n), true)) }
  const reglages = () => { tap(); void agir('suivante', avecVedette(prochaine(jeu.id, null, s?.contenu.amb))) }

  // quelqu'un ne répond plus (téléphone posé, appli fermée) : au bout de 20 s, on peut ne plus l'attendre
  const [patience, setPatience] = useState(false)
  const cleManche = s ? `${s.id}:${s.manche}:${etape}` : ''
  useEffect(() => {
    setPatience(false)
    if (phase !== 'attente') return
    const t = window.setTimeout(() => setPatience(true), 20000)
    return () => window.clearTimeout(t)
  }, [phase, cleManche])
  const attendus = s ? joueurs.filter((j) => !s.ont_repondu.includes(j)) : []
  const peutForcer = !!s && attendus.length > 0 && !(deux && etape === 1 && s.ont_repondu.length < 2)

  let bulle: ReactNode = 'J’ouvre le salon…'
  if (erreur) bulle = erreur
  else if (!rpc) bulle = 'Ce jeu se joue en direct : il faut être connecté à la famille.'
  else if (s && phase === 'reglages') bulle = seul ? 'Choisis l’ambiance et le nombre de questions. Préviens la famille pour jouer ensemble !' : 'Choisis l’ambiance et le nombre de questions : tout le salon joue la même partie.'
  else if (s && phase === 'jeu') bulle = seul && deux ? 'Ce jeu se joue à deux au moins : préviens la famille !' : jeu.id === 'connait' && vedette !== moi.id ? `Mets-toi dans la tête de ${nomDe(gens.get(vedette ?? ''), moi.id)} et réponds comme elle ou lui !` : CONSIGNE[jeu.id]
  else if (s && phase === 'attente' && seul) bulle = deux ? 'Réponse envoyée ! Il faut au moins une autre réponse : préviens la famille.' : 'Un instant…'
  else if (s && phase === 'attente') bulle = `${etape === 2 ? 'Vote envoyé' : 'Réponse envoyée'} ! On attend ${attendus.map((j) => nomDe(gens.get(j), moi.id)).join(', ') || 'les autres'}…`
  else if (s && phase === 'vote') bulle = jeu.id === 'connait' ? (vedette === moi.id ? 'Touche toutes les réponses proches de la tienne, même avec une faute !' : `Regarde ${nomDe(gens.get(vedette ?? ''), moi.id)} choisir les bonnes réponses…`) : jeu.id === 'ecrit' ? 'Qui a écrit quoi ? Fie-toi au style de chacun !' : 'Une seule phrase est fausse pour chacun. À toi de la trouver !'
  else if (s && phase === 'revele') bulle = derniere ? 'C’était la dernière ! Une autre partie ?' : jeu.id === 'ecrit' || jeu.id === 'verites' || jeu.id === 'connait' ? bulleDeux(jeu.id, s, moi.id, gens) : verdictBulle(jeu.id, s, moi.id, gens)

  return (
    // la scène remplit l'écran, la carte prend la place qui reste (Elisa, 16 déc. : « tout ce qui reste en blanc »)
    <section className="soiree-scene relative flex grow flex-col px-4 pb-1 pt-2" style={jeu.couleurs as CSSProperties}>
      <div className="relative z-10 flex grow flex-col items-center">
        {phase === 'reglages' || phase === 'charge' ? (
          <>
            <img src={`./art/${jeu.art}.webp`} alt="" className="soiree-vedette mt-auto object-contain" />
            <div className="flex select-none flex-col items-center" aria-hidden="true">
              <span className="soiree-contour z-10 -mb-0.5 font-rond text-[28px] font-extrabold leading-none text-white">{jeu.haut}</span>
              <span className="soiree-cadre -rotate-2 rounded-lg bg-(--accent) px-4 py-1"><span className="soiree-contour block font-rond text-[30px] font-extrabold leading-none text-white">{jeu.bas}</span></span>
            </div>
            <p className="mt-2 text-center font-rond text-sous font-bold text-white drop-shadow-[0_2px_0_#111]">{jeu.sous}</p>
          </>
        ) : (
          // en partie : une ligne, pour laisser la place au jeu (tout tient dans l'écran)
          <div className="flex w-full items-center gap-1.5">
            <span className="soiree-cadre -rotate-1 whitespace-nowrap rounded-lg bg-(--accent) px-2.5 py-1 font-rond text-[14px] font-extrabold text-white">{Math.min(k + 1, total)} / {total}</span>
            <span className="flex-1" />
            {jeu.id === 'connait' && <button type="button" disabled={!s || joueurs.length < 2} onClick={() => { tap(); if (s) void agir('suivante', avecVedette(s.contenu, true)) }} className="soiree-petit flex h-10 items-center rounded-full bg-[#FEF9EE] px-3 text-[12.5px] font-extrabold whitespace-nowrap text-[#111] disabled:opacity-60" aria-label="Changer de vedette">⭐ Vedette</button>}
            <button type="button" disabled={!s} onClick={() => { tap(); setCreer(true) }} className="soiree-petit flex h-10 items-center gap-1 whitespace-nowrap rounded-full bg-white px-3 text-[12.5px] font-extrabold text-[#111]"><Plus size={14} strokeWidth={3} aria-hidden="true" /> Créer</button>
            <ReactionsJeu session={s && joueurs.length > 1 ? s.id : null} clair />
          </div>
        )}

        {/* qui est dans le salon : un ✓ sur ceux qui ont répondu */}
        <div className="mt-2.5 flex w-full flex-wrap items-center justify-center gap-1.5" aria-label="Le salon" aria-live="polite">
          {joueurs.map((j) => {
            const m = gens.get(j)
            const enJeu = phase !== 'reglages' && phase !== 'charge'
            const fait = !!s && enJeu && (s.reponses ? j in s.reponses : s.ont_repondu.includes(j))
            const etat = !enJeu ? 'là' : fait ? (etape === 2 ? 'a voté' : 'a répondu') : jeu.id === 'connait' && j === vedette ? 'vedette' : 'réfléchit'
            return (
              <span key={j} className="soiree-petit flex min-w-0 max-w-[132px] items-center gap-1.5 rounded-full bg-[#FEF9EE] py-0.5 pl-0.5 pr-2.5" aria-label={`${nomDe(m, moi.id)} : ${etat}`}>
                <span className="relative shrink-0">
                  {m ? <Avatar m={m} size={28} /> : <span className="block h-7 w-7 rounded-full bg-neutral-300" />}
                  {enJeu && (
                    <span aria-hidden="true" className={`absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full border-[1.5px] border-[#111] text-[9px] font-black ${fait ? 'bg-[#34D399] text-[#111]' : 'bg-white text-neutral-500'}`}>
                      {fait ? <Check size={10} strokeWidth={4} /> : jeu.id === 'connait' && j === vedette ? '⭐' : '…'}
                    </span>
                  )}
                </span>
                <span className="truncate font-rond text-[12px] font-extrabold text-[#111]">{nomDe(m, moi.id)}</span>
              </span>
            )
          })}
          {absents.length > 0 && (
            <button type="button" disabled={!aPrevenir.length} onClick={() => void prevenir(aPrevenir)} className="soiree-petit flex min-h-8 items-center rounded-full bg-white px-3 text-[12px] font-extrabold text-[#111] disabled:opacity-70">
              {aPrevenir.length ? '+ Prévenir la famille' : '✓ Famille prévenue'}
            </button>
          )}
        </div>

        <div className={`flex w-full flex-col ${phase === 'reglages' || phase === 'charge' ? 'mb-auto justify-center' : 'grow'}`}>
        {/* en partie, la carte garde la même taille d'une étape à l'autre (répondre, attendre, découvrir) : elle prend la
            place qui reste, au lieu de flotter au milieu avec du vide au-dessus et en dessous (Elisa, 19 déc.) */}
        <div className={`relative flex w-full flex-col pt-3 ${phase === 'revele' || phase === 'vote' ? 'mt-1.5' : 'mt-3'} ${phase === 'jeu' || phase === 'attente' ? 'max-h-[720px] grow' : phase === 'reglages' || phase === 'charge' ? '' : 'grow'}`}>
          {phase !== 'reglages' && (
            <span className="soiree-cadre absolute left-4 top-0 z-20 max-w-[85%] -rotate-2 truncate rounded-md bg-(--accent) px-3 py-1 font-rond text-[11px] font-extrabold uppercase tracking-wider text-white">
              {phase === 'attente' ? '📡 En direct' : phase === 'revele' ? RUBAN_VERDICT[jeu.id] : phase === 'vote' ? RUBAN_VOTE[jeu.id] : jeu.id === 'classe' ? s?.contenu.titre : RUBAN[jeu.id]}
            </span>
          )}
          {!s ? (
            <div className="soiree-grande flex min-h-[160px] items-center justify-center rounded-3xl bg-[#FEF9EE] text-sous font-extrabold text-neutral-500">{erreur || 'Connexion au salon…'}</div>
          ) : phase === 'reglages' ? (
            <div className="soiree-grande soiree-entre -mt-3 rounded-3xl bg-[#FEF9EE] px-3.5 pb-4 pt-3.5">
              {ambiances.length > 1 && (
                <>
                  <p className="mb-2 font-rond text-[12px] font-extrabold uppercase tracking-wider text-neutral-600">L’ambiance</p>
                  <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Ambiance">
                    {ambiances.map((a) => (
                      <button key={a.cle} type="button" role="radio" aria-checked={ambReglee === a.cle} onClick={() => { select(); setAmbChoix(a.cle) }} className="soiree-carte relative flex flex-col items-center rounded-2xl px-1 py-2" style={{ background: ambReglee === a.cle ? '#FDE047' : '#fff' }}>
                        {ambReglee === a.cle && <span className="absolute -right-1.5 -top-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#111] bg-[#1C1917] text-white" aria-hidden="true"><Check size={13} strokeWidth={3.5} /></span>}
                        <span className="mb-0.5 flex h-9 w-9 items-center justify-center rounded-full border-[2.5px] border-[#111] text-lg" style={{ background: a.fond }} aria-hidden="true">{a.emoji}</span>
                        <span className="font-rond text-[12px] font-extrabold uppercase text-[#111]">{a.label}</span>
                        <span className="text-[10.5px] font-bold text-neutral-600">{manches(jeu.id, a.cle).length} {unite[jeu.id]}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
              {/* les longueurs possibles, sans doublon : une ambiance de 10 questions ne propose plus « 10 · 10 · 10 » (dont deux
                  grisés) ; une seule longueur possible, on la dit simplement (revue des jeux, 19 déc.) */}
              {choixLongueur.length > 1 ? (
                <>
                  <p className={`mb-2 font-rond text-[12px] font-extrabold uppercase tracking-wider text-neutral-600 ${ambiances.length > 1 ? 'mt-3.5' : ''}`}>Combien de {unite[jeu.id]} ?</p>
                  <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${choixLongueur.length}, minmax(0, 1fr))` }} role="radiogroup" aria-label={`Nombre de ${unite[jeu.id]}`}>
                    {choixLongueur.map((nn) => {
                      const pris = Math.min(longueur, dispo) === nn
                      return (
                        <button key={nn} type="button" role="radio" aria-checked={pris} onClick={() => { select(); setLongueur(nn) }}
                          className="soiree-carte rounded-2xl py-2.5 font-rond text-[22px] font-extrabold text-[#111]" style={{ background: pris ? '#FDE047' : '#fff' }}>
                          {nn}
                        </button>
                      )
                    })}
                  </div>
                  <p className="mt-2 text-center text-[11.5px] font-bold text-neutral-600">Au hasard, sans doublon.</p>
                </>
              ) : (
                <p className={`text-center text-[12.5px] font-bold text-neutral-600 ${ambiances.length > 1 ? 'mt-3.5' : ''}`}>Au programme : {dispo} {unite[jeu.id]}, au hasard.</p>
              )}
              <button type="button" onClick={() => lancer(ambReglee, Math.min(longueur, dispo))} className="soiree-bouton mt-3 w-full rounded-2xl bg-[#FDE047] py-3.5 font-rond text-titre3 font-extrabold uppercase tracking-wide text-[#111]">C’est parti !</button>
            </div>
          ) : phase === 'jeu' ? (
            <div key={`${s.id}-${s.manche}`} className="soiree-grande soiree-entre flex grow flex-col rounded-3xl bg-[#FDE047] px-4 pb-4 pt-8">
              {jeu.id === 'avoues' && <JouerAvoues c={s.contenu} repondre={repondre} />}
              {jeu.id === 'grave' && <JouerGrave c={s.contenu} repondre={repondre} />}
              {jeu.id === 'classe' && <JouerClasse c={s.contenu} repondre={repondre} />}
              {jeu.id === 'roles' && <JouerRoles c={s.contenu} joueurs={joueurs} gens={gens} moi={moi.id} repondre={repondre} />}
              {jeu.id === 'ecrit' && <JouerEcrit c={s.contenu} repondre={repondre} />}
              {jeu.id === 'verites' && <JouerVerites c={s.contenu} repondre={repondre} />}
              {jeu.id === 'connait' && <JouerConnait c={s.contenu} gens={gens} moi={moi.id} repondre={repondre} />}
              {jeu.id === 'probable' && <JouerProbable c={s.contenu} joueurs={joueurs} gens={gens} moi={moi.id} repondre={repondre} />}
              {jeu.id === 'trio' && <JouerTrio c={s.contenu} repondre={repondre} />}
              {jeu.id === 'dilemme' && <JouerDilemme c={s.contenu} repondre={repondre} />}
            </div>
          ) : phase === 'vote' ? (
            <div key={`v-${s.id}-${s.manche}`} className="soiree-grande soiree-entre flex grow flex-col rounded-3xl bg-[#FDE047] px-4 pb-4 pt-8">
              {jeu.id === 'ecrit' && <p className="mb-2 font-rond text-sous font-extrabold leading-snug text-[#111]">{s.contenu.q}</p>}
              {jeu.id === 'ecrit' && <VoterEcrit s={s} gens={gens} moi={moi.id} monTexte={monTexte.current} repondre={repondre} />}
              {jeu.id === 'verites' && <VoterVerites s={s} gens={gens} moi={moi.id} repondre={repondre} />}
              {jeu.id === 'connait' && <><p className="mb-2 font-rond text-sous font-extrabold leading-snug text-[#111]">{s.contenu.q}</p><ValiderConnait s={s} gens={gens} moi={moi.id} repondre={repondre} /></>}
            </div>
          ) : phase === 'attente' ? (
            // plus de bouton « Révéler » (Elisa, 12 déc.) : tout se dévoile seul quand chacun a répondu
            <div className="soiree-grande soiree-entre flex grow flex-col items-center justify-center rounded-3xl bg-[#FEF9EE] px-5 pb-5 pt-8 text-center">
              <span className="soiree-cadre mx-auto mb-2 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#FDE047] text-xl motion-safe:animate-bounce" aria-hidden="true">📡</span>
              <h3 className="font-rond text-titre3 font-extrabold text-[#111]">{etape === 2 ? 'Tes votes sont envoyés !' : 'Ta réponse est envoyée !'}</h3>
              <p className="mt-1 text-note font-bold text-neutral-600">{deux && etape === 1 ? (jeu.id === 'connait' ? 'Les réponses s’affichent dès que tout le monde a écrit.' : 'Les votes commencent dès que tout le monde a écrit.') : 'Tout se dévoile dès que tout le monde a répondu.'}</p>
              {patience && peutForcer && (
                <button type="button" onClick={() => { tap(); void agir('reveler') }} className="presse mt-2 min-h-11 px-2 text-note font-extrabold text-(--accent) underline underline-offset-2">
                  Ne plus attendre {attendus.map((j) => nomDe(gens.get(j), moi.id)).join(', ')}
                </button>
              )}
            </div>
          ) : (
            // le ruban ne mord plus sur la question (pt-8) ; la question prend la place libre, la réponse de la famille en dessous
            <div key={`r-${s.id}-${s.manche}`} className="soiree-grande soiree-entre flex grow flex-col rounded-3xl bg-[#FEF9EE] px-4 pb-3.5 pt-8">
              <Question jeu={jeu.id} c={s.contenu} verdict />
              {jeu.id === 'avoues' && <VerdictAvoues s={s} moi={moi.id} gens={gens} />}
              {jeu.id === 'grave' && <VerdictGrave s={s} moi={moi.id} gens={gens} />}
              {jeu.id === 'classe' && <VerdictClasse s={s} moi={moi.id} gens={gens} />}
              {jeu.id === 'roles' && <VerdictRoles s={s} moi={moi.id} gens={gens} />}
              {jeu.id === 'ecrit' && <VerdictEcrit s={s} moi={moi.id} gens={gens} />}
              {jeu.id === 'verites' && <VerdictVerites s={s} moi={moi.id} gens={gens} />}
              {jeu.id === 'connait' && <VerdictConnait s={s} moi={moi.id} gens={gens} />}
              {jeu.id === 'probable' && <VerdictProbable s={s} moi={moi.id} gens={gens} />}
              {jeu.id === 'trio' && <VerdictTrio s={s} moi={moi.id} gens={gens} />}
              {jeu.id === 'dilemme' && <VerdictDilemme s={s} moi={moi.id} gens={gens} />}
            </div>
          )}
        </div>
        </div>

        <div className="mt-2.5 w-full space-y-2">
          <div className={`flex items-center gap-2 ${(phase === 'reglages' || (phase === 'jeu' && !seul && !(jeu.id === 'connait' && vedette !== moi.id)) || (phase === 'vote' && jeu.id !== 'connait') || (phase === 'revele' && jeu.id === 'grave' && !seul)) && !erreur ? 'hidden' : ''}`}>
            <img src="./art/stickers/panda-rire.webp" alt="" className={`${phase === 'revele' || phase === 'vote' ? 'h-12 w-12' : 'soiree-panda'} shrink-0 object-contain drop-shadow-[0_3px_0_#111]`} />
            <div className="soiree-bulle relative flex-1 rounded-2xl bg-[#FEF9EE] px-3 py-2">
              <p className="text-note font-bold leading-snug text-[#111]" aria-live="polite">{bulle}</p>
            </div>
          </div>
          {phase === 'revele' && s && (derniere ? (
            // la fin de la partie : on rejoue (un nouveau tirage), ou on change les réglages
            <div className="flex gap-2">
              <button type="button" onClick={reglages} className="soiree-bouton flex-1 rounded-2xl bg-white py-3.5 font-rond text-sous font-extrabold uppercase text-[#111]">Réglages</button>
              <button type="button" onClick={() => lancer(s.contenu.amb ?? ambReglee, total)} className="soiree-bouton flex flex-[2] items-center justify-center gap-1.5 rounded-2xl bg-[#FDE047] py-3.5 font-rond text-titre3 font-extrabold uppercase text-[#111]"><RotateCcw size={18} strokeWidth={2.8} aria-hidden="true" /> Rejouer</button>
            </div>
          ) : (
            <button type="button" onClick={() => { select(); void agir('suivante', avecVedette(suivanteDansPartie(jeu.id, s.contenu) ?? prochaine(jeu.id, s.contenu), true)) }} className="soiree-bouton w-full rounded-2xl bg-[#FDE047] py-3.5 font-rond text-titre3 font-extrabold uppercase tracking-wide text-[#111]">{SUIVANT[jeu.id]}</button>
          ))}
        </div>
      </div>
      {creer && s && <Creer jeu={jeu.id} amb={amb} onClose={() => setCreer(false)} lancer={(c) => { setCreer(false); void agir('suivante', avecVedette(dansLaPartie(c, s.contenu))) }} />}
    </section>
  )
}

const RUBAN: Record<JeuDirect, string> = { avoues: '🫣 T’avoues ou pas ?', classe: '', roles: '👑 Attribue les 3 rôles', grave: '🌡️ Note de 0 à 10', ecrit: '✍️ Réponds en secret', verites: '🤥 Écris en secret', connait: '⭐ Réponds en secret', probable: '🫵 Vote en secret', trio: '💖 Garde · 🔁 Échange · 🚫 Zappe', dilemme: '🤔 Choisis en secret' }
const RUBAN_VOTE: Record<JeuDirect, string> = { avoues: '', classe: '', roles: '', grave: '', ecrit: '🕵️ Qui a écrit quoi ?', verites: '🤥 Démasque les mensonges', connait: '👆 La vedette valide', probable: '', trio: '', dilemme: '' }
const RUBAN_VERDICT: Record<JeuDirect, string> = { avoues: '🫣 Les aveux de la famille', classe: '🏆 Le classement de la famille', roles: '👑 Verdict en direct', grave: '🌡️ Moyenne du salon', ecrit: '✍️ Les auteurs démasqués', verites: '🤥 Verdict du salon', connait: '⭐ Verdict complicité', probable: '🫵 Le verdict de la famille', trio: '💖 Les choix de la famille', dilemme: '🤔 La famille a choisi' }
const SUIVANT: Record<JeuDirect, string> = { avoues: 'Question suivante', classe: 'Manche suivante', roles: 'Scénario suivant', grave: 'Situation suivante', ecrit: 'Question suivante', verites: 'Manche suivante', connait: 'Question suivante', probable: 'Question suivante', trio: 'Trio suivant', dilemme: 'Dilemme suivant' }
const CONSIGNE: Record<JeuDirect, string> = {
  avoues: 'Sois honnête ! «\u00A0J’avoue\u00A0» ou «\u00A0Jamais\u00A0» : personne ne voit ta réponse avant la fin.',
  classe: 'Touche les cartes dans l’ordre : du moins pire (1) au pire (3) !',
  roles: 'Choisis une personne pour chacun des 3 rôles, puis envoie ton vote.',
  grave: 'Glisse le curseur ou touche un chiffre de 0 à 10, puis envoie ta note !',
  ecrit: 'Écris une réponse courte (40 caractères max) : les autres devront deviner que c’est toi !',
  verites: 'Écris 2 vérités et 1 mensonge sur toi. Elles seront mélangées avant le vote.',
  connait: 'C’est toi la vedette ! Écris ta vraie réponse pendant que la famille essaie de deviner.',
  probable: 'Touche la personne la plus susceptible de le faire : personne ne voit ton vote avant la fin.',
  trio: 'Touche chaque carte pour choisir : une à garder, une à échanger, une à zapper.',
  dilemme: 'Un seul choix possible ! Personne ne voit le tien avant la fin.',
}

function Question({ jeu, c, petit = false, verdict = false }: { jeu: JeuDirect; c: ContenuDirect; petit?: boolean; verdict?: boolean }) {
  if (jeu === 'classe') return null
  if (JEUX_FAMILLE.includes(jeu)) return <QuestionFamille jeu={jeu} c={c} petit={petit} verdict={verdict} />
  const texte = jeu === 'grave' ? `${c.q} Grave à combien ?` : jeu === 'verites' ? `Thème : ${c.q}` : c.q
  return <p className={`font-rond font-extrabold leading-snug text-[#111] ${verdict ? 'soiree-question-verdict mb-3' : petit ? 'mb-3 text-sous' : 'soiree-question'}`}>{texte}</p>
}

const gros = 'soiree-bouton w-full rounded-2xl py-3 font-rond text-sous font-extrabold uppercase tracking-wide disabled:opacity-55'

function JouerAvoues({ c, repondre }: { c: ContenuDirect; repondre: (v: boolean) => void }) {
  return (
    <>
      <Question jeu="avoues" c={c} />
      <div className="soiree-duo mt-4 grid grid-cols-2 gap-3 border-t-2 border-black/15 pt-3.5">
        <button type="button" onClick={() => repondre(true)} className="soiree-bouton flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#FB7185] py-3.5 font-rond text-titre3 font-extrabold text-[#111]"><span className="soiree-emoji" aria-hidden="true">🫣</span>J’AVOUE</button>
        <button type="button" onClick={() => repondre(false)} className="soiree-bouton flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#34D399] py-3.5 font-rond text-titre3 font-extrabold text-[#111]"><span className="soiree-emoji" aria-hidden="true">😇</span>JAMAIS</button>
      </div>
    </>
  )
}

function JouerGrave({ c, repondre }: { c: ContenuDirect; repondre: (v: number) => void }) {
  const [n, setN] = useState(5)
  const t = thermo(n)
  const choisir = (v: number) => { select(); setN(v) }
  return (
    <>
      <Question jeu="grave" c={c} />
      <div className="soiree-cadre mt-3 rounded-2xl bg-[#FEF9EE] p-3">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="soiree-petit rounded-full px-3 py-1 font-rond text-note font-extrabold uppercase text-[#111]" style={{ background: t.fond }}>{t.label}</span>
          <span className="flex items-baseline gap-1"><span className="font-rond text-[40px] font-extrabold leading-none text-[#111]">{n}</span><span className="font-rond text-sous font-bold text-neutral-600">/ 10</span></span>
        </div>
        <input type="range" min={0} max={10} step={1} value={n} onChange={(e) => choisir(Number(e.target.value))} aria-label="Ta note, de 0 à 10" className="soiree-curseur mb-3" />
        <div className="grid grid-cols-11 gap-1 max-[360px]:gap-0.5">
          {Array.from({ length: 11 }, (_, k) => (
            <button key={k} type="button" aria-pressed={k === n} onClick={() => choisir(k)} className={`min-w-0 whitespace-nowrap rounded-lg border-2 border-[#111] px-0 py-1.5 font-rond text-[12px] font-extrabold tracking-[-0.04em] max-[360px]:text-[10.5px] ${k === n ? 'bg-(--accent) text-white' : 'bg-white text-[#111]'}`}>{k}</button>
          ))}
        </div>
      </div>
      <button type="button" onClick={() => repondre(n)} className={`${gros} mt-3.5 bg-(--accent) text-white`}>Envoyer ma note ({n}/10)</button>
    </>
  )
}

function JouerClasse({ c, repondre }: { c: ContenuDirect; repondre: (v: number[]) => void }) {
  const items = c.items ?? []
  const [rangs, setRangs] = useState<(number | null)[]>([null, null, null])
  const fait = rangs.filter((r) => r !== null).length
  const toucher = (i: number) => {
    select()
    setRangs((rs) => {
      if (rs[i] !== null) return rs.map((r, k) => (k === i ? null : r))
      const libre = [1, 2, 3].find((r) => !rs.includes(r))
      return rs.map((r, k) => (k === i ? (libre ?? null) : r))
    })
  }
  return (
    <>
      <div className="flex justify-end">
        <button type="button" aria-label="Recommencer le classement" onClick={() => { tap(); setRangs([null, null, null]) }} className="soiree-petit -mr-1 -mt-5 flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#111]"><RotateCcw size={14} strokeWidth={3} /></button>
      </div>
      <p className="-mt-3 mb-2 text-[11.5px] font-extrabold text-neutral-700">Touche dans l’ordre : du moins pire au pire.</p>
      <div className="flex grow flex-col gap-2">
        {items.map((t, i) => {
          const r = rangs[i]
          const b = r ? RANGS[r - 1] : null
          return (
            <button key={i} type="button" onClick={() => toucher(i)} aria-label={`${t}${b ? `, rang ${r} : ${b.label}` : ''}`} className={`soiree-carte flex min-h-[64px] w-full grow items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left ${r ? 'bg-white' : 'bg-[#FEF9EE]'}`}>
              <span className="min-w-0 flex-1 font-rond text-sous font-extrabold leading-snug text-[#111]">{t}</span>
              {b ? <span className="soiree-sticker soiree-petit shrink-0 rounded-full px-2.5 py-1 text-center font-rond text-[11px] font-extrabold uppercase leading-tight text-[#111]" style={{ background: b.fond, '--rot': b.rot } as CSSProperties}>{r}<br />{b.label}</span>
                : <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[2.5px] border-dashed border-neutral-400 font-extrabold text-neutral-400" aria-hidden="true">?</span>}
            </button>
          )
        })}
      </div>
      <button type="button" disabled={fait < 3} onClick={() => repondre(rangs as number[])} className={`${gros} mt-3.5 ${fait < 3 ? 'bg-[#FEF9EE] text-[#111]' : 'bg-(--accent) text-white'}`}>{fait < 3 ? `Classe les 3 cartes (${fait}/3)` : 'Valider mon classement'}</button>
    </>
  )
}

function JouerRoles({ c, joueurs, gens, moi, repondre }: { c: ContenuDirect; joueurs: string[]; gens: Map<string, Member>; moi: string; repondre: (v: string[]) => void }) {
  const roles = c.roles ?? []
  const [choix, setChoix] = useState<(string | null)[]>([null, null, null])
  const distincts = joueurs.length >= 3
  const valides = choix.map((x) => (x && joueurs.includes(x) ? x : null))
  const fait = valides.filter(Boolean).length
  const donner = (r: number, j: string) => {
    select()
    setChoix((cs) => cs.map((x, k) => (k === r ? (x === j ? null : j) : distincts && x === j ? null : x)))
  }
  return (
    <>
      <Question jeu="roles" c={c} petit />
      <div className="-mt-1 flex grow flex-col gap-2">
        {roles.map((role, r) => (
          <div key={r} className="soiree-cadre flex grow flex-col justify-center rounded-2xl bg-[#FEF9EE] px-2.5 py-2">
            <p className="mb-1.5 font-rond text-sous font-extrabold text-[#111]">{role}</p>
            <div className={`grid gap-1 ${joueurs.length <= 4 ? 'grid-cols-4' : 'grid-cols-[repeat(auto-fill,minmax(64px,1fr))]'}`}>
              {joueurs.map((j) => {
                const ici = valides[r] === j
                const ailleurs = !ici && distincts && valides.includes(j)
                return (
                  <button key={j} type="button" aria-pressed={ici} onClick={() => donner(r, j)} className={`flex min-h-9 min-w-0 items-center gap-1 rounded-xl border-2 py-0.5 pl-0.5 pr-1 text-[11.5px] font-extrabold max-[360px]:flex-col max-[360px]:gap-0 max-[360px]:px-0.5 max-[360px]:py-1 max-[360px]:text-[10.5px] ${ici ? 'border-[#111] bg-(--accent) text-white shadow-[2px_2px_0_#111]' : ailleurs ? 'border-neutral-400 bg-neutral-200/80 text-neutral-500' : 'border-[#111] bg-white text-[#111] shadow-[2px_2px_0_#111]'}`}>
                    {gens.get(j) ? <Avatar m={gens.get(j)!} size={22} /> : null}
                    <span className="min-w-0 max-w-full truncate">{nomDe(gens.get(j), moi).split(' ')[0]}</span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      <button type="button" disabled={fait < 3} onClick={() => repondre(valides as string[])} className={`${gros} mt-3.5 ${fait < 3 ? 'bg-[#FEF9EE] text-[#111]' : 'bg-(--accent) text-white'}`}>{fait < 3 ? `Attribue les 3 rôles (${fait}/3)` : 'Envoyer mon vote'}</button>
    </>
  )
}

// ───────────── Les révélations ─────────────
type PropsVerdict = { s: SalonDirect; moi: string; gens: Map<string, Member> }
const entrees = (s: SalonDirect) => Object.entries(s.reponses ?? {})

function Visages({ ids, gens }: { ids: string[]; gens: Map<string, Member> }) {
  return (
    <span className="flex -space-x-1.5">
      {ids.slice(0, 6).map((id) => { const m = gens.get(id); return m ? <span key={id} className="rounded-full ring-2 ring-white"><Avatar m={m} size={22} /></span> : null })}
    </span>
  )
}

function VerdictAvoues({ s, moi, gens }: PropsVerdict) {
  const r = entrees(s)
  const oui = r.filter(([, v]) => v === true).map(([k]) => k)
  const non = r.filter(([, v]) => v === false).map(([k]) => k)
  const total = Math.max(1, r.length)
  const lignes = [
    { label: 'Avouent', emoji: '🫣', fond: '#FB7185', ids: oui, moiIci: s.reponses?.[moi] === true },
    { label: 'Jamais', emoji: '😇', fond: '#34D399', ids: non, moiIci: s.reponses?.[moi] === false },
  ]
  return (
    <div className="space-y-2.5">
      {lignes.map((l) => {
        const pct = Math.round((l.ids.length / total) * 100)
        return (
          <div key={l.label} className="soiree-cadre relative overflow-hidden rounded-2xl bg-[#FEF9EE] p-3" style={{ opacity: l.moiIci || !r.some(([k]) => k === moi) ? 1 : 0.8 }}>
            <span className="soiree-barre absolute inset-y-0 left-0" style={{ width: `${pct}%`, background: l.fond }} aria-hidden="true" />
            <span className="relative flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2">
                <span aria-hidden="true">{l.emoji}</span>
                <span className="font-rond text-sous font-extrabold uppercase text-[#111]">{l.label}</span>
                {l.moiIci && <span className="soiree-sticker shrink-0 whitespace-nowrap rounded-full bg-[#111] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#FDE047]" style={{ '--rot': '-4deg' } as CSSProperties}>Ton choix</span>}
              </span>
              <span className="font-rond text-[26px] font-extrabold leading-none text-[#111]">{pct}%</span>
            </span>
            {l.ids.length > 0 && <span className="relative mt-1.5 flex items-center gap-2 text-[11.5px] font-bold text-[#111]"><Visages ids={l.ids} gens={gens} />{l.ids.map((id) => nomDe(gens.get(id), moi)).join(', ')}</span>}
          </div>
        )
      })}
    </div>
  )
}

function VerdictGrave({ s, moi, gens }: PropsVerdict) {
  const r = entrees(s).map(([k, v]) => ({ id: k, n: Number(v) })).filter((x) => Number.isFinite(x.n))
  const moy = r.length ? r.reduce((t, x) => t + x.n, 0) / r.length : 0
  const mienne = r.find((x) => x.id === moi)?.n
  const loin = mienne === undefined ? undefined : r.filter((x) => x.id !== moi).sort((a, b) => Math.abs(b.n - mienne) - Math.abs(a.n - mienne))[0]
  const empile: Record<number, number> = {}
  return (
    <>
      <div className="soiree-cadre mb-3 rounded-2xl bg-[#FDE047] p-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-800">Moyenne de la famille</span>
          {mienne !== undefined && <span className="shrink-0 whitespace-nowrap rounded-full border-2 border-[#111] bg-white px-2 py-0.5 text-[11px] font-extrabold">Ta note : {mienne}/10</span>}
        </div>
        <p className="my-1 text-center font-rond text-[40px] font-extrabold leading-none text-[#111]">{moy.toFixed(1).replace('.', ',')} / 10</p>
        <div className="relative px-2 pb-1 pt-8">
          <div className="absolute inset-x-2 top-0 h-8">
            {r.map((x) => {
              const k = empile[x.n] ?? 0
              empile[x.n] = k + 1
              const m = gens.get(x.id)
              return m ? <span key={x.id} className="absolute -translate-x-1/2 rounded-full ring-2 ring-[#111]" style={{ left: `${x.n * 10}%`, top: -k * 7 }} title={`${nomDe(m, moi)} : ${x.n}/10`}><Avatar m={m} size={24} /></span> : null
            })}
          </div>
          <div className="relative h-4 overflow-hidden rounded-full border-[2.5px] border-[#111]" style={{ background: 'linear-gradient(90deg, #6EE7B7 0%, #FDE047 50%, #FB7185 100%)' }}>
            <span className="soiree-barre absolute inset-y-0 w-1.5 bg-[#111]" style={{ left: `calc(${moy * 10}% - 3px)` }} aria-hidden="true" />
          </div>
          <div className="mt-1 flex justify-between text-[10px] font-extrabold text-neutral-800"><span>0 · Chill</span><span>5 · Moyen</span><span>10 · Grave</span></div>
        </div>
      </div>
      {loin && mienne !== undefined && Math.abs(loin.n - mienne) > 0 && (
        <p className="soiree-cadre mb-3 rounded-2xl bg-[#FB7185] p-3 font-rond text-note font-extrabold text-[#111]">⚡ Plus grand écart : {nomDe(gens.get(loin.id), moi)} a mis {loin.n}/10 ({Math.abs(loin.n - mienne)} pt{Math.abs(loin.n - mienne) > 1 ? 's' : ''} d’écart avec toi)</p>
      )}
      <div className="grid grid-cols-2 gap-1.5">
        {[...r].sort((a, b) => b.n - a.n).map((x) => (
          <div key={x.id} className="flex items-center justify-between gap-1.5 rounded-xl border-2 border-[#111] bg-white px-2.5 py-1.5">
            <span className="min-w-0 truncate font-rond text-note font-extrabold text-[#111]">{nomDe(gens.get(x.id), moi)}</span>
            <span className="shrink-0 rounded-lg border border-[#111] px-2 py-0.5 font-rond text-note font-extrabold text-[#111]" style={{ background: thermo(x.n).fond }}>{x.n}/10</span>
          </div>
        ))}
      </div>
    </>
  )
}

function VerdictClasse({ s, moi, gens }: PropsVerdict) {
  const items = s.contenu.items ?? []
  const r = entrees(s).filter(([, v]) => Array.isArray(v) && v.length === 3) as [string, number[]][]
  const moyennes = items.map((_, i) => (r.length ? r.reduce((t, [, v]) => t + v[i], 0) / r.length : i + 1))
  const ordre = items.map((_, i) => i).sort((a, b) => moyennes[a] - moyennes[b])
  const fou = chaos(r)
  return (
    <>
      <div className="space-y-2">
        {ordre.map((i, place) => {
          const b = RANGS[place]
          const pires = r.filter(([, v]) => v[i] === 3).map(([k]) => k)
          const mien = s.reponses?.[moi] as number[] | undefined
          return (
            <div key={i} className="soiree-cadre rounded-2xl bg-white p-2.5">
              <span className="soiree-petit inline-block rounded-full px-2.5 py-0.5 font-rond text-[11px] font-extrabold uppercase text-[#111]" style={{ background: b.fond }}>{place + 1} · {b.label}</span>
              <p className="mt-1 font-rond text-note font-extrabold leading-snug text-[#111]">{items[i]}</p>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-bold text-neutral-700">
                <span>moyenne {moyennes[i].toFixed(1).replace('.', ',')}</span>
                {mien && <span className={mien[i] === place + 1 ? 'text-emerald-700' : 'text-(--accent)'}>toi : {mien[i]}{mien[i] === place + 1 ? ' ✓' : ''}</span>}
                {pires.length > 0 && <span className="flex items-center gap-1">le pire pour <Visages ids={pires} gens={gens} /></span>}
              </p>
            </div>
          )
        })}
      </div>
      {fou && <p className="mt-2.5 text-center"><span className="soiree-petit inline-block rounded-full bg-[#FB7185] px-3 py-1 text-note font-extrabold text-[#111]">🌪️ Le plus chaotique : {nomDe(gens.get(fou), moi)}</span></p>}
    </>
  )
}

function VerdictRoles({ s, moi, gens }: PropsVerdict) {
  const roles = s.contenu.roles ?? []
  const r = entrees(s).filter(([, v]) => Array.isArray(v)) as [string, string[]][]
  return (
    <div className="space-y-2.5">
      {roles.map((role, i) => {
        const pour = new Map<string, string[]>()
        for (const [votant, v] of r) if (v[i]) pour.set(v[i], [...(pour.get(v[i]) ?? []), votant])
        const tri = [...pour.entries()].sort((a, b) => b[1].length - a[1].length)
        const max = tri[0]?.[1].length ?? 0
        const elus = tri.filter(([, v]) => v.length === max).map(([k]) => k)
        return (
          <div key={i} className="soiree-cadre rounded-2xl bg-white p-2.5">
            <p className="mb-1 text-[12px] font-extrabold uppercase tracking-wide text-(--accent)">{role}</p>
            {max > 0 && (
              <div className="mb-1.5 flex items-center justify-between gap-2 rounded-xl border-2 border-[#111] bg-[#FDE047] px-2.5 py-1.5">
                <span className="flex min-w-0 items-center gap-1.5"><span aria-hidden="true">👑</span><Visages ids={elus} gens={gens} /><span className="truncate font-rond text-sous font-extrabold text-[#111]">{elus.map((e) => nomDe(gens.get(e), moi)).join(' et ')}</span></span>
                <span className="shrink-0 rounded-full bg-[#111] px-2 py-0.5 text-[10.5px] font-extrabold text-[#FDE047]">{max} / {r.length} voix</span>
              </div>
            )}
            <div className="space-y-1">
              {tri.map(([cible, votants]) => (
                <p key={cible} className="flex items-center justify-between gap-2 rounded-lg bg-[#FEF9EE] px-2 py-1 text-[11.5px] font-bold text-neutral-700">
                  <span className="truncate"><strong>{nomDe(gens.get(cible), moi)}</strong> ({votants.length} voix)</span>
                  <span className="shrink-0 truncate text-[10.5px] text-neutral-500">par {votants.map((v) => nomDe(gens.get(v), moi)).join(', ')}</span>
                </p>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function verdictBulle(jeu: JeuDirect, s: SalonDirect, moi: string, gens: Map<string, Member>): string {
  const r = entrees(s)
  if (r.length === 0) return 'Personne n’a répondu à celle-là. On passe à la suivante ?'
  if (r.length === 1) return 'Tu étais seul à répondre : dis à la famille d’ouvrir ce jeu pour jouer ensemble !'
  if (JEUX_FAMILLE.includes(jeu)) return bulleFamille(jeu, s, moi, gens)
  if (jeu === 'avoues') {
    const oui = r.filter(([, v]) => v === true).length
    const pct = Math.round((oui / r.length) * 100)
    const mien = s.reponses?.[moi]
    if (mien === true && pct >= 70) return `${pct} % de la famille avoue aussi : tu es loin d’être seul !`
    if (mien === true && pct < 50) return `Seulement ${pct} % osent l’avouer… merci pour ta franchise !`
    if (mien === false && pct >= 70) return `Sérieux ? ${pct} % de la famille l’a déjà fait et toi jamais ? Soit tu es un ange, soit tu bluffes !`
    return `${pct} % de la famille avoue. Qui l’aurait cru ?`
  }
  if (jeu === 'grave') {
    const notes = r.map(([, v]) => Number(v))
    const ecart = Math.max(...notes) - Math.min(...notes)
    return ecart >= 5 ? 'Gros désaccord dans la famille ! Chacun défend sa note ?' : 'La famille est presque d’accord. Ça se discute quand même ?'
  }
  if (jeu === 'classe') {
    const fou = chaos(r.filter(([, v]) => Array.isArray(v)) as [string, number[]][])
    return fou ? `Verdict tombé ! ${nomDe(gens.get(fou), moi)} a le classement le plus chaotique.` : 'Tout le monde a classé pareil : quelle famille !'
  }
  // les rôles où je suis en tête (égalité comprise)
  const votes = r.filter(([, v]) => Array.isArray(v)).map(([, v]) => v as string[])
  const gagnes = (s.contenu.roles ?? []).filter((_, i) => {
    const n = new Map<string, number>()
    for (const v of votes) if (v[i]) n.set(v[i], (n.get(v[i]) ?? 0) + 1)
    const max = Math.max(0, ...n.values())
    return max > 0 && n.get(moi) === max
  }).length
  return gagnes ? `La famille t’a donné ${gagnes} rôle${gagnes > 1 ? 's' : ''} sur 3. Tu assumes ?` : 'Les votes sont révélés ! Regarde qui a hérité de chaque rôle.'
}

// ───────────── Créer sa propre manche ─────────────
function Creer({ jeu, amb, onClose, lancer }: { jeu: JeuDirect; amb?: string; onClose: () => void; lancer: (c: ContenuDirect) => void }) {
  const [q, setQ] = useState(jeu === 'avoues' ? 'As-tu déjà ' : '')
  const [trois, setTrois] = useState(['', '', ''])
  const avecQ = jeu !== 'classe' && jeu !== 'trio' && jeu !== 'dilemme'
  const nb = jeu === 'dilemme' ? 2 : jeu === 'classe' || jeu === 'roles' || jeu === 'trio' ? 3 : 0
  const avecTrois = nb > 0
  const max = jeu === 'roles' ? 50 : jeu === 'trio' ? 60 : 100
  const ok = (!avecQ || q.trim().length >= (jeu === 'verites' ? 3 : 8)) && (!avecTrois || trois.slice(0, nb).every((t) => t.trim().length >= 2))
  const titre = { avoues: 'Nouvelle question', classe: 'Nouvelle manche', roles: 'Nouveau scénario', grave: 'Nouvelle situation', ecrit: 'Nouvelle question', verites: 'Nouveau thème', connait: 'Nouvelle question', probable: 'Nouvelle question', trio: 'Nouveau trio', dilemme: 'Nouveau dilemme' }[jeu]
  const envoyer = () => {
    if (!ok) return
    const t = trois.slice(0, nb).map((x) => x.trim())
    lancer(jeu === 'trio' || jeu === 'dilemme' ? { items: t, amb } : jeu === 'classe' ? { titre: titreClasse(amb), items: t, amb } : jeu === 'roles' ? { q: q.trim(), roles: t, amb } : { q: q.trim(), amb })
  }
  return (
    <Sheet title={titre} onClose={onClose}>
      <form data-ok className="space-y-3 px-4 pb-5" onSubmit={(e) => { e.preventDefault(); envoyer() }}>
        <p className="text-sous text-brume">Elle s’affiche tout de suite sur le téléphone de chacun.</p>
        {avecQ && (
          <textarea enterKeyHint={avecTrois ? 'next' : 'done'} className="champ min-h-[88px] w-full resize-none" maxLength={160} value={q} onChange={(e) => setQ(e.target.value)} aria-label={jeu === 'roles' ? 'La situation' : 'La question'}
            placeholder={jeu === 'roles' ? 'Vous ouvrez un restaurant. Qui cuisine, qui sert, qui goûte tout ?' : jeu === 'grave' ? 'Quelqu’un finit le chocolat sans prévenir.' : jeu === 'ecrit' ? 'Ton achat le plus inutile en 4 mots ?' : jeu === 'verites' ? 'Nos pires bourdes à l’école' : jeu === 'connait' ? 'Ma destination de rêve ?' : jeu === 'probable' ? '… finir le gâteau en cachette ?' : 'As-tu déjà…'} />
        )}
        {avecTrois && trois.slice(0, nb).map((t, i) => (
          <input enterKeyHint={i < nb - 1 ? 'next' : 'done'} key={i} className="champ w-full" maxLength={max} value={t} onChange={(e) => setTrois(trois.map((x, k) => (k === i ? e.target.value : x)))}
            aria-label={jeu === 'roles' ? `Rôle ${i + 1}` : jeu === 'dilemme' ? `Choix ${i + 1}` : jeu === 'trio' ? `Chose ${i + 1}` : `Situation ${i + 1}`} placeholder={jeu === 'roles' ? ['🧑‍🍳 Cuisine', '🍽️ Sert les plats', '😋 Goûte tout'][i] : jeu === 'dilemme' ? ['Vivre sans téléphone un mois', 'Vivre sans dessert un an'][i] : jeu === 'trio' ? ['Les crêpes', 'Les gaufres', 'Les beignets'][i] : `Situation ${i + 1}…`} />
        ))}
        <button type="submit" disabled={!ok} className="presse min-h-12 w-full rounded-full bg-teinte text-sous font-bold text-white disabled:opacity-40">Jouer celle-là</button>
      </form>
    </Sheet>
  )
}
