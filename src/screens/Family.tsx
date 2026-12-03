import { ALargeSmall, Baby, Bell, Cake, Check, ChevronRight, CircleHelp, Glasses, Clock, Copy, Crown, Heart, HeartPulse, Info, LayoutGrid, LocateFixed, LogOut, Mail, MessageCircle, Pencil, Phone, Plus, RefreshCw, Share, ShieldCheck, Smartphone, Timer, Trash2, UserCog, UserRound, UserRoundPlus, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import House from '../components/House'
import { careFor, careTodo, gardenKeys } from '../components/care'
import { DrawingsSheet, DrawingWidget } from '../components/drawing'
import { DrawSheet } from '../components/planche'
import { EventIcon, MoodSheet } from '../components/sheets'
import { JoinRequests } from '../components/requests'
import { Art, Avatar, Btn, choisir, confirmer, Row, Screen, SearchField, Segments, Sheet, Switch, ChampRequis, CHAMP_REQUIS, Volet } from '../components/ui'
import { CARE, DECOS, moodOf, PLAN_LIMITS } from '../lib/data'
import { select, success, tap } from '../lib/haptic'
import { activerSons, jouer, sonsActives } from '../lib/sons'
import { shareInvite } from '../lib/share'
import { codeExpire, codeValable, voitLeCode } from '../lib/invitation'
import { useHome } from '../lib/store'
import { WIDGETS } from '../lib/widgets'
import type { Drawing, HouseType, Member } from '../lib/types'
import { AGES, lookOf } from '../lib/look'
import { dayLabel, errorText, familyLabel, isToday, timeLabel } from '../lib/util'
import { upcoming } from './Home'
import { HousePicker } from '../components/pickers'
import { PersonnageSheet, WidgetsSheet } from '../components/monPersonnage'
import { MonAnniversaireSheet } from '../components/monAnniversaire'
import { AppelerEcrire, MonNumeroSheet } from '../components/appeler'
import { ContactsUrgenceSheet } from '../components/urgences'
import { ConfidentialiteSheet } from '../components/maPosition'
import { lireContacts } from '../lib/contactsUrgence'
import { enCours } from '../lib/positions'
import { rappelParDefaut, reglerRappelParDefaut, type RappelEvt } from '../lib/rappelsEvenements'
import { afficherNumero } from '../lib/telephone'
import { jourMois, monAnniversaire } from '../lib/naissance'
import { dateVersion, etatMaj, verifier, VERSION_APPLI } from '../lib/majDistance'
import Onboarding from './Onboarding'
import { BulleCopie, LettresCode, useCopie } from '../components/copie'
import { nouveauPetit, petitDe, PetitSheet, type Petit } from '../components/petit'
import { demanderPartage, useDemandeInviter } from '../lib/demandes'
import { autoActif, etatDirect, reglerAuto, retirerRendezVous } from '../lib/direct'
import { reglerGrandTexte, reglerModeSimple, useConfort } from '../lib/confort'
import { HEURE_QUESTION, reglerRituel, rituelActif } from '../lib/rituels'
import { demanderNotifications, premiereNotification, reponseNotifications } from '../lib/notifications'
import { Capacitor } from '@capacitor/core'

type Open = null | 'profil' | 'maison' | 'plus' | 'compte' | 'ajouter' | 'widgets' | 'anniversaire' | 'invitation' | 'demandes' | 'numero' | 'gestion' | 'contacts' | 'confidentialite' | 'notifications' | 'rappels' | 'apropos'
const texteRecherche = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

/** Taille des widgets iOS : petit 158 × 158, moyen 338 × 158, grand 338 × 354. */
function Tuile({ title, hint, locked, wide, large, children }: { title: string; hint?: string; locked?: boolean; wide?: boolean; large?: boolean; children: ReactNode }) {
  return (
    <div className={`${wide || large ? 'w-[338px]' : 'w-[158px]'} shrink-0`}>
      <div className={`relative ${large ? 'h-[354px]' : 'h-[158px]'} overflow-hidden rounded-[26px] bg-carte shadow-carte`}>
        {children}
        {locked && (
          <span className="verre absolute right-2.5 top-2.5 flex h-6 items-center gap-1 rounded-full px-2 text-mini font-semibold text-encre">
            <Crown size={11} strokeWidth={2.6} /> Famille+
          </span>
        )}
      </div>
      <p className="mt-2 text-center text-note font-semibold text-encre">{title}</p>
      {hint && <p className="mt-0.5 text-center text-mini leading-snug text-brume">{hint}</p>}
    </div>
  )
}

function Widgets({ onDraw, onOpen }: { onDraw: () => void; onOpen: (d: Drawing) => void }) {
  const { state } = useHome()
  const { family, members, me } = state
  const free = family.plan === 'free'
  const next = upcoming(state.events, 2)
  const todo = state.items.filter((i) => i.kind === 'tache' && !i.done).slice(0, 3)
  const word = state.thoughts.find((t) => t.to_member === me.id)
  const from = word && members.find((m) => m.id === word.from_member)
  // La maison du widget : chacun avec son humeur du jour, comme sur l'accueil.
  const people = members.map((m) => ({ m, mood: isToday(m.mood_at) ? m.mood : null, label: m.display_name, me: m.id === me.id }))
  const shared = members.filter((m) => isToday(m.mood_at)).length
  const garden = careTodo(gardenKeys(state.houseItems, state.pet), state.cares)
  const photos = [
    ...state.moments.filter((m) => m.image_url).map((m) => ({ at: m.created_at, url: m.image_url! })),
    ...state.drawings.filter((d) => !d.to_member && d.photo_url).map((d) => ({ at: d.created_at, url: d.photo_url! })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 6)
    .map((x) => x.url)

  return (
    <>
    <div className="no-bar flex items-start gap-3.5 overflow-x-auto px-4 pb-2">
      <Tuile title="Notre maison · moyen" hint="La maison et l’humeur de chacun" wide>
        <House type={family.house_type} items={state.houseItems} people={people} cares={state.cares} since={state.houseSince} pet={state.pet} plots={state.plots} gold={state.owned.includes('gamelle:or')} ratio={338 / 158} className="h-full" />
      </Tuile>
      <Tuile title="Créer une attention · moyen" hint="La dernière attention reçue" wide>
        <DrawingWidget compact onOpen={onOpen} onDraw={onDraw} />
      </Tuile>
      <Tuile title="À venir · petit" hint="Les deux prochains moments" locked={free}>
        <div className="flex h-full flex-col justify-start gap-2 p-3.5">
          <p className="text-mini font-semibold uppercase tracking-wide text-rouge">À venir</p>
          {next.length ? (
            next.map(({ e, at }) => (
              <div key={e.id} className="flex items-center gap-2">
                <EventIcon event={e} size={24} />
                <div className="min-w-0">
                  <p className="truncate text-note font-semibold">{e.title}</p>
                  <p className="text-mini text-brume">
                    {dayLabel(at)}
                    {e.all_day ? '' : ` · ${timeLabel(at)}`}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <p className="text-note text-brume">Rien de prévu</p>
          )}
        </div>
      </Tuile>
      <Tuile title="À faire · petit" hint="Ce qu’il reste à faire" locked={free}>
        <div className="flex h-full flex-col justify-start gap-2 p-3.5">
          <p className="text-mini font-semibold uppercase tracking-wide text-teinte">À faire</p>
          {todo.length ? (
            todo.map((i) => (
              <div key={i.id} className="flex items-center gap-2">
                <span className="h-[15px] w-[15px] shrink-0 rounded-full border-[1.5px] border-pale" />
                <span className="truncate text-note font-medium">{i.title}</span>
              </div>
            ))
          ) : (
            <p className="text-note text-brume">Tout est fait</p>
          )}
        </div>
      </Tuile>
      <Tuile title="Attention reçue · petit" hint="Qui pense à toi aujourd’hui" locked={free}>
        <div className="flex h-full flex-col items-center justify-center bg-gradient-to-b from-teinte-doux to-peche-doux p-3 text-center">
          <Art name="geste-coeur" size={62} className="anim-bat" />
          <p className="mt-2 text-note font-semibold leading-tight">{from ? `${from.display_name} pense à toi` : 'Une attention à découvrir'}</p>
        </div>
      </Tuile>
    </div>
    <p className="mb-2 mt-4 px-5 text-note font-semibold text-brume">En grand</p>
    <div className="flex justify-center px-4">
      <Tuile title="Notre maison · grand" hint="La maison, les photos et le jardin" large>
        <div className="flex h-full flex-col">
          <House type={family.house_type} items={state.houseItems} people={people} cares={state.cares} since={state.houseSince} pet={state.pet} plots={state.plots} gold={state.owned.includes('gamelle:or')} photos={photos} />
          <div className="flex min-h-0 flex-1 flex-col justify-center gap-1.5 px-4">
            <div className="flex items-baseline justify-between gap-2">
              <p className="truncate font-rond text-titre3">{familyLabel(family.name)}</p>
              <span className="flex shrink-0 items-center gap-1 text-note font-semibold text-brume">
                <Art name="picto-etoile" size={15} /> {family.stars}
              </span>
            </div>
            <p className="truncate text-note text-brume">
              {shared === members.length ? 'Tout le monde a partagé son humeur' : `${shared} sur ${members.length} ont partagé leur humeur`}
            </p>
            <p className={`truncate text-note font-semibold ${garden.length ? 'text-peche-fonce' : 'text-vert-fonce'}`}>
              {garden.length ? garden.map((k) => careFor(k, state.pet).need).join(' · ') : state.pet || state.houseItems.some((k) => CARE[k]) ? 'Tout le jardin est nourri et arrosé' : next[0] ? `${next[0].e.title} · ${dayLabel(next[0].at).toLowerCase()}` : 'Une belle journée à la maison'}
            </p>
          </div>
        </div>
      </Tuile>
    </div>
    </>
  )
}

export default function Family({ onGuide }: { onGuide: () => void }) {
  const { state, run, api, circles, open, toast, requests } = useHome()
  const { family, me, members } = state
  const [sheet, setSheet] = useState<Open>(null)
  // Réglages : mes contacts d'urgence (sur ce téléphone), et si je partage ma position
  const [nbContacts, setNbContacts] = useState(() => lireContacts().length)
  const jePartage = state.positions.some((p) => p.member_id === me.id && enCours(p))
  // depuis l'accueil, « Faire venir tes proches » : l'invitation, tout de suite
  useDemandeInviter(() => {
    setSection('proches')
    setSheet('invitation')
  })
  const [dessin, setDessin] = useState<{ to: string | null } | null>(null)
  const [dessins, setDessins] = useState<Drawing | null>(null)
  const [famName, setFamName] = useState(family.name)
  const [houseType, setHouseType] = useState<HouseType>(family.house_type)
  const [email, setEmail] = useState('')
  const [linked, setLinked] = useState<string | null>(null)
  const [period, setPeriod] = useState<'an' | 'mois'>('an')
  const sansTelephone = members.filter((m) => !m.user_id).length
  const places = Math.max(0, PLAN_LIMITS[family.plan] - (members.length - sansTelephone))
  const allDecos = state.houseItems.length >= DECOS.length

  useEffect(() => {
    api.accountEmail().then(setLinked).catch(() => undefined)
  }, [api])
  useEffect(() => {
    setFamName(family.name)
    setHouseType(family.house_type)
  }, [family.name, family.house_type])

  const admin = voitLeCode(me)

  const [section, setSection] = useState<'proches' | 'maison' | 'reglages'>('proches')
  const [petit, setPetit] = useState<Petit | null>(null)
  const [humeurDe, setHumeurDe] = useState<Member | null>(null)

  const [procheId, setProcheId] = useState<string | null>(null)
  const [recherche, setRecherche] = useState('')
  const proche = members.find((m) => m.id === procheId)
  const q = texteRecherche(recherche)
  const visibles = [me, ...members.filter((m) => m.id !== me.id)].filter((m) => texteRecherche(m.display_name).includes(q))

  const retirerPetit = async (m: Member) => {
    if (!(admin || m.managed_by === me.id)) return
    const ok = await confirmer({ title: `Retirer ${m.display_name} de la maison ?`, message: 'Son personnage quittera le jardin.', confirm: 'Retirer', destructive: true })
    if (ok) void run((a) => a.removeMember(m.id))
  }

  const manage = async (m: Member) => {
    if (!admin || !m.user_id || m.id === me.id) return
    const boss = m.role === 'responsable'
    const i = await choisir({
      title: m.display_name,
      message: boss ? 'Responsable : accepte les nouveaux venus et gère le code d’invitation.' : 'Membre de la famille.',
      actions: [{ label: boss ? 'Retirer le rôle de responsable' : 'Nommer responsable' }, { label: 'Retirer de la famille', destructive: true }],
    })
    if (i === 0) void run((a) => a.setRole(m.id, boss ? 'membre' : 'responsable')).then((ok) => ok && success())
    if (i === 1) {
      const ok = await confirmer({
        title: `Retirer ${m.display_name} de la famille ?`,
        message: 'Cette personne ne verra plus rien de la maison, et ses photos et messages seront retirés. Pour revenir, elle devra refaire une demande.',
        confirm: 'Retirer',
        destructive: true,
      })
      if (ok) void run((a) => a.removeMember(m.id))
    }
  }

  if (sheet === 'ajouter') {
    return (
      <div className="absolute inset-0 z-40">
        <Onboarding onCancel={() => setSheet(null)} />
      </div>
    )
  }

  return (
    <>
      <Screen title="Notre famille">
        <div className="mx-4 mb-4"><Segments value={section} onChange={setSection} options={[{key:'proches',label:'Mes proches'},{key:'maison',label:'La maison'},{key:'reglages',label:'Réglages'}]} /></div>
        {admin && state.requests.length > 0 && (
          <div className="mx-4 mb-3">
            <button type="button" onClick={() => (select(), setSheet('demandes'))} aria-haspopup="dialog" className="presse flex min-h-14 w-full items-center gap-3 rounded-[18px] bg-[#fbefdb] px-3 py-2 text-left text-[#60451f]">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/80" aria-hidden="true"><UserRoundPlus size={19} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sous font-extrabold">{state.requests.length === 1 ? '1 demande à examiner' : `${state.requests.length} demandes à examiner`}</span>
                <span className="block break-words text-note">{state.requests.length === 1 ? `${state.requests[0].display_name} souhaite rejoindre la maison` : 'Des proches souhaitent rejoindre la maison'}</span>
              </span>
              <ChevronRight size={18} className="shrink-0" aria-hidden="true" />
            </button>
          </div>
        )}
        {section === 'proches' && <>
        <section className="mx-4 mb-3 rounded-groupe border border-[#efe6f8] bg-[#f7f0fd] p-3.5" aria-labelledby="famille-active">
          <div className="flex items-center gap-3">
            <div className="h-[54px] w-[70px] shrink-0 overflow-hidden rounded-[12px]">
              <House type={family.house_type} items={[]} className="h-full !aspect-auto" bare />
            </div>
            <div className="min-w-0 flex-1">
              <h2 id="famille-active" className="break-words font-rond text-titre3 leading-tight">{familyLabel(family.name)}</h2>
              <p className="mt-1 text-note text-brume">{members.length} membre{members.length > 1 ? 's' : ''}{sansTelephone ? ` · ${sansTelephone} sans téléphone` : ''}</p>
            </div>
          </div>
          {/* les deux façons d'agrandir la famille, au même endroit (Elisa, 3 déc. : « Mes proches », plus pratique) :
              avant, « Ajouter un enfant ou un bébé » attendait tout en bas de la liste */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => (select(), setSheet('invitation'))} className="presse flex min-h-12 items-center justify-center gap-1.5 rounded-[14px] bg-white px-2 py-2 text-center text-sous font-bold leading-tight text-teinte-fonce">
              <UserRoundPlus size={18} className="shrink-0" aria-hidden="true" />
              <span className="min-w-0">{admin ? 'Inviter un proche' : 'Comment inviter ?'}</span>
            </button>
            <button type="button" onClick={() => (select(), setPetit(nouveauPetit()))} className="presse flex min-h-12 items-center justify-center gap-1.5 rounded-[14px] bg-white px-2 py-2 text-center text-sous font-bold leading-tight text-teinte-fonce">
              <Baby size={18} strokeWidth={2.2} className="shrink-0 text-peche-fonce" aria-hidden="true" />
              <span className="min-w-0">Ajouter un enfant</span>
            </button>
          </div>
        </section>

        <section className="mx-4 mt-4" aria-labelledby="membres-famille">
          <h2 id="membres-famille" className="mb-2 px-1 font-rond text-titre3">Les membres</h2>
          {(members.length >= 6 || q) && (
            <div className="mb-2.5"><SearchField value={recherche} onChange={setRecherche} placeholder="Rechercher un proche" /></div>
          )}
          {visibles.length > 0 ? (
            <div className="groupe shadow-carte">
              {visibles.map((m, index) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    select()
                    if (m.id === me.id) setSheet('profil')
                    else setProcheId(m.id)
                  }}
                  className="presse-ligne flex w-full items-center gap-3 pl-3.5 text-left"
                  aria-label={m.id === me.id ? 'Ouvrir mon profil' : `Ouvrir la fiche de ${m.display_name}`}
                >
                  <Avatar m={m} size={42} mood />
                  <span className={`flex min-w-0 flex-1 items-center gap-2 py-2.5 pr-3.5 ${index < visibles.length - 1 ? 'border-b border-trait' : ''}`}>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-corps font-semibold">{m.display_name}{m.id === me.id && <span className="font-normal text-brume"> (toi)</span>}</span>
                      <InfosMembre membre={m} />
                    </span>
                    <ChevronRight size={17} strokeWidth={2.5} className="shrink-0 text-brume" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          ) : <p role="status" className="groupe px-4 py-3 text-sous text-brume">Aucun proche ne correspond à cette recherche.</p>}
        </section>


        </>}
        {section === 'maison' && <>
        {/* Famille+ tout en haut de « La maison » (Elisa, 29 nov.) */}
        <button onClick={() => setSheet('plus')} className="presse mx-4 mb-4 flex w-[calc(100%-2rem)] items-center gap-3 overflow-hidden rounded-groupe p-3.5 text-left text-white shadow-flottant" style={{ background: 'linear-gradient(135deg, #8E6FF0 0%, #6646CC 100%)' }}>
          <Art name="picto-couronne" size={50} />
          <span className="min-w-0 flex-1">
            <span className="block font-rond text-titre3">NIDOO Famille+</span>
            <span className="block text-note text-white/80">15 membres, tous les widgets, plusieurs maisons</span>
          </span>
          <span className="flex h-8 shrink-0 items-center rounded-full bg-white px-3.5 text-sous font-semibold text-teinte-fonce">Voir</span>
        </button>
        {/* une seule liste (Elisa, 3 déc.) : avant, la maison active avait sa carte, puis revenait dans « Mes maisons ».
            Chaque maison avec son image ; l'active se modifie d'un toucher (le crayon le dit), les autres s'ouvrent. */}
        <h2 className="mx-5 mb-2 mt-2 font-rond text-titre3">Mes maisons</h2>
        <div className="groupe mx-4 shadow-carte">
          {circles.map((c) => {
            const active = c.family.id === family.id
            return (
              <button
                key={c.family.id}
                type="button"
                onClick={() => {
                  select()
                  if (active) setSheet('maison')
                  else void open(c.family.id)
                }}
                aria-label={active ? `${familyLabel(c.family.name)}, maison active : la modifier` : `Ouvrir ${familyLabel(c.family.name)}`}
                className="presse-ligne flex w-full items-center gap-3 pl-3.5 text-left"
              >
                <span className="h-[44px] w-[58px] shrink-0 overflow-hidden rounded-[12px]" aria-hidden="true">
                  <House type={c.family.house_type} items={[]} className="h-full !aspect-auto" bare />
                </span>
                <span className="flex min-h-[64px] min-w-0 flex-1 items-center gap-2 border-b border-trait py-2.5 pr-3">
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-corps font-semibold">{familyLabel(c.family.name)}</span>
                    {active ? (
                      <span className="flex items-center gap-1 text-note font-semibold text-vert-fonce">
                        <Check size={14} strokeWidth={3} aria-hidden="true" /> Maison active
                      </span>
                    ) : (
                      <span className="block text-note text-brume">Ouvrir cette maison</span>
                    )}
                  </span>
                  {active ? (
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#F1EFF6] text-encre" aria-hidden="true">
                      <Pencil size={15} strokeWidth={2.4} />
                    </span>
                  ) : (
                    <ChevronRight size={17} strokeWidth={2.5} className="shrink-0 text-pale" aria-hidden="true" />
                  )}
                </span>
              </button>
            )
          })}
          {requests.map((r) => (
            <Row
              key={r.id}
              icon={<Clock size={17} strokeWidth={2.4} />}
              tint={r.status === 'refusee' ? '#FF3B30' : '#8E8E93'}
              label={familyLabel(r.family_name)}
              value={r.status === 'refusee' ? 'Refusée' : 'En attente'}
              chevron={false}
              onClick={async () => {
                const ok = await confirmer(
                  r.status === 'refusee'
                    ? { title: `« ${familyLabel(r.family_name)} » n’a pas accepté ta demande.`, confirm: 'Effacer' }
                    : { title: `Annuler ta demande pour « ${familyLabel(r.family_name)} » ?`, confirm: 'Annuler la demande', destructive: true },
                )
                if (ok) void run((a) => a.cancelRequest(r.id))
              }}
            />
          ))}
          <Row icon={<Plus size={18} strokeWidth={2.6} />} tint="#34C759" label="Ajouter une maison" hint="Ses photos et ses infos restent à part" onClick={() => setSheet('ajouter')} last />
        </div>

        {/* les widgets : un titre comme les autres, une phrase, et (dans l'appli iPhone) comment les ajouter */}
        <section className="mt-7">
          <div className="mx-5 mb-1 flex min-h-11 items-center justify-between gap-3">
            <h2 className="font-rond text-titre3">Widgets</h2>
            {WIDGETS && (
              <button type="button" onClick={() => (tap(), setSheet('widgets'))} className="presse -mr-1 flex min-h-11 items-center gap-0.5 rounded-lg px-1 text-sous font-semibold text-teinte-fonce">
                Comment les ajouter <ChevronRight size={17} strokeWidth={2.4} aria-hidden="true" />
              </button>
            )}
          </div>
          <p className="mb-3 px-5 text-sous text-brume">Ta famille sur l’écran d’accueil de l’iPhone, sans ouvrir l’appli.</p>
          <Widgets onDraw={() => setDessin({ to: null })} onOpen={(d) => setDessins(d)} />
        </section>

        </>}
        {section === 'reglages' && <>
        {/* (Elisa, 3 déc. : « certaines catégories mélangent des fonctionnalités qui n'ont pas le même objectif ») :
            mon profil, la sécurité, l'apparence, les notifications, mon compte, l'aide ; chaque groupe, un seul but */}
        <GroupeReglages titre="Mon profil">
          <Row icon={<UserRound size={17} strokeWidth={2.4} />} label="Mon personnage" value={me.display_name} onClick={() => setSheet('profil')} />
          <MonAnniversaireRow onClick={() => setSheet('anniversaire')} />
          <Row icon={<Phone size={16} strokeWidth={2.4} />} tint="#34C759" label="Mon numéro" value={me.telephone ? afficherNumero(me.telephone) : 'Ajouter'} onClick={() => setSheet('numero')} last />
        </GroupeReglages>
        <GroupeReglages titre="Sécurité et confidentialité">
          <Row icon={<HeartPulse size={17} strokeWidth={2.4} />} tint="#E5484D" label="Contacts d’urgence" value={nbContacts ? String(nbContacts) : 'Ajouter'} onClick={() => setSheet('contacts')} />
          <Row icon={<LocateFixed size={17} strokeWidth={2.4} />} tint="#2F7FD0" label="Partage de position" value={jePartage ? 'Activé' : 'Désactivé'} onClick={() => demanderPartage()} />
          <Row icon={<ShieldCheck size={17} strokeWidth={2.4} />} tint="#7A5AE0" label="Confidentialité" onClick={() => setSheet('confidentialite')} last />
        </GroupeReglages>
        <GroupeReglages titre="Apparence et accessibilité">
          <ConfortRows />
          <SonsRow />
        </GroupeReglages>
        <GroupeReglages titre="Notifications et rappels">
          <NotificationsRow onClick={() => setSheet('notifications')} />
          <RappelRow />
          <RappelsEvenementsRow onClick={() => setSheet('rappels')} />
          <DirectRow />
          {WIDGETS && <Row icon={<LayoutGrid size={16} strokeWidth={2.4} />} tint="#8E6FF0" label="Widgets" hint="Ta famille sur l’écran d’accueil" onClick={() => setSheet('widgets')} />}
        </GroupeReglages>
        {/* « Gestion du compte » ouvre une fenêtre : quitter la maison, supprimer son compte */}
        <GroupeReglages titre="Mon compte">
          {api.mode === 'supabase' && <Row icon={<Mail size={16} strokeWidth={2.4} />} tint="#5AA3E0" label="Sauvegarder mon compte" value={linked ? 'Activé' : undefined} onClick={() => setSheet('compte')} />}
          <Row icon={<UserCog size={17} strokeWidth={2.4} />} tint="#8E8AA3" label="Gestion du compte" onClick={() => setSheet('gestion')} last />
        </GroupeReglages>
        <GroupeReglages titre="Aide et informations">
          <Row icon={<CircleHelp size={17} strokeWidth={2.4} />} tint="#F58B5C" label="Comment ça marche" onClick={onGuide} />
          <Row icon={<Info size={17} strokeWidth={2.4} />} tint="#8E8AA3" label="À propos de NIDOO" onClick={() => setSheet('apropos')} last />
        </GroupeReglages>
        {api.mode === 'local' && (
          <div className="mx-4 mb-3 mt-5 rounded-[16px] bg-peche-doux px-4 py-3">
            <p className="text-note">
              <span className="font-semibold">Mode démo.</span> Cette maison vit uniquement sur cet appareil, avec des proches fictifs pour essayer.
            </p>
            {api.demoDecos && (
              <button
                onClick={() => run((a) => a.demoDecos!(family.id, !allDecos)).then((ok) => ok && success())}
                className="presse mt-2.5 min-h-11 rounded-full bg-white px-4 text-sous font-semibold text-peche-fonce"
              >
                {allDecos ? 'Remettre la maison à zéro' : 'Débloquer toutes les décorations'}
              </button>
            )}
          </div>
        )}

        <VersionNidoo />
        </>}
      </Screen>

      {sheet === 'invitation' && <InvitationFamille places={places} onClose={() => setSheet(null)} onContacter={(id) => {
        setSheet(null)
        setDessin({ to: id })
      }} />}
      {sheet === 'demandes' && admin && <Sheet title="Demandes à examiner" onClose={() => setSheet(null)}><JoinRequests places={places} /></Sheet>}
      {proche && (
        <Sheet title={proche.display_name} onClose={() => setProcheId(null)}>
          <div className="flex items-center gap-3 rounded-[20px] bg-teinte-doux px-4 py-3">
            <Avatar m={proche} size={60} mood />
            <div className="min-w-0 flex-1">
              <InfosMembre membre={proche} fiche />
            </div>
          </div>
          {/* l'appeler, lui écrire (son numéro, s'il l'a donné) */}
          {proche.telephone ? (
            <AppelerEcrire numero={proche.telephone} nom={proche.display_name} className="mt-3" />
          ) : proche.user_id ? (
            <p className="mt-2.5 px-1 text-note text-brume">Pas encore de numéro : {proche.display_name} peut l’ajouter dans Famille › Réglages.</p>
          ) : null}
          <Btn className="mt-4" onClick={() => (setProcheId(null), setDessin({ to: proche.id }))}>
            <Heart size={18} aria-hidden="true" /> Créer une attention
          </Btn>
          {!proche.user_id && (
            <div className="groupe mt-3">
              <Row label="Donner son humeur du jour" onClick={() => (setProcheId(null), setHumeurDe(proche))} />
              <Row label="Modifier son personnage" onClick={() => (setProcheId(null), setPetit(petitDe(proche)))} last={!(admin || proche.managed_by === me.id)} />
              {(admin || proche.managed_by === me.id) && <Row label="Retirer de la maison" danger last onClick={() => void retirerPetit(proche)} />}
            </div>
          )}
          {admin && proche.user_id && <Btn kind="gris" className="mt-2" onClick={() => void manage(proche)}>Gérer ce membre</Btn>}
        </Sheet>
      )}
      {sheet === 'profil' && <PersonnageSheet onClose={() => setSheet(null)} />}
      {sheet === 'anniversaire' && <MonAnniversaireSheet onClose={() => setSheet(null)} />}
      {sheet === 'numero' && <MonNumeroSheet onClose={() => setSheet(null)} />}

      {sheet === 'maison' && (
        <Sheet title="Notre maison" onClose={() => setSheet(null)}>
          <ChampRequis id="nom-maison-modif" label="Nom de la maison" aide="Toute la famille le voit en haut de l’accueil.">
            <input id="nom-maison-modif" required aria-describedby="nom-maison-modif-aide" className={`${CHAMP_REQUIS} font-semibold`} maxLength={40} placeholder="Notre maison" value={famName} onChange={(e) => setFamName(e.target.value)} />
          </ChampRequis>
          <HousePicker value={houseType} onChange={setHouseType} />
          <Btn className="mt-5" manque={!famName.trim() ? 'le nom de la maison' : null} onManque={() => document.getElementById('nom-maison-modif')?.focus()} onClick={async () => (await run((a) => a.updateFamily(family.id, { name: famName.trim(), house_type: houseType }))) && (success(), setSheet(null))}>
            Enregistrer
          </Btn>
        </Sheet>
      )}

      {sheet === 'plus' && (
        <Sheet title="Famille+" onClose={() => setSheet(null)}>
          <div className="flex flex-col items-center text-center">
            <Art name="picto-couronne" size={84} />
            <p className="mt-2 font-rond text-titre1">NIDOO Famille+</p>
            <p className="mt-1 max-w-[280px] text-sous text-brume">Une personne s’abonne, toute la maison en profite.</p>
          </div>
          <div className="groupe mt-4">
            {['Jusqu’à 15 membres dans la maison', 'Tous les widgets : À venir, À faire, Attention reçue', 'Plusieurs maisons familiales'].map((f, i, all) => (
              <div key={f} className="flex items-center gap-3 pl-4">
                <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-teinte text-white"><Check size={13} strokeWidth={3.4} /></span>
                <span className={`flex-1 py-3 pr-4 text-appel ${i < all.length - 1 ? 'border-b border-trait' : ''}`}>{f}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {([['an', 'Annuel', '29,99 €', 'soit 2,50 € par mois'], ['mois', 'Mensuel', '3,99 €', 'pour tout le foyer']] as const).map(([k, label, price, hint]) => (
              <button
                key={k}
                onClick={() => {
                  select()
                  setPeriod(k)
                }}
                aria-pressed={period === k}
                className={`presse relative rounded-groupe bg-carte px-3 py-3.5 text-center ${period === k ? 'ring-2 ring-teinte' : ''}`}
              >
                {k === 'an' && <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-teinte px-2.5 py-0.5 text-mini font-semibold text-white">Le plus avantageux</span>}
                <p className="text-note font-medium text-brume">{label}</p>
                <p className="font-rond text-titre2">{price}</p>
                <p className="text-legende text-brume">{hint}</p>
              </button>
            ))}
          </div>
          <Btn className="mt-4" disabled>Bientôt disponible sur l’App Store</Btn>
          <p className="mt-2.5 text-center text-legende text-brume">Sans publicité, sans revente des données familiales.</p>
        </Sheet>
      )}

      {sheet === 'widgets' && <WidgetsSheet onClose={() => setSheet(null)} />}
      {sheet === 'contacts' && <ContactsUrgenceSheet onChange={setNbContacts} onClose={() => setSheet(null)} />}
      {sheet === 'confidentialite' && <ConfidentialiteSheet reglable={!!state.positionsReglables} endroitsPartages={state.endroitsPartages} onClose={() => setSheet(null)} />}
      {sheet === 'notifications' && <NotificationsSheet onClose={() => setSheet(null)} />}
      {sheet === 'rappels' && <RappelsEvenementsSheet onClose={() => setSheet(null)} />}
      {sheet === 'apropos' && <AProposSheet onClose={() => setSheet(null)} />}
      {sheet === 'gestion' && (
        <Sheet title="Gestion du compte" onClose={() => setSheet(null)}>
          <div className="groupe carte-evt">
              <Row
                icon={<LogOut size={16} strokeWidth={2.4} />}
                danger
                label="Quitter cette maison"
                chevron={false}
                onClick={async () =>
                  (await confirmer({ title: `Quitter « ${familyLabel(family.name)} » ?`, message: 'Tes photos et tes messages y seront retirés.', confirm: 'Quitter la maison', destructive: true })) && run((a) => a.leave(me.id))
                }
              />
              <Row
                icon={<Trash2 size={16} strokeWidth={2.4} />}
                danger
                label="Supprimer mon compte"
                chevron={false}
                last
                onClick={async () => {
                  const ok = await confirmer({
                    title: 'Supprimer ton compte ?',
                    message: 'Ton personnage, tes messages, tes photos et tes vocaux seront effacés de toutes tes maisons. Une maison où personne d’autre n’a l’appli sera supprimée avec. C’est définitif.',
                    confirm: 'Supprimer définitivement',
                    destructive: true,
                  })
                  if (!ok) return
                  try {
                    await api.deleteAccount()
                    toast('Ton compte est supprimé')
                    window.setTimeout(() => window.location.reload(), 1200) // on repart sur l'écran d'accueil
                  } catch (e) {
                    toast(errorText(e), 'err')
                  }
                }}
              />
          </div>
          <p className="mt-2.5 px-1 text-note text-brume">Chaque fois, NIDOO te demande de confirmer.</p>
        </Sheet>
      )}
      {sheet === 'compte' && (
        <Sheet title="Sauvegarder mon compte" onClose={() => setSheet(null)}>
          <p className="text-center text-sous text-brume">
            {linked ? `Ton compte est rattaché à ${linked}.` : 'Ajoute ton e-mail pour retrouver ta maison si tu changes de téléphone. Tu recevras un lien de confirmation.'}
          </p>
          <input className="champ mt-4 !bg-carte" type="email" inputMode="email" autoCapitalize="none" placeholder="prenom@exemple.fr" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Btn
            className="mt-4"
            disabled={!/^\S+@\S+\.\S+$/.test(email)}
            onClick={async () => {
              try {
                await api.linkEmail(email.trim())
                setLinked(email.trim())
                toast('Vérifie ta boîte mail pour confirmer')
                setSheet(null)
              } catch (e) {
                toast(errorText(e), 'err')
              }
            }}
          >
            Envoyer le lien
          </Btn>
        </Sheet>
      )}
      {dessin && <DrawSheet to={dessin.to} onClose={() => setDessin(null)} />}
      {dessins && (
        <DrawingsSheet
          start={dessins}
          onClose={() => setDessins(null)}
          onDraw={(to) => {
            setDessins(null)
            setDessin({ to })
          }}
        />
      )}
      {petit && <PetitSheet depart={petit} onClose={() => setPetit(null)} />}
      {humeurDe && <MoodSheet member={humeurDe} onClose={() => setHumeurDe(null)} />}
    </>
  )
}

function InfosMembre({ membre, fiche = false }: { membre: Member; fiche?: boolean }) {
  const humeur = isToday(membre.mood_at) ? moodOf(membre.mood) : null
  if (!fiche && membre.user_id && membre.role !== 'responsable' && !humeur) return null
  return (
    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-note leading-snug text-brume">
      {!membre.user_id && <span className="rounded-full bg-peche-doux px-1.5 text-legende font-bold text-peche-fonce">{AGES[lookOf(membre.avatar, membre.id).a]} · sans téléphone</span>}
      {membre.role === 'responsable' && membre.user_id && <span className="inline-flex items-center gap-0.5 text-legende font-bold text-teinte-fonce"><ShieldCheck size={13} aria-hidden="true" /> Responsable</span>}
      {humeur ? (
        <span className="min-w-0 break-words">{humeur.label}{membre.mood_note ? ` · ${membre.mood_note}` : ''}</span>
      ) : fiche && <span className="min-w-0 break-words">Pas d’humeur partagée aujourd’hui</span>}
    </span>
  )
}

function InvitationFamille({ places, onClose, onContacter }: { places: number; onClose: () => void; onContacter: (id: string) => void }) {
  const { state, api, reload, run, toast } = useHome()
  const { family, me, members } = state
  const admin = voitLeCode(me)
  const responsables = members.filter((m) => m.id !== me.id && voitLeCode(m))
  const { copie: codeCopie, vague, copier } = useCopie()
  // le code renouvelé (Elisa, 2 déc.) : ses lettres font la vague, et la ligne dessous le dit quelques secondes
  const [renouvele, setRenouvele] = useState(0)
  useEffect(() => {
    if (!renouvele) return
    const t = window.setTimeout(() => setRenouvele(0), 3200)
    return () => window.clearTimeout(t)
  }, [renouvele])
  const [action, setAction] = useState<'lien' | 'code' | null>(null)
  const enCours = useRef(false)
  const expire = codeExpire(family)
  // « 9 déc. » : court, sur la même ligne que « Renouveler »
  const echeance = new Date(family.invite_expires_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })

  async function utiliserCode(mode: 'lien' | 'code') {
    if (!admin || !places || enCours.current) return
    enCours.current = true
    setAction(mode)
    try {
      const f = await codeValable(api, family, admin, true)
      if (!f) return toast('Le code n’a pas pu être chargé. Réessaie dans un instant.', 'err')
      if (f.invite_code !== family.invite_code || f.invite_expires_at !== family.invite_expires_at) void reload().catch(() => undefined)
      if (mode === 'lien' && (await shareInvite(family.name, f.invite_code)) === 'copie') toast('Invitation copiée')
    } finally {
      enCours.current = false
      setAction(null)
    }
  }

  // Renouveler (Elisa, 3 déc. : « éviter la superposition de deux fenêtres ») : la question se pose dans la carte du
  // code, pas dans une fenêtre de plus par-dessus la feuille. Rien ne se grise derrière (2 déc. : « les deux boutons
  // restent appuyés ») ; pendant le renouvellement, la flèche tourne.
  const [demande, setDemande] = useState(false)
  const question = useRef<HTMLParagraphElement>(null)
  const [renouvellement, setRenouvellement] = useState(false)
  const demander = () => {
    tap()
    setDemande(true)
    window.setTimeout(() => question.current?.focus({ preventScroll: true }), 60)
  }
  async function renouveler() {
    if (enCours.current) return
    enCours.current = true
    setDemande(false)
    setRenouvellement(true)
    try {
      if (await run((a) => a.renewInvite(family.id))) {
        success()
        setRenouvele((n) => n + 1)
        toast('Nouveau code généré')
      }
    } finally {
      enCours.current = false
      setRenouvellement(false)
    }
  }

  return (
    // (Elisa, 2 déc., d'après la maquette qu'elle a envoyée : la maison et ses places, « Partager l'invitation », « ou »,
    // le code dans sa carte — copier à côté de lui, l'échéance et « Renouveler » dessous —, puis une seule phrase)
    <Sheet title="Inviter un proche" onClose={onClose}>
      <div className="flex items-center gap-3 rounded-[20px] bg-teinte-doux p-3.5">
        <Art name={`maison-${family.house_type}`} size={48} />
        <div className="min-w-0">
          <h3 className="break-words font-rond text-titre3">{familyLabel(family.name)}</h3>
          <p className="mt-0.5 text-sous font-semibold text-teinte-fonce">
            {places ? `${places} place${places > 1 ? 's' : ''} disponible${places > 1 ? 's' : ''}` : 'Plus de place disponible'}
          </p>
        </div>
      </div>
      {!places ? (
        <p className="mt-3 rounded-[16px] bg-peche-doux px-3.5 py-3 text-sous text-peche-fonce">Une place doit se libérer avant de pouvoir accueillir un nouveau proche.</p>
      ) : admin ? (
        <>
          <Btn className="mt-4" disabled={action === 'lien'} onClick={() => void utiliserCode('lien')}>
            <Share size={18} aria-hidden="true" /> {action === 'lien' ? 'Préparation du lien…' : 'Partager l’invitation'}
          </Btn>
          <div className="my-3 flex items-center gap-3 px-1" aria-hidden="true">
            <span className="h-px flex-1 bg-trait" />
            <span className="text-note text-brume">ou</span>
            <span className="h-px flex-1 bg-trait" />
          </div>
          <section className="groupe carte-evt px-4 pb-2 pt-3.5" aria-labelledby="code-famille">
            <h3 id="code-famille" className="text-note text-brume">Code d’invitation</h3>
            <div className="mt-1 flex items-center gap-3">
              <span className="min-w-0 flex-1">
                <LettresCode
                  code={family.invite_code}
                  vague={vague || (renouvele ? 1000 + renouvele : 0)}
                  className={`block break-all font-rond text-[30px] font-extrabold leading-[38px] tracking-[0.22em] ${expire ? 'text-pale line-through decoration-2' : ''}`}
                />
                <span className="sr-only">{expire ? `${family.invite_code}, expiré` : family.invite_code}</span>
              </span>
              {!expire && (
                <span className="relative shrink-0">
                  <BulleCopie vague={vague} />
                  <button
                    type="button"
                    onClick={(e) => {
                      const bouton = e.currentTarget
                      void copier(family.invite_code, bouton).then((ok) => { if (!ok) toast('Impossible de copier le code.', 'err') })
                    }}
                    aria-label={codeCopie ? 'Code copié' : 'Copier le code'}
                    className="presse grid h-12 w-12 place-items-center rounded-[16px] bg-teinte-doux text-teinte-fonce"
                  >
                    {codeCopie ? <Check key="ok" size={21} strokeWidth={2.8} className="anim-pop" aria-hidden="true" /> : <Copy size={20} strokeWidth={2.3} aria-hidden="true" />}
                  </button>
                </span>
              )}
            </div>
            <div aria-live="polite" className="sr-only">{codeCopie ? 'Code d’invitation copié' : ''}</div>
            {/* l'échéance, et « Renouveler » (le code renouvelé : ses lettres font la vague, « Nouveau code généré »
                s'affiche un instant, et la date change) */}
            <div className="mt-1 flex min-h-11 items-center gap-2">
              <p className={`min-w-0 flex-1 text-note ${expire ? 'font-semibold text-peche-fonce' : 'text-brume'}`}>
                {expire ? 'Ce code a expiré' : <>Expire le {echeance}</>}
              </p>
              {expire ? (
                <button type="button" className="presse -mr-1.5 flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-1.5 text-sous font-bold text-teinte-fonce" disabled={action === 'code'} onClick={() => void utiliserCode('code')}>
                  <RefreshCw size={16} aria-hidden="true" className={action === 'code' ? 'animate-spin' : ''} /> {action === 'code' ? 'Un instant…' : 'Nouveau code'}
                </button>
              ) : (
                <button
                  type="button"
                  className={`presse -mr-1.5 flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-1.5 text-sous font-bold text-teinte-fonce transition-opacity duration-200 ${demande ? 'pointer-events-none opacity-0' : ''}`}
                  onClick={demander}
                  aria-expanded={demande}
                  aria-label={renouvellement ? 'Renouvellement du code' : 'Renouveler le code'}
                >
                  <RefreshCw size={16} aria-hidden="true" className={renouvellement ? 'animate-spin' : ''} /> Renouveler
                </button>
              )}
            </div>
            {/* la question, dans la carte (une seule fenêtre à l'écran) */}
            <Volet ouvert={demande && !expire}>
              <div className="mb-2.5 rounded-[18px] bg-[#F4F2F9] px-3.5 pb-3 pt-2.5">
                <p ref={question} tabIndex={-1} className="text-sous font-bold outline-none">Renouveler le code ?</p>
                <p className="mt-0.5 text-note text-brume">Le code actuel ne sera plus valide. Le nouveau expirera dans 7 jours.</p>
                <div className="mt-2.5 flex gap-2">
                  <button type="button" onClick={() => (tap(), setDemande(false))} className="presse min-h-11 flex-1 rounded-full bg-carte text-sous font-semibold text-brume">
                    Annuler
                  </button>
                  <button type="button" onClick={() => void renouveler()} style={{ boxShadow: 'none' }} className="presse ios-primary min-h-11 flex-1 rounded-full text-sous font-bold text-white">
                    Renouveler
                  </button>
                </div>
              </div>
            </Volet>
          </section>
          {/* (l'icône dans la phrase : sur deux lignes, elle reste devant le premier mot) */}
          <p className="mt-3 px-2 text-center text-note text-brume">
            <ShieldCheck size={16} strokeWidth={2.3} className="mr-1.5 inline-block -translate-y-px align-middle" aria-hidden="true" />
            Un responsable doit approuver chaque demande.
          </p>
        </>
      ) : (
        <>
          <p className="mt-3 px-1 text-sous text-brume">Un responsable peut envoyer le lien ou le code et valider la demande.</p>
          {responsables.length > 0 && (
            <div className="groupe mt-3">
              {responsables.map((m, i) => (
                <Row key={m.id} label={`Contacter ${m.display_name}`} last={i === responsables.length - 1} onClick={() => onContacter(m.id)} />
              ))}
            </div>
          )}
        </>
      )}
    </Sheet>
  )
}

/** Le confort de lecture (réunion UX du 29 novembre) : tout en plus gros, ou le mode simple des grands-parents. */
function GroupeReglages({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="mt-4">
      <h2 className="mx-5 mb-2 font-rond text-titre3">{titre}</h2>
      <div className="groupe mx-4 shadow-carte">{children}</div>
    </section>
  )
}

function ConfortRows() {
  const { grand, simple } = useConfort()
  return (
    <>
      <Row
        icon={<ALargeSmall size={18} strokeWidth={2.4} />}
        tint="#5AA3E0"
        label="Texte agrandi"
        hint={simple ? 'Déjà compris dans le mode simplifié' : 'Agrandir les textes'}
        value={<Switch on={grand || simple} disabled={simple} label="Texte agrandi" onChange={(v) => (select(), reglerGrandTexte(v))} />}
      />
      <Row
        icon={<Glasses size={18} strokeWidth={2.4} />}
        tint="#34A37A"
        label="Mode simplifié"
        hint="Une interface plus accessible"
        value={<Switch on={simple} label="Mode simplifié" onChange={(v) => (select(), reglerModeSimple(v))} />}
      />
    </>
  )
}

/** Le rappel du soir pour la question du jour (appli iPhone, notifications autorisées). */
/** Mon anniversaire : le jour, et s'il est dans l'agenda de la famille (mon accord). */
function MonAnniversaireRow({ onClick, last }: { onClick: () => void; last?: boolean }) {
  const { state } = useHome()
  const a = monAnniversaire(state.me, state.events)
  return (
    <Row
      icon={<Cake size={17} strokeWidth={2.4} />}
      tint="#F58B5C"
      label="Mon anniversaire"
      hint={a ? (a.e ? 'Dans l’agenda de la famille' : 'Rien que pour toi') : undefined}
      value={a ? jourMois(a.mmjj) : 'Ajouter'}
      onClick={onClick}
      last={last}
    />
  )
}

function RappelRow() {
  const { state } = useHome()
  const [on, setOn] = useState(rituelActif)
  if (!Capacitor.isNativePlatform() || reponseNotifications() !== 'oui') return null
  return (
    <Row
      icon={<MessageCircle size={17} strokeWidth={2.4} />}
      tint="#7A5AE0"
      label="Question du jour"
      hint={`Tous les jours à ${HEURE_QUESTION} h`}
      value={
        <Switch
          on={on}
          label="Rappel de la question du jour"
          onChange={(v) => {
            select()
            setOn(v)
            reglerRituel(v, state.answers.some((a) => a.member_id === state.me.id))
          }}
        />
      }
    />
  )
}

/** Les sons de la maison (gestes, compagnon, jardin) : on peut les couper. */
function SonsRow() {
  const [on, setOn] = useState(sonsActives)
  return (
    <Row
      icon={<Volume2 size={17} strokeWidth={2.4} />}
      tint="#E77BA0"
      label="Sons"
      hint="Câlins, compagnon, jardin"
      value={
        <Switch
          on={on}
          label="Sons de la maison"
          onChange={(v) => {
            activerSons(v)
            setOn(v)
            if (v) jouer('geste-coeur')
          }}
        />
      }
    />
  )
}

/** L'activité en direct (appli iPhone, si iOS le permet) : le prochain rendez-vous s'affiche tout seul sur l'écran
 *  verrouillé et dans l'île dynamique, deux heures avant. On peut le couper ; depuis la fiche d'un événement,
 *  on peut toujours l'afficher à la main. */
function DirectRow() {
  const [possible, setPossible] = useState(false)
  const [on, setOn] = useState(autoActif)
  useEffect(() => {
    let fini = false
    void etatDirect().then((d) => !fini && setPossible(d.possible))
    return () => {
      fini = true
    }
  }, [])
  if (!possible) return null
  return (
    <Row
      icon={<Smartphone size={17} strokeWidth={2.4} />}
      tint="#5AA3E0"
      label="Écran verrouillé"
      hint="Le prochain événement, 2 h avant"
      value={
        <Switch
          on={on}
          label="Afficher le prochain rendez-vous sur l’écran verrouillé"
          onChange={(v) => {
            reglerAuto(v)
            setOn(v)
            if (!v) void retirerRendezVous()
          }}
        />
      }
    />
  )
}

/** Les notifications : autorisées ou non, et ce que NIDOO envoie (tout part de ce téléphone). */
function etatNotifications(): 'oui' | 'non' | 'a-demander' | 'web' {
  if (!Capacitor.isNativePlatform()) return 'web'
  const r = reponseNotifications()
  return r === 'oui' ? 'oui' : r === 'non' ? 'non' : 'a-demander'
}

function NotificationsRow({ onClick }: { onClick: () => void }) {
  const e = etatNotifications()
  return (
    <Row
      icon={<Bell size={17} strokeWidth={2.4} />}
      tint="#F5A623"
      label="Notifications"
      value={e === 'oui' ? 'Activées' : e === 'non' ? 'Coupées' : e === 'a-demander' ? 'À activer' : undefined}
      onClick={onClick}
    />
  )
}

function NotificationsSheet({ onClose }: { onClose: () => void }) {
  const { state } = useHome()
  const [e, setE] = useState(etatNotifications)
  const prenom = state.me.display_name
  const ce: { titre: string; detail: string }[] = [
    { titre: 'Question du jour', detail: `Tous les jours à ${HEURE_QUESTION} h, si tu l’as gardée` },
    { titre: 'Rappels d’événements', detail: 'Ceux que tu choisis dans la fiche d’un événement' },
    { titre: 'Minuteurs de recette', detail: 'Quand c’est l’heure de sortir le plat' },
  ]
  return (
    <Sheet title="Notifications" onClose={onClose}>
      <div className="groupe flex items-start gap-3 p-4 shadow-carte">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${e === 'oui' ? 'bg-vert-doux text-vert-fonce' : 'bg-[#FFF1DA] text-[#A86B08]'}`} aria-hidden="true">
          {e === 'oui' ? <Check size={20} strokeWidth={3} /> : <Bell size={19} strokeWidth={2.4} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-corps font-bold">
            {e === 'oui' ? 'Les notifications sont activées' : e === 'non' ? 'Les notifications sont coupées' : e === 'a-demander' ? 'Les notifications ne sont pas encore activées' : 'Dans l’appli iPhone'}
          </p>
          <p className="mt-0.5 text-note text-brume">
            {e === 'non' ? 'Elles se rallument dans les Réglages de l’iPhone, à NIDOO.' : e === 'web' ? 'Les notifications arrivent dans l’appli NIDOO de l’iPhone.' : 'Tu peux les couper à tout moment dans les Réglages de l’iPhone.'}
          </p>
          {e === 'non' && (
            <a href="app-settings:" onClick={() => tap()} className="presse mt-2.5 inline-flex min-h-11 items-center rounded-full bg-teinte-doux px-4 text-sous font-bold text-teinte-fonce">Ouvrir les Réglages</a>
          )}
          {e === 'a-demander' && (
            <button
              type="button"
              onClick={async () => {
                tap()
                const r = await demanderNotifications()
                if (r === 'oui') (success(), void premiereNotification(prenom))
                setE(etatNotifications())
              }}
              className="presse mt-2.5 inline-flex min-h-11 items-center rounded-full bg-teinte px-4 text-sous font-bold text-white"
            >
              Activer les notifications
            </button>
          )}
        </div>
      </div>
      <h3 className="mb-2 mt-5 px-1 font-rond text-titre3">Ce que NIDOO t’envoie</h3>
      <div className="groupe shadow-carte">
        {ce.map((c, i) => (
          <div key={c.titre} className={`px-4 py-3 ${i < ce.length - 1 ? 'border-b border-trait' : ''}`}>
            <p className="text-corps font-semibold">{c.titre}</p>
            <p className="text-note text-brume">{c.detail}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 px-1 text-note text-brume">Les nouvelles de la famille (messages, câlins, tâches) se découvrent en ouvrant l’appli.</p>
    </Sheet>
  )
}

/** Rappels d'événements : le rappel proposé quand on crée un événement (on le change toujours dans sa fiche). */
const NOM_RAPPEL = (r: RappelEvt | null) => (r === 'avant' ? 'Avant' : r === 'veille' ? 'La veille' : 'Aucun')

function RappelsEvenementsRow({ onClick }: { onClick: () => void }) {
  const [r, setR] = useState(rappelParDefaut)
  // (de retour de la feuille, la valeur se relit)
  useEffect(() => {
    const relire = () => setR(rappelParDefaut())
    window.addEventListener('nidoo-rappel-defaut', relire)
    return () => window.removeEventListener('nidoo-rappel-defaut', relire)
  }, [])
  return <Row icon={<Timer size={17} strokeWidth={2.4} />} tint="#5B4FA8" label="Rappels d’événements" value={NOM_RAPPEL(r)} onClick={onClick} />
}

function RappelsEvenementsSheet({ onClose }: { onClose: () => void }) {
  const [r, setR] = useState(rappelParDefaut)
  const choix: { v: RappelEvt | null; titre: string; detail: string }[] = [
    { v: null, titre: 'Aucun', detail: 'Pas de rappel, sauf si tu en choisis un' },
    { v: 'avant', titre: 'Avant l’événement', detail: '1 h avant ; le matin à 9 h s’il dure toute la journée' },
    { v: 'veille', titre: 'La veille', detail: 'À 19 h, la veille de l’événement' },
  ]
  return (
    <Sheet title="Rappels d’événements" onClose={onClose}>
      <p className="mb-3 px-1 text-sous text-brume">Le rappel proposé quand tu crées un événement. Tu le changes toujours dans sa fiche. Il sonne sur ce téléphone, rien que pour toi.</p>
      <div className="groupe shadow-carte" role="radiogroup" aria-label="Rappel proposé">
        {choix.map((c, i) => (
          <button
            key={c.titre}
            type="button"
            role="radio"
            aria-checked={r === c.v}
            onClick={() => {
              select()
              setR(c.v)
              reglerRappelParDefaut(c.v)
              window.dispatchEvent(new Event('nidoo-rappel-defaut'))
            }}
            className={`presse-ligne flex min-h-[60px] w-full items-center gap-3 px-4 py-2.5 text-left ${i < choix.length - 1 ? 'border-b border-trait' : ''}`}
          >
            <span className="min-w-0 flex-1">
              <span className="block text-corps font-semibold">{c.titre}</span>
              <span className="block text-note text-brume">{c.detail}</span>
            </span>
            {r === c.v && <Check key="ok" size={20} strokeWidth={3} className="anim-pop shrink-0 text-teinte" aria-hidden="true" />}
          </button>
        ))}
      </div>
    </Sheet>
  )
}

/** Le mode développeur : la version technique (date, commit), seulement pour qui la cherche. */
const CLE_DEV = 'nidoo.dev'
const modeDev = () => {
  try {
    return localStorage.getItem(CLE_DEV) === '1'
  } catch {
    return false
  }
}

/** À propos de NIDOO : la version ; « Chercher une mise à jour » (appli iPhone) ; cinq touchers sur la version
 *  montrent le détail technique (le mode développeur). */
function AProposSheet({ onClose }: { onClose: () => void }) {
  const [e, setE] = useState(etatMaj)
  const [cherche, setCherche] = useState(false)
  const [dit, setDit] = useState('')
  const [dev, setDev] = useState(modeDev)
  const touchers = useRef(0)
  const DIRE: Record<string, string> = {
    'à jour': 'C’est la dernière version.',
    prête: 'Nouvelle version téléchargée : ferme l’appli et rouvre-la.',
    'appli à mettre à jour': 'La nouvelle version demande une appli plus récente (TestFlight).',
    'vérification ratée': 'Impossible de joindre le site pour l’instant.',
    'hors ligne': 'Pas de réseau pour l’instant.',
  }
  const basculerDev = () => {
    touchers.current += 1
    if (touchers.current < 5) return
    touchers.current = 0
    const oui = !dev
    try {
      if (oui) localStorage.setItem(CLE_DEV, '1')
      else localStorage.removeItem(CLE_DEV)
    } catch {
      /* pour cette fois */
    }
    success()
    setDev(oui)
  }
  return (
    <Sheet title="À propos de NIDOO" onClose={onClose}>
      <div className="flex flex-col items-center pb-2 pt-1 text-center">
        <img src="./icon-512.png" alt="" width={72} height={72} className="h-[72px] w-[72px] rounded-[18px] shadow-carte" draggable={false} />
        <p className="mt-3 font-rond text-titre2">NIDOO</p>
        <button type="button" onClick={basculerDev} className="mt-0.5 min-h-8 px-3 text-sous text-brume">Version {VERSION_APPLI}</button>
        <p className="mt-1 text-note text-brume">Sans publicité, sans revente de données</p>
      </div>
      {e.branchee && (
        <div className="groupe mt-3 shadow-carte">
          <button
            type="button"
            disabled={cherche}
            onClick={async () => {
              tap()
              setCherche(true)
              const r = await verifier(true)
              setE(etatMaj())
              setDit(DIRE[r] ?? '')
              setCherche(false)
            }}
            className="presse-ligne flex min-h-[52px] w-full items-center gap-3 px-4 text-left"
          >
            <RefreshCw size={18} strokeWidth={2.4} className={`shrink-0 text-teinte ${cherche ? 'animate-spin motion-reduce:animate-none' : ''}`} aria-hidden="true" />
            <span className="min-w-0 flex-1 text-corps">{cherche ? 'Recherche…' : 'Chercher une mise à jour'}</span>
          </button>
        </div>
      )}
      {dit && <p role="status" className="mt-2 px-1 text-center text-note text-brume">{dit}</p>}
      {dev && (
        <p className="anim-entre mt-4 px-1 text-center text-legende text-brume">
          Mode développeur · version du {dateVersion(e.version)} · {e.commit}
          {e.prete ? ` · celle du ${dateVersion(e.prete)} s’installera au prochain lancement` : ''}
        </p>
      )}
    </Sheet>
  )
}

/** En bas des réglages : simple ; le détail technique est dans « À propos de NIDOO ». */
function VersionNidoo() {
  return (
    <div className="mt-6 pb-2 text-center text-legende text-brume">
      <p>NIDOO · Sans publicité, sans revente de données</p>
      <p className="mt-1">Version {VERSION_APPLI}</p>
    </div>
  )
}
