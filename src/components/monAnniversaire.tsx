import { CalendarDays, ChevronDown, Lock, Users } from 'lucide-react'
import { useState } from 'react'
import { confettis } from '../lib/fete'
import { select, success, tap } from '../lib/haptic'
import { anniversaireAAjouter, dateAnniv, jourMois, mmjjDe, monAnniversaire, retenirNaissance, retenirProfil, synchroniserNaissance } from '../lib/naissance'
import { useHome } from '../lib/store'
import type { Member } from '../lib/types'
import { ChoixDate } from './choixDate'
import { Art, Btn, confirmer, Sheet, Switch } from './ui'

/** « Mon anniversaire » (Elisa, 29 novembre : « récupérer la date renseignée dans le profil, avec l'accord du membre
 *  concerné, plutôt que de lui demander de la saisir une deuxième fois »). On donne le jour une seule fois ; l'interrupteur
 *  « Dans l'agenda de la famille » est l'accord : allumé, l'agenda le reprend tout seul (chaque année, le rappel la
 *  veille) ; éteint, il reste dans le profil, sur ce téléphone, et apparaît sur mon accueil le jour J. */
export function MonAnniversaireSheet({ onClose }: { onClose: () => void }) {
  const { state, run, api } = useHome()
  const { me, members, events, family } = state
  const actuel = monAnniversaire(me, events)
  const [mmjj, setMmjj] = useState<string | null>(actuel?.mmjj ?? null)
  const [partage, setPartage] = useState(!!actuel?.e)
  const [calendrier, setCalendrier] = useState(false)
  const [busy, setBusy] = useState(false)
  const auteur = actuel?.e?.created_by && actuel.e.created_by !== me.id ? members.find((m) => m.id === actuel.e!.created_by) : undefined
  const iso = mmjj ? `${new Date().getFullYear()}-${mmjj}` : ''

  const enregistrer = async () => {
    if (!mmjj || busy) return
    setBusy(true)
    const e = actuel?.e
    const ok = await run(async (api) => {
      if (partage && e) {
        if (mmjjDe(new Date(e.starts_at)) !== mmjj) await api.updateEvent(e.id, { starts_at: dateAnniv(mmjj).toISOString() })
      } else if (partage) await api.addEvent(family.id, me.id, anniversaireAAjouter(me, mmjj))
      else if (e) await api.deleteEvent(e.id)
    })
    setBusy(false)
    if (!ok) return
    retenirNaissance(mmjj)
    retenirProfil(mmjj)
    // (avec mon compte aussi : mes autres appareils la retrouvent)
    void synchroniserNaissance(api)
    success()
    if (partage && !e) confettis()
    onClose()
  }

  return (
    <Sheet
      title="Mon anniversaire"
      onClose={() => !busy && onClose()}
      footer={
        <Btn onClick={() => void enregistrer()} disabled={busy} manque={!mmjj ? 'le jour de ton anniversaire' : null} onManque={() => (tap(), setCalendrier(true))}>
          {busy ? 'Enregistrement…' : 'Enregistrer'}
        </Btn>
      }
    >
      <div className="flex flex-col items-center pt-1 text-center">
        <Art name="picto-gateau" size={72} className="anim-pop" />
        <p className="mt-2 max-w-[290px] text-sous text-brume">Le jour J, un message t’attend sur l’accueil.</p>
      </div>

      <button
        type="button"
        onClick={() => (tap(), setCalendrier(true))}
        aria-label={mmjj ? `Le jour de ton anniversaire : le ${jourMois(mmjj)}. Changer` : 'Choisir le jour de ton anniversaire'}
        className="presse mt-4 flex h-[52px] w-full items-center gap-2.5 rounded-[16px] bg-carte px-4 text-left text-corps font-semibold shadow-carte"
      >
        <CalendarDays size={19} className="shrink-0 text-teinte" />
        <span key={mmjj ?? 'vide'} className={`anim-entre flex-1 ${mmjj ? '' : 'font-medium text-brume'}`}>{mmjj ? `Le ${jourMois(mmjj)}` : 'Choisir le jour'}</span>
        <ChevronDown size={17} className="shrink-0 text-teinte" />
      </button>

      {/* l'accord : c'est lui qui décide si la famille le voit */}
      <div className="mt-3 rounded-[16px] bg-carte p-4 shadow-carte">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-teinte-doux text-teinte">
            {partage ? <Users size={17} strokeWidth={2.3} /> : <Lock size={16} strokeWidth={2.4} />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-corps font-semibold">Dans l’agenda de la famille</span>
            <span key={String(partage)} className="anim-fondu block text-note text-brume">
              {partage ? 'Tes proches le voient et pensent à toi le jour J.' : 'Il reste dans ton profil, rien que pour toi.'}
            </span>
          </span>
          <Switch on={partage} label="Dans l’agenda de la famille" onChange={(v) => (select(), setPartage(v))} />
        </div>
        {auteur && partage && <p className="mt-2.5 border-t border-trait pt-2.5 text-note text-brume">{auteur.display_name} l’avait ajouté pour toi : tu peux le corriger ici.</p>}
      </div>

      {calendrier && (
        <ChoixDate
          titre="Le jour de ton anniversaire"
          value={iso}
          sansAnnee
          onChoisir={(v) => setMmjj(v.slice(5))}
          onClose={() => setCalendrier(false)}
        />
      )}
    </Sheet>
  )
}

/** « Ajouter mon anniversaire » depuis l'agenda : la date de mon profil, s'il y en a une, est reprise d'un toucher,
 *  après mon accord ; sinon on la donne (une seule fois) dans « Mon anniversaire ». Renvoie vrai si c'est fait ici. */
export async function reprendreMonAnniversaire(
  me: Pick<Member, 'id' | 'display_name'>,
  mmjj: string | null,
  ajouter: (e: ReturnType<typeof anniversaireAAjouter>) => Promise<boolean>,
): Promise<'fait' | 'profil' | 'non'> {
  if (!mmjj) return 'profil'
  const oui = await confirmer({ title: `Ajouter ton anniversaire, le ${jourMois(mmjj)} ?`, message: 'Repris de ton profil. Toute la famille le verra dans l’agenda, chaque année.', confirm: 'Ajouter à l’agenda' })
  if (!oui) return 'non'
  if (!(await ajouter(anniversaireAAjouter(me, mmjj)))) return 'non'
  success()
  confettis()
  return 'fait'
}
