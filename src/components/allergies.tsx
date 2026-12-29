// « En cas d'urgence » (Elisa, 25 déc. : « une présentation plus rassurante et plus lisible pour les informations de santé ») :
// ses allergies, ce qu'il faut savoir, qui prévenir.
// Une carte à part sur la fiche d'une personne, une feuille pour la remplir, et la même chose dans les préférences de la
// maison : on y voit qui a quoi, et on y change ses allergies. Rien n'est coché d'avance, ni la gravité, ni l'accord.
import { Check, ChevronDown, ChevronRight, EyeOff, Heart, LifeBuoy, NotebookPen, Pencil, Phone, Plus, ShieldAlert, ShieldCheck, Star, Trash2 } from 'lucide-react'
import { useId, useRef, useState, type ReactNode } from 'react'
import type { Acces, AccesTache } from '../lib/accesTaches'
import { cleContact, estSevere, GRAVITES, MAX_CONSIGNE, MAX_CONTACTS_FICHE, parGravite, peutGererAllergies, peutReglerAllergies, SAISIE_VIDE, type AllergieNotee, type CleAllergie, type Contact, type FicheAllergies, type Gravite, type StatutAllergies } from '../lib/allergies'
import { initiale } from '../lib/contactsUrgence'
import { listeDeNoms } from '../lib/cours'
import { cle } from '../lib/courses'
import { ALLERGENES, estLibre, nomAllergie, useCuisine } from '../lib/cuisine'
import { elideDe } from '../lib/elision'
import { animationsCalmes } from '../lib/fete'
import { select, success, tap, warn } from '../lib/haptic'
import { PUCE_CHOISIE } from '../lib/puces'
import { useHome } from '../lib/store'
import { lienAppel, numeroCanonique, numeroValable } from '../lib/telephone'
import type { Member } from '../lib/types'
import { jourDit } from '../lib/partages'
import { errorText } from '../lib/util'
import { ActionModifier } from './ActionModifier'
import { ChampNumero } from './appeler'
import { BoutonContacts, CHAMP, ETIQUETTE, repertoire } from './choisirContact'
import { ChoixAcces } from './choixAcces'
import { Repli } from './gestes'
import { Avatar, Btn, confirmer, Etage, Sheet } from './ui'
import { Ronds } from './ronds'
import { UneLigne } from './uneLigne'

const TON: Record<Gravite | 'non', { point: string; texte: string }> = {
  severe: { point: 'bg-[#D6493C]', texte: 'text-[#B03A2E]' }, legere: { point: 'bg-[#E79A3C]', texte: 'text-[#8A5A08]' }, non: { point: 'bg-[#B9B3C6]', texte: 'text-brume' },
}
/** Sur une ligne, les plus graves d'abord ; seule une allergie sévère porte son étiquette (Elisa, 25 déc.) : un point de
 *  couleur, et toujours le mot (la couleur seule ne dit rien à tout le monde). */
function LigneAllergies({ f, compact = false }: { f: FicheAllergies; compact?: boolean }) {
  return (
    <span className={`block font-semibold ${compact ? 'text-sous leading-snug' : 'text-corps leading-relaxed'}`}>
      <span className="font-bold">Allergies</span>{' : '}
      {parGravite(f.liste).map((x, i) => (
        <span key={x.k}>{i > 0 && <span className="font-normal text-brume"> · </span>}<span className="wrap-anywhere">{nomAllergie(x.k)}</span>
          {x.gravite === 'severe' && <span className="ml-1.5 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#FBE0DD] px-2 py-0.5 align-[1px] text-legende font-bold text-[#B03A2E]"><i className={`h-1.5 w-1.5 rounded-full ${TON.severe.point}`} aria-hidden="true" />Sévère</span>}
        </span>
      ))}
    </span>
  )
}
/** Le visage d'un proche de la maison, ou l'initiale de quelqu'un qui n'est pas sur Nidoo. */
export const Tete = ({ m, nom, taille }: { m?: Member; nom: string; taille: number }) => (m
  ? <Avatar m={m} size={taille} />
  : <span className="grid shrink-0 place-items-center rounded-full bg-white font-rond text-sous font-extrabold text-teinte-fonce shadow-[inset_0_0_0_1.5px_rgba(150,122,235,0.35)]" style={{ width: taille, height: taille }} aria-hidden="true">{initiale(nom)}</span>)
/** Quelqu'un à prévenir : son visage, son prénom, et l'appel d'un toucher (l'iPhone demande de confirmer). Le numéro d'un
 *  proche de la maison est celui qu'il a donné lui-même, pour les urgences. */
function APrevenir({ m, nom, numero, moi, priorite, compact = false }: { m?: Member; nom: string; numero: string | null | undefined; moi: boolean; priorite: boolean; compact?: boolean }) {
  const joignable = !moi && numeroValable(numero)
  const sous = [priorite ? 'En priorité' : '', !moi && !joignable ? 'N’a pas encore donné son numéro' : ''].filter(Boolean).join(' · ')
  const dedans = (
    <>
      <Tete m={m} nom={nom} taille={compact ? 30 : 34} />
      <span className="min-w-0 flex-1">
        <span className="block text-corps font-semibold leading-snug wrap-anywhere">{nom}{moi && <span className="font-normal text-brume"> (toi)</span>}</span>
        {sous && <span className="block text-note leading-snug text-brume">{sous}</span>}
      </span>
      {joignable && <span className="appel-icone grid h-9 w-9 shrink-0 place-items-center rounded-full bg-vert-doux text-vert-fonce" aria-hidden="true"><Phone size={16} strokeWidth={2.5} /></span>}
    </>
  )
  const cadre = `flex ${compact ? (joignable ? 'min-h-11' : 'min-h-8') : 'min-h-[50px]'} w-full items-center gap-3 text-left`
  return <li>{joignable ? <a href={lienAppel(numero!)} onClick={() => tap()} aria-label={`Appeler ${nom}`} className={`presse ligne-glisse ${cadre}`}>{dedans}</a> : <div className={cadre}>{dedans}</div>}</li>
}
const Rubrique = ({ titre, children, compact = false }: { titre: string; children: ReactNode; compact?: boolean }) => (
  <div className={compact ? 'mt-1.5 first:mt-0' : 'mt-3.5 first:mt-1'}><h4 className={`${compact ? 'mb-0' : 'mb-0.5'} text-note font-semibold text-brume`}>{titre}</h4>{children}</div>
)
const DIT: Record<'aucune' | 'inconnu', string> = { aucune: 'Aucune allergie connue', inconnu: 'Pas encore renseignées' }

