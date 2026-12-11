import { useRef, useState } from 'react'
import { tap } from '../lib/haptic'
import { marquerScene } from '../lib/scenesAccueil'
import { useHome } from '../lib/store'
import type { JoinRequest } from '../lib/types'
import { ago } from '../lib/util'
import { Avatar, confirmer } from './ui'
import { EcranPanda } from './victoire'

/** Demandes d’entrée, réservées aux responsables de la maison. */
export function JoinRequests({ places }: { places: number }) {
  const { state, run } = useHome()
  const [enCours, setEnCours] = useState<string | null>(null)
  // accepté : Panda lui fait un gros câlin de bienvenue (Elisa, 6 déc. : « le proche qui rejoint la maison »)
  const [accueilli, setAccueilli] = useState<string | null>(null)
  const traitement = useRef(false)

  async function repondre(demande: JoinRequest, accepter: boolean) {
    if (traitement.current || (accepter && !places)) return
    traitement.current = true
    setEnCours(demande.id)
    try {
      if (!accepter && !(await confirmer({
        title: `Refuser la demande de ${demande.display_name} ?`,
        message: 'Cette personne n’aura pas accès à la maison.',
        confirm: 'Refuser la demande',
        destructive: true,
      }))) return
      if ((await run((api) => api.answerRequest(demande.id, accepter))) && accepter) {
        // l'accueil ne refera pas la fête : je viens de la vivre
        marquerScene(`accueilli:${demande.display_name}`)
        setAccueilli(demande.display_name)
      }
    } finally {
      traitement.current = false
      setEnCours(null)
    }
  }

  const fete = accueilli && (
    <EcranPanda
      nom="bienvenue"
      tag="Bienvenue !"
      titre={
        <>
          <em>{accueilli.split(' ')[0]}</em> fait partie de la maison !
        </>
      }
      sous="Toute la famille peut lui dire bonjour"
      onOk={() => (tap(), setAccueilli(null))}
      mots={['Un gros câlin !', 'Plus on est de fous…', 'La maison s’agrandit !']}
    />
  )

  if (!state.requests.length)
    return (
      <>
        <p className="rounded-[16px] bg-carte px-4 py-3 text-sous text-brume" role="status">Toutes les demandes ont été examinées.</p>
        {fete}
      </>
    )

  return (
    <>
      <p className="mb-3 px-1 text-sous text-brume">Une fois accepté, un proche pourra voir la maison, les humeurs, le fil et l’agenda.</p>
      {!places && <p className="mb-3 rounded-[14px] bg-peche-doux px-3 py-2.5 text-sous font-semibold text-peche-fonce">Toutes les places sont prises. Une place doit se libérer pour accepter une demande.</p>}
      <ul className="space-y-2.5">
        {state.requests.map((r) => (
          <li key={r.id} className="groupe border border-trait p-3.5 shadow-carte">
            <div className="flex items-center gap-3">
              <Avatar m={r} size={46} />
              <div className="min-w-0 flex-1">
                <h3 className="wrap-break-word font-rond text-titre3 leading-tight">{r.display_name}</h3>
                <p className="mt-0.5 text-note text-brume">Demande envoyée {ago(r.created_at)}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => (tap(), void repondre(r, false))} disabled={!!enCours} aria-label={`Refuser la demande de ${r.display_name}`} className="presse min-h-11 flex-1 rounded-full bg-remplissage px-3 text-sous font-semibold text-encre disabled:opacity-50">
                Refuser
              </button>
              <button type="button" onClick={() => (tap(), void repondre(r, true))} disabled={!!enCours || !places} aria-label={`Accepter la demande de ${r.display_name}`} className="presse min-h-11 flex-1 rounded-full bg-teinte px-3 text-sous font-semibold text-white disabled:bg-remplissage disabled:text-brume">
                {enCours === r.id ? 'En cours…' : 'Accepter'}
              </button>
            </div>
          </li>
        ))}
      </ul>
      {fete}
    </>
  )
}
