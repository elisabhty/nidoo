import { useState, type ReactNode } from 'react'
import { Check } from 'lucide-react'
import { DECOS, STAR_REASONS } from '../lib/data'
import { elideDe } from '../lib/elision'
import { dejaRecu, GAINS, type Geste } from '../lib/etoilesDuJour'
import { grilleDuJour } from '../lib/parties'
import type { StarEntry } from '../lib/types'
import { tap } from '../lib/haptic'
import { useHome } from '../lib/store'
import { CareIcon, HandIcon } from './care'
import { BrosseIcon } from './compagnonScene'
import { DoodleIcon } from './drawing'
import { Ago, todayKey } from '../lib/util'
import { Art, Avatar, Btn, Etoiles, Sheet, Nombre } from './ui'
import { surEcran } from './surEcran'

/** Les étoiles de la maison, en haut à droite de chaque écran où l'on en gagne (Elisa, 19 déc. : « à chaque fois qu'il y
 *  a des étoiles à gagner, il y aura le compteur et l'animation vers le compteur ») : celles qu'on gagne y volent depuis
 *  le bouton touché (src/lib/envol.ts). Un toucher dit comment en gagner. `jeu` : la pastille BD des pages de jeu. */
export function CompteurEtoiles({ jeu = false }: { jeu?: boolean }) {
  const { state } = useHome()
  const [ouvert, setOuvert] = useState(false)
  return (
    <>
      <button type="button" onClick={() => (tap(), setOuvert(true))} aria-label={`${state.family.stars} étoiles. Comment en gagner`}
        className={jeu ? 'jeu-barre-bouton shrink-0 gap-1 pl-2 pr-3' : 'presse cible flex h-10 shrink-0 items-center gap-1 rounded-full bg-carte pl-2 pr-3 text-appel font-bold tabular-nums shadow-carte'}>
        <Etoiles n={state.family.stars} taille={jeu ? 21 : 23} />
      </button>
      {/* sur tout l'écran : posée dans la barre du haut (en `absolute`, floutée), la feuille y restait enfermée, et on ne
          voyait que son titre, le fil passant au travers (Elisa, 19 déc.) */}
      {ouvert && surEcran(<StarsSheet onClose={() => setOuvert(false)} />)}
    </>
  )
}

/** Ce qui rapporte des étoiles, avec ce qu'on a déjà reçu aujourd'hui : la feuille disait « une fois par jour chacun, pour
 *  toute la famille », oubliait le plafond des tâches et la moitié des jeux, et ne disait jamais où l'on en est (23 déc.). */
type Ligne = { icon: ReactNode; label: string; detail?: string; stars: number | string } & ({ geste: Geste } | { fait: boolean } | { libre: true })

/** Où j'en suis aujourd'hui, sous l'étoile : « 5 par jour », puis « 2/5 », et un vu vert quand il n'y a plus rien à gagner. */
function Avancee({ l, journal, moi }: { l: Ligne; journal: StarEntry[]; moi: string }) {
  if ('libre' in l) return null
  const max = 'geste' in l ? GAINS[l.geste].max : 1
  const n = 'geste' in l ? dejaRecu(journal, moi, l.geste) : Number(l.fait)
  const fini = n >= max
  if (max === 1 && !fini) return null
  return (
    <span className={`flex items-center gap-0.5 text-note font-semibold tabular-nums ${fini ? 'text-vert-fonce' : 'text-brume'}`}>
      <span className="sr-only">{max === 1 ? 'Fait aujourd’hui' : n ? `${n} sur ${max} aujourd’hui` : `jusqu’à ${max} par jour`}</span>
      {fini && <Check size={13} strokeWidth={3.2} aria-hidden="true" />}<span aria-hidden="true">{max === 1 ? 'Fait' : n ? `${n}/${max}` : `${max} par jour`}</span>
    </span>
  )
}

