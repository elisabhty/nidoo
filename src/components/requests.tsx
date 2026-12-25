import { useEffect, useRef, useState } from 'react'
import { Lock, Users } from 'lucide-react'
import { estPrive, nomsDe } from '../lib/deuxMaisons'
import { elideDe } from '../lib/elision'
import { animationsCalmes } from '../lib/fete'
import { tap } from '../lib/haptic'
import { marquerScene } from '../lib/scenesAccueil'
import { useHome } from '../lib/store'
import { useDeux } from '../lib/useDeux'
import type { JoinRequest } from '../lib/types'
import { Ago } from '../lib/util'
import { Avatar, confirmer } from './ui'
import { ArriveeProche } from './arriveeProche'

// Les mots des demandes (Elisa, 21 déc.) : une seule, on parle de la personne (« On accueille Ely ? ») ; plusieurs, de
// la maison (« Qui rejoint la maison ? »), avec leurs prénoms sur le bandeau de Notre famille.

/** « Ely », « Ely et Inès », « Ely, Inès, Noé et Lina », puis « Ely, Inès, Noé et 3 autres » au-delà de quatre. */
export function nomsDemandes(demandes: Pick<JoinRequest, 'display_name'>[]): string {
  const noms = demandes.map((d) => d.display_name)
  if (noms.length <= 1) return noms[0] ?? ''
  if (noms.length <= 4) return `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}`
  return `${noms.slice(0, 3).join(', ')} et ${noms.length - 3} autres`
}

/** « d’Ely », « de Noé » */
export const deNom = elideDe

/** Le titre de la fenêtre des demandes. */
export function titreDemandes(demandes: Pick<JoinRequest, 'display_name'>[]): string {
  return demandes.length === 1 ? `On accueille ${demandes[0].display_name} ?` : 'Qui rejoint la maison ?'
}

/** Demandes d’entrée, réservées aux responsables de la maison. */
/** liste : la fenêtre a montré plusieurs demandes ; elle garde ses lignes jusqu'à la fermeture, sans repasser à la
 *  grande carte quand il n'en reste qu'une (ça sautait). onFini : la dernière demande vient d'être traitée (refusée tout
 *  de suite, acceptée après la fête de bienvenue) : la fenêtre se ferme. */