/** Sur la fiche d'une personne : une carte repliée (Elisa, 25 déc. : « trop de place sur le profil de Noé »). Les allergies,
 *  sévères d'abord, restent visibles ; le reste se déplie. À peine rosée quand une allergie est sévère. */
export function CarteAllergies({ membre, onModifier, compact = false }: { membre: Member; onModifier: () => void; compact?: boolean }) {
  const { state, api } = useHome()
  const { fiches, connue } = useCuisine(api, state.family.id)
  const [ouvert, setOuvert] = useState(false)
  const carte = useRef<HTMLElement>(null)
  const f = fiches.find((x) => x.membre === membre.id)
  const gere = peutGererAllergies(membre, state.me)
  // quelqu'un qui a son téléphone remplit la sienne : on ne montre que ce qu'il partage
  if (!connue || (!f && !gere)) return null
  const severe = estSevere(f)
  const auteur = f && state.members.find((m) => m.id === f.par)
  const proches = (f?.prevenir ?? []).flatMap((c): { k: string; m?: Member; nom: string; numero?: string | null }[] => {
    if (!('m' in c)) return [{ k: c.numero, nom: c.nom, numero: c.numero }]
    const m = state.members.find((x) => x.id === c.m)
    return m ? [{ k: m.id, m, nom: m.display_name, numero: m.telephone }] : []
  })
  const icone = <span className={`vignette grid h-8 w-8 shrink-0 place-items-center rounded-[10px] ${severe ? 'bg-[#FBE0DD] text-[#B03A2E]' : 'bg-teinte-doux text-teinte-fonce'}`} aria-hidden="true"><ShieldAlert size={18} strokeWidth={2.3} /></span>
  const cadre = `groupe ${compact ? 'mt-2' : 'mt-3'} ${severe ? 'bg-[#FFF7F6]! shadow-[0_0_0_1px_rgba(214,73,60,0.14),0_3px_10px_-8px_rgba(150,50,40,0.22)]' : 'shadow-carte'}`
  if (!f || f.masquee) return (
    <section className={cadre}>
      <button type="button" disabled={!!f} onClick={() => (select(), onModifier())} className={`presse-ligne ligne-glisse flex ${compact ? 'min-h-[54px] py-2' : 'min-h-[62px] py-2.5'} w-full items-center gap-3 pl-4 pr-3.5 text-left`}>
        {icone}
        <span className="min-w-0 flex-1"><span className="block text-corps font-semibold">En cas d’urgence</span><span className="block text-note leading-snug text-brume">{!f ? 'Qui prévenir, ses allergies, bon à savoir' : auteur ? `${auteur.display_name} l’a remplie, sans la partager avec toi` : 'Remplie, mais pas partagée avec toi'}</span></span>
        {f ? <EyeOff size={17} strokeWidth={2.3} className="shrink-0 text-brume" aria-hidden="true" /> : <span className="flex shrink-0 items-center gap-1 text-note font-semibold text-teinte-fonce" aria-hidden="true"><Plus size={15} strokeWidth={2.8} />Ajouter</span>}
      </button>
    </section>
  )
  return (
    <section ref={carte} className={`${cadre} scroll-mb-6`}>
      <button type="button" aria-expanded={ouvert} onClick={() => { select(); setOuvert((v) => !v); if (!ouvert) window.setTimeout(() => carte.current?.scrollIntoView({ behavior: animationsCalmes() ? 'auto' : 'smooth', block: 'nearest' }), 380) }}
        className={`presse-ligne flex w-full items-start gap-3 ${compact ? 'py-2' : 'py-3'} pl-4 pr-3.5 text-left`}>
        {icone}
        <span className="min-w-0 flex-1">
          <span className="flex min-h-8 items-center text-corps font-semibold">En cas d’urgence</span>
          <span className="block">{f.statut === 'liste' ? <LigneAllergies f={f} compact={compact} /> : <span className="block text-sous text-brume">{f.statut === 'aucune' ? DIT.aucune : 'Allergies pas encore renseignées'}</span>}</span>
          {!ouvert && proches.length > 0 && <span className="mt-0.5 block text-note text-brume">{proches.length} personne{proches.length > 1 ? 's' : ''} à prévenir</span>}
        </span>
        <ChevronRight size={18} strokeWidth={2.5} className={`mt-[7px] shrink-0 text-brume transition-transform duration-300 ${ouvert ? 'rotate-90' : ''}`} aria-hidden="true" />
      </button>
      <Repli ferme={!ouvert}>
        <div className={`${compact ? 'pb-1' : 'pb-3'} pl-[60px] pr-4`}>
          {f.consigne && (compact ? <p className="rounded-[12px] border border-dashed border-[#BDADE0] px-2.5 py-1.5 whitespace-pre-line text-sous leading-snug wrap-anywhere"><span className="font-semibold text-brume">Bon à savoir</span>{' : '}{f.consigne}</p> : <Rubrique titre="Bon à savoir"><p className="whitespace-pre-line text-corps leading-snug wrap-anywhere">{f.consigne}</p></Rubrique>)}
          {proches.length > 0 && <Rubrique titre="Personnes à prévenir" compact={compact}><ul>{proches.map((x, i) => <APrevenir key={x.k} m={x.m} nom={x.nom} numero={x.numero} moi={x.m?.id === state.me.id} priorite={i === 0 && proches.length > 1} compact={compact} />)}</ul></Rubrique>}
          <div className={`${compact ? 'mt-0' : 'mt-2'} flex min-h-11 items-center justify-between gap-2`}>
            <span className="text-legende text-brume">Modifié {jourDit(f.maj_le)}</span>
            {gere && <ActionModifier nom={`les informations d’urgence ${elideDe(membre.display_name)}`} onClick={onModifier} />}
          </div>
        </div>
      </Repli>
    </section>
  )
}

