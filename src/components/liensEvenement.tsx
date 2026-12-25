import { ChevronRight, Gift, Images, Plus, Ticket, Utensils } from 'lucide-react'
import { elideDe } from '../lib/elision'
import { useEffect, useRef, useState } from 'react'
import { titreCalendrier } from '../lib/calendrier'
import { demanderAlbum, demanderEnvies, demanderLieuEnvie } from '../lib/demandes'
import { peutGererAlbum } from '../lib/droits'
import { labelOccasion, listesDe, listesMasquees, OCCASIONS_PROPOSEES, type EnvieLieu } from '../lib/envies'
import { contentLine, folderStats } from '../lib/folders'
import { garderEnviesLieux, enviesLieuxConnus, lireEnviesLieux } from '../lib/ficheEvenement'
import { success, tap } from '../lib/haptic'
import { aConfirmer, aDesCadeaux, aDesPhotos, aQuiLaListe, aUnLieuEnvie, genresPourEvenement, lieuxPourEvenement, listeDOffice, listePourEvenement, memeListe } from '../lib/liensEvenements'
import { composerLieu } from '../lib/lieuEvenement'
import { apresFeuille } from '../lib/mouvement'
import { useHome } from '../lib/store'
import type { FamEvent, Folder, Member } from '../lib/types'
import { signalerLiens, useLiensEvenements } from '../lib/useLiensEvenements'
import { errorText } from '../lib/util'
import { FolderCover } from './folder'
import { ArriveeDouce, choisir, Sheet } from './ui'

/** Dans la fiche d'un événement, sous ses billets : sa wishlist et son album (Elisa, 15 déc.). Reliés, on les ouvre
 *  d'ici ; sinon on les crée à son nom, ou on relie ceux qu'on a déjà. */
