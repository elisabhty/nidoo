// « Modifier la tâche » (Elisa, 22 déc. : « ça fait trop violet ici, améliore l'ui ux ») : cinq rangées de puces, chacune
// avec son choix en violet plein, à côté du bouton violet. Maintenant une seule carte, comme « Modifier l'événement » : le
// nom, puis une ligne par question, avec sa réponse au bout ; on touche une ligne, ses choix se déplient dessous (une à la
// fois). Le violet plein ne sert plus qu'à « Enregistrer ».
import { CalendarDays, CalendarHeart, ChevronRight, House, Lock, Repeat, Tag, UserRoundCheck, Users, X } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { accesDe, accesResume, peutModifierTache, peutReglerAcces, type Acces } from '../lib/accesTaches'
import { assignes } from '../lib/ajoutTache'
import { titreCalendrier } from '../lib/calendrier'
import { categorieDe, devinerCategorie, type CategorieTache } from '../lib/categoriesTaches'
import { listeDeNoms } from '../lib/cours'
import { select, tap } from '../lib/haptic'
import { jourCourt } from '../lib/lienTaches'
import { couleurPuce } from '../lib/puces'
import { rythmeTache } from '../lib/tachesRepetees'
import type { FamEvent, ListItem, Member, Repete } from '../lib/types'
import { ChoixCategorie, EtiquetteCategorie, useCategoriesTaches } from './categoriesTaches'
import { ChoixAcces } from './choixAcces'
import { isoDe } from '../lib/moisGrille'
import { ChoixEcheance, echeanceDite } from './choixEcheance'
import { ChoixQui, Tetes } from './choixQui'
import { ChoixRythme } from './choixRythme'
import { enfantsDe } from './cours'
import { EventIcon } from './sheets'
import { Volet } from './ui'

type Question = 'qui' | 'acces' | 'categorie' | 'jour' | 'rythme' | 'evenement'

/** Une question et sa réponse, sur une ligne ; ses choix se déplient dessous. `cle` : la réponse en texte, pour qu'elle
 *  arrive en douceur quand elle change ; `vide` : rien de choisi, la réponse s'efface un peu. */
function LigneFiche({ id, icone, label, reponse, cle, vide = false, ouvert, onToggle, disabled, children }: {
  id: string; icone: ReactNode; label: string; reponse: ReactNode; cle: string; vide?: boolean
  ouvert: boolean; onToggle: () => void; disabled?: boolean; children: ReactNode
}) {
  return (
    <div className="border-t border-trait">
      <button type="button" disabled={disabled} onClick={onToggle} aria-expanded={ouvert} aria-controls={id} className="presse-ligne flex min-h-[52px] w-full items-center gap-3 py-2 text-left">
        <span className="shrink-0 text-brume" aria-hidden="true">{icone}</span>
        {/* une longue réponse (ou un texte agrandi) passe sous la question plutôt que d'être coupée */}
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-corps">{label}</span>
          <span key={cle} className={`anim-entre ml-auto flex min-w-0 max-w-full items-center gap-1.5 text-right text-sous ${vide ? 'text-brume' : 'font-semibold text-encre'}`}>{reponse}</span>
        </span>
        <ChevronRight size={16} className={`shrink-0 text-pale transition-transform duration-200 motion-reduce:transition-none ${ouvert ? 'rotate-90' : ''}`} aria-hidden="true" />
      </button>
      <Volet id={id} ouvert={ouvert} accorde deborde={16} guider="contenu">
        <div className="pb-3.5 pt-0.5">{children}</div>
      </Volet>
    </div>
  )
}