/** Une pastille : choisie, elle est lilas, et sa petite coche se pose au coin (rien ne se décale autour). */
export function Pastille({ on, onClick, children, role = 'checkbox', pointille, serre }: { /** une tête d'abord : moins d'air à gauche */ serre?: boolean; on: boolean; onClick: () => void; children: ReactNode; role?: 'checkbox' | 'radio' | /** elle ajoute, elle ne se coche pas */ 'bouton'; pointille?: boolean }) {
  return (
    <button type="button" {...(role === 'bouton' ? {} : { role, 'aria-checked': on })} onClick={() => (select(), onClick())}
      className={`presse relative flex min-h-11 max-w-full items-center gap-1.5 rounded-full ${serre ? 'pl-1.5 pr-4' : 'px-4'} text-sous font-semibold transition-[background-color,box-shadow] duration-200 ${on ? PUCE_CHOISIE : pointille ? 'border border-dashed border-[rgba(104,64,204,0.45)] text-teinte-fonce' : 'bg-carte text-encre shadow-[inset_0_0_0_1px_var(--color-trait)]'}`}>
      {children}
      {on && <span className="anim-pop absolute -right-0.5 -top-1 grid h-[19px] w-[19px] place-items-center rounded-full bg-white text-teinte-fonce shadow-[0_0_0_1.5px_var(--color-teinte),0_2px_5px_-1px_rgba(70,48,150,0.35)]" aria-hidden="true"><Check size={11} strokeWidth={4} /></span>}
    </button>
  )
}
/** Une rubrique du formulaire : son icône, son nom, une phrase. */
export const Titre = ({ icone, id, aide, question, children }: { icone: ReactNode; /** une phrase entière : un peu plus petite, pour tenir sur une ligne */ question?: boolean; id?: string; aide?: ReactNode; children: ReactNode }) => (
  <div className="mb-2.5 px-1">
    <h3 id={id} className={`flex items-center gap-2 font-rond ${question ? 'text-[18px] font-extrabold leading-snug tracking-[-0.01em]' : 'text-titre3'}`}><span className="text-teinte-fonce [&>svg]:h-[19px] [&>svg]:w-[19px]" aria-hidden="true">{icone}</span>{children}</h3>
    {aide && <UneLigne className="mt-0.5 text-sous leading-snug text-brume">{aide}</UneLigne>}
  </div>
)

/** Choisir les allergies et leur gravité : toute la liste, seulement quand on en ajoute ou qu'on en modifie une. */
type Saisie = { statut: StatutAllergies; liste: AllergieNotee[] }
function ListeAChoisir({ saisie, onChange }: { saisie: Saisie; onChange: (s: Saisie) => void }) {
  const { liste } = saisie
  const aucune = saisie.statut === 'aucune'
  const setListe = (l: AllergieNotee[]) => onChange({ statut: l.length ? 'liste' : 'inconnu', liste: l })
  const [autre, setAutre] = useState<string | null>(null)
  const champ = useRef<HTMLInputElement>(null)
  const a = (k: CleAllergie) => liste.some((x) => x.k === k)
  const basculer = (k: CleAllergie) => setListe(a(k) ? liste.filter((y) => y.k !== k) : [...liste, { k, gravite: null }])
  const ajouterAutre = () => {
    const mot = (autre ?? '').trim().slice(0, 30)
    setAutre(null)
    if (!mot || liste.some((x) => cle(nomAllergie(x.k)) === cle(mot))) return
    // « arachides » écrit à la main : c'est la pastille de la liste
    const k: CleAllergie = ALLERGENES.find((x) => cle(x.label) === cle(mot))?.key ?? `libre:${mot}`
    setListe([...liste, { k, gravite: null }])
  }
  return (
    <>
      <div className="flex flex-wrap gap-2 pt-1" role="group" aria-label="Allergies">
        {ALLERGENES.map((x) => <Pastille key={x.key} on={a(x.key)} onClick={() => basculer(x.key)}>{x.label}</Pastille>)}
        {liste.filter((x) => estLibre(x.k)).map((x) => <Pastille key={x.k} on onClick={() => basculer(x.k)}><span className="truncate">{nomAllergie(x.k)}</span></Pastille>)}
        {autre === null ? (
          <Pastille on={false} pointille onClick={() => { setAutre(''); window.setTimeout(() => champ.current?.focus(), 30) }}><Plus size={15} strokeWidth={2.8} className="-ml-1" aria-hidden="true" />Autre allergie</Pastille>
        ) : (
          <input ref={champ} value={autre} onChange={(e) => setAutre(e.target.value)} onBlur={ajouterAutre} onKeyDown={(e) => { if (e.key === 'Enter') (e.preventDefault(), e.currentTarget.blur()) }}
            maxLength={30} enterKeyHint="done" autoComplete="off" placeholder="Kiwi, latex…" aria-label="Une autre allergie" className="h-11 w-40 rounded-full bg-carte px-4 text-[16px] font-semibold shadow-[inset_0_0_0_1.5px_var(--color-teinte)] outline-hidden placeholder:font-medium placeholder:text-pale" />
        )}
      </div>
      <Etage ouvert={!liste.length}>
        <div className="mt-3 border-t border-trait pb-1 pt-3"><Pastille on={aucune} onClick={() => onChange({ statut: aucune ? 'inconnu' : 'aucune', liste: [] })}>Aucune allergie connue</Pastille></div>
      </Etage>
      <Etage ouvert={liste.length > 0}>
        <h3 className="mb-2 mt-6 px-1 font-rond text-titre3">Légère ou sévère ?</h3>
        <div className="groupe shadow-carte">
          {liste.map((x, i) => (
            <div key={x.k} className="pl-4">
              <div className={`flex min-h-[60px] flex-wrap items-center justify-between gap-x-2 gap-y-1 py-2 pr-2.5 ${i < liste.length - 1 ? 'border-b border-trait' : ''}`}>
                <span className="min-w-0 flex-1 basis-[84px] text-sous font-bold leading-snug wrap-anywhere">{nomAllergie(x.k)}</span>
                <span className="flex shrink-0 rounded-full bg-neutre p-[3px]" role="radiogroup" aria-label={`Gravité, ${nomAllergie(x.k)}`}>
                  {([null, 'legere', 'severe'] as const).map((g) => (
                    <button key={g ?? 'non'} type="button" role="radio" aria-checked={x.gravite === g} onClick={() => (select(), setListe(liste.map((z) => (z.k === x.k ? { ...z, gravite: g } : z))))}
                      className={`cible min-h-[38px] whitespace-nowrap rounded-full px-2 text-[13px] transition-colors duration-200 ${x.gravite === g ? `bg-white font-bold shadow-[0_2px_6px_rgba(29,26,43,0.1)] ${TON[g ?? 'non'].texte}` : 'font-medium text-encre/60'}`}>
                      {g ? GRAVITES[g] : 'Non précisée'}
                    </button>
                  ))}
                </span>
              </div>
            </div>
          ))}
        </div>
      </Etage>
    </>
  )
}
function ChoixAllergies({ nom, statut, liste, onFini, onClose }: Saisie & { nom: string; onFini: (statut: StatutAllergies, liste: AllergieNotee[]) => void; onClose: () => void }) {
  const [saisie, setSaisie] = useState<Saisie>({ statut, liste })
  return (
    <Sheet title={`Les allergies ${elideDe(nom)}`} onClose={onClose} tall footer={<Btn onClick={() => (tap(), onFini(saisie.statut, saisie.liste))}>Valider</Btn>}>
      <ListeAChoisir saisie={saisie} onChange={setSaisie} />
    </Sheet>
  )
}

