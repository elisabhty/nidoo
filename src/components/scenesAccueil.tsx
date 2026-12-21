import type { SceneAccueil } from '../lib/scenesAccueil'
import type { Member } from '../lib/types'
import { ArriveeProche } from './arriveeProche'
import { EcranPanda } from './victoire'

// Les grands moments de l'accueil (lib/scenesAccueil.ts) : l'anniversaire du jour, mon arrivée dans la maison, celle d'un
// proche. Panda en vidéo : il souffle les bougies, ou fait un gros câlin de bienvenue (Elisa, 6 déc.).

const premier = (nom: string) => nom.split(' ')[0]

export function SceneAccueilPanda({ s, prenom, maison, nombre, onCarte, onBisou, onClose }: {
  s: SceneAccueil; prenom: string
  /** le nom de la maison et combien on y est (l'arrivée d'un proche) */
  maison: string; nombre: number
  onCarte: (to: string | null) => void
  /** l'arrivée d'un proche : « Lui souhaiter la bienvenue », une petite attention pour lui */
  onBisou: (m: Member) => void
  onClose: () => void
}) {
  if (s.k === 'anniv-moi')
    return (
      <EcranPanda
        nom="anniv"
        tag="Joyeux anniversaire !"
        titre={
          <>
            Bon anniversaire <em>{prenom}</em> !
          </>
        }
        sous="Toute la maison fait la fête pour toi"
        ok="Merci Panda !"
        onOk={onClose}
        mots={['Fais un vœu !', 'Encore un gâteau ?', 'Hihi, joyeux anniversaire !', 'Tu as soufflé combien de bougies ?']}
      />
    )
  if (s.k === 'anniv')
    return (
      <EcranPanda
        nom="anniv"
        tag="Joyeux anniversaire !"
        titre={
          <>
            C’est l’anniversaire de <em>{premier(s.nom)}</em> !
          </>
        }
        sous="Envoie-lui une carte toute prête"
        ok="Envoyer une carte"
        onOk={() => onCarte(s.m?.id ?? null)}
        autre={{ label: 'Plus tard', onClick: onClose }}
        mots={['Une part de gâteau ?', 'Hihi, c’est la fête !', 'On lui chante une chanson ?']}
      />
    )
  if (s.k === 'bienvenue')
    return (
      <EcranPanda
        nom="bienvenue"
        tag={`Coucou ${prenom} !`}
        titre={
          <>
            Bienvenue dans <em>la maison</em> !
          </>
        }
        sous="Toute la famille est contente de t’accueillir"
        ok="Merci Panda !"
        onOk={onClose}
        mots={['Un gros câlin !', 'Fais comme chez toi !', 'Je suis Panda, enchanté !']}
      />
    )
  // un proche vient d'arriver : « Ely nous rejoint ! », Mochi tient son personnage (Elisa, 21 déc.)
  return <ArriveeProche membre={s.m} maison={maison} nombre={nombre} onBienvenue={() => onBisou(s.m)} onContinuer={onClose} />
}
