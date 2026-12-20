// Un enfant ou un bébé sans téléphone : on l'ajoute depuis Famille, ou dès l'accueil quand on est encore seul
// (Elisa, 26 novembre, les cinq familles : les Martin et leurs deux petits, Inès et la petite Lou).
import { Check } from 'lucide-react'
import { useRef, useState } from 'react'
import { coeurs } from '../lib/fete'
import { success } from '../lib/haptic'
import { encodeLook, randomLook } from '../lib/look'
import { PERSOS } from '../lib/persos'
import { useHome } from '../lib/store'
import type { Member } from '../lib/types'
import { ProfilePicker } from './pickers'
import { Btn, Sheet } from './ui'

export type Petit = { m?: Member; name: string; avatar: string; color: string }

/** Un petit qui arrive : une figurine d'enfant, prénom à donner. */
export const nouveauPetit = (): Petit => ({ name: '', avatar: encodeLook({ ...randomLook(), a: 3, p: 1, h: 12, g: 0, b: 0, m: 0, l: 0 }), color: 'rose' })

/** Un écolier qui arrive (depuis l'emploi du temps) : une figurine de fille ou de garçon, au hasard, pas un bébé. */
export const nouvelEleve = (): Petit => {
  const eleves = PERSOS.filter((p) => p.g === 'fille' || p.g === 'garcon')
  const p = eleves[Math.floor(Math.random() * eleves.length)]
  return { name: '', avatar: encodeLook({ ...randomLook(), k: PERSOS.indexOf(p) + 1, a: p.a, p: 0, q: 0, v: 0, m: 0, l: 0 }), color: 'rose' }
}

/** Le petit d'un membre déjà là : son personnage, à modifier. */
export const petitDe = (m: Member): Petit => ({ m, name: m.display_name, avatar: m.avatar, color: m.color })

export function PetitSheet({ depart, onClose }: { depart: Petit; onClose: () => void }) {
  const { state, run } = useHome()
  const [petit, setPetit] = useState(depart)
  // (la relecture du 6 déc. : sans bannière) le bouton dit « Ajouté », la feuille redescend, et sa ligne s'allume dans
  // « Les membres »
  const [etape, setEtape] = useState<'non' | 'envoi' | 'fait' | 'ferme'>('non')
  const bouton = useRef<HTMLDivElement>(null)
  return (
    <Sheet
      title={petit.m ? petit.m.display_name : 'Ajouter un enfant'}
      onClose={onClose}
      ferme={etape === 'ferme'}
      tall
      footer={
        <div ref={bouton}>
        <Btn
          disabled={!petit.name.trim() || etape === 'envoi'}
          onClick={async () => {
            if (etape !== 'non') return
            setEtape('envoi')
            const ok = petit.m
              ? await run((a) => a.updateMember(petit.m!.id, { display_name: petit.name.trim(), avatar: petit.avatar, color: petit.color }))
              : await run((a) => a.addChild(state.family.id, { displayName: petit.name, avatar: petit.avatar, color: petit.color }))
            if (!ok) return setEtape('non')
            success()
            setEtape('fait')
            // un petit de plus dans la famille : des cœurs partent du bouton (Elisa, 20 déc.) ; la feuille reste le temps
            // de les voir
            if (!petit.m) coeurs(bouton.current, 10)
            window.setTimeout(() => setEtape('ferme'), petit.m ? 650 : 950)
            window.setTimeout(onClose, petit.m ? 1000 : 1300)
          }}
        >
          {etape === 'fait' || etape === 'ferme' ? <><Check size={19} strokeWidth={3} className="anim-pop" aria-hidden="true" /> {petit.m ? 'Enregistré' : 'Ajouté'}</> : petit.m ? 'Enregistrer' : 'Ajouter à la famille'}
        </Btn>
        </div>
      }
    >
      {/* (Elisa, 3 déc. : des textes courts, le personnage au centre) */}
      {!petit.m && <p className="-mt-1 mb-3 text-center text-sous text-brume">Un petit membre de plus dans notre jardin.</p>}
      <ProfilePicker
        name={petit.name}
        setName={(v) => setPetit((x) => ({ ...x, name: v }))}
        avatar={petit.avatar}
        setAvatar={(v) => setPetit((x) => ({ ...x, avatar: v }))}
        color={petit.color}
        setColor={(v) => setPetit((x) => ({ ...x, color: v }))}
        placeholder="Son prénom"
        owned={state.owned}
        enfant
      />
    </Sheet>
  )
}