/** Depuis les préférences des repas : on vient pour les allergies, on ne voit qu'elles, et on enregistre là (Elisa, 27 déc. :
 *  « En cas d'urgence » et « Les allergies de… » l'une dans l'autre, deux titres, deux croix, et rien à enregistrer). La
 *  première fois, on dit aussi qui peut les voir ; ensuite, le choix d'avant reste. Le reste de sa fiche n'est pas touché. */
function AllergiesDeSheet({ membre, onClose }: { membre: Member; onClose: () => void }) {
  const { state, api } = useHome()
  const { fiches, garderFiche } = useCuisine(api, state.family.id)
  const [avant] = useState(() => fiches.find((x) => x.membre === membre.id && !x.masquee) ?? null)
  const [saisie, setSaisie] = useState<Saisie>({ statut: avant?.statut ?? 'inconnu', liste: avant?.liste ?? [] })
  const [acces, setAcces] = useState<Acces | null>(avant?.acces ?? null)
  const [accord, setAccord] = useState(!!avant)
  const [etape, setEtape] = useState<'non' | 'envoi' | 'fait' | 'ferme'>('non')
  const [souci, setSouci] = useState<string | null>(null)
  const qui = useRef<HTMLElement>(null)
  const soi = membre.id === state.me.id
  const repondu = saisie.statut !== 'inconnu'
  const reste = { consigne: avant?.consigne ?? '', prevenir: avant?.prevenir ?? [] }
  // (toutes retirées d'une fiche qui dit autre chose : on peut le garder)
  const rempli = repondu || reste.prevenir.length > 0 || !!reste.consigne.trim()
  const enregistrer = async () => {
    if (etape !== 'non' || !acces) return
    setSouci(null)
    setEtape('envoi')
    try {
      await garderFiche(membre.id, { ...saisie, ...reste, acces })
      success()
      setEtape('fait')
      window.setTimeout(() => setEtape('ferme'), 800)
      window.setTimeout(onClose, 1150)
    } catch (e) {
      warn()
      setEtape('non')
      setSouci(errorText(e))
    }
  }
  return (
    <Sheet title={`Les allergies ${elideDe(membre.display_name)}`} onClose={onClose} ferme={etape === 'ferme'} tall footer={
      <>
        {souci && <p role="alert" className="mb-2 px-1 text-center text-note font-semibold text-peche-fonce">{souci}</p>}
        <Btn disabled={etape === 'envoi'} onManque={() => rempli && qui.current?.scrollIntoView({ behavior: animationsCalmes() ? 'auto' : 'smooth', block: 'center' })}
          manque={etape !== 'non' ? null : !rempli ? 'une information' : !acces ? 'le choix de qui peut les voir' : !accord ? 'ton accord' : null} onClick={() => void enregistrer()}>
          {etape === 'fait' || etape === 'ferme' ? <><Check size={20} strokeWidth={3} className="anim-pop" aria-hidden="true" /> Enregistré</> : 'Enregistrer'}
        </Btn>
      </>
    }>
      <ListeAChoisir saisie={saisie} onChange={setSaisie} />
      {!avant && (
        <Etage ouvert={repondu}>
          <section ref={qui} className="pb-1 pt-6">
            <Titre icone={<ShieldCheck strokeWidth={2.3} />} aide={soi ? 'Elles seront aussi sur ta fiche « En cas d’urgence ».' : 'Elles seront aussi sur sa fiche « En cas d’urgence ».'}>Qui peut les voir ?</Titre>
            <ChoixAcces allergies grand surFond acces={acces ?? { visibilite: '' as AccesTache, visible_par: [] }} onChange={(x) => (setAcces(x), setAccord(false))} members={state.members} moi={state.me.id} pour={null} />
            <Etage ouvert={!!acces && acces.visibilite !== 'famille' && saisie.liste.length > 0}>
              <p className="px-1 pt-2 text-note leading-snug text-[#8A5A08]">{soi ? 'Les autres ne seront pas prévenus de tes allergies dans les repas et les courses.' : 'Les autres ne seront pas prévenus de ses allergies dans les repas et les courses.'}</p>
            </Etage>
            <Accord on={accord} onClick={() => setAccord((v) => !v)} />
          </section>
        </Etage>
      )}
    </Sheet>
  )
}
/** L'accord pour des informations de santé : jamais coché d'avance. */
const Accord = ({ on, onClick }: { on: boolean; onClick: () => void }) => (
  <button type="button" role="checkbox" aria-checked={on} onClick={() => (select(), onClick())} className="presse mt-4 flex w-full items-start gap-3 px-1 py-1 text-left">
    <span className={`mt-px grid h-6 w-6 shrink-0 place-items-center rounded-[8px] ${on ? PUCE_CHOISIE : 'bg-carte shadow-[inset_0_0_0_1.5px_rgba(60,56,82,0.3)]'}`} aria-hidden="true">{on && <Check size={15} strokeWidth={3} className="anim-pop" />}</span>
    <span className="min-w-0 flex-1 text-note leading-snug text-encre">J’autorise Nidoo à enregistrer ces informations de santé et à les partager selon mes choix.</span>
  </button>
)

