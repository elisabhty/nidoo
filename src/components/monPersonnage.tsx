import { Check } from 'lucide-react'
import { useRef, useState } from 'react'
import { coeurs, petille } from '../lib/fete'
import { success } from '../lib/haptic'
import { rebond } from '../lib/rebond'
import { useHome } from '../lib/store'
import { Demo } from './demo'
import { ProfilePicker } from './pickers'
import { Btn, Sheet } from './ui'

/** « Mon personnage » : le prénom, la figurine, la tenue, le fond (depuis Famille › Réglages, ou la carte du moment). */
export function PersonnageSheet({ onClose, onSaved }: { onClose: () => void; onSaved?: () => void }) {
  const { state, run, toast } = useHome()
  const { me } = state
  const [name, setName] = useState(me.display_name)
  const [avatar, setAvatar] = useState(me.avatar)
  const [color, setColor] = useState(me.color)
  // (Elisa, 20 déc. : « micro interaction à l'enregistrement ») le personnage fait un petit saut, des étincelles
  // autour de lui, des cœurs partent du bouton « Enregistré » ; la feuille reste le temps de les voir, puis redescend
  const [etape, setEtape] = useState<'non' | 'fait' | 'ferme'>('non')
  // (Elisa, 27 déc. : « le enregistrer du personnage bug ») le bouton attendait, muet, que le serveur ait répondu puis que toute la
  // maison soit relue : une à trois secondes. Le nouveau personnage est posé tout de suite, partout ; si l'envoi échoue,
  // l'ancien revient et on le dit (`run`)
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
            onClick={async () => {
              if (etape !== 'non') return
              setEtape('fait')
              success()
              const perso = apercu.current?.querySelector('img')
              rebond(perso, 1.2)
              petille(perso)
              coeurs(bouton.current, 6)
              const neuf = { display_name: name.trim(), avatar, color }
              let rate = false
              const t1 = window.setTimeout(() => setEtape('ferme'), 620)
              let fermee = false
              const t2 = window.setTimeout(() => { if (!rate) { fermee = true; onSaved?.(); onClose() } }, 960)
              // (une image plus tard : « Enregistré » s'affiche d'abord, puis la maison change derrière)
              await new Promise((ok) => requestAnimationFrame(() => window.setTimeout(ok, 0)))
              // (l'envoi échoue une fois la feuille refermée : tout ce qu'on venait de choisir était à refaire. Un toucher le renvoie ; 28 déc.)
              const envoyer = (encore: boolean): Promise<boolean> => run((a) => a.updateMember(me.id, neuf), undefined, (s) => ({ ...s, me: { ...s.me, ...neuf }, members: s.members.map((m) => (m.id === me.id ? { ...m, ...neuf } : m)) }), {
                erreur: (t) => toast(t, 'err', encore || fermee ? { label: 'Réessayer', run: () => void envoyer(true) } : undefined),
              })
              if (await envoyer(false)) return
              if (fermee) return
              rate = true
              window.clearTimeout(t1); window.clearTimeout(t2)
              setEtape('non')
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
/** Comment le poser, filmé sur un iPhone (Elisa, 25 déc. : « des animations avec vraie image animé »), avec le nom du widget
 *  choisi quand on vient de sa fiche. */
export function PoserUnWidget({ accueil = false, nom, taille, verrouille = false }: { accueil?: boolean; nom?: string; taille?: string; /** on regardait celui de l'écran verrouillé : ses étapes à lui */ verrouille?: boolean }) {
  return (
    <>
      {!accueil && !nom && <p className="mb-3 text-center text-sous text-brume">Ta famille sur ton écran d’accueil : un bisou d’un toucher, les prochaines dates, la liste à cocher…</p>}
      <div style={{ ['--demo-h' as string]: 'clamp(200px, 35vh, 350px)' }}><Demo nom={verrouille ? 'widget-verrou' : 'widget-accueil'} dits={!nom ? undefined : verrouille ? [undefined, undefined, `Touche « ${nom} » : il se pose tout seul.`] : [undefined, undefined, undefined, `Balaye jusqu’à « ${nom} »${taille ? `, en ${taille.toLowerCase()}` : ''}, puis « Ajouter le widget ».`]} /></div>
      <p className="mx-auto mt-4 max-w-[330px] text-center text-note text-brume [text-wrap:balance]">
        {verrouille ? 'Selon ton iPhone, choisis d’abord « Écran verrouillé ». Ton code peut t’être demandé.' : accueil ? 'Ajoute chaque widget séparément. Pour tes photos, garde « Sur les widgets » activé à l’envoi.' : 'Pour changer de proche ou de liste : reste appuyé sur le widget, puis « Modifier le widget ».'}
      </p>
    </>
  )
}