export function FicheTache({ tache, moi, members, categories, evenements, accesOk, peutLier, peutRepeter, disabled, titre, onTitre, qui, onQui, acces, onAcces, categorie, onCategorie, echeance, onEcheance, repete, onRepete, evenement, onEvenement }: {
  tache: ListItem
  moi: string
  members: Member[]
  categories: CategorieTache[]
  /** ceux qu'on peut relier : les prochains, et celui de la tâche même s'il est passé */
  evenements: { e: FamEvent; at: Date }[]
  accesOk: boolean
  peutLier: boolean
  /** la base sait faire revenir une tâche cochée */
  peutRepeter: boolean
  disabled: boolean
  titre: string; onTitre: (t: string) => void
  qui: string[]; onQui: (ids: string[]) => void
  acces: Acces; onAcces: (a: Acces) => void
  categorie: string | null; onCategorie: (cle: string | null) => void
  echeance: string | null; onEcheance: (iso: string | null) => void
  repete: Repete | null; onRepete: (r: Repete | null) => void
  evenement: string | null; onEvenement: (id: string | null) => void
}) {
  // une tâche privée ou partagée écrite par un autre : on la coche, ou on la prend pour soi (ou on la confie à
  // quelqu'un qui la voit déjà) ; le reste, c'est son auteur
  const auteurSeul = !peutModifierTache(tache, moi)
  const regleAcces = accesOk && peutReglerAcces(tache, moi)
  const auteur = members.find((m) => m.id === tache.created_by)
  const pourQui = auteurSeul
    ? members.filter((m) => m.id === moi || m.id === tache.created_by || assignes(tache).includes(m.id) || (tache.visible_par ?? []).includes(m.id))
    : members
  const [ouvert, setOuvert] = useState<Question | null>(auteurSeul ? 'qui' : null)
  const deplier = (q: Question) => {
    tap()
    // le clavier du nom se range : il cacherait les choix
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    setOuvert((o) => (o === q ? null : q))
  }
  const garder = (e: React.PointerEvent) => e.preventDefault()
  // sans catégorie, elle suit le nom qu'on réécrit (« Passer le balai » : Ménage), comme à l'ajout ; une catégorie déjà
  // là, ou choisie ici, ne bouge plus
  const { perso } = useCategoriesTaches()
  const [devinee, setDevinee] = useState(false)
  const catLibre = useRef(!categorie)
  const renommer = (t: string) => {
    onTitre(t)
    if (!catLibre.current) return
    const k = devinerCategorie(t, perso, enfantsDe(members).map((m) => m.display_name))
    setDevinee(!!k)
    if (k !== categorie) onCategorie(k)
  }
  const choisirCategorie = (cle: string | null) => {
    catLibre.current = false
    setDevinee(false)
    onCategorie(cle)
  }

  // un long nom se lit en entier, sur deux lignes au besoin (comme le nom d'un événement)
  const nom = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = nom.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [titre])

  const restreinte = accesOk && (regleAcces ? acces.visibilite : accesDe(tache)) !== 'famille'
  const choisis = qui.map((id) => members.find((m) => m.id === id)).filter((m): m is Member => !!m)
  const noms = choisis.map((m) => (m.id === moi ? 'Moi' : m.display_name))
  const quiDit = noms.length ? listeDeNoms(noms) : restreinte ? 'Personne' : 'Toute la maison'
  const accesDits = accesResume(acces, members, moi, qui)
  const IconeAcces = acces.visibilite === 'famille' ? House : accesDits === 'Moi uniquement' ? Lock : Users
  const cat = categorieDe(categorie, categories)
  const jour = echeance ? echeanceDite(echeance) : null
  // « tous les mois, le 31 » reste le 31 quand sa date du moment est le 28 février
  const rythmeDit = repete && echeance ? rythmeTache(repete, (repete === tache.repete && echeance === tache.echeance && tache.repete_origine) || echeance) : ''
  const evt = evenements.find(({ e }) => e.id === evenement)
  const ligne = (q: Question) => ({ id: `fiche-tache-${q}`, ouvert: ouvert === q, onToggle: () => deplier(q), disabled })

  return (
    <div className="space-y-3">
      {auteurSeul && (
        <p className="flex items-start gap-2 rounded-2xl bg-carte px-3.5 py-3 text-sous text-brume">
          <Lock size={15} strokeWidth={2.4} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{auteur ? `${auteur.display_name} a créé cette tâche.` : 'Cette tâche a été partagée avec certaines personnes.'} Tu peux la cocher ou t’en charger.</span>
        </p>
      )}
      <section className="rounded-groupe bg-carte px-4 shadow-carte">
        <div className="py-3">
          <div className="flex min-w-0 items-center rounded-[14px] bg-doux pl-3.5 pr-1 transition-shadow focus-within:shadow-[0_0_0_2px_rgba(112,80,213,0.35)]">
            <textarea ref={nom} rows={1} maxLength={80} enterKeyHint="done" aria-label="Nom de la tâche" placeholder="Nom de la tâche" value={titre} disabled={disabled || auteurSeul}
              onChange={(e) => renommer(e.target.value.replace(/\n/g, ' '))}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur() } }}
              className="block min-h-12 min-w-0 flex-1 resize-none overflow-hidden bg-transparent py-[11px] font-rond text-[18px] font-extrabold leading-[26px] text-encre outline-hidden placeholder:font-sans placeholder:text-[16px] placeholder:font-medium placeholder:text-pale disabled:text-brume disabled:opacity-100" />
            {titre && !auteurSeul && (
              <button type="button" disabled={disabled} onPointerDown={garder} onClick={() => (tap(), renommer(''), nom.current?.focus())} aria-label="Effacer le nom" className="presse cible flex h-9 w-9 shrink-0 items-center justify-center">
                <span className="flex h-[19px] w-[19px] items-center justify-center rounded-full bg-[rgba(60,56,82,0.32)] text-white"><X size={11} strokeWidth={3.4} aria-hidden="true" /></span>
              </button>
            )}
          </div>
        </div>

        <LigneFiche {...ligne('qui')} icone={<UserRoundCheck size={19} strokeWidth={2.2} />} label="Qui s’en occupe ?" cle={quiDit} vide={!noms.length}
          reponse={choisis.length ? <>
            <Tetes membres={choisis} taille={26} dit={quiDit} />
            {/* à plusieurs, les têtes suffisent, comme dans la liste : tout tient sur une ligne */}
            {choisis.length === 1 && <span aria-hidden="true">{quiDit}</span>}
          </> : quiDit}>
          <ChoixQui grand entier qui={qui} onChange={onQui} members={pourQui} moi={moi} disabled={disabled} restreinte={restreinte} />
        </LigneFiche>

        {regleAcces && (
          <LigneFiche {...ligne('acces')} icone={<IconeAcces size={19} strokeWidth={2.2} />} label="Qui peut voir ?" cle={accesDits} vide={acces.visibilite === 'famille'} reponse={accesDits}>
            <ChoixAcces grand acces={acces} onChange={onAcces} members={members} moi={moi} pour={qui} disabled={disabled} />
          </LigneFiche>
        )}

        {!auteurSeul && (
          <LigneFiche {...ligne('categorie')} icone={<Tag size={19} strokeWidth={2.2} />} label="Catégorie" cle={cat?.cle ?? ''} vide={!cat} reponse={cat ? <EtiquetteCategorie c={cat} /> : 'Aucune'}>
            <ChoixCategorie grand entier valeur={categorie} devinee={devinee} onChange={choisirCategorie} toutes={categories} disabled={disabled} onPointerDown={garder} />
          </LigneFiche>
        )}

        {!auteurSeul && (
          <LigneFiche {...ligne('jour')} icone={<CalendarDays size={19} strokeWidth={2.2} />} label="Pour quand ?" cle={jour?.texte ?? ''} vide={!jour}
            reponse={jour ? <span className={jour.presse ? 'text-peche-fonce' : undefined}>{jour.texte}</span> : 'Pas de date'}>
            <div className="py-1.5"><ChoixEcheance grand sansDate value={echeance} onChange={(iso) => { onEcheance(iso); if (!iso) onRepete(null) }} disabled={disabled} /></div>
          </LigneFiche>
        )}

        {/* elle revient (Elisa, 22 déc.) : cochée, la suivante s'écrit toute seule. Un rythme part d'un jour : sans date,
            aujourd'hui ; et sans rythme, plus rien ne revient */}
        {peutRepeter && !auteurSeul && (
          <LigneFiche {...ligne('rythme')} icone={<Repeat size={19} strokeWidth={2.2} />} label="Répétition" cle={rythmeDit} vide={!rythmeDit} reponse={rythmeDit || 'Jamais'}>
            <div className="py-1.5"><ChoixRythme grand value={repete} onChange={(r) => { onRepete(r); if (r && !echeance) onEcheance(isoDe(new Date())) }} disabled={disabled} /></div>
          </LigneFiche>
        )}

        {peutLier && !auteurSeul && (evenements.length > 0 || !!evenement) && (
          <LigneFiche {...ligne('evenement')} icone={<CalendarHeart size={19} strokeWidth={2.2} />} label="Événement" cle={evt?.e.id ?? ''} vide={!evt}
            reponse={evt ? <><EventIcon event={evt.e} size={22} className="shrink-0" /><span className="min-w-0 wrap-anywhere">{titreCalendrier(evt.e)}</span></> : 'Aucun'}>
            <div className="flex flex-wrap gap-1.5 py-1.5" role="radiogroup" aria-label="Pour un événement">
              <button type="button" role="radio" aria-checked={!evenement} disabled={disabled} onClick={() => (select(), onEvenement(null))} className={`presse cible min-h-11 shrink-0 rounded-full px-3 text-sous font-semibold ${couleurPuce(!evenement)}`}>Aucun</button>
              {evenements.map(({ e, at }) => {
                const on = evenement === e.id
                return (
                  <button key={e.id} type="button" role="radio" aria-checked={on} disabled={disabled} onClick={() => (select(), onEvenement(e.id))} className={`presse cible flex min-h-11 max-w-full items-center gap-1.5 rounded-full pl-1.5 pr-3 text-left text-sous font-semibold ${couleurPuce(on)}`}>
                    <EventIcon event={e} size={24} className="shrink-0" />
                    <span className="min-w-0 truncate">{titreCalendrier(e)}</span>
                    <span className={`shrink-0 font-medium ${on ? '' : 'text-brume'}`}>{jourCourt(at)}</span>
                  </button>
                )
              })}
            </div>
          </LigneFiche>
        )}
      </section>
    </div>
  )
}