export function LiensEvenement({ ev, fete, passe, onPartir }: { ev: FamEvent; /** l'anniversaire de ce proche */ fete?: Member; passe: boolean; /** la fiche se ferme : on va ailleurs */ onPartir: () => void }) {
  const { state, api, run, toast } = useHome()
  const { me, members, family, folders } = state
  const { connu, listes } = useLiensEvenements()
  const [occupe, setOccupe] = useState<'liste' | 'album' | 'lieu' | null>(null)
  const enCours = useRef(false)
  const [choix, setChoix] = useState(false)
  // les restos et sorties de la wishlist (Elisa, 20 déc. : « on peut relier à un resto / sortie ») : déjà lus
  // (lib/ficheEvenement.ts), et relus à l'ouverture de la fiche, pour dire celui qui est relié ou proposer d'en relier un
  const avecLieu = aUnLieuEnvie(ev)
  const [lieux, setLieux] = useState<EnvieLieu[] | null>(() => enviesLieuxConnus(family.id))
  useEffect(() => {
    if (!avecLieu) return
    let vivant = true
    const lire = () => lireEnviesLieux(api, family.id).then((l) => { if (vivant) setLieux(l) }, () => undefined)
    void lire()
    // relié ou changé depuis le formulaire « Modifier » : la ligne suit
    const change = () => void lire()
    window.addEventListener('nidoo-envies', change)
    return () => { vivant = false; window.removeEventListener('nidoo-envies', change) }
  }, [api, family.id, avecLieu])
  useEffect(() => { if (lieux) garderEnviesLieux(family.id, lieux) }, [family.id, lieux])

  // « Anniversaire de Léa », « Mariage de Sofia » : le nom de l'album qu'on crée d'ici (40 caractères dans la base)
  const nomAlbum = titreCalendrier(ev).trim().slice(0, 40).trim()
  const office = listeDOffice(ev, fete, me.id)
  const reliees = listes.filter((l) => l.event_id === ev.id && members.some((m) => m.id === l.owner_id))
  const proprietaire = aQuiLaListe(ev, members, me.id)
  const nouvelleListe = connu && !office && !passe && !!proprietaire && aDesCadeaux(ev) && !reliees.some((l) => l.owner_id === proprietaire)
  const albums = folders.filter((f) => f.event_id === ev.id)
  // (l'album ne dépend pas des listes : sa ligne est là dès l'ouverture, rien ne saute)
  const nouvelAlbum = !albums.length && aDesPhotos(ev)
  // les albums que je gère, pas encore reliés à un autre événement
  const libres = folders.filter((f) => !f.parent_id && (!f.event_id || !state.events.some((e) => e.id === f.event_id)) && peutGererAlbum(f, folders, me))

  const ouvrirListe = (membre: string, occasion: string) => {
    tap()
    onPartir()
    demanderEnvies({ membre, occasion })
  }
  const ouvrirAlbum = (id: string) => {
    tap()
    onPartir()
    demanderAlbum(id)
  }
  const seulAFaire = async (quoi: 'liste' | 'album' | 'lieu', f: () => Promise<void>) => {
    if (enCours.current) return
    enCours.current = true
    setOccupe(quoi)
    try {
      await f()
    } catch (e) {
      toast(errorText(e), 'err')
    } finally {
      enCours.current = false
      setOccupe(null)
    }
  }

  const ajouterListe = () => seulAFaire('liste', async () => {
    if (!proprietaire) return
    tap()
    const neuve = listePourEvenement(ev)
    // toutes ses listes (Elisa, 20 déc. : « pourquoi il n'y a que ça comme wishlist ») : Noël et Anniversaire (sauf
    // masquées), Toute l'année et celles qu'on a créées ; une liste déjà reliée à un autre événement dit lequel, et la
    // choisir la déplace ici
    const envies = await api.envies(family.id)
    const masquees = listesMasquees(envies, proprietaire)
    const siennes = [...OCCASIONS_PROPOSEES.map((o) => o.key as string).filter((c) => !masquees.includes(c)), ...listesDe(envies, proprietaire)]
    // une liste du même nom, faite avant ce lien et libre : c'est elle
    const ailleurs = (c: string) => {
      const lien = listes.find((l) => l.owner_id === proprietaire && l.cle === c && l.event_id && l.event_id !== ev.id)
      return lien ? state.events.find((e) => e.id === lien.event_id) ?? null : null
    }
    let cle = siennes.find((c) => memeListe(c, neuve) && !ailleurs(c)) ?? neuve
    const autres = siennes.filter((c) => c !== cle).slice(0, 8)
    if (autres.length) {
      const nom = (c: string) => {
        const e = ailleurs(c)
        return `« ${labelOccasion(c)} »${e ? ` · reliée à ${titreCalendrier(e)}` : ''}`
      }
      const i = await choisir({ title: `La wishlist de « ${ev.title} »`, actions: [{ label: cle === neuve ? 'Nouvelle wishlist' : nom(cle) }, ...autres.map((c) => ({ label: nom(c) }))] })
      if (i < 0) return
      if (i > 0) cle = autres[i - 1]
    }
    await api.lierListe(family.id, proprietaire, cle, ev.id)
    signalerLiens()
    success()
    ouvrirListe(proprietaire, cle)
  })

  const relierAlbum = async (id: string) => {
    // la feuille se range aussitôt, la ligne change sous les yeux
    success()
    setChoix(false)
    await apresFeuille()
    await run((a) => a.lierAlbum(id, ev.id), undefined, (s) => ({ ...s, folders: s.folders.map((f) => (f.id === id ? { ...f, event_id: ev.id } : f)) }))
  }
  const ajouterAlbum = () => seulAFaire('album', async () => {
    tap()
    if (libres.length) {
      const i = await choisir({ title: `L’album de « ${titreCalendrier(ev)} »`, actions: [{ label: 'Nouvel album' }, { label: 'Choisir un de mes albums' }] })
      if (i < 0) return
      if (i === 1) return setChoix(true)
    }
    let id = ''
    const ok = await run(async (a) => {
      id = await a.createFolder(family.id, { name: nomAlbum, parentId: null, memberIds: members.filter((m) => m.id !== me.id).map((m) => m.id) })
      await a.lierAlbum(id, ev.id)
    })
    if (!id) return
    // créé mais pas relié : l'erreur est dite, l'album se relie d'un toucher depuis sa page
    if (ok) success()
    ouvrirAlbum(id)
  })

  // ───── le resto ou la sortie ─────
  const relie = lieux?.find((x) => x.event_id === ev.id) ?? null
  const proposes = lieux && !relie && !passe ? lieuxPourEvenement(lieux, ev, state.events) : []
  const genres = genresPourEvenement(ev)
  const ouvrirLieuEnvie = (x: EnvieLieu) => {
    tap()
    onPartir()
    demanderLieuEnvie({ genre: x.genre, id: x.id })
  }
  /** relié : la wishlist le dit (« Prévu … »), et l'événement prend son adresse s'il n'en a pas */
  const relier = async (x: EnvieLieu) => {
    // la ligne change tout de suite ; si l'envoi échoue, elle reprend ce qu'elle disait
    const avant = lieux
    success()
    setLieux((l) => l?.map((y) => (y.id === x.id ? { ...y, event_id: ev.id } : y.event_id === ev.id ? { ...y, event_id: null } : y)) ?? l)
    try {
      for (const y of avant ?? []) if (y.event_id === ev.id && y.id !== x.id) await api.modifierEnvieLieu(family.id, y.id, { event_id: null })
      await api.modifierEnvieLieu(family.id, x.id, { event_id: ev.id })
    } catch (e) {
      setLieux(avant)
      throw e
    }
    window.dispatchEvent(new Event('nidoo-envies'))
    const lieu = !ev.lieu?.trim() ? composerLieu({ nom: x.titre, adresse: x.adresse ?? '', complement: '' }) : null
    if (lieu) await run((a) => a.updateEvent(ev.id, { lieu }), undefined, (st) => ({ ...st, events: st.events.map((e) => (e.id === ev.id ? { ...e, lieu } : e)) }))
  }
  const nomLieu = (x: EnvieLieu) => `${x.genre === 'resto' ? '🍽️' : '🎟️'} ${x.titre}${x.fait_at ? ' · déjà testé' : ''}`
  const choisirLieu = (titre: string, liste: EnvieLieu[]) => seulAFaire('lieu', async () => {
    tap()
    const i = await choisir({ title: titre, actions: liste.slice(0, 8).map((x) => ({ label: nomLieu(x) })) })
    if (i < 0) return
    await relier(liste[i])
  })
  const gererLieu = (x: EnvieLieu) => seulAFaire('lieu', async () => {
    tap()
    const autres = lieux ? lieuxPourEvenement(lieux, ev, state.events) : []
    const actions = [{ label: 'Voir dans la wishlist' }, ...(autres.length ? [{ label: x.genre === 'resto' ? 'Changer de resto' : 'Changer de sortie' }] : []), { label: 'Ne plus relier', destructive: true }]
    const i = await choisir({ title: x.titre, actions })
    if (i < 0) return
    const quoi = actions[i].label
    if (quoi === 'Voir dans la wishlist') return ouvrirLieuEnvie(x)
    if (quoi === 'Ne plus relier') {
      const avant = lieux
      setLieux((l) => l?.map((y) => (y.id === x.id ? { ...y, event_id: null } : y)) ?? l)
      try {
        await api.modifierEnvieLieu(family.id, x.id, { event_id: null })
      } catch (e) {
        setLieux(avant)
        throw e
      }
      window.dispatchEvent(new Event('nidoo-envies'))
      return
    }
    const j = await choisir({ title: x.genre === 'resto' ? 'Un autre resto' : 'Une autre sortie', actions: autres.slice(0, 8).map((y) => ({ label: nomLieu(y) })) })
    if (j >= 0) await relier(autres[j])
  })

  const lignes: { cle: string; art: React.ReactNode; titre: string; detail?: string; plus?: boolean; agir: () => void; occupe?: boolean }[] = []
  const cadeau = <Gift size={20} className="shrink-0 text-teinte-fonce" aria-hidden="true" />
  if (office) {
    const mienne = office.membre === me.id
    lignes.push({ cle: 'office', art: cadeau, titre: office.occasion === 'noel' ? 'Ma wishlist de Noël' : mienne ? 'Ma wishlist' : `La wishlist ${elideDe(fete!.display_name)}`, agir: () => ouvrirListe(office.membre, office.occasion) })
  }
  for (const l of reliees) {
    const nom = members.find((m) => m.id === l.owner_id)!.display_name
    const label = labelOccasion(l.cle)
    lignes.push({ cle: l.owner_id + l.cle, art: cadeau, titre: l.owner_id === me.id ? 'Ma wishlist' : `La wishlist ${elideDe(nom)}`, detail: label === ev.title ? undefined : label, agir: () => ouvrirListe(l.owner_id, l.cle) })
  }
  if (nouvelleListe) lignes.push({ cle: 'liste+', art: cadeau, titre: proprietaire === me.id ? 'Ajouter une wishlist' : `Ajouter une wishlist pour ${members.find((m) => m.id === proprietaire)!.display_name}`, plus: true, agir: () => void ajouterListe(), occupe: occupe === 'liste' })
  for (const f of albums) {
    const s = folderStats(folders, state.folderItems, f)
    // (la première garde la place de « Associer un album » : reliée, la ligne change de texte, rien ne bouge)
    lignes.push({ cle: f === albums[0] ? 'album' : f.id, art: <MiniCouverture folder={f} cover={s.cover} />, titre: f.name === nomAlbum ? 'L’album' : f.name, detail: contentLine(s), agir: () => ouvrirAlbum(f.id) })
  }
  if (nouvelAlbum) lignes.push({ cle: 'album', art: <Images size={20} className="shrink-0 text-teinte-fonce" aria-hidden="true" />, titre: 'Associer un album photo', plus: true, agir: () => void ajouterAlbum(), occupe: occupe === 'album' })
  if (relie) {
    const I = relie.genre === 'resto' ? Utensils : Ticket
    // la sortie a eu lieu et personne n'a encore dit comment c'était : la ligne y mène tout droit (sa carte demande
    // « Vous y êtes allés ? ») (Elisa, 21 déc.)
    const avis = !relie.fait_at && !!aConfirmer(ev)
    lignes.push({ cle: 'lieu', art: relie.photo ? <img src={relie.photo} alt="" className="size-8 shrink-0 rounded-lg object-cover" /> : <I size={20} className="shrink-0 text-teinte-fonce" aria-hidden="true" />, titre: relie.titre, detail: avis ? 'Alors, c’était comment ? Donne ton avis' : relie.genre === 'resto' ? 'Retrouver ce resto dans la Wishlist' : 'Retrouver cette sortie dans la Wishlist', agir: avis ? () => { tap(); ouvrirLieuEnvie(relie) } : () => void gererLieu(relie), occupe: occupe === 'lieu' })
  } else if (proposes.length) {
    const titre = genres.length > 1 ? 'Relier un resto ou une sortie' : genres[0] === 'resto' ? 'Relier un resto de la wishlist' : 'Relier une sortie de la wishlist'
    lignes.push({ cle: 'lieu', art: genres[0] === 'lieu' ? <Ticket size={20} className="shrink-0 text-teinte-fonce" aria-hidden="true" /> : <Utensils size={20} className="shrink-0 text-teinte-fonce" aria-hidden="true" />, titre, plus: true, agir: () => void choisirLieu(titre, proposes), occupe: occupe === 'lieu' })
  }
  // une ligne qui n'était pas là à l'ouverture se déplie ; les autres sont à leur place dès le premier instant
  const vide = !lignes.length
  const vides = useRef(vide)
  const ouverte = useRef(false)
  useEffect(() => { ouverte.current = true }, [])
  if (vide) return null

  return (
    <>
      <ArriveeDouce apres={ouverte.current && vides.current}>
      <div className="groupe mt-3">
        {lignes.map((l, i) => (
          <ArriveeDouce key={l.cle} apres={ouverte.current && !vides.current}>
          <button type="button" disabled={!!occupe} onClick={l.agir} className={`presse-ligne flex min-h-[52px] w-full items-center gap-3 px-3.5 py-2 text-left ${l.occupe ? 'opacity-60' : ''} ${i ? 'border-t border-trait' : ''}`}>
            {l.art}
            <span className="min-w-0 flex-1">
              <span className="block wrap-break-word text-corps">{l.titre}</span>
              {l.detail && <span className="block wrap-break-word text-note text-brume">{l.detail}</span>}
            </span>
            {l.plus ? <Plus size={19} className="shrink-0 text-teinte-fonce" aria-hidden="true" /> : <ChevronRight size={17} className="shrink-0 text-pale" aria-hidden="true" />}
          </button>
          </ArriveeDouce>
        ))}
      </div>
      </ArriveeDouce>
      {choix && (
        <Sheet title="Quel album ?" onClose={() => setChoix(false)}>
          <div className="overflow-hidden rounded-[20px] bg-carte shadow-carte">
            {libres.map((f, i) => {
              const s = folderStats(folders, state.folderItems, f)
              return (
                <button key={f.id} type="button" onClick={() => (tap(), void relierAlbum(f.id))} className={`presse-ligne flex min-h-[60px] w-full items-center gap-3 px-3.5 py-2 text-left ${i ? 'border-t border-trait' : ''}`}>
                  <MiniCouverture folder={f} cover={s.cover} grande />
                  <span className="min-w-0 flex-1">
                    <span className="block wrap-break-word text-corps font-semibold">{f.name}</span>
                    <span className="block text-note text-brume">{contentLine(s)}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </Sheet>
      )}
    </>
  )
}

function MiniCouverture({ folder, cover, grande }: { folder: Folder; cover: string | null; grande?: boolean }) {
  return (
    <span className={`relative shrink-0 overflow-hidden ${grande ? 'size-11 rounded-[12px]' : '-ml-1 size-7 rounded-[8px]'}`} aria-hidden="true">
      <FolderCover folder={folder} url={cover} size="sm" />
    </span>
  )
}