export function JoinRequests({ places, liste = false, onFini, onBienvenue }: {
  places: number; liste?: boolean; onFini?: () => void
  /** « Lui souhaiter la bienvenue » : la fenêtre se ferme, et on lui écrit une petite attention */
  onBienvenue?: (membre: string | null) => void
}) {
  const { state, run, toast } = useHome(), miens = useDeux().liste.filter((x) => x.decide)
  const plannings = [true, false].map((prive) => miens.filter((x) => estPrive(x) === prive)).filter((l) => l.length).map((l) => ({ prive: estPrive(l[0]), noms: nomsDe(l.map((x) => x.fiche)), n: l.length }))
  const [enCours, setEnCours] = useState<string | null>(null)
  // accepté : Panda lui fait un gros câlin de bienvenue (Elisa, 6 déc. : « le proche qui rejoint la maison »)
  const [accueilli, setAccueilli] = useState<{ r: JoinRequest; derniere: boolean } | null>(null)
  const traitement = useRef(false)
  // la grande carte de la dernière demande, traitée ici : elle reste en place pendant que la fenêtre se ferme
  const [gardee, setGardee] = useState<JoinRequest | null>(null)

  async function repondre(demande: JoinRequest, accepter: boolean) {
    if (traitement.current || (accepter && !places)) return
    traitement.current = true
    try {
      if (!accepter && !(await confirmer({
        title: `Refuser la demande ${deNom(demande.display_name)} ?`,
        message: `${demande.display_name} ne rejoindra pas la maison. Sur son téléphone, sa demande apparaîtra comme refusée.`,
        confirm: 'Refuser',
        destructive: true,
      }))) return
      // avant d'ouvrir la porte, on vérifie qui frappe (Elisa, 25 déc. : « on va l'accepter, et faire comme une indication qui dit
      // « êtes-vous sûr que c'est bien … ? » ») : le prénom et le personnage, c'est la personne qui les a choisis
      if (accepter && !(await confirmer({
        title: `C’est bien ${demande.display_name} ?`,
        message: 'Ce prénom, c’est la personne qui l’a écrit elle-même. Un doute ? Appelle-la avant d’accepter.',
        confirm: `Oui, c’est bien ${demande.display_name}`,
        icone: <Avatar m={demande} size={40} />,
      }))) return
      // « En cours… » seulement une fois la réponse partie (pendant la question « Refuser ? », rien ne bouge derrière)
      setEnCours(demande.id)
      const derniere = state.requests.length === 1
      if (!(await run((api) => api.answerRequest(demande.id, accepter)))) return
      if (derniere && !liste) setGardee(demande)
      if (accepter) {
        // l'accueil ne refera pas la fête : je viens de la vivre
        marquerScene(`accueilli:${demande.display_name}`)
        setAccueilli({ r: demande, derniere })
      } else {
        toast(`Demande ${deNom(demande.display_name)} refusée`, 'info')
        if (derniere) onFini?.()
      }
    } finally {
      traitement.current = false
      setEnCours(null)
    }
  }

  // une demande traitée (ici ou par un autre responsable) ne disparaît pas d'un coup : sa ligne s'efface et se replie,
  // les suivantes remontent en douceur
  // (calculé pendant le rendu, pas après : sinon une image passait sans la ligne, puis la ligne revenait s'effacer)
  const [vues, setVues] = useState(state.requests)
  const [sortants, setSortants] = useState<{ r: JoinRequest; i: number }[]>([])
  if (vues !== state.requests) {
    const partis = vues.map((r, i) => ({ r, i })).filter(({ r }) => !state.requests.some((x) => x.id === r.id))
    setVues(state.requests)
    if (partis.length && !animationsCalmes()) setSortants((s) => [...s.filter((x) => !partis.some((p) => p.r.id === x.r.id)), ...partis])
  }
  useEffect(() => {
    if (!sortants.length) return
    const t = window.setTimeout(() => setSortants([]), 400)
    return () => window.clearTimeout(t)
  }, [sortants])
  const lignes: { r: JoinRequest; sort: boolean }[] = state.requests.map((r) => ({ r, sort: false }))
  for (const { r, i } of [...sortants].sort((a, b) => a.i - b.i)) lignes.splice(Math.min(i, lignes.length), 0, { r, sort: true })

  // accepté : « Ely nous rejoint ! », Mochi tient son personnage (Elisa, 21 déc.) ; le bouton jaune lui envoie une petite
  // attention
  const nouveau = accueilli ? (state.members.find((m) => m.user_id === accueilli.r.user_id) ?? null) : null
  const fermerFete = () => {
    const fini = accueilli?.derniere
    setAccueilli(null)
    if (fini) onFini?.()
  }
  const fete = accueilli && (
    <ArriveeProche
      membre={nouveau ?? accueilli.r}
      maison={state.family.name}
      nombre={state.members.length}
      onBienvenue={() => (tap(), setAccueilli(null), onBienvenue?.(nouveau?.id ?? null))}
      onContinuer={() => (tap(), fermerFete())}
    />
  )

  const carte = !liste && state.requests.length <= 1 ? (state.requests[0] ?? gardee) : null
  if (!state.requests.length && !sortants.length && !carte)
    return (
      <>
        <p className="rounded-[16px] bg-carte px-4 py-3 text-sous text-brume" role="status">Toutes les demandes ont été examinées.</p>
        {fete}
      </>
    )

  const boutons = (r: JoinRequest, compact: boolean) => (
    <>
      <button type="button" onClick={() => (tap(), void repondre(r, false))} disabled={!!enCours || r === gardee} aria-label={`Refuser la demande ${deNom(r.display_name)}`} className={`presse rounded-full bg-remplissage text-sous font-semibold text-encre disabled:opacity-50 ${compact ? 'min-h-10 flex-1 px-3' : 'min-h-11 flex-1 px-3'}`}>
        Refuser
      </button>
      <button type="button" onClick={() => (tap(), void repondre(r, true))} disabled={!!enCours || !places || r === gardee} aria-label={`Accepter la demande ${deNom(r.display_name)}`} className={`presse rounded-full bg-teinte text-sous font-semibold text-white disabled:bg-remplissage disabled:text-brume ${compact ? 'min-h-10 flex-1 px-3' : 'min-h-11 flex-1 px-3'}`}>
        {enCours === r.id ? (compact ? '…' : 'En cours…') : 'Accepter'}
      </button>
    </>
  )

  return (
    <>
      <p className="mb-3 px-1 text-sous text-brume">
        {carte
          ? `Si tu acceptes, ${carte.display_name} rejoindra la maison et pourra voir les humeurs, le fil et l’agenda.`
          : 'Chaque personne que tu acceptes pourra voir les humeurs, le fil et l’agenda de la maison.'}
      </p>
      {/* le planning de garde : qui entre dans la maison ne le voit pas, sauf si son parent l'a montré (Elisa, 24 déc.) */}
      {plannings.map(({ prive, noms, n }) => (
        <p key={String(prive)} className="mb-3 flex items-start gap-2 rounded-[14px] bg-teinte-doux px-3 py-2.5 text-sous font-semibold text-teinte-fonce">
          {prive ? <Lock size={16} strokeWidth={2.6} className="mt-[3px] shrink-0" aria-hidden="true" /> : <Users size={16} strokeWidth={2.6} className="mt-[3px] shrink-0" aria-hidden="true" />}
          <span>{prive ? `${n > 1 ? 'Les plannings' : 'Le planning'} de garde ${elideDe(noms)} ${n > 1 ? 'restent privés' : 'reste privé'} : personne d’autre que toi ne ${n > 1 ? 'les' : 'le'} voit.` : `Tu as montré ${n > 1 ? 'les plannings' : 'le planning'} de garde ${elideDe(noms)} à ta maison : ${n > 1 ? 'ils seront visibles' : 'il sera visible'} aussi.`}</span>
        </p>
      ))}
      {!places && <p className="mb-3 rounded-[14px] bg-peche-doux px-3 py-2.5 text-sous font-semibold text-peche-fonce">Toutes les places sont prises. Une place doit se libérer pour accepter une demande.</p>}
      {carte ? (
        // une seule demande : la grande carte, ses deux boutons en bas
        <div className="groupe border border-trait p-3.5 shadow-carte">
          <div className="flex items-center gap-3">
            <Avatar m={carte} size={52} />
            <div className="min-w-0 flex-1">
              <h3 className="wrap-break-word font-rond text-titre3 leading-tight">{carte.display_name}</h3>
              <p className="mt-0.5 text-note text-brume">Demande reçue {Ago(carte.created_at).toLowerCase()}</p>
            </div>
          </div>
          <div className="mt-3 flex gap-2">{boutons(carte, false)}</div>
        </div>
      ) : (
        // plusieurs : une ligne chacun, Refuser / Accepter à droite ; sur un écran trop étroit (ou en texte agrandi),
        // les boutons passent dessous et prennent toute la largeur (sur la même ligne, le nom garde presque toute la
        // place libre : grow-[999] contre grow)
        <ul className="space-y-2.5">
          {lignes.map(({ r, sort }) => (
            <li key={r.id} aria-hidden={sort || undefined} className={`groupe border border-trait px-3 py-3 shadow-carte ${sort ? 'demande-sort pointer-events-none' : ''}`}>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2.5">
                <div className="flex min-w-[8.25rem] grow-[999] basis-0 items-center gap-2.5">
                  <Avatar m={r} size={44} />
                  <div className="min-w-0 flex-1">
                    <h3 className="wrap-break-word font-rond text-corps font-bold leading-tight">{r.display_name}</h3>
                    <p className="mt-0.5 whitespace-nowrap text-note text-brume">{Ago(r.created_at)}</p>
                  </div>
                </div>
                <div className="flex shrink-0 grow gap-2">{boutons(r, true)}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {fete}
    </>
  )
}
