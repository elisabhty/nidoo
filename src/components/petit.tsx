// Un proche sans téléphone : un enfant, un bébé, ou un grand (Papa à 83 ans, Mamie). On l'ajoute depuis Famille, ou dès
// l'accueil quand on est encore seul (Elisa, 26 novembre, les cinq familles : les Martin et leurs deux petits, Inès et la
// petite Lou ; les 20 familles, 22 déc. : Hélène et Marc n'avaient aucun moyen d'ajouter leur papa).
import { Check, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { coeurs } from '../lib/fete'
import { success } from '../lib/haptic'
import { encodeLook, lookOf, randomLook } from '../lib/look'
import { PERSOS, persoOf } from '../lib/persos'
import { useHome } from '../lib/store'
import type { Member } from '../lib/types'
import { ProfilePicker } from './pickers'
import { Btn, Segments, Sheet } from './ui'

export type Petit = { m?: Member; name: string; avatar: string; color: string; /** un adulte sans téléphone, pas un enfant */ grand?: boolean; /** on demande d'abord : un enfant ou un adulte */ choix?: boolean }

/** Un petit qui arrive : une figurine d'enfant, prénom à donner. */
export const nouveauPetit = (): Petit => ({ name: '', avatar: encodeLook({ ...randomLook(), a: 3, p: 1, h: 12, g: 0, b: 0, m: 0, l: 0 }), color: 'rose' })

/** Un écolier qui arrive (depuis l'emploi du temps) : une figurine de fille ou de garçon, au hasard, pas un bébé. */
export const nouvelEleve = (): Petit => {
  const eleves = PERSOS.filter((p) => p.g === 'fille' || p.g === 'garcon')
  const p = eleves[Math.floor(Math.random() * eleves.length)]
  return { name: '', avatar: encodeLook({ ...randomLook(), k: PERSOS.indexOf(p) + 1, a: p.a, p: 0, q: 0, v: 0, m: 0, l: 0 }), color: 'rose' }
}

/** Un grand sans téléphone : une figurine de grand-parent pour commencer, toutes les autres dessous. */
export const nouveauGrand = (): Petit => {
  const anciens = PERSOS.filter((p) => p.s && !p.v)
  const p = anciens[Math.floor(Math.random() * anciens.length)]
  return { name: '', avatar: encodeLook({ ...randomLook(), k: PERSOS.indexOf(p) + 1, a: p.a, p: 0, q: 0, v: 0, m: 0, l: 0 }), color: 'ciel', grand: true }
}

/** Un proche sans téléphone, sans savoir encore lequel : la feuille demande « Un enfant » ou « Un adulte ». */
export const nouveauProche = (): Petit => ({ ...nouveauPetit(), choix: true })

/** Le proche déjà là : son personnage, à modifier. */
export const petitDe = (m: Member): Petit => ({ m, name: m.display_name, avatar: m.avatar, color: m.color, grand: estGrand(m) })
/** Un adulte sans téléphone (ni un enfant, ni un bébé), d'après son personnage. */
export const estGrand = (m: Pick<Member, 'id' | 'user_id' | 'avatar'>) => !m.user_id && !['fille', 'garcon', 'bebe'].includes(persoOf(lookOf(m.avatar, m.id)).g)

export function PetitSheet({ depart, onClose, onRetirer }: { depart: Petit; onClose: () => void; /** ajouté par erreur : on peut le retirer d'ici */ onRetirer?: () => void }) {
  const { state, run } = useHome()
  const [petit, setPetit] = useState(depart)
  // (la relecture du 6 déc. : sans bannière) le bouton dit « Ajouté », la feuille redescend, et sa ligne s'allume dans
  // « Les membres »
  const [etape, setEtape] = useState<'non' | 'envoi' | 'fait' | 'ferme'>('non')
  const bouton = useRef<HTMLDivElement>(null)
  return (
    <Sheet
      title={petit.m ? petit.m.display_name : petit.grand || petit.choix ? 'Ajouter un proche' : 'Ajouter un enfant'}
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
            const neuf = { display_name: petit.name.trim(), avatar: petit.avatar, color: petit.color }
            const ok = petit.m
              ? await run((a) => a.updateMember(petit.m!.id, neuf), undefined, (s) => ({ ...s, members: s.members.map((m) => (m.id === petit.m!.id ? { ...m, ...neuf } : m)) }))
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
      {!petit.m && <p className="-mt-1 mb-3 text-center text-sous text-brume">{petit.grand ? 'Pas besoin de téléphone : la famille suit ses rendez-vous, ses tâches et son anniversaire.' : 'Un petit membre de plus dans la famille.'}</p>}
      {!petit.m && petit.choix && (
        <div className="mb-4">
          <Segments value={petit.grand ? 'adulte' : 'enfant'} options={[{ key: 'enfant', label: 'Un enfant' }, { key: 'adulte', label: 'Un adulte' }]}
            onChange={(v) => setPetit((x) => ({ ...(v === 'adulte' ? nouveauGrand() : nouveauPetit()), name: x.name, choix: true }))} />
        </div>
      )}
      <ProfilePicker
        key={petit.grand ? 'grand' : 'petit'}
        name={petit.name}
        setName={(v) => setPetit((x) => ({ ...x, name: v }))}
        avatar={petit.avatar}
        setAvatar={(v) => setPetit((x) => ({ ...x, avatar: v }))}
        color={petit.color}
        setColor={(v) => setPetit((x) => ({ ...x, color: v }))}
        placeholder="Son prénom"
        owned={state.owned}
        enfant={!petit.grand}
      />
      {petit.m && onRetirer && (
        <button type="button" disabled={etape !== 'non'} onClick={onRetirer} className="presse mx-auto mt-5 flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-sous font-semibold text-rouge">
          <Trash2 size={17} strokeWidth={2.3} aria-hidden="true" /> Retirer de la maison
        </button>
      )}
    </Sheet>
  )
}