function Lignes({ titre, lignes, journal, moi }: { titre: string; lignes: Ligne[]; journal: StarEntry[]; moi: string }) {
  return (
    <>
      <p className="entete mt-5 px-1!">{titre}</p>
      <div className="groupe">
        {lignes.map((e, i) => (
          <div key={e.label} className="flex items-center gap-3 pl-3">
            <span className="flex w-10 shrink-0 justify-center">{e.icon}</span>
            <div className={`flex min-h-[56px] flex-1 items-center gap-2 py-2 pr-4 ${i < lignes.length - 1 ? 'border-b border-trait' : ''}`}>
              <div className="min-w-0 flex-1">
                <p className="text-corps">{e.label}</p>
                {e.detail && <p className="text-note text-brume">{e.detail}</p>}
              </div>
              <span className="flex shrink-0 flex-col items-end gap-0.5">
                <span className="flex items-center gap-1 text-appel font-semibold text-teinte">
                  {typeof e.stars === 'number' ? `+${e.stars}` : e.stars} <Art name="picto-etoile" size={17} />
                </span>
                <Avancee l={e} journal={journal} moi={moi} />
              </span>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

const jeu = (art: string) => <img src={`./art/${art}.webp`} alt="" className="h-9 w-9 object-contain" />

/** Le système d'étoiles, expliqué simplement. */
export function StarsSheet({ onClose, onDecorate }: { onClose: () => void; onDecorate?: () => void }) {
  const { state } = useHome()
  const { family, houseItems, members, me, pet, cares } = state
  const next = DECOS.find((d) => !houseItems.includes(d.key))
  const log = state.starLog.filter((s) => s.amount > 0).slice(0, 5)
  const soigne = (k: string) => cares.some((c) => c.item_key === k && c.day === todayKey())
  const lui = pet?.name
  const uneFois: Ligne[] = [
    { icon: <Art name="maison-maison" size={40} />, label: 'Passer à la maison', stars: 1, geste: 'jour' },
    { icon: <Art name="picto-bulle" size={40} />, label: 'Répondre à la question du jour', stars: 2, geste: 'question' },
    { icon: jeu('jeu-mot'), label: 'Trouver le mot mystère ensemble', detail: 'Plus vite trouvé, plus d’étoiles', stars: '1 à 6', fait: !!grilleDuJour(state.mot)?.trouve },
    { icon: <Art name="humeur-heureux" size={40} />, label: 'Partager mon humeur', stars: 1, geste: 'humeur' },
    // un seul repas par jour pour toute la maison ; les autres soins, chacun le sien
    ...(lui ? [
      { icon: <CareIcon k="chat" size={32} />, label: `Nourrir ${lui}`, detail: 'Un seul repas pour toute la famille', stars: 3, fait: soigne('compagnon') },
      { icon: <HandIcon size={32} />, label: `Caresser ${lui}`, stars: 1, geste: 'caresse' as const },
      { icon: <Art name="jeu-balle" size={36} />, label: `Jouer avec ${lui}`, stars: 1, geste: 'jeu' as const },
      { icon: <BrosseIcon size={34} />, label: `Brosser ${lui}`, stars: 1, geste: 'brossage' as const },
    ] : []),
    ...(houseItems.includes('cabane') ? [{ icon: <CareIcon k="cabane" size={32} />, label: 'Nourrir les oiseaux', detail: 'Un seul repas pour toute la famille', stars: 3, fait: soigne('cabane') }] : []),
    ...(houseItems.includes('fleurs') ? [{ icon: <CareIcon k="fleurs" size={32} />, label: 'Arroser les fleurs', detail: 'Une seule fois pour toute la famille', stars: 1, fait: soigne('fleurs') }] : []),
  ]
  const plusieurs: Ligne[] = [
    { icon: <Art name="picto-photo" size={40} />, label: 'Partager dans le fil', detail: 'Message, photo, sondage, commentaire', stars: 3, geste: 'moment' },
    { icon: <Art name="geste-calin" size={40} />, label: 'Envoyer une attention', stars: 1, geste: 'attention' },
    { icon: <DoodleIcon size={34} />, label: 'Envoyer un dessin ou une carte', stars: 1, geste: 'dessin' },
    { icon: <Art name="picto-missions" size={40} />, label: 'Terminer une tâche', stars: 1, geste: 'mission' },
  ]
  const jeux: Ligne[] = [
    { icon: jeu('jeu-puissance4'), label: 'Gagner au Puissance 4, au morpion ou à la bataille navale', detail: 'Contre un proche', stars: 2, geste: 'partie' },
    { icon: jeu('jeu-dessin'), label: 'Deviner un dessin', stars: 1, geste: 'trouve' },
    { icon: jeu('jeu-moitie'), label: 'Finir un Moitié-moitié', detail: 'Une étoile chacun', stars: 1, geste: 'moitie' },
    { icon: jeu('jeu-tour'), label: 'Tenir bon à La tour', stars: 1, geste: 'tour' },
    { icon: jeu('jeu-porte'), label: 'Porter sans rien casser', detail: 'Pour chaque nouvelle étoile d’un niveau', stars: '1 à 3', libre: true },
  ]
  return (
    <Sheet title="Les étoiles" onClose={onClose}>
      <div className="flex flex-col items-center text-center">
        <Art name="picto-etoile" size={64} className="anim-flotte" />
        <p className="mt-1 font-rond text-titre1"><Nombre n={family.stars} /> étoile{family.stars > 1 ? 's' : ''}</p>
        <p className="mt-1 max-w-[300px] text-sous text-brume">Elles sont à toute la famille : chacun en gagne, et on les dépense ensemble.</p>
      </div>

      <Lignes titre="Une fois par jour" lignes={uneFois} journal={state.starLog} moi={me.id} />
      <Lignes titre="Plusieurs fois par jour" lignes={plusieurs} journal={state.starLog} moi={me.id} />
      <Lignes titre="En jouant" lignes={jeux} journal={state.starLog} moi={me.id} />

      <p className="entete mt-5 px-1!">À quoi elles servent</p>
      <div className="groupe space-y-2 p-4 text-sous">
        <p>À la boutique : {lui ? `les croquettes, les jouets et les habits ${elideDe(lui)}, et ` : ''}des tenues pour ton personnage.</p>
        <p>À la maison : chaque décoration la fait monter d’un niveau (vous êtes au niveau {houseItems.length + 1}).</p>
        {next && (
          <p className="text-brume">
            Prochaine décoration : {next.name}, {next.cost} étoiles{family.stars >= next.cost ? ', vous pouvez l’installer.' : '.'}
          </p>
        )}
      </div>
      {onDecorate && (
        <Btn className="mt-4" onClick={onDecorate}>
          Décorer la maison
        </Btn>
      )}

      {log.length > 0 && (
        <>
          <p className="entete mt-6 px-1!">Dernières étoiles</p>
          <div className="groupe">
            {log.map((s, i) => {
              const m = members.find((x) => x.id === s.member_id)
              const what = STAR_REASONS[s.reason] ?? 'a gagné des étoiles'
              return (
                <div key={s.id} className="flex items-center gap-3 pl-3.5">
                  {m ? <Avatar m={m} size={34} /> : <span className="h-[34px] w-[34px] rounded-full bg-remplissage" />}
                  <div className={`flex min-w-0 flex-1 items-center gap-2 py-2.5 pr-4 ${i < log.length - 1 ? 'border-b border-trait' : ''}`}>
                    <p className="min-w-0 flex-1 text-sous">
                      <span className="font-semibold">{m ? (m.id === me.id ? 'Tu' : m.display_name) : 'Un proche'}</span>{' '}
                      {m?.id === me.id ? what.replace(/^a /, 'as ').replace(/\bson\b/, 'ton') : what}
                      <span className="block text-note text-brume">{Ago(s.created_at)}</span>
                    </p>
                    <span className="flex items-center gap-1 text-sous font-semibold text-brume">
                      +{s.amount} <Art name="picto-etoile" size={16} />
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
    </Sheet>
  )
}