/** Quelqu'un qui n'est pas sur Nidoo (l'autre parent, une nounou, une voisine) : un prénom et un numéro. */
function AutreContact({ depart, onFini, onRetirer, onClose }: { depart: { nom: string; numero: string } | null; onFini: (c: { nom: string; numero: string }) => void; onRetirer: () => void; onClose: () => void }) {
  const [nom, setNom] = useState(depart?.nom ?? '')
  const [numero, setNumero] = useState(depart?.numero ?? '')
  const id = useId()
  const bon = numeroCanonique(numero)
  const champ = useRef<HTMLInputElement>(null)
  const annuaire = depart ? null : repertoire()
  return (
    <Sheet title={depart ? depart.nom : 'Un autre contact'} onClose={onClose} footer={
      <Btn manque={!nom.trim() ? 'son prénom' : !bon || !numeroValable(numero) ? 'son numéro' : null} onClick={() => (tap(), onFini({ nom: nom.trim().slice(0, 40), numero: bon! }))}>{depart ? 'Valider' : 'Ajouter'}</Btn>
    }>
      {annuaire && <BoutonContacts ouvrir={annuaire} className="mb-5 mt-1" onChoix={(n, tel) => { success(); if (n) setNom(n.slice(0, 40)); setNumero(numeroCanonique(tel) ?? ''); if (!tel) window.setTimeout(() => champ.current?.focus(), 60) }} />}
      <label htmlFor={id} className={ETIQUETTE}>Son prénom</label>
      <input id={id} value={nom} onChange={(e) => setNom(e.target.value)} maxLength={40} autoComplete="off" enterKeyHint="next" placeholder="Nounou, Papi Jean…" className={`mb-4 ${CHAMP}`} />
      <ChampNumero valeur={numero} onChange={setNumero} label="Son numéro" inputRef={champ} />
      <p className="mt-2.5 px-1 text-note leading-snug text-brume">Pas besoin d’avoir Nidoo. Son numéro se voit seulement sur cette fiche.</p>
      {depart && <Ronds className="mt-5" gestes={[{ icone: Trash2, mot: 'Retirer de la fiche', genre: 'retirer', onClick: onRetirer }]} />}
    </Sheet>
  )
}

/** « En cas d'urgence » (Elisa, 25 déc. : « trop long et encore un peu médical ») : trois rubriques courtes, les contacts en
 *  premier ; la liste des allergènes et la gravité n'apparaissent que dans leur propre feuille. À la création, rien n'est
 *  choisi d'avance : ni qui la voit, ni l'accord. */
