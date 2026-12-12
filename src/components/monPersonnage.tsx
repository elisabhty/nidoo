import { useState } from 'react'
import { useHome } from '../lib/store'
import { ProfilePicker } from './pickers'
import { Btn, Sheet } from './ui'

/** « Mon personnage » : le prénom, la figurine, la tenue, le fond (depuis Famille › Réglages, ou la carte du moment). */
export function PersonnageSheet({ onClose, onSaved }: { onClose: () => void; onSaved?: () => void }) {
  const { state, run } = useHome()
  const { me } = state
  const [name, setName] = useState(me.display_name)
  const [avatar, setAvatar] = useState(me.avatar)
  const [color, setColor] = useState(me.color)
  return (
    <Sheet
      title="Mon personnage"
      onClose={onClose}
      tall
      footer={
        <Btn
          manque={!name.trim() ? 'ton prénom' : null}
          onManque={() => document.querySelector<HTMLInputElement>('[role=dialog] input')?.focus()}
          onClick={async () => {
            if (await run((a) => a.updateMember(me.id, { display_name: name.trim(), avatar, color }))) {
              onSaved?.()
              onClose()
            }
          }}
        >
          Enregistrer
        </Btn>
      }
    >
      <ProfilePicker name={name} setName={setName} avatar={avatar} setAvatar={setAvatar} color={color} setColor={setColor} owned={state.owned} />
    </Sheet>
  )
}

/** Comment poser un widget NIDOO (depuis Famille › Réglages, ou la carte du moment). */
export function WidgetsSheet({ onClose, photo = false }: { onClose: () => void; photo?: boolean }) {
  return (
    <Sheet title={photo ? 'Ajouter « Notre photo »' : 'Widgets'} onClose={onClose}>
      {!photo && <p className="text-center text-sous text-brume">Ta famille sur ton écran d’accueil : un bisou d’un toucher, les prochaines dates, la liste à cocher, une partie de morpion…</p>}
      <ol className="mt-4 space-y-2.5">
        {[
          'Reste appuyé sur un coin vide de ton écran d’accueil.',
          'Touche « Modifier », puis « Ajouter un widget ».',
          photo ? 'Cherche Nidoo et choisis « Notre photo ».' : 'Cherche NIDOO, choisis un widget et sa taille.',
          photo ? 'Choisis la taille puis touche « Ajouter le widget ».' : 'Pour changer de proche ou de liste : reste appuyé sur le widget, puis « Modifier le widget ».',
        ].map((t, i) => (
          <li key={i} className="flex items-start gap-3 rounded-groupe bg-carte p-3 shadow-carte">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teinte text-[13px] font-bold text-white">{i + 1}</span>
            <span className="text-corps">{t}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-center text-note text-brume">
        {photo ? 'Pour y partager ta première photo, active « Sur les widgets » avant de l’envoyer dans Nidoo.' : 'Sur l’écran verrouillé aussi : reste appuyé dessus, « Personnaliser », puis ajoute NIDOO sous l’heure.'}
      </p>
    </Sheet>
  )
}
