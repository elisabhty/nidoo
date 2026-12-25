import { Check } from 'lucide-react'
import { useRef, useState } from 'react'
import { coeurs, petille } from '../lib/fete'
import { success } from '../lib/haptic'
import { rebond } from '../lib/rebond'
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
  // (Elisa, 20 déc. : « micro interaction à l'enregistrement ») le personnage fait un petit saut, des étincelles
  // autour de lui, des cœurs partent du bouton « Enregistré » ; la feuille reste le temps de les voir, puis redescend
  const [etape, setEtape] = useState<'non' | 'envoi' | 'fait' | 'ferme'>('non')
  const bouton = useRef<HTMLDivElement>(null)
  const apercu = useRef<HTMLDivElement>(null)
  return (
    <Sheet
      title="Mon personnage"
      onClose={onClose}
      ferme={etape === 'ferme'}
      tall
      footer={
        <div ref={bouton}>
          <Btn
            manque={!name.trim() ? 'ton prénom' : null}
            onManque={() => document.querySelector<HTMLInputElement>('[role=dialog] input')?.focus()}
            disabled={etape === 'envoi'}
            onClick={async () => {
              if (etape !== 'non') return
              setEtape('envoi')
              if (!(await run((a) => a.updateMember(me.id, { display_name: name.trim(), avatar, color })))) return setEtape('non')
              success()
              setEtape('fait')
              const perso = apercu.current?.querySelector('img')
              rebond(perso, 1.2)
              petille(perso)
              coeurs(bouton.current, 8)
              onSaved?.()
              window.setTimeout(() => setEtape('ferme'), 900)
              window.setTimeout(onClose, 1250)
            }}
          >
            {etape === 'fait' || etape === 'ferme' ? <><Check size={19} strokeWidth={3} className="anim-pop" aria-hidden="true" /> Enregistré</> : 'Enregistrer'}
          </Btn>
        </div>
      }
    >
      <div ref={apercu}>
        <ProfilePicker name={name} setName={setName} avatar={avatar} setAvatar={setAvatar} color={color} setColor={setColor} owned={state.owned} />
      </div>
    </Sheet>
  )
}

/** Comment poser un widget NIDOO (depuis Famille › Réglages, ou la carte du moment). */
export function WidgetsSheet({ onClose, accueil = false }: { onClose: () => void; accueil?: boolean }) {
  return (
    <Sheet title={accueil ? 'Ajouter un widget' : 'Widgets'} onClose={onClose}>
      <PoserUnWidget accueil={accueil} />
    </Sheet>
  )
}
/** Les étapes, avec le nom du widget choisi quand on vient de sa fiche. */
export function PoserUnWidget({ accueil = false, nom, taille, verrouille = false }: { accueil?: boolean; nom?: string; taille?: string; /** on regardait celui de l'écran verrouillé : ses étapes à lui */ verrouille?: boolean }) {
  return (
    <>
      {!accueil && !nom && <p className="text-center text-sous text-brume">Ta famille sur ton écran d’accueil : un bisou d’un toucher, les prochaines dates, la liste à cocher…</p>}
      <ol className="mt-4 space-y-2.5">
        {(verrouille ? [
          'Reste appuyé sur ton écran verrouillé.',
          'Touche « Personnaliser », puis « Écran verrouillé ».',
          'Touche la zone sous l’heure, puis cherche Nidoo.',
          `Choisis « ${nom} », puis touche « OK ».`,
        ] : [
          'Reste appuyé sur un coin vide de ton écran d’accueil.',
          'Touche « Modifier », puis « Ajouter un widget ».',
          accueil ? 'Cherche Nidoo et choisis ton widget, par exemple « Notre photo » ou « Sondage ».' : nom ? `Cherche Nidoo, puis « ${nom} »${taille ? `, taille ${taille.toLowerCase()}` : ''}.` : 'Cherche Nidoo, choisis un widget et sa taille.',
          accueil ? 'Choisis sa taille, puis touche « Ajouter le widget ».' : 'Pour changer de proche ou de liste : reste appuyé sur le widget, puis « Modifier le widget ».',
        ]).map((t, i) => (
          <li key={i} className="flex items-start gap-3 rounded-groupe bg-carte p-3 shadow-carte">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teinte text-[13px] font-bold text-white!">{i + 1}</span>
            <span className="text-left text-corps">{t}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-center text-note text-brume">
        {verrouille ? 'Ton iPhone te demande peut-être ton code avant de personnaliser.' : accueil ? 'Ajoute chaque widget séparément. Pour les photos, active « Sur les widgets » avant l’envoi.' : 'Sur l’écran verrouillé aussi : reste appuyé dessus, « Personnaliser », puis ajoute Nidoo sous l’heure.'}
      </p>
    </>
  )
}