/** « Papa propose » : ce qu'il a écrit, sous les yeux pendant qu'on vérifie la fiche. Rien ne s'ajoute tout seul. */
export function CarteSuggestion({ membre, s, onRien, onSouci }: { membre: string; s: Suggestion; onRien: () => void; onSouci: (t: string) => void }) {
  const { api } = useHome()
  return (
    <section className="mb-6 rounded-[22px] bg-[linear-gradient(180deg,#f8f5fe,#f1ebfd)] px-4 pb-1.5 pt-4 shadow-[inset_0_0_0_1px_rgba(150,122,235,0.2)]" aria-label={`Suggestion ${elideDe(s.de)}`}>
      <p className="flex items-center gap-2.5 text-sous font-bold">{s.tete}{s.de} propose</p>
      <p className="mt-2 whitespace-pre-line text-corps leading-snug wrap-anywhere">{s.texte}</p>
      <div className="mt-1 flex items-center justify-between gap-2">
        <span className="min-w-0 text-note leading-snug text-brume">À vérifier avant de l’ajouter</span>
        <button type="button" onClick={() => { tap(); void api.partagesVus(membre, s.id).then(onRien, (e: unknown) => (warn(), onSouci(errorText(e)))) }} className="presse -mr-1 flex min-h-11 shrink-0 items-center rounded-full px-2 text-note font-bold text-teinte-fonce">Ne rien changer</button>
      </div>
    </section>
  )
}
export type Suggestion = { id: string; de: string; texte: string; tete: ReactNode }
export function UrgenceSheet({ membre, suggestion, onClose }: { membre: Member; /** ce que propose quelqu'un à qui on l'a confiée : lu ici, à côté de la fiche, et jamais ajouté tout seul */ suggestion?: Suggestion; onClose: () => void }) {
  const { state, api } = useHome()
  const { fiches, garderFiche, effacerFiche } = useCuisine(api, state.family.id)
  const [avant] = useState(() => fiches.find((x) => x.membre === membre.id && !x.masquee) ?? null)
  const depart = avant ?? SAISIE_VIDE
  const [prevenir, setPrevenir] = useState<Contact[]>(depart.prevenir)
  const [allergies, setAllergies] = useState<{ statut: StatutAllergies; liste: AllergieNotee[] }>({ statut: depart.statut, liste: depart.liste })
  const [consigne, setConsigne] = useState(depart.consigne)
  const [acces, setAcces] = useState<Acces | null>(avant?.acces ?? null)
  // l'accord vaut pour ce partage-là : on le redemande quand on change qui voit la fiche
  const [accord, setAccord] = useState(!!avant)
  const [deplie, setDeplie] = useState(true)
  const [choix, setChoix] = useState(false)
  const [contact, setContact] = useState<{ c: { nom: string; numero: string } | null } | null>(null)
  const [etape, setEtape] = useState<'non' | 'envoi' | 'fait' | 'ferme'>('non')
  const [souci, setSouci] = useState<string | null>(null)
  const confidentialite = useRef<HTMLElement>(null)
  const ids = useId()
  const nom = membre.display_name
  const soi = membre.id === state.me.id
  const regle = peutReglerAllergies(avant, state.me.id)

  // moi en dernier : on pense d'abord aux autres
  const proches = state.members.filter((m) => m.user_id && m.id !== membre.id).sort((x, y) => Number(x.id === state.me.id) - Number(y.id === state.me.id))
  const plein = prevenir.length >= MAX_CONTACTS_FICHE
  const basculer = (m: Member) => setPrevenir((l) => (l.some((c) => 'm' in c && c.m === m.id) ? l.filter((c) => !('m' in c) || c.m !== m.id) : [...l, { m: m.id }].slice(0, MAX_CONTACTS_FICHE)))
  const quiEst = (c: Contact) => ('m' in c ? state.members.find((m) => m.id === c.m) : undefined)
  const nomDe = (c: Contact) => ('m' in c ? quiEst(c)?.display_name ?? '' : c.nom)
  const sansNumero = proches.filter((m) => prevenir.some((c) => 'm' in c && c.m === m.id) && !numeroValable(m.telephone))
  const externes = prevenir.filter((c): c is { nom: string; numero: string } => !('m' in c))

  const rempli = prevenir.length > 0 || allergies.statut !== 'inconnu' || !!consigne.trim()
  const enregistrer = async () => {
    if (etape !== 'non' || !acces) return
    setSouci(null)
    setEtape('envoi')
    try {
      await garderFiche(membre.id, { ...allergies, consigne, prevenir, acces })
      // vérifiée : la suggestion n'attend plus
      if (suggestion) await api.partagesVus(membre.id, suggestion.id).catch(() => undefined)
      success()
      // le bouton se coche, on le voit, puis la feuille redescend
      setEtape('fait')
      window.setTimeout(() => setEtape('ferme'), 800)
      window.setTimeout(onClose, 1150)
    } catch (e) {
      warn()
      setEtape('non')
      setSouci(errorText(e))
    }
  }
  const effacer = async () => {
    if (!(await confirmer({ title: `Supprimer cette fiche ${elideDe(nom)} ?`, message: 'Les contacts, les allergies et le reste sont effacés pour tout le monde. Les repas et les courses ne préviendront plus. C’est définitif.', confirm: 'Supprimer', destructive: true }))) return
    try {
      await effacerFiche(membre.id)
      success()
      onClose()
    } catch (e) {
      warn()
      setSouci(errorText(e))
    }
  }
  const severes = allergies.liste.filter((x) => x.gravite === 'severe').length
  const n = allergies.liste.length
  return (
      <Sheet title="En cas d’urgence" onClose={onClose} ferme={etape === 'ferme'} tall footer={
        <>
          {souci && <p role="alert" className="mb-2 px-1 text-center text-note font-semibold text-peche-fonce">{souci}</p>}
          <Btn disabled={etape === 'envoi'} onManque={() => rempli && confidentialite.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
            manque={etape !== 'non' ? null : !rempli ? 'une information' : !acces ? 'le choix de qui peut la voir' : !accord ? 'ton accord' : null} onClick={() => void enregistrer()}>
            {etape === 'fait' || etape === 'ferme' ? <><Check size={20} strokeWidth={3} className="anim-pop" aria-hidden="true" /> Enregistré</> : 'Enregistrer'}
          </Btn>
        </>
      }>
        {suggestion ? (
<CarteSuggestion membre={membre.id} s={suggestion} onRien={onClose} onSouci={setSouci} />
        ) : <UneLigne className="mb-5 px-1 text-sous leading-snug text-brume">Quelques informations utiles pour prendre soin {soi ? 'de toi' : elideDe(nom)}.</UneLigne>}

        <section aria-labelledby={`${ids}-q`}>
          <Titre id={`${ids}-q`} icone={<Phone strokeWidth={2.4} />} aide="Sélectionne les proches à contacter en priorité.">Qui prévenir ?</Titre>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Qui prévenir">
            {proches.map((m) => <Pastille key={m.id} serre on={prevenir.some((c) => 'm' in c && c.m === m.id)} onClick={() => basculer(m)}><Avatar m={m} size={30} /><span className="truncate">{m.display_name}{m.id === state.me.id ? ' (toi)' : ''}</span></Pastille>)}
            {externes.map((c) => <Pastille key={c.numero} serre on onClick={() => setContact({ c })}><Tete nom={c.nom} taille={30} /><span className="truncate">{c.nom}</span></Pastille>)}
            {!plein && <Pastille on={false} pointille onClick={() => setContact({ c: null })}><Plus size={15} strokeWidth={2.8} className="-ml-1" aria-hidden="true" />Ajouter un autre contact</Pastille>}
          </div>
          {/* le contact prioritaire : dès qu'il y en a deux */}
          <Etage ouvert={prevenir.length > 1}>
            <div className="pt-3.5" role="radiogroup" aria-label="À appeler en premier">
              <p className="mb-1.5 px-1 text-note font-semibold text-brume">À appeler en premier</p>
              <div className="flex flex-wrap gap-1.5">
                {[...prevenir].sort((x, y) => nomDe(x).localeCompare(nomDe(y), 'fr')).map((c) => {
                  const on = cleContact(prevenir[0]) === cleContact(c)
                  return (
                    <button key={cleContact(c)} type="button" role="radio" aria-checked={on} onClick={() => (select(), setPrevenir((l) => [c, ...l.filter((y) => cleContact(y) !== cleContact(c))]))}
                      className={`presse cible flex min-h-[38px] max-w-full items-center gap-1.5 rounded-full px-3 text-note font-semibold transition-colors duration-200 ${on ? 'bg-teinte-doux text-teinte-fonce' : 'text-brume'}`}>
                      <Star size={15} strokeWidth={2.3} fill={on ? 'currentColor' : 'none'} className={`shrink-0 ${on ? 'anim-pop' : ''}`} aria-hidden="true" /><span className="truncate">{nomDe(c)}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </Etage>
          {sansNumero.length > 0 && <p className="mt-2 px-1 text-note leading-snug text-brume">{listeDeNoms(sansNumero.map((m) => (m.id === state.me.id ? 'toi' : m.display_name)))} : pas encore de numéro. Chacun ajoute le sien dans Compte › Réglages.</p>}
        </section>

        {/* seulement celles qu'on a notées */}
        <section className="groupe mt-6 shadow-carte" aria-label="Allergies">
          <button type="button" aria-expanded={deplie} onClick={() => (select(), setDeplie((v) => !v))} className="presse-ligne flex min-h-[56px] w-full items-center gap-2 pl-4 pr-3.5 text-left">
            <Heart size={19} strokeWidth={2.4} className="shrink-0 text-teinte-fonce" aria-hidden="true" />
            <span className="font-rond text-titre3">Allergies</span>
            <span className="min-w-0 flex-1 truncate text-right text-note text-brume">{!deplie && (n ? `${n} notée${n > 1 ? 's' : ''}${severes ? `, dont ${severes} sévère${severes > 1 ? 's' : ''}` : ''}` : allergies.statut === 'aucune' ? 'Aucune connue' : '')}</span>
            <ChevronDown size={20} strokeWidth={2.5} className={`shrink-0 text-brume transition-transform duration-300 ${deplie ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          <Repli ferme={!deplie}>
            {parGravite(allergies.liste).map((x) => {
              const t = TON[x.gravite ?? 'non']
              return (
                <button key={x.k} type="button" onClick={() => (select(), setChoix(true))} aria-label={`${nomAllergie(x.k)}, ${x.gravite ? GRAVITES[x.gravite] : 'gravité non précisée'} : modifier`} className="presse-ligne ligne-glisse flex w-full items-center pl-4 text-left">
                  <span className="flex min-h-[50px] min-w-0 flex-1 items-center gap-2 border-t border-trait py-2 pr-3.5">
                    <span className="min-w-0 flex-1 text-corps font-semibold leading-snug wrap-anywhere">{nomAllergie(x.k)}</span>
                    <span className={`flex shrink-0 items-center gap-1.5 text-note font-bold ${t.texte}`}><i className={`h-2 w-2 rounded-full ${t.point}`} aria-hidden="true" />{x.gravite ? GRAVITES[x.gravite] : 'Non précisée'}</span>
                    <ChevronRight size={16} strokeWidth={2.5} className="fleche shrink-0 text-brume" aria-hidden="true" />
                  </span>
                </button>
              )
            })}
            {allergies.statut === 'aucune' && <div className="pl-4"><p className="flex min-h-[50px] items-center border-t border-trait text-corps font-semibold">Aucune allergie connue</p></div>}
            <button type="button" onClick={() => (select(), setChoix(true))} className="presse-ligne flex w-full items-center pl-4 text-left">
              <span className="flex min-h-[50px] flex-1 items-center gap-2 border-t border-trait text-sous font-bold text-teinte-fonce">{allergies.statut === 'aucune' ? <Pencil size={16} strokeWidth={2.4} aria-hidden="true" /> : <Plus size={17} strokeWidth={2.8} aria-hidden="true" />}{allergies.statut === 'aucune' ? 'Modifier' : 'Ajouter une allergie'}</span>
            </button>
          </Repli>
        </section>

        <section className="mt-6">
          <Titre id={`${ids}-b`} icone={<NotebookPen strokeWidth={2.3} />} aide={`Y a-t-il quelque chose d’important à savoir sur ${soi ? 'toi' : nom} ?`}>Bon à savoir</Titre>
          <textarea aria-labelledby={`${ids}-b`} value={consigne} onChange={(e) => setConsigne(e.target.value)} rows={2} maxLength={MAX_CONSIGNE} placeholder="Où est son traitement, ce qui rassure, une habitude…"
            className="block w-full resize-none rounded-[18px] bg-carte px-4 py-3 text-corps leading-snug shadow-[inset_0_0_0_1px_var(--color-trait)] outline-hidden placeholder:text-pale focus:shadow-[inset_0_0_0_1.5px_var(--color-teinte)]" />
        </section>

        <section ref={confidentialite} className="mt-6">
          <Titre icone={<ShieldCheck strokeWidth={2.3} />} aide={regle ? 'Qui peut consulter cette fiche ?' : undefined}>Confidentialité</Titre>
          {regle
            ? <ChoixAcces allergies grand surFond acces={acces ?? { visibilite: '' as AccesTache, visible_par: [] }} onChange={(a) => (setAcces(a), setAccord(false))} members={state.members} moi={state.me.id} pour={null} />
            : <p className="px-1 text-sous text-brume">{acces?.visibilite === 'famille' ? 'Toute la maison la voit.' : 'Les personnes choisies la voient.'} {state.members.find((m) => m.id === avant?.par)?.display_name} l’a écrite et peut le changer.</p>}
          <Etage ouvert={!!acces && acces.visibilite !== 'famille' && n > 0}>
            <p className="px-1 pt-2 text-note leading-snug text-[#8A5A08]">{soi ? 'Les autres ne seront pas prévenus de tes allergies dans les repas et les courses.' : 'Les autres ne seront pas prévenus de ses allergies dans les repas et les courses.'}</p>
          </Etage>
          <Accord on={accord} onClick={() => setAccord((v) => !v)} />
        </section>
        {avant && (
          <div className="mt-4 flex flex-col items-center">
            <p className="text-legende text-brume">Modifiée {jourDit(avant.maj_le)}</p>
            <Ronds className="mt-4" gestes={[{ icone: Trash2, mot: 'Supprimer cette fiche', genre: 'retirer', onClick: () => void effacer() }]} />
          </div>
        )}
        {choix && <ChoixAllergies nom={nom} {...allergies} onClose={() => setChoix(false)} onFini={(statut, liste) => (setAllergies({ statut, liste }), setDeplie(true), setChoix(false))} />}
        {contact && <AutreContact depart={contact.c} onClose={() => setContact(null)}
          onRetirer={() => (setPrevenir((l) => l.filter((x) => cleContact(x) !== contact.c?.numero)), setContact(null))}
          onFini={(c) => {
            // un numéro déjà là (le même contact, ou modifié) : à sa place, pas en double
            setPrevenir((l) => (contact.c ? l.map((x) => (cleContact(x) === contact.c!.numero ? c : x)) : [...l.filter((x) => cleContact(x) !== c.numero), c]))
            setContact(null)
          }} />}
      </Sheet>
  )
}

const enBref = (f: FicheAllergies | undefined, gere: boolean) =>
  !f ? (gere ? 'Pas encore renseigné' : 'Rien de partagé') : f.masquee ? 'Noté, pas partagé avec toi' : f.statut !== 'liste' ? DIT[f.statut] : parGravite(f.liste).map((x, i) => (i ? nomAllergie(x.k).toLowerCase() : nomAllergie(x.k))).join(', ')

/** Dans les préférences de la maison : qui a quoi. Toucher une personne ouvre ses allergies. */
export function AllergiesParPersonne() {
  const { state, api } = useHome()
  const { fiches } = useCuisine(api, state.family.id)
  const [ouvert, setOuvert] = useState<Member | null>(null)
  // les petits d'abord, puis moi, puis les autres
  const rang = (m: Member) => (!m.user_id ? 0 : m.id === state.me.id ? 1 : 2)
  const membres = [...state.members].sort((x, y) => rang(x) - rang(y))
  return (
    <>
      <div className="groupe shadow-carte" role="group" aria-label="Allergies de chacun">
        {membres.map((m, i) => {
          const f = fiches.find((x) => x.membre === m.id)
          const gere = peutGererAllergies(m, state.me)
          const touche = gere && !f?.masquee
          const Tag = touche ? 'button' : 'div'
          return (
            <Tag key={m.id} {...(touche ? { type: 'button' as const, onClick: () => (select(), setOuvert(m)) } : {})} className={`flex w-full items-center gap-3 pl-3.5 text-left ${touche ? 'presse-ligne ligne-glisse' : ''}`}>
              <Avatar m={m} size={38} />
              <span className={`flex min-h-[62px] min-w-0 flex-1 items-center gap-2 py-2 pr-3 ${i < membres.length - 1 ? 'border-b border-trait' : ''}`}>
                <span className="min-w-0 flex-1">
                  <span className="block text-corps font-semibold">{m.display_name}{m.id === state.me.id && <span className="font-normal text-brume"> (toi)</span>}</span>
                  <span className={`block text-note leading-snug ${estSevere(f) ? 'font-semibold text-[#B03A2E]' : f?.statut === 'liste' && !f.masquee ? 'font-semibold text-encre' : 'text-brume'}`}>{enBref(f, gere)}</span>
                </span>
                {touche && <ChevronRight size={17} strokeWidth={2.5} className="fleche shrink-0 text-brume" aria-hidden="true" />}
              </span>
            </Tag>
          )
        })}
      </div>
      {ouvert && <AllergiesDeSheet membre={ouvert} onClose={() => setOuvert(null)} />}
    </>
  )
}

/** Dans « Urgences » : les allergies sévères de la maison et la consigne, à lire ou à dire aux secours. */
export function AllergiesUrgence() {
  const { state, api } = useHome()
  const { fiches } = useCuisine(api, state.family.id)
  const l = fiches.filter((f) => !f.masquee && estSevere(f))
  if (!l.length) return null
  return (
    <section className="mt-5">
      <h3 className="mb-2 px-1 font-rond text-titre3">Allergies sévères</h3>
      <div className="groupe shadow-carte">
        {l.map((f, i) => (
          <div key={f.membre} className="flex items-start gap-3 pl-4">
            <span className="mt-3.5 grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-[#FBE0DD] text-[#B03A2E]" aria-hidden="true"><LifeBuoy size={19} strokeWidth={2.3} /></span>
            <div className={`min-w-0 flex-1 py-3.5 pr-4 ${i < l.length - 1 ? 'border-b border-trait' : ''}`}>
              <p className="text-sous font-bold">{f.nom} · {f.liste.filter((x) => x.gravite === 'severe').map((x) => nomAllergie(x.k).toLowerCase()).join(', ')}</p>
              {f.consigne && <p className="mt-0.5 whitespace-pre-line text-sous leading-snug text-brume wrap-anywhere">{f.consigne}</p>}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
