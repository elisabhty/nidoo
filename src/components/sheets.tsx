import { useJourLocal } from '../lib/useJourLocal'
import { useAvantWidget } from '../lib/demandes'
import { heureLocale } from '../langues/dates'
import { enviesLieuxConnus, lireEnviesLieux } from '../lib/ficheEvenement'
import { peutModifierEvenement } from '../lib/droits'
import { elideDe } from '../lib/elision'
import { MesHumeurs } from './MesHumeurs'
import { History, Loader2, Lock, AlignLeft, Ticket, Utensils, FileText, Paperclip, TriangleAlert, Video, Cake, CalendarClock, CalendarDays, CalendarPlus, Camera, Check, Plus, ChevronDown, ChevronRight, Clock, Ellipsis, X, Frame, Images, ListChecks, MapPin, Mic, PenLine, Pencil, Phone, Repeat, Share, SlidersHorizontal, Sticker as StickerIcon, Timer, Trash2, Undo2, Users, House } from 'lucide-react'
import type { Acces } from '../lib/accesTaches'
import { creneauxDuJour, vacancesDu } from '../lib/cours'
import { maisonLoin, useCours } from './cours'
import { ChoixAcces } from './choixAcces'
import { accesAgenda, accesCreation, familial, libelleAcces } from '../lib/accesAgenda'
import { conflitsAgenda } from '../lib/conflitsAgenda'
import { flushSync } from 'react-dom'
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { attentionsEnAttente } from '../lib/attentions'
import { sujet } from '../lib/deuxMots'
import { rebond } from '../lib/rebond'
import { MOODS } from '../lib/data'
import { Smiley } from './Smiley'
import { confettis, humeurEnVol, photoEnVol } from '../lib/fete'
import { envol } from '../lib/sons'
import { choc, feel, select, success, tap, warn } from '../lib/haptic'
import { couleurPuce } from '../lib/puces'
import { finDuPli } from '../lib/repentirs'
import { cleEvenement, retirerSurPlace } from '../lib/retirer'
import { useHome } from '../lib/store'
import { partagerTexte } from '../lib/share'
import { ouvrirAdresse, suivreRoute } from '../lib/plans'
import { routeEvenement } from '../lib/allerEvenement'
import { lienDuLieu, lireNotes } from '../lib/liensNotes'
import { iconeLien, libelleLien, TexteNotes, versLien } from './notesEvenement'
import { useLienTaches } from '../lib/lienTaches'
import { uneParSerie } from '../lib/tachesRepetees'
import { seulementLeChange } from '../lib/evenementChange'
import { aussiMaison, decalage, instantA, lireA, villeDe, vuDe } from '../lib/fuseau'
import { fuseauDici } from '../lib/nuits'
import { quandCourt } from '../lib/quandEvenement'
import { useAilleurs } from './fuseau'
import { ChampsLieu } from './champLieu'
import { ChampVisio } from './champVisio'
import { lireVisio, nomVisio, visioDe, visioDuLieu } from '../lib/visio'
import { dicteNette } from '../lib/demande'
import { Dictee, useDictee } from '../lib/dictee'
import { IconeEndroit } from './iconeEndroit'
import { lieuAffiche, lieuComplet } from '../lib/endroits'
import { composerLieu, LIEU_VIDE, lieuCourt, lireLieu, type LieuSaisi } from '../lib/lieuEvenement'
import { lienAppel, numeroAvecDrapeau } from '../lib/telephone'
import type { AVerifier } from '../lib/evenementLu'
import type { FamilyState, BilletALier, EventKind, FamEvent, Member, Repete, Sticker, Thought } from '../lib/types'
import { nomPiece } from '../lib/piecesAgenda'
import { BilletsEvenement, billetDuFichier } from './billets'
import { LiensEvenement } from './liensEvenement'
import { ChampLieuEnvie } from './champLieuEnvie'
import type { EnvieLieu } from '../lib/envies'
import { aUnLieuEnvie, genresPourEvenement, lieuxPourEvenement } from '../lib/liensEvenements'
import { chargerImage, photoFinale, vignettesFiltres, type FiltreKey } from '../lib/filtres'
import { MAX_STICKERS } from '../lib/stickers'
import { choisirSurWidgets, surWidgets } from '../lib/surWidgets'
import { photosDuJour } from '../lib/photosDuJour'
import { CadreCanvas, CadreRow, FilterRow, nouveauSticker, StickerStage, StickerImg, StickerTray } from './stickers'
import { vignettesCadres } from '../lib/cadres'
import { memoriserEdition, type EditionPhoto } from '../lib/editionPhoto'
import { compressImage, dateEvenementAffichee, errorText, finDe, isToday, joursAvantDate, joursEnPlus, libelleCompteAReboursAnniversaire, occursOn, plusJours, repeteDe, REPETITIONS, rythme, timeLabel, todayKey } from '../lib/util'
import { estFete, imageDeFete } from '../lib/fetes'
import { useRepetitions } from '../lib/repeter'
import { ajouterAuCalendrier, titreCalendrier } from '../lib/calendrier'
import { etatDirect, retirerRendezVous, suivreRendezVous, useEtatDirect } from '../lib/direct'
import { suivable } from '../lib/directRegles'
import { anniversaireDe } from '../lib/naissance'
import { Compris } from './compris'
import { ListeEcrite } from './listeEcrite'
import { PreparationEvenement } from './preparatifsEvenement'
import { ideesPreparatifs } from '../lib/preparatifs'
import { dernierPareil, lirePhrase, memeEvenement, phraseComprise, titreCourtRdv, type Phrase } from '../lib/phrase'
import { CATEGORIES_PROPOSEES, categorieDe, suggererCategorie } from '../lib/categories'
import { longueurDuMot, MOT_MAX } from '../lib/petitMot'
import { prochaineScene, sceneDe } from '../lib/scenesRegles'
import { IncomingDrawing, markDrawingsSeen, useUnseenDrawings } from './drawing'
import { DrawSheet } from './planche'
import { GESTE_DIT, TEINTE_GESTE } from './scenesGestes'
import { CadreScene, prechaufferScene, SceneVivante } from './sceneVivante'
import { ArriveeDouce, Art, Avatar, Btn, choisir, confirmer, Envol, Segments, Sheet, Switch, montrerDans, Volet, Etage } from './ui'
import { Ronds, type GesteRond } from './ronds'
import { Rangee, ToutesLesTetes } from './rangee'
import { MemberStack } from './folder'
import { devant, quiParticipe } from '../lib/personnes'
import { gainPrevu } from '../lib/etoilesDuJour'
import { ChoixDate } from './choixDate'
import { PhotosDuJour } from './photosDuJour'
import { attendreAffichagePhoto, attendrePhoto } from '../lib/appareilPhoto'
import { prendrePhoto } from './appareil'
import { UneLigne } from './uneLigne'

// ───────── Humeur du jour ─────────

export type BrouillonHumeur = { membre: string; jour: string; date: string | null; mood: string | null; note: string }

type PropsHumeur = { onClose: () => void; member?: Member; brouillon?: { current: BrouillonHumeur | null } }

export function MoodSheet(props: PropsHumeur) {
  const { state } = useHome()
  const who = props.member ? state.members.find((m) => m.id === props.member?.id) ?? props.member : state.me
  const jour = useJourLocal()
  return <SaisieHumeur key={who.id + jour} {...props} who={who} jour={jour} />
}

function SaisieHumeur({ onClose, who, jour, brouillon }: PropsHumeur & { who: Member; jour: string }) {
  const { state, run } = useHome()
  const mine = who.id === state.me.id
  const [historique, ouvrir] = useState(false)
  const current = isToday(who.mood_at) ? who.mood : null
  // Une interruption par widget garde la saisie en mémoire pour cette personne et ce jour seulement.
  const b = brouillon?.current
  const reprise = b && b.membre === who.id && b.jour === jour && b.date === who.mood_at ? b : null
  const [mood, setMood] = useState<string | null>(reprise ? reprise.mood : current)
  const [note, setNote] = useState(reprise ? reprise.note : current ? (who.mood_note ?? '') : '')
  useLayoutEffect(() => {
    if (brouillon) brouillon.current = null
  }, [brouillon])
  useAvantWidget(() => {
    if (brouillon && jour === todayKey()) brouillon.current = { membre: who.id, jour, date: who.mood_at, mood, note }
  })
  const [busy, setBusy] = useState(false)

  const save = async () => {
    if (busy || jour !== todayKey()) return
    setBusy(true)
    const ok = await run((api) => api.setMood(who.id, mood, mood ? note.trim() || null : null, mine ? jour : undefined))
    setBusy(false)
    if (ok) {
      success()
      if (mood) humeurEnVol(null, mood, 16)
      onClose()
    }
  }

  if (mine && historique) return <MesHumeurs jour={jour} retour={() => ouvrir(false)} onClose={onClose} choix={(h, changer, attente) => <ChoixHumeur mood={h} setMood={changer} busy={attente} />} />

  return (
    <Sheet title={mine ? 'Comment te sens\u2011tu aujourd’hui\u00A0?' : `Humeur ${elideDe(who.display_name)}`} onClose={onClose}>
      {mine && <button type="button" disabled={busy} onClick={() => ouvrir(true)} className="presse mx-auto mb-2 flex min-h-11 items-center gap-2 rounded-full bg-teinte-doux px-4 text-note font-bold text-teinte-fonce"><History size={17}/>Historique<ChevronRight size={16}/></button>}
      <UneLigne className="text-center text-sous text-brume">{mine ? 'Partage ton humeur avec tes proches, même sans dire un mot.' : `${who.display_name} n’a pas de téléphone : dis à la famille comment ${sujet({ prenom: who.display_name, avatar: who.avatar })} va aujourd’hui.`}</UneLigne>
      <ChoixHumeur mood={mood} setMood={setMood} busy={busy} />
      <input enterKeyHint="done" className="champ mt-4 bg-carte!" placeholder={'Envie d’en dire un peu plus\u00A0?'} maxLength={80} disabled={busy || (!mood && !!current)} value={note} onChange={(e) => setNote(e.target.value)} />
      <Btn className="mt-4" onClick={save} disabled={busy} manque={!mood && !current ? (mine ? 'ton humeur' : 'son humeur') : null}>
        {!mood && current ? 'Effacer l’humeur' : mine ? 'Partager mon humeur' : 'Partager son humeur'}
      </Btn>
      {mine && <p className="mt-2 text-center text-legende text-brume">Après minuit, ton humeur et ton petit mot restent dans ton historique privé.</p>}
    </Sheet>
  )
}

function ChoixHumeur({ mood, setMood, busy }: { mood: string | null; setMood: (v: string | null) => void; busy: boolean }) {
  return (
      <div className="mt-4 grid grid-cols-4 gap-2">
        {MOODS.map((m) => {
          const on = mood === m.key
          return (
            <button
              key={m.key}
              disabled={busy}
              onClick={(e) => {
                select()
                if (!on) humeurEnVol(e.currentTarget, m.key, 7)
                rebond(e.currentTarget.querySelector('[data-smiley]'))
                setMood(on ? null : m.key)
              }}
              aria-pressed={on}
              className={`presse flex flex-col items-center gap-1 rounded-groupe pb-2.5 pt-2 ${on ? 'bg-teinte-doux ring-2 ring-teinte' : 'bg-carte'}`}
            >
              <span className="flex h-14 w-14 items-center justify-center">
                {/* choisie, elle se soulève un peu (la relecture du 6 déc.) */}
                <span className={`inline-flex transition-transform duration-200 ease-out motion-reduce:transition-none ${on ? '-translate-y-0.5 scale-110' : ''}`}>
                  <span data-smiley className="inline-flex"><Smiley mood={m.key} size={44} /></span>
                </span>
              </span>
              <span className={`flex min-h-[30px] items-center px-1 text-center text-legende leading-[15px] ${on ? 'font-semibold text-teinte-fonce' : 'font-medium text-encre'}`}>{m.label}</span>
            </button>
          )
        })}
      </div>
  )
}

// ───────── Photo surprise / petit mot au mur ─────────

type SouvenirMaison = { photo: Blob; compteur: number; changer: () => void; accrocher: (blob: Blob, partager: boolean) => Promise<void> }

/** Le défi : `depart`, la photo du jour sur laquelle on ouvre ; `onEnvoyer`, une photo à toute la famille, le défi relevé. */
export function ComposeSheet({ onClose, challenge, startWith = 'photo', souvenir, depart, relever = false, onRepondre, onEnvoyer }: { onClose: () => void; challenge?: string; startWith?: 'photo' | 'mot'; souvenir?: SouvenirMaison; depart?: string; /** « Je relève », sur le widget : l'appareil photo s'ouvre tout de suite */ relever?: boolean; /** répondre à celui qui a pris la photo */ onRepondre?: (to: string) => void; onEnvoyer?: () => void }) {
  const { state, run, toast, api, ecrire, reload } = useHome()
  // la photo d'origine ; celle qu'on montre est filtrée, les stickers sont collés au moment d'envoyer
  const [orig, setOrig] = useState<Blob | null>(souvenir?.photo ?? null)
  const [shown, setShown] = useState<Blob | null>(souvenir?.photo ?? null)
  const [ratio, setRatio] = useState(souvenir ? 1 : 4 / 3)
  const [f, setF] = useState<FiltreKey>('aucun')
  const [vignettes, setVignettes] = useState<Record<FiltreKey, string> | null>(null)
  const [stickers, setStickers] = useState<Sticker[]>([])
  const [sel, setSel] = useState<number | null>(null)
  const [tray, setTray] = useState(false)
  const [fr, setFr] = useState<string | undefined>()
  const [onglet, setOnglet] = useState<'filtres' | 'cadres'>(souvenir ? 'cadres' : 'filtres')
  const [vCadres, setVCadres] = useState<Record<string, string> | null>(null)
  const hist = useRef<EditionPhoto[]>([])
  const [histN, setHistN] = useState(0)
  const [undoN, setUndoN] = useState(0)
  const verrou = useRef(false)
  const gesteAvant = useRef<EditionPhoto | null>(null)
  const [gesteEnCours, setGesteEnCours] = useState(false)
  const [traitement, setTraitement] = useState(false)
  const [message, setMessage] = useState('')
  const vivant = useRef(true)
  const photoVersion = useRef(0)
  useEffect(() => {
    vivant.current = true
    return () => { vivant.current = false; photoVersion.current++ }
  }, [])
  const erreurPhoto = (texte: string) => {
    if (challenge || souvenir) setMessage(texte)
    else toast(texte, 'err')
  }
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  // le défi va aussi dans le fil (comme avant) ; on peut le garder dans le défi du jour seulement (Elisa, 29 nov.)
  const [dansFil, setDansFil] = useState(!souvenir)
  // et sur les widgets de la famille, « Photos et dessins » (Elisa, 12 déc. : « pouvoir partager dans le widget ») : oui, tant
  // qu'on n'a pas dit non (25 déc. : le widget est fait pour elles) ; le dernier choix est gardé sur ce téléphone
  const [surWidget, setSurWidget] = useState(surWidgets)
  const choisirWidget = (on: boolean) => {
    setSurWidget(on)
    choisirSurWidgets(on)
  }
  const [releve, setReleve] = useState(false)
  const [confirmation, setConfirmation] = useState(false)
  const editionBloquee = busy || traitement || confirmation
  const outilsBloques = editionBloquee || gesteEnCours
  useEffect(() => {
    if (!confirmation) return
    const t = window.setTimeout(() => {
      setOrig(null)
      setShown(null)
      setTray(false)
      setConfirmation(false)
      hist.current = []
      setHistN(0)
    }, 1100)
    return () => window.clearTimeout(t)
  }, [confirmation])
  // le défi se relève en photo, et seulement en photo (Elisa, 27 novembre : « ne pas mettre le petit mot »)
  const duJour = challenge ? state.moments.filter((m) => !m.reply_to && m.challenge === challenge && isToday(m.created_at)) : []
  const dejaFait = releve || duJour.some((m) => m.member_id === state.me.id)
  const gainPhoto = gainPrevu(state.starLog, state.me.id, 'moment')
  // les photos du jour de toute la famille, défis gardés hors du fil compris : on les regarde ici, et on les aime
  // (celle qu'on a touchée, dans une notification, même si sa journée est passée)
  const photos = challenge ? photosDuJour(state.moments, Date.now(), depart) : []
  const ontReleve = [...new Set(duJour.map((m) => m.member_id).filter((id) => id !== state.me.id))]
    .map((id) => state.members.find((x) => x.id === id))
    .filter((m): m is Member => !!m)
  const camera = useRef<HTMLInputElement>(null)
  const gallery = useRef<HTMLInputElement>(null)
  const preview = useMemo(() => (shown ? URL.createObjectURL(shown) : null), [shown])
  // une nouvelle photo (pas un filtre) : elle se pose et se révèle
  const cleOrig = useMemo(() => Math.random().toString(36).slice(2), [orig])
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview])
  // la feuille des stickers : 1000 de large, la hauteur suit la photo
  const SW = 1000
  const SH = Math.round(SW / ratio)
  // Les miniatures montrent le vrai rendu du filtre, même après une annulation.
  // Une génération ancienne ne doit jamais remplacer celle de la photo courante.
  useEffect(() => {
    if (!shown || onglet !== 'cadres' || tray) return
    let actif = true
    chargerImage(shown)
      .then((im) => vignettesCadres(SW, SH, im, 90).finally(() => URL.revokeObjectURL(im.src)))
      .then((v) => { if (actif) setVCadres(v) })
      .catch(() => { if (actif) setVCadres(null) })
    return () => { actif = false }
  }, [shown, SH, onglet, tray])
  useEffect(() => {
    if (!souvenir?.photo) return
    let actif = true
    vignettesFiltres(souvenir.photo).then((v) => { if (actif) setVignettes(v) }).catch(() => {})
    return () => { actif = false }
  }, [souvenir?.photo])
  const calquePhoto = useRef<HTMLDivElement>(null)
  const derniereEdition = useRef({ orig, shown, fr })
  useEffect(() => {
    const avant = derniereEdition.current
    derniereEdition.current = { orig, shown, fr }
    if ((!challenge && !souvenir) || !orig || avant.orig !== orig || (avant.shown === shown && avant.fr === fr)) return
    const el = calquePhoto.current
    if (!el || !el.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let actif = true
    let anim: Animation | undefined
    // Attendre que la nouvelle image soit décodée : pas de clignotement au changement de filtre.
    const image = el.querySelector('img')
    const jouer = () => {
      if (!actif) return
      anim = el.animate([{ opacity: .83 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' })
    }
    if (avant.shown !== shown && image?.decode) void image.decode().then(jouer, () => {})
    else jouer()
    return () => { actif = false; anim?.cancel() }
  }, [challenge, souvenir?.photo, orig, shown, fr])
  // Tout tient dans la feuille, sans défiler (Elisa, 28 novembre : « tout doit tenir dans une page ») : la photo prend la
  // hauteur qui reste une fois placés le défi, les outils et la légende ; le bouton d'envoi reste en bas de la feuille.
  const cadrePhoto = useRef<HTMLDivElement>(null)
  const [hPhoto, setHPhoto] = useState<number | null>(null)
  const grille = useRef(124)
  const [hGrille, setHGrille] = useState(124)
  useLayoutEffect(() => {
    const el = cadrePhoto.current
    const boite = el?.closest('.overflow-y-auto') as HTMLElement | null
    const contenu = boite?.firstElementChild as HTMLElement | null
    if (!preview || !el || !boite || !contenu) return
    if (hPhoto === null) boite.scrollTop = 0
    const ajuster = () => {
      // pendant la légende (clavier ouvert), la photo garde sa taille : plus de « machine à laver »
      const champ = document.activeElement
      if (document.documentElement.classList.contains('kb-ouvert') || (champ instanceof HTMLElement && champ.matches('input, textarea') && boite.contains(champ))) return
      const cs = getComputedStyle(boite)
      const dispo = boite.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
      const reste = contenu.offsetHeight - el.offsetHeight
      const largeur = boite.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
      if (tray) {
        // les stickers ouverts : la photo garde exactement sa taille ; les stickers prennent la place qui reste
        const libre = dispo - contenu.offsetHeight
        const g = Math.round(Math.min(280, Math.max(96, grille.current + libre)))
        if (Math.abs(g - grille.current) >= 2) {
          grille.current = g
          setHGrille(g)
        }
        return
      }
      const h = Math.floor(Math.max(170, Math.min(dispo - reste, Math.max(1, largeur - 54) / ratio)))
      setHPhoto((x) => (x !== null && Math.abs(x - h) < 3 ? x : h))
    }
    ajuster()
    const ro = new ResizeObserver(ajuster)
    ro.observe(boite)
    ro.observe(contenu)
    let timer: number | undefined
    const quitte = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(ajuster, 340)
    }
    boite.addEventListener('focusout', quitte)
    return () => {
      ro.disconnect()
      window.clearTimeout(timer)
      boite.removeEventListener('focusout', quitte)
    }
  }, [preview, ratio, tray])

  const pick = async (file: File | undefined, depuisViseur = false): Promise<boolean> => {
    if (!file || !vivant.current || verrou.current || gesteAvant.current) return false
    verrou.current = true
    setTraitement(true)
    setMessage('')
    const version = ++photoVersion.current
    const courant = () => vivant.current && version === photoVersion.current
    try {
      const blob = depuisViseur ? file : await compressImage(file)
      const img = await chargerImage(blob)
      const nouveauRatio = img.naturalWidth / img.naturalHeight
      URL.revokeObjectURL(img.src)
      if (!courant()) return false
      // Le viseur reste au-dessus pendant que cette feuille prend sa taille finale.
      flushSync(() => {
        setHPhoto(null)
        setOnglet('filtres')
        setRatio(nouveauRatio)
        setOrig(blob)
        setShown(blob)
        setF('aucun')
        setFr(undefined)
        setVCadres(null)
        setVignettes(null)
        setStickers([])
        hist.current = []
        setHistN(0)
        setSel(null)
      })
      if (depuisViseur) {
        const image = calquePhoto.current?.querySelector('img')
        if (!image) throw new Error('IMAGE_ILLISIBLE')
        await attendrePhoto(image)
        await attendreAffichagePhoto()
      }
      if (!courant()) return false
      window.setTimeout(() => {
        if (courant()) vignettesFiltres(blob).then((v) => courant() && setVignettes(v)).catch(() => courant() && setVignettes(null))
      }, 120)
      return true
    } catch (e) {
      if (courant()) {
        // Le viseur reste ouvert pour réessayer. Ne pas conserver une prise refusée derrière lui.
        if (depuisViseur) {
          setOrig(null)
          setShown(null)
          setHPhoto(null)
        } else erreurPhoto(errorText(e))
      }
      return false
    } finally {
      verrou.current = false
      if (courant()) setTraitement(false)
    }
  }
  // l'appareil photo de Nidoo (le défi posé sur l'image), sans photothèque : le défi se relève sur le moment
  const releverDefi = async () => {
    const r = await prendrePhoto({ titre: 'Défi du jour', consigne: challenge, galerie: false, preparerPhoto: (file) => pick(file, true) })
    if (r === 'natif') camera.current?.click()
  }
  // « Je relève », sur le widget : une seule fois, et pas si c'est déjà fait (Elisa, 27 déc. : « le bouton marche pas très bien »)
  const directe = useRef(relever)
  useEffect(() => {
    if (!directe.current || !challenge || dejaFait) return
    // (la feuille arrive d'abord : l'appareil se pose dessus, et on y revient en le fermant)
    const t = window.setTimeout(() => { directe.current = false; void releverDefi() }, 380)
    return () => window.clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const edition = (): EditionPhoto | null => shown ? { f, fr, stickers, shown } : null
  const snap = (avant = edition()) => {
    if (!avant) return
    memoriserEdition(hist.current, avant)
    setHistN(hist.current.length)
  }
  const filtrer = async (k: FiltreKey) => {
    if (!orig || k === f || verrou.current || gesteAvant.current) return
    verrou.current = true
    setTraitement(true)
    setMessage('')
    const avant = edition()
    const version = photoVersion.current
    try {
      const resultat = await photoFinale(orig, k)
      if (!vivant.current || version !== photoVersion.current) return
      snap(avant)
      setShown(resultat)
      setF(k)
      setSel(null)
    } catch (e) {
      if (vivant.current) erreurPhoto(errorText(e))
    } finally {
      verrou.current = false
      if (vivant.current) setTraitement(false)
    }
  }
  const cadrer = (k?: string) => {
    if (k === fr || verrou.current || gesteAvant.current) return
    snap()
    setFr(k)
    setSel(null)
    setMessage('')
  }
  const annuler = () => {
    if (verrou.current || gesteAvant.current) return
    const h = hist.current.pop()
    if (!h) return
    select()
    setF(h.f)
    setFr(h.fr)
    setStickers(h.stickers)
    setShown(h.shown)
    setSel(null)
    setHistN(hist.current.length)
    setUndoN((n) => n + 1)
    setMessage('')
  }
  const addSticker = (key: string, t?: string, c?: number) => {
    if (verrou.current || gesteAvant.current) return
    if (stickers.length >= MAX_STICKERS) return erreurPhoto('Ta photo est couverte de stickers !')
    snap()
    setStickers([...stickers, nouveauSticker(key, SW, SH, stickers.length, t, c)])
    setSel(stickers.length)
    setTray(false)
    setMessage('')
  }
  const retirerPhoto = () => {
    if (verrou.current || gesteAvant.current || confirmation) return
    tap()
    photoVersion.current++
    setOrig(null)
    setShown(null)
    setStickers([])
    setTray(false)
    setSel(null)
    setVignettes(null)
    setVCadres(null)
    hist.current = []
    setHistN(0)
    setMessage('')
  }
  // la photo qui part sur les widgets de la famille : elle s'envole vers le haut, avec un « fiouu »
  const lancerVersWidgets = (blob: Blob) => {
    envol()
    window.setTimeout(() => tap(), 180)
    photoEnVol(cadrePhoto.current, blob)
  }
  const send = async () => {
    if (verrou.current || gesteAvant.current || (challenge && (dejaFait || !orig))) return
    verrou.current = true
    setBusy(true)
    setMessage('')
    try {
      const blob = orig ? await photoFinale(orig, f, stickers, fr) : undefined
      if (souvenir && blob) {
        await souvenir.accrocher(blob, dansFil)
        if (vivant.current) { success(); onClose() }
        return
      }
      const payload = { blob, body, challenge, horsFil: !!challenge && !dansFil, widget: !!blob && (!!challenge || surWidget) }
      if (challenge) {
        // On confirme seulement après l'écriture réelle. Un rafraîchissement réseau raté
        // ne doit pas inviter à publier une seconde fois une photo déjà enregistrée.
        await ecrire(() => api.postMoment(state.family.id, state.me.id, payload))
        void reload().catch(() => undefined)
        if (vivant.current) {
          success()
          if (payload.widget && blob) lancerVersWidgets(blob)
          setReleve(true)
          setConfirmation(true)
          setSel(null)
          return
        }
      } else {
        const ok = await run((a) => a.postMoment(state.family.id, state.me.id, payload), blob ? (payload.widget ? undefined : 'Photo partagée avec la famille') : 'Petit mot partagé')
        if (ok && vivant.current) {
          success()
          // la photo s'envole (au-dessus de tout : elle continue son vol pendant que la feuille se ferme)
          if (payload.widget && blob) lancerVersWidgets(blob)
          onClose()
        }
      }
    } catch (e) {
      if (vivant.current) erreurPhoto(errorText(e))
    } finally {
      verrou.current = false
      if (vivant.current) setBusy(false)
    }
  }

  return (
    <Sheet
      title={souvenir ? 'Un souvenir dans la maison 📸' : challenge ? (photos.length && !preview ? 'Les photos du jour' : 'Défi du jour') : startWith === 'mot' ? 'Petit mot' : 'Photo surprise'}
      onClose={souvenir ? () => { if (!verrou.current) onClose() } : onClose}
      tall={!!preview}
      contenuStable
      footer={
        preview ? (
          <>
            {/* où va la photo : dans le fil (défi du jour, souvenir), et sur les widgets de la famille */}
            {/* le temps de choisir des stickers, elle laisse sa place au plateau : la photo ne bouge pas (Elisa, 12 déc. :
                « ici ça saute beaucoup ») */}
            {!tray && <div className="defi-photo-partage mb-2.5 rounded-[18px] bg-carte shadow-carte">
              {(souvenir || (challenge && state.defiHorsFil)) && (
                <div className="flex items-center gap-3 py-2 pl-3.5 pr-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sous font-semibold">{souvenir ? 'Publier dans le fil familial' : 'Publier aussi dans le fil'}</span>
                    <span className="block text-note text-brume">{souvenir ? (dansFil ? 'Dans la maison et dans le fil' : 'Uniquement dans la maison') : dansFil ? 'La famille pourra y revenir' : 'Sinon, 24 h dans les photos du jour'}</span>
                  </span>
                  <Switch on={dansFil} label="Publier aussi dans le fil" disabled={outilsBloques} onChange={setDansFil} />
                </div>
              )}
              {/* (le défi est toujours dans les photos du jour, et le widget montre la même chose : une seule question, le fil —
                  Elisa, 25 déc.) */}
              {!souvenir && !challenge && (
                <div className="flex items-center gap-3 py-2 pl-3.5 pr-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sous font-semibold">Sur les widgets</span>
                    <span className="block text-note text-brume">{surWidget ? 'Elle s’affiche aussi sur « Photos et dessins », chez ta famille' : 'Seulement dans l’appli'}</span>
                  </span>
                  <Switch on={surWidget} label="Mettre la photo sur les widgets de la famille" disabled={outilsBloques} onChange={choisirWidget} />
                </div>
              )}
            </div>}
            {message && <p role="status" className="mb-2 text-center text-note font-semibold text-peche-fonce">{message}</p>}
            {souvenir ? <Btn onClick={send} disabled={outilsBloques || !orig}>{busy ? 'Accrochage…' : 'Accrocher dans la maison'}</Btn> : challenge ? (
              <button type="button" onClick={send} disabled={outilsBloques || dejaFait || !orig}
                className={`defi-photo-envoyer flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-corps font-bold text-white transition-colors duration-200 motion-reduce:transition-none ${confirmation ? 'bg-vert-fonce' : 'ios-primary disabled:opacity-60'}`}>
                {confirmation ? <span role="status" className="flex items-center gap-2"><Check className="defi-photo-coche" size={21} strokeWidth={3} /> Défi relevé</span> : busy ? 'Envoi…' : dejaFait ? 'Défi déjà relevé' : 'Relever le défi'}
              </button>
            ) : <Btn onClick={send} disabled={outilsBloques || !orig}>{busy ? 'Envoi…' : 'Envoyer à la famille'}</Btn>}
          </>
        ) : undefined
      }
    >
      {challenge && !preview && photos.length > 0 && (
        <>
          <PhotosDuJour photos={photos} depart={depart} onRepondre={onRepondre} />
          <div className="mt-4 flex items-center gap-3 rounded-[22px] bg-linear-to-br from-[#F6F2FF] to-[#E7DEFF] py-3 pl-3 pr-4">
            <Art name="picto-photo" size={48} />
            <span className="min-w-0 flex-1">
              <span className="block text-note font-bold text-teinte-fonce">{dejaFait ? 'Défi du jour relevé' : 'Défi du jour'}</span>
              <span className="block text-sous font-bold leading-snug text-encre">{dejaFait ? 'Rendez-vous demain pour le prochain\u00A0!' : challenge}</span>
            </span>
            {dejaFait
              ? <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-vert text-white" aria-hidden="true"><Check size={16} strokeWidth={3.2} /></span>
              : gainPhoto > 0 && <span className="flex shrink-0 items-center gap-1 text-note font-bold text-teinte-fonce">+{gainPhoto} <Art name="picto-etoile" size={15} /></span>}
          </div>
        </>
      )}
      {challenge && !preview && !photos.length && (
        <div className="relative overflow-hidden rounded-[26px] bg-linear-to-br from-[#F6F2FF] via-[#EFE9FF] to-[#E7DEFF] px-5 pb-5 pt-4 text-center">
          <div className="flex min-h-5 items-center justify-end">
            {dejaFait ? (
              <span className="flex items-center gap-1 text-note font-bold text-teinte-fonce">
                <Check size={14} strokeWidth={3} /> Relevé
              </span>
            ) : gainPhoto > 0 && (
              <span className="flex items-center gap-1 text-note font-bold text-teinte-fonce">
                +{gainPhoto} <Art name="picto-etoile" size={15} />
              </span>
            )}
          </div>
          {/* de temps en temps, l'appareil « prend la photo » : un éclair sur son objectif */}
          <span className="anim-flotte relative mx-auto mt-1 block w-[84px]">
            <Art name="picto-photo" size={84} />
            {!dejaFait && <span className="appareil-flash" aria-hidden="true" />}
          </span>
          <p className="mx-auto mt-2 max-w-[300px] font-rond text-titre2 text-encre">{challenge}</p>
          {/* un défi par jour et par personne (Elisa, 4 déc.) : relevé, on attend celui de demain */}
          <p className="mx-auto mt-1.5 max-w-[280px] text-sous text-encre/70">{dejaFait ? 'Rendez-vous demain pour le prochain défi !' : 'Une photo prise maintenant, là où tu es.'}</p>
          {ontReleve.length > 0 && (
            <div className="mt-2.5 flex items-center justify-center gap-2">
              {(
                <span className="flex">
                  {ontReleve.slice(0, 3).map((m, k) => (
                    <span key={m.id} className="flex shrink-0 rounded-full ring-2 ring-white" style={{ marginLeft: k ? -8 : 0 }}>
                      <Avatar m={m} size={26} />
                    </span>
                  ))}
                </span>
              )}
              <span className="text-note font-semibold text-encre/75">
                {ontReleve.length === 1 ? `${ontReleve[0].display_name} l’a relevé` : ontReleve.length === 2 ? `${ontReleve[0].display_name} et ${ontReleve[1].display_name} l’ont relevé` : `${ontReleve[0].display_name} et ${ontReleve.length - 1} autres l’ont relevé`}
              </span>
            </div>
          )}
        </div>
      )}
      {souvenir && <div className="mb-2 flex items-center justify-between gap-2 text-note font-semibold text-brume"><span>Photos accrochées</span><span className="tabular-nums">{souvenir.compteur} / 5</span></div>}
      {challenge && preview && (
        <div className="mb-2.5 flex items-start gap-2 rounded-[18px] bg-teinte-doux py-2 pl-2 pr-3">
          <span className="shrink-0"><Art name="picto-photo" size={28} /></span>
          <p className="min-w-0 flex-1 whitespace-normal [overflow-wrap:anywhere] text-sous font-semibold leading-snug">{challenge}</p>
        </div>
      )}
      {!preview && message && <p role="status" className="mt-2 text-center text-note font-semibold text-peche-fonce">{message}</p>}
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void pick(e.target.files?.[0]).then(() => (e.target.value = ''))} />
      <input ref={gallery} type="file" accept="image/*" hidden onChange={(e) => void pick(e.target.files?.[0]).then(() => (e.target.value = ''))} />

      {preview ? (
        <>
          <div className={souvenir ? "relative mx-auto" : "relative mx-auto -translate-x-6"} style={hPhoto ? { width: Math.round(hPhoto * ratio), maxWidth: 'calc(100% - 54px)' } : { width: `min(calc(100% - 54px), calc(40vh * ${ratio}))` }}>
          <div
            ref={cadrePhoto}
            key={cleOrig}
            className="relative mx-auto overflow-hidden rounded-groupe bg-remplissage shadow-[0_0_0_6px_#fff,0_3px_8px_rgba(36,16,110,0.075)]"
            style={{ aspectRatio: `${ratio}`, width: '100%' }}
            onPointerDown={() => {
              if (editionBloquee) return
              setSel(null)
              setTray(false)
            }}
          >
            <div ref={calquePhoto} className="pointer-events-none absolute inset-0">
              <img src={preview} alt="Aperçu de la photo" className="tirage-image absolute inset-0 h-full w-full object-cover" />
              {fr && <CadreCanvas fr={fr} W={SW} H={SH} />}
            </div>
            <StickerStage
              W={SW}
              H={SH}
              k={stickers}
              setK={setStickers}
              sel={sel}
              setSel={setSel}
              disabled={editionBloquee}
              begin={() => { gesteAvant.current = edition(); setGesteEnCours(true) }}
              end={(changed) => {
                if (changed && gesteAvant.current) snap(gesteAvant.current)
                gesteAvant.current = null
                setGesteEnCours(false)
              }}
            />
          </div>
          {/* La poubelle est à côté de la photo, pas sur le cadre décoratif. */}
          {!souvenir && <button type="button" onClick={retirerPhoto} disabled={outilsBloques}
            className="defi-photo-retirer absolute right-[-51px] top-0 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-carte text-encre shadow-carte ring-1 ring-trait disabled:opacity-35"
            aria-label="Retirer la photo">
            <Trash2 size={18} strokeWidth={2.2} />
          </button>}
          </div>
          {souvenir && <button type="button" disabled={outilsBloques} onClick={() => (tap(), souvenir.changer())} className="presse mx-auto mt-2 block min-h-11 px-3 text-note font-bold text-teinte-fonce">Changer la photo</button>}
          {/* les outils, sur une seule rangée : filtres, cadres, stickers ; puis leurs choix */}
          <div className="defi-photo-outils mt-2.5 grid items-center" role="group" aria-label="Décorer la photo">
            {(
              [
                ['filtres', 'Filtres', <SlidersHorizontal key="f" size={16} strokeWidth={2.4} />],
                ['cadres', 'Cadres', <Frame key="c" size={16} strokeWidth={2.4} />],
                ['stickers', 'Stickers', <StickerIcon key="s" size={16} strokeWidth={2.4} />],
              ] as const
            ).map(([k, label, icone]) => {
              const on = k === 'stickers' ? tray : !tray && onglet === k
              return (
                <button
                  key={k}
                  onClick={() => {
                    select()
                    setSel(null)
                    if (k === 'stickers') setTray(!tray)
                    else {
                      setTray(false)
                      setOnglet(k)
                    }
                  }}
                  disabled={outilsBloques}
                  aria-pressed={on}
                  className={`presse btn-fondu flex h-11 min-w-0 items-center justify-center rounded-full font-semibold ${on ? 'bg-teinte text-white' : 'bg-carte text-encre shadow-carte'}`}
                >
                  {/* l'onglet choisi : son icône saute, le violet arrive en douceur */}
                  <span key={String(on)} className={`defi-photo-icone flex shrink-0 ${on ? 'icone-saute' : ''}`} aria-hidden="true">{icone}</span>
                  <span className="whitespace-nowrap">{label}</span>
                </button>
              )
            })}
            <button type="button" onClick={annuler}
              disabled={!histN || outilsBloques}
              className="presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-carte text-teinte-fonce shadow-carte disabled:bg-remplissage disabled:text-brume"
              aria-label="Annuler la dernière modification">
              <Undo2 key={undoN} size={18} strokeWidth={2.4} className={undoN ? 'defi-photo-undo' : ''} />
            </button>
          </div>
          {tray ? (
            <fieldset disabled={outilsBloques} className="min-w-0 border-0 p-0"><StickerTray onPick={addSticker} onClose={() => setTray(false)} hauteurGrille={hGrille} sansTitre /></fieldset>
          ) : onglet === 'filtres' ? (
            <FilterRow f={f} setF={(k) => void filtrer(k)} vignettes={vignettes} busy={outilsBloques} editeur={!!challenge || !!souvenir} />
          ) : (
            <CadreRow fr={fr} setFr={cadrer} vignettes={vCadres} busy={outilsBloques} editeur={!!challenge || !!souvenir} />
          )}
          {/* la légende s'efface le temps de choisir des stickers : la photo garde sa place */}
          {!souvenir && !tray && <input
            className="champ mt-1.5 py-[11px]!"
            maxLength={280}
            placeholder={challenge ? 'Ajoute une légende (facultatif)' : 'Ajoute une légende'}
            value={body}
            disabled={editionBloquee}
            onChange={(e) => setBody(e.target.value)}
            enterKeyHint="done"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                e.currentTarget.blur()
              }
            }}
          />}
        </>
      ) : challenge ? (
        <>
            {!dejaFait && (
              <Btn
                className="defi-photo-prendre mt-4"
                disabled={traitement}
                onClick={() => (tap(), void releverDefi())}
              >
                <span className="flex items-center justify-center gap-2">
                  <Camera size={21} strokeWidth={2.3} /> Prendre la photo
                </span>
              </Btn>
            )}
            {/* le défi relevé : une photo quand on veut, pour tout le monde */}
            {dejaFait && !confirmation && onEnvoyer && (
              <Btn kind="teinte" className="mt-4" onClick={() => (tap(), onEnvoyer())}>
                <span className="flex items-center justify-center gap-2"><Camera size={21} strokeWidth={2.3} /> Envoyer une photo à la famille</span>
              </Btn>
            )}
        </>
      ) : (
        <>
          <div className="groupe">
            <button
              onClick={async () => {
                // l'appareil photo de Nidoo (le défi posé sur l'image). Le défi se relève sur le moment : pas de
                // photothèque (Elisa, 27 novembre : « ne pas pouvoir importer de photo dans le défi du jour »)
                const r = await prendrePhoto({ titre: challenge ? 'Défi du jour' : 'Photo surprise', consigne: challenge, galerie: !challenge, preparerPhoto: (file) => pick(file, true) })
                if (r === 'galerie' && !challenge) gallery.current?.click()
                else if (r === 'natif') camera.current?.click()
              }}
              className={`presse-ligne flex h-[52px] w-full items-center gap-3 px-4 text-corps text-teinte ${challenge ? '' : 'border-b border-trait'}`}
            >
              <Camera size={22} /> Prendre une photo
            </button>
            {!challenge && (
              <button onClick={() => gallery.current?.click()} className="presse-ligne flex h-[52px] w-full items-center gap-3 px-4 text-corps text-teinte">
                <Images size={22} /> Choisir dans la photothèque
              </button>
            )}
          </div>
        </>
      )}
      {/* la légende de la photo, ou le petit mot (pas pour le défi : une photo, rien d'autre) */}
      {!challenge && !preview && (
        <>
          <textarea
            className="champ mt-3 resize-none"
            rows={3}
            maxLength={280}
            placeholder="Ou écris juste un petit mot à toute la famille"
            value={body}
            disabled={editionBloquee}
            onChange={(e) => setBody(e.target.value)}
            ref={(el) => {
              // le clavier dès l'ouverture, sans faire sauter la page de dessous
              if (el && startWith === 'mot' && !el.dataset.pose) {
                el.dataset.pose = '1'
                el.focus({ preventScroll: true })
              }
            }}
          />
          <Btn className="mt-3" onClick={send} disabled={busy || !body.trim()}>
            {busy ? 'Envoi…' : 'Envoyer à la famille'}
          </Btn>
        </>
      )}
    </Sheet>
  )
}

// ───────── Attentions reçues ─────────

/** Le temps de voir ce qu'on vient de rendre : le bisou s'envole et arrive, le cœur passe de l'un à l'autre. */
const RENDU_MS = 4200

export function Incoming({ dessinPrioritaire, onClose }: { dessinPrioritaire?: string; onClose?: () => void }) {
  const { state, run } = useHome()
  const [reply, setReply] = useState<string | null | undefined>(undefined)
  const [enCours, setEnCours] = useState(false)
  // le geste qu'on vient de rendre reste un instant : on se voit s'enlacer, les cœurs s'envolent, puis le suivant
  const [rendu, setRendu] = useState<Thought | null>(null)
  const [prete, setPrete] = useState<string | null>(null)
  const verrou = useRef(false)
  const retourScene = useRef<{ id: string; n: number } | null>(null)
  const drawings = useUnseenDrawings(state)
  const file = attentionsEnAttente(state.thoughts, drawings, state.me.id, dessinPrioritaire)
  const premiere = file[0]
  const restant = file.length - 1
  const t = rendu ?? (premiere?.kind === 'geste' ? premiere.item : undefined)
  const id = t?.id
  const kind = t?.kind
  useEffect(() => {
    if (id && kind) feel(kind)
  }, [id, kind])
  // le geste suivant est déjà prêt quand on y arrive
  const apres = file.find((x) => x.kind === 'geste' && x.item.id !== id)
  const deApres = apres?.kind === 'geste' ? state.members.find((m) => m.id === apres.item.from_member) : undefined
  useEffect(() => {
    if (!deApres) return
    const x = window.setTimeout(() => prechaufferScene(deApres, state.me), 1500)
    return () => window.clearTimeout(x)
  }, [deApres?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const sheet = reply !== undefined && <DrawSheet to={reply} onClose={() => {setReply(undefined); onClose?.()}} />
  if (!t) {
    const d = premiere?.kind === 'dessin' ? premiere.item : undefined
    if (!d || reply !== undefined) return sheet || null
    return (
      <IncomingDrawing
        key={d.id}
        d={d}
        more={restant}
        onLater={onClose}
        onSeen={() => {
          markDrawingsSeen([d.id])
          if (!restant) onClose?.()
        }}
        onReply={() => {
          markDrawingsSeen([d.id])
          setReply(d.to_member ? d.from_member : null)
        }}
      />
    )
  }
  const from = state.members.find((m) => m.id === t.from_member)
  const nom = from?.display_name ?? 'Un proche'
  const art = `geste-${t.kind}`
  const dit = GESTE_DIT[t.kind], teinte = TEINTE_GESTE[rendu ? dit.retour : t.kind]
  // la scène suivante de ce que je lui envoie : la même s'ouvrira chez lui
  const suivante = retourScene.current?.id === t.id ? retourScene.current.n : from ? prochaineScene(state.thoughts, state.me.id, from.id, dit.retour) : 0
  retourScene.current = { id: t.id, n: suivante }
  // ce que je lui rends : c'est moi qui l'embrasse, moi qui pense à lui ; pour un câlin, chacun reste à sa place
  const retour = from && { k: dit.retour, n: suivante, ...(dit.retour === 'calin' ? { de: from, a: state.me } : { de: state.me, a: from }) }
  // rendre le geste (le même que le widget : un câlin pour un câlin, un bisou pour un bisou…), ou juste le regarder
  // Vu tout de suite, sans attendre le serveur (Elisa, 28 déc. : « c'est lent surtout ») : « Merci » ferme au toucher. Si ça
  // n'est pas passé, l'attention revient.
  const vu = (s: FamilyState): FamilyState => ({ ...s, thoughts: s.thoughts.map((x) => (x.id === t.id ? { ...x, seen_at: x.seen_at ?? new Date().toISOString() } : x)) })
  const avancer = async (rendre = false) => {
    if (verrou.current) return
    verrou.current = true
    if (!rendre) {
      void run((api) => api.markSeen([t.id]), undefined, vu, { relireApres: true })
      if (!restant) onClose?.()
      // (un double toucher ne passe pas aussi la suivante)
      window.setTimeout(() => (verrou.current = false), 350)
      return
    }
    setEnCours(true)
    setRendu(t)
    success()
    const debut = Date.now()
    try {
      const ok = await run(async (api) => {
        if (from) await api.sendThought(state.family.id, state.me.id, from.id, dit.retour, undefined, suivante)
        await api.markSeen([t.id])
      }, undefined, vu, { relireApres: true })
      if (ok) await new Promise((r) => setTimeout(r, Math.max(0, RENDU_MS - (Date.now() - debut))))
      if (ok && !restant) onClose?.()
    } finally {
      setRendu(null)
      verrou.current = false
      setEnCours(false)
    }
  }
  // une lettre se lit sur sa feuille ; trop longue, elle s'écrit aussi en entier dessous
  const dessous = t.message && (t.kind !== 'mot' || longueurDuMot(t.message) > MOT_MAX) ? t.message : null

  if (reply !== undefined) return sheet || null
  return (
    <div data-sortie="carte" className="absolute inset-0 z-40 flex items-center justify-center px-7" role="dialog" aria-modal="true" aria-label="Attention reçue">
      <div className="anim-fondu absolute inset-0 bg-black/35 backdrop-blur-md" />
      <Envol key={t.id} art={art} />
      <div className="anim-pop relative z-60 max-h-full w-full max-w-[330px] overflow-y-auto rounded-feuille bg-fond text-center shadow-[0_30px_80px_-20px_rgba(29,26,43,0.5)]">
        {/* la même scène que dans le widget « Câlins et bisous » et l'île dynamique, mais elle bouge (sceneVivante.tsx) */}
        <CadreScene teinte={teinte}>
          {(large) => from && retour ? (
            <div key={t.id}>
              <div className={`transition-opacity duration-500 ${rendu ? 'opacity-0' : ''}`}><SceneVivante large={large} s={{ k: t.kind, de: from, a: state.me, mot: t.message, n: sceneDe(t) }} onPret={() => setPrete(t.id)} /></div>
              {/* le temps que les personnages se préparent : l'image du geste, jamais un cadre vide */}
              <span aria-hidden="true" data-patient className={`envoi-geste ${prete === t.id ? 'opacity-0' : ''}`}><Art name={art} size={large * 0.34} /></span>
              {/* déjà prête derrière : elle commence quand on touche « Rendre » */}
              <div className={`absolute inset-0 transition-opacity duration-500 ${rendu ? '' : 'opacity-0'}`}><SceneVivante large={large} s={retour} joue={!!rendu} /></div>
            </div>
          ) : <span className="absolute inset-0 grid place-items-center"><Art name={art} size={110} /></span>}
        </CadreScene>
        {t.kind === 'mot' && !!t.message && !dessous && <p className="sr-only">« {t.message} »</p>}
        <div className="px-5 pb-4 pt-4">
          <p className="font-rond text-titre2">{rendu ? `Toi et ${nom}` : <>{nom} <span style={{ color: teinte.encre }}>{dit.fait}</span></>}</p>
          {dessous && !rendu && <p className="mt-3 max-h-40 overflow-y-auto rounded-[18px] bg-carte px-4 py-3 text-corps">« {dessous} »</p>}
          {rendu
            ? <p role="status" className="mt-4 flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-carte text-corps font-bold shadow-carte" style={{ color: teinte.encre }}><Check size={20} strokeWidth={3.2} aria-hidden="true" />{dit.rendu}</p>
            : from && <button type="button" disabled={enCours} onClick={() => void avancer(true)} className="presse mt-4 flex min-h-[52px] w-full items-center justify-center rounded-full px-5 text-corps font-bold text-white disabled:opacity-60" style={{ background: teinte.bouton }}>{dit.rendre}</button>}
          {/* le temps de se voir s'enlacer, le reste s'efface sans que la fenêtre bouge */}
          <div className={rendu ? 'invisible' : ''}>
            {from ? <div className={`mt-1 grid items-stretch ${onClose ? 'grid-cols-2 divide-x divide-trait' : 'grid-cols-1'}`}>
              <Btn kind="texte" disabled={enCours} onClick={() => void avancer()}>
                {restant > 0 ? `Suivant (${restant} de plus)` : `Merci, ${nom}`}
              </Btn>
              {onClose && <Btn kind="texte" onClick={onClose} disabled={enCours}>Revoir plus tard</Btn>}
            </div> : <div className="mt-2">
              <Btn disabled={enCours} onClick={() => void avancer()}>{restant > 0 ? `Suivant (${restant} de plus)` : 'Merci'}</Btn>
              {onClose && <Btn kind="texte" className="mt-1" onClick={onClose} disabled={enCours}>Revoir plus tard</Btn>}
            </div>}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Une ligne de la carte d'un événement : une icône, puis le texte. */
function Info({ icone, children, fleche, dernier }: { icone: React.ReactNode; children: React.ReactNode; fleche?: boolean; dernier?: boolean }) {
  return (
    <div className="flex items-start gap-3 pl-4">
      <span className="mt-[13px] flex h-[22px] w-[22px] shrink-0 items-center justify-center text-teinte">{icone}</span>
      <div className={`flex min-w-0 flex-1 items-center gap-2 py-3 pr-4 text-corps ${dernier ? '' : 'border-b border-trait'}`}>
        <div className="min-w-0 flex-1">{children}</div>
        {fleche && <ChevronRight size={17} className="shrink-0 text-pale" />}
      </div>
    </div>
  )
}

// ───────── Nouvel événement ─────────

export const eventArt = (k: string) => categorieDe(k).art
export function EventIcon({event,size=34,className=''}:{event:Pick<FamEvent,'kind'|'sticker'>&Partial<FamEvent>;size?:number;className?:string}) {
  // (une fête du calendrier a son image à elle : la couronne de l'Épiphanie, pas un réveil ; Elisa, 27 déc.)
  const fete = !event.sticker && event.title ? imageDeFete(event as FamEvent) : null
  return fete ? <Art name={fete} size={size} className={className} /> : event.sticker ? <StickerImg cle={event.sticker} className={`object-contain ${className}`} style={{width:size,height:size}} /> : <Art name={eventArt(event.kind)} size={size} className={className} />
}

/** Qui est concerné (Elisa, 21 novembre : « les personnes concernées, de manière UI UX ») : une rangée de têtes,
 *  comme pour partager à quelqu'un sur iPhone. « Toute la maison » d'abord ; toucher une tête la coche. */
export const WhoPicker = memo(function WhoPicker({ value, onChange, famille, onFamille }: {
  value: string[]
  onChange: (ids: string[]) => void
  /** « Toute la maison » cochée ou non. Sans rien dire : cochée tant que personne n'est choisi (un événement concerne
   *  tout le monde par défaut). Un anniversaire la donne lui-même : elle est là, mais pas cochée d'avance. */
  famille?: boolean
  /** Toucher « Toute la maison » (sinon : on décoche tout le monde, ce qui revient au même). */
  onFamille?: () => void
}) {
  const { state } = useHome()
  const all = famille ?? value.length === 0
  return (
    <ToutesLesTetes n={state.members.length + 1} large={66} className="-mx-4 gap-y-0.5 px-3 pb-0.5 pt-1" role="group" aria-label="Les personnes concernées">
      <Bulle on={all} nom="Toute la maison" onClick={() => (select(), onFamille ? onFamille() : onChange([]))}>
        <span className="flex h-full w-full items-center justify-center rounded-full bg-teinte-doux text-teinte-fonce">
          <House size={22} strokeWidth={2.3} />
        </span>
      </Bulle>
      {state.members.map((m) => {
        const on = value.includes(m.id)
        return (
          <Bulle key={m.id} on={on} nom={m.id === state.me.id ? 'Moi' : m.display_name} onClick={() => (select(), onChange(on ? value.filter((x) => x !== m.id) : [...value, m.id]))}>
            <Avatar m={m} size={50} />
          </Bulle>
        )
      })}
    </ToutesLesTetes>
  )
})

/** Une tête qu'on coche : un anneau violet et une petite coche qui arrive avec un rebond. */
function Bulle({ on, nom, onClick, children, taille = 50 }: { on: boolean; nom: string; onClick: () => void; children: React.ReactNode; taille?: number }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className="choix-perso presse flex w-[66px] shrink-0 flex-col items-center gap-1.5 py-1">
      <span className="choix-pop rond-perso" data-on={on}>
        <span className="block overflow-hidden rounded-full" style={{ width: taille, height: taille }}>{children}</span>
        {on && (
          <span className="anim-pop absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-teinte text-white">
            <Check size={11} strokeWidth={3.4} />
          </span>
        )}
      </span>
      <span className={`line-clamp-2 w-full wrap-break-word text-center text-[12px] leading-[1.2] ${on ? 'font-bold text-teinte-fonce' : 'font-medium text-brume'}`}>{nom}</span>
    </button>
  )
}

/** Les proches concernés, chacun avec sa tête et son prénom. */
export function WhoList({ ids }: { ids: string[] }) {
  const { state } = useHome()
  const people = ids.length ? state.members.filter((m) => ids.includes(m.id)) : []
  if (!people.length)
    return (
      <div className="groupe flex items-center gap-3 px-4 py-3">
        <span className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-teinte-doux text-teinte-fonce">
          <House size={18} strokeWidth={2.4} />
        </span>
        <p className="min-w-0 flex-1 text-corps">Toute la maison</p>
      </div>
    )
  return (
    <div className="groupe">
      {people.map((m, i) => (
        <div key={m.id} className="flex items-center gap-3 pl-4">
          <Avatar m={m} size={36} mood />
          <p className={`min-w-0 flex-1 py-3 pr-4 text-corps ${i < people.length - 1 ? 'border-b border-trait' : ''}`}>
            {m.display_name}
            {m.id === state.me.id && <span className="text-brume"> (moi)</span>}
          </p>
        </div>
      ))}
    </div>
  )
}


/** Nouvel événement ; « day » : le jour touché dans la vue de la semaine. */
/** Ajouter un événement, ou en modifier un (titre, type, jour, heure, lieu, qui, détails : tout se change). */
/** `titre0`, `qui0` : un événement déjà amorcé (« l'anniversaire de Léa », depuis l'agenda ou l'accueil). */
/** `modele` : « Dupliquer » (Elisa, 3 déc.) : la fiche remplie comme lui, enregistrée comme un nouvel événement ;
 *  `prep0` : ses choses à préparer, reprises dans « À préparer ». */
export function EventSheet({ onClose, day, kind: kind0 = 'autre', event, modele, prep0 = [], titre0 = '', qui0 = [], billet0 = null, envie0 = null, aVerifier }: { /** importé : une date pas trouvée reste à choisir, et ce qu'il faut regarder avant d'ajouter */ aVerifier?: AVerifier; onClose: () => void; day?: Date; kind?: EventKind; event?: FamEvent; modele?: FamEvent; prep0?: string[]; titre0?: string; qui0?: string[]; billet0?: BilletALier | null; /** « Planifier » sur un resto ou une sortie de la wishlist : déjà choisi dans « Resto », relié à l'enregistrement */ envie0?: EnvieLieu | null }) {
  // le billet importé (une photo, un PDF), ou un fichier joint ici (« Fichier », Elisa, 19 déc.) : gardé avec l'événement
  // une fois enregistré
  const [billet, setBillet] = useState<BilletALier | null>(billet0)
  const [jointure, setJointure] = useState(false)
  const { state, run, api, toast } = useHome()
  const champFichier = useRef<HTMLInputElement>(null)
  const joindre = async (f: File | undefined) => {
    if (!f || jointure) return
    setJointure(true)
    try {
      const b = await billetDuFichier(f)
      success()
      setBillet(b)
      setOuvert(null)
    } catch (err) {
      warn()
      toast(errorText(err), 'err')
    } finally { setJointure(false) }
  }
  // ce qui remplit la fiche : l'événement qu'on modifie, ou celui qu'on duplique
  const base = event ?? modele
  const [title, setTitle] = useState(base?.title ?? titre0)
  const [kind, setKind] = useState<EventKind>(base?.kind ?? kind0)
  const [sticker,setSticker] = useState<string|null>(base?.sticker ?? null)
  // « Choisir une icône » : deux onglets dans une seule fenêtre (Elisa, 3 déc.) ; la catégorie choisie à la main n'est
  // plus devinée d'après le nom
  const [ongletIcone, setOngletIcone] = useState<'categories' | 'stickers'>('categories')
  const kindChoisi = useRef(!!base)
  const [busy,setBusy] = useState(false)
  // une fiche courte (Elisa, 3 déc. : « créer un événement sans faire défiler ») : une seule partie dépliée à la fois
  const [ouvert, setOuvert] = useState<null | 'qui' | 'acces' | 'rep' | 'lieu' | 'envie' | 'visio' | 'prep' | 'notes'>(null)
  const [choixIcone, setChoixIcone] = useState(false)
  // une icône choisie : la fenêtre reste un instant (la case s'entoure, l'image rebondit, « Sélection » change), puis
  // redescend (Elisa, 20 déc. : « rester un peu plus sans enlever direct la page ») ; une autre choisie entre-temps
  // repart de zéro
  const minuterieIcone = useRef<number | null>(null)
  const annulerFermetureIcone = () => {
    if (minuterieIcone.current != null) window.clearTimeout(minuterieIcone.current)
    minuterieIcone.current = null
  }
  const fermerIconeBientot = () => {
    annulerFermetureIcone()
    minuterieIcone.current = window.setTimeout(() => {
      minuterieIcone.current = null
      setChoixIcone(false)
      setOngletIcone('categories')
    }, 750)
  }
  useEffect(() => annulerFermetureIcone, [])
  const deplier = (k: NonNullable<typeof ouvert>) => (tap(), setOuvert((o) => (o === k ? null : k)))
  // la liste de préparation (des choses à faire liées à l'événement)
  const peutPreparer = useLienTaches(api, state.items)
  const [prep, setPrep] = useState<string[]>(prep0)
  // ce qui s'écrit encore dans la liste au moment d'enregistrer : gardé aussi
  const prepEnAttente = useRef('')
  // ───── en voyage : l'heure d'ici, ou celle de la maison (Elisa, 26 déc.) ─────
  // « Dentiste le 5 janvier à 10 h », noté depuis Bangkok, c'était 4 h du matin au retour : on choisit de quelle heure on parle,
  // et l'autre se lit dessous. Un événement déjà noté s'ouvre à l'heure où il a été dit (celle de la maison, le plus souvent).
  const loin = useAilleurs()
  /** l'événement tel qu'on l'a ouvert : la maison peut se relire pendant qu'on écrit */
  const ouvert0 = useRef(event)
  const dejaNote0 = event ?? (modele && state.events.some((x) => x.id === modele.id) ? modele : undefined)
  const [heureDou, setHeureDou] = useState<'ici' | 'maison'>(() => {
    if (!loin || !dejaNote0) return 'ici'
    const quand = new Date(dejaNote0.starts_at)
    return dejaNote0.fuseau && decalage(dejaNote0.fuseau, quand) === decalage(loin.ici, quand) ? 'ici' : 'maison'
  })
  const douTouche = useRef(false)
  // les chiffres viennent de l'événement, on n'y a pas touché : changer d'endroit les traduit (17h30 à Bangkok devient 11h30 à
  // Paris), sans déplacer le rendez-vous. Ceux qu'on vient de dire restent : c'est l'endroit qui change.
  const chiffresDits = useRef(!dejaNote0)
  const first0 = base ? new Date(base.starts_at) : (day ?? plusJours(new Date(), 1))
  const first = loin && dejaNote0 && !dejaNote0.all_day && heureDou === 'maison' && !chiffresDits.current ? lireA(first0, loin.maison) : first0
  const pad = (n: number) => String(n).padStart(2, '0')
  const [date, setDate] = useState(aVerifier?.sansDate ? '' : `${first.getFullYear()}-${pad(first.getMonth() + 1)}-${pad(first.getDate())}`)
  // un anniversaire ne s'invente pas : tant que personne n'a choisi son jour, rien ne s'enregistre (26 déc. : deux
  // touchers mettaient l'anniversaire de Papa à demain)
  const [jourChoisi, setJourChoisi] = useState(!!base || !!day || (!!aVerifier && !aVerifier.sansDate))
  // « Toute la journée » se voit (avant, une case d'heure vide ne disait rien) ; un rendez-vous a une heure
  const [journee, setJournee] = useState(base ? base.all_day : categorieDe(kind0).journee)
  // un week-end, des vacances : plusieurs jours d'affilée, dès que la fin n'est pas le jour du début (Elisa, 3 déc. :
  // plus d'interrupteur « Sur plusieurs jours », une date de fin) ; des vacances : une semaine au départ
  const [fin, setFin] = useState(() => {
    if (base) return base.ends_on ?? ''
    if (!categorieDe(kind0).plusieurs) return ''
    const d = day ?? plusJours(new Date(), 1)
    const f = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7)
    return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`
  })
  // « Répéter » : jamais, chaque jour, chaque semaine… (les rythmes en plus attendent la colonne repete)
  const repOk = useRepetitions(api, state.events)
  const [rep, setRep] = useState<Repete | null>(base && base.kind !== 'anniversaire' ? repeteDe(base) : (categorieDe(kind0).repete ?? null))
  const repTouchee = useRef(false)
  const [time, setTime] = useState(base && !base.all_day ? `${pad(first.getHours())}:${pad(first.getMinutes())}` : categorieDe(kind0).heures[0])
  const [description, setDescription] = useState(base?.description ?? '')
  // la visio (Elisa, 18 déc.) : son lien, à part ; un lien de visio collé dans le lieu, avant, passe ici
  const [visioAvant] = useState(() => (base?.visio ? null : visioDuLieu(base?.lieu)))
  const [visioTexte, setVisioTexte] = useState(base?.visio ?? visioAvant?.visio ?? '')
  const visio = lireVisio(visioTexte)
  // le lieu en trois champs (nom, adresse, complément), gardé comme avant dans une seule colonne
  const [lieuS, setLieuS] = useState<LieuSaisi>(() => lireLieu(visioAvant ? visioAvant.reste : base?.lieu))
  const lieu = composerLieu(lieuS) ?? ''
  // le resto ou la sortie de la wishlist où l'on va (Elisa, 20 déc. : « c'est là qu'on doit faire le lien ») : choisi
  // ici, relié à l'enregistrement ; depuis « Planifier » sur sa carte, il est déjà choisi
  const [lieuxEnvie, setLieuxEnvie] = useState<EnvieLieu[] | null>(() => enviesLieuxConnus(state.family.id))
  useEffect(() => {
    let vivant = true
    lireEnviesLieux(api, state.family.id).then((l) => { if (vivant) setLieuxEnvie(l) }, () => undefined)
    return () => { vivant = false }
  }, [api, state.family.id])
  /** celui qui est déjà relié dans la base (en modifiant un événement) */
  const envieReliee = event ? lieuxEnvie?.find((x) => x.event_id === event.id) ?? null : null
  const [envieChoisie, setEnvieChoisie] = useState<EnvieLieu | null | undefined>(undefined)
  const envie = envieChoisie === undefined ? (event ? envieReliee : envie0) : envieChoisie
  const lieuDeLEnvie = (x: EnvieLieu) => composerLieu({ nom: x.titre, adresse: x.adresse ?? '', complement: '' }) ?? ''
  const choisirEnvie = (x: EnvieLieu | null) => {
    select()
    // le lieu suit le resto choisi, tant qu'on n'en a pas écrit un autre soi-même
    const actuel = lieu.trim()
    const suivait = !actuel || (!!envie && actuel === lieuDeLEnvie(envie))
    setEnvieChoisie(x)
    if (suivait) setLieuS(lireLieu(x ? lieuDeLEnvie(x) : ''))
    window.setTimeout(() => setOuvert(null), 260)
  }
  const [who, setWho] = useState<string[]>(base?.members ?? qui0)
  const birthday = kind === 'anniversaire'
  const sansJour = birthday && !jourChoisi
  const [choixAcces, setChoixAcces] = useState<Acces>(() => base ? accesAgenda(base, state.me.id) : { visibilite: 'famille', visible_par: [] })
  const acces = useMemo(() => accesCreation(choixAcces, state.me.id), [choixAcces, state.me.id])
  // Une liste vide signifie « toute la maison ». Ne pas bloquer six agendas pour une date privée.
  const participants = useMemo(() => who.length || birthday || familial(acces) ? who : [state.me.id, ...acces.visible_par],
    [who, birthday, acces, state.me.id])
  // le calendrier de l'appli (plus celui de l'iPhone) : pour le jour, ou pour la fin
  const [calendrier, setCalendrier] = useState<null | 'date' | 'fin'>(null)
  const nom = useRef<HTMLTextAreaElement>(null)
  // le champ du nom grandit avec son texte (sur deux lignes au besoin)
  useLayoutEffect(() => {
    const el = nom.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [title])
  /** Le nom tapé (ou dicté) : tant qu'on n'a pas choisi la catégorie, elle se devine (« Dentiste » : un rendez-vous),
   *  et le reste de la phrase remplit la fiche. */
  const devinerDuNom = (t: string) => {
    setTitle(t)
    const k = kindChoisi.current || kind === 'anniversaire' || sticker ? null : suggererCategorie(t)
    if (k && k !== kind) changeKind(k)
    remplirDeLaPhrase(t, k ?? kind)
  }
  const devinerRef = useRef(devinerDuNom)
  devinerRef.current = devinerDuNom
  const dictee = useDictee((t) => devinerRef.current(dicteNette(t, true).slice(0, 140)), () => nom.current)
  // la dictée finie : le nom se range, comme quand on quitte le champ
  const dictait = useRef(false)
  useEffect(() => {
    if (dictait.current && dictee.etat !== 'ecoute') rangerRef.current()
    dictait.current = dictee.etat === 'ecoute'
  }, [dictee.etat])
  const imageEvt = useRef<HTMLSpanElement>(null)
  useEffect(() => rebond(imageEvt.current), [kind, sticker])
  // les lieux déjà utilisés par la famille (les plus récents d'abord), proposés quand le champ est vide
  const lieuxConnus = useMemo(() => [...new Set([...state.events].sort((a, b) => b.starts_at.localeCompare(a.starts_at)).map((e) => e.lieu?.trim()).filter((x): x is string => !!x))], [state.events])
  // l'heure, « toute la journée » et « plusieurs jours » suivent la catégorie (9h00 pour un rendez-vous, 12h00 pour un
  // repas, des vacances sur plusieurs jours), tant qu'on ne les a pas choisis soi-même
  const heureTouchee = useRef(!!base)
  const journeeTouchee = useRef(false)
  const plusieursTouche = useRef(!!base?.ends_on)
  const changeKind = (k: EventKind) => {
    const c = categorieDe(k)
    setKind(k)
    // (ce que la phrase a donné reste : la catégorie ne change que ce qu'on retrouverait en l'annulant)
    const dit = avantPhrase.current
    if (!journeeTouchee.current) { if ('journee' in dit) dit.journee = c.journee; else setJournee(c.journee) }
    if (!plusieursTouche.current && !('fin' in dit)) {
      if (!c.plusieurs) setFin('')
      // des vacances : une semaine au départ (on la change avec « Jusqu'au »), jamais une fin vide en rouge
      if (c.plusieurs && !(fin > date)) {
        const d = new Date(`${date}T12:00`)
        d.setDate(d.getDate() + 7)
        setFin(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`)
      }
    }
    if (!heureTouchee.current) { if ('time' in dit) dit.time = c.heures[0]; else setTime(c.heures[0]) }
    // une activité revient chaque semaine (tant qu'on n'a pas choisi soi-même)
    if (!repTouchee.current && !base) { if ('rep' in dit) dit.rep = c.repete ?? null; else setRep(c.repete ?? null) }
  }

  // ───── la phrase entière (Elisa, 21 déc. : « améliore l'intelligence de l'application ») ─────
  // « Dentiste Léa mardi 14h30 » remplit le jour, l'heure et Léa ; un événement du même nom redonne son lieu et ses
  // participants. Tant qu'on écrit, le nom reste tel quel ; en quittant le champ, il se raccourcit (« Dentiste Léa »).
  // Ce qu'on change ensuite du doigt reste, et « Annuler » remet tout comme avant.
  type Rempli = { date?: string; time?: string; journee?: boolean; fin?: string; rep?: Repete | null; who?: string[]; lieu?: string; notes?: string }
  const avantPhrase = useRef<Rempli>({})
  const phraseDonne = useRef<Rempli>({})
  const sansPhrase = useRef(false)
  // ce que la phrase a laissé une fois le nom raccourci : effacer le nom l'enlève aussi (le jour du dentiste ne reste pas
  // au judo), sauf ce qu'on a changé du doigt
  const laisse = useRef<{ donne: Rempli; avant: Rempli } | null>(null)
  const [phrase, setPhrase] = useState<{ p: Phrase | null; donne: Rempli; pareil: Rempli; brut: string; avant: Rempli } | null>(null)
  const poser = (v: Rempli) => {
    if (v.date !== undefined) (setDate(v.date), setJourChoisi(true))
    if (v.time !== undefined) setTime(v.time)
    if (v.journee !== undefined) setJournee(v.journee)
    if (v.fin !== undefined) setFin(v.fin)
    if (v.rep !== undefined) setRep(v.rep)
    if (v.who !== undefined) setWho(v.who)
    if (v.lieu !== undefined) setLieuS(lireLieu(v.lieu))
    if (v.notes !== undefined) setDescription(v.notes)
  }
  const remplirDeLaPhrase = (t: string, k: EventKind) => {
    if (event || k === 'anniversaire') return
    if (!t.trim()) sansPhrase.current = false
    const p = sansPhrase.current ? null : lirePhrase(t, { membres: state.members, moi: state.me.id, endroits: state.endroits }, 'evenement')
    const avant = avantPhrase.current
    // comme la dernière fois : le lieu et les participants ; l'heure pour ce qui revient (le judo, pas le dentiste)
    const pareil: Rempli = {}
    const e = p && !base ? dernierPareil(p.titre, state.events) : null
    if (e) {
      const ids = (e.members ?? []).filter((id) => state.members.some((m) => m.id === id))
      if (!p!.qui.length && ids.length && ('who' in avant || !who.length)) pareil.who = ids
      if (!p!.lieu && e.lieu && !envie && ('lieu' in avant || !lieu.trim())) pareil.lieu = e.lieu
      if (!p!.heure && !p!.fin && !e.all_day && ['activite', 'repas', 'ecole'].includes(e.kind) && ('time' in avant || !heureTouchee.current)) {
        const d = new Date(e.starts_at)
        pareil.time = `${pad(d.getHours())}:${pad(d.getMinutes())}`
      }
    }
    const donne: Rempli = { ...pareil }
    if (p) {
      if (p.jour) donne.date = p.jour
      if (p.heure) donne.time = p.heure
      if (p.heure || pareil.time) donne.journee = false
      if (p.fin) { donne.fin = p.fin; donne.journee = true }
      // des vacances sans date de fin : la même durée, à partir du jour dit
      else if (p.jour && fin && fin <= p.jour) {
        const duree = Math.max(1, Math.round((new Date(`${fin}T12:00`).getTime() - new Date(`${avant.date ?? date}T12:00`).getTime()) / 86400000))
        const f = new Date(`${p.jour}T12:00`)
        f.setDate(f.getDate() + duree)
        donne.fin = `${f.getFullYear()}-${pad(f.getMonth() + 1)}-${pad(f.getDate())}`
      }
      // « Piscine samedi » : une fois ; « Piscine le samedi » : la catégorie décide (chaque semaine)
      if (p.repete) donne.rep = p.repete
      else if (p.jour && !p.habituel) donne.rep = null
      if (p.qui.length) donne.who = p.qui
      if (p.lieu) donne.lieu = p.lieu.nom
      if (p.jusqua && !base?.description) donne.notes = `Jusqu’à ${Number(p.jusqua.slice(0, 2))}h${p.jusqua.slice(3)}`
    }
    // seulement ce qui change depuis la lettre d'avant : un choix fait du doigt entre-temps n'est pas repris
    const passe = phraseDonne.current
    const ici: Required<Rempli> = { date, time, journee, fin, rep, who, lieu, notes: description }
    const change: Rempli = {}
    for (const c of Object.keys(ici) as (keyof Rempli)[]) {
      if (JSON.stringify(donne[c]) === JSON.stringify(passe[c])) continue
      if (donne[c] !== undefined) {
        if (!(c in avant)) (avant as Record<string, unknown>)[c] = ici[c]
        ;(change as Record<string, unknown>)[c] = donne[c]
      } else if (c in avant) {
        ;(change as Record<string, unknown>)[c] = avant[c]
        delete avant[c]
      }
    }
    if (!t.trim() && laisse.current) {
      const { donne: d, avant: a } = laisse.current
      for (const c of Object.keys(d) as (keyof Rempli)[]) {
        if (JSON.stringify(ici[c]) === JSON.stringify(d[c])) (change as Record<string, unknown>)[c] = a[c]
      }
      if ('time' in change) heureTouchee.current = false
      if ('journee' in change) journeeTouchee.current = false
      if ('fin' in change) plusieursTouche.current = false
      if ('rep' in change) repTouchee.current = false
      laisse.current = null
    }
    phraseDonne.current = donne
    poser(change)
    setPhrase(p && t.trim() && (Object.keys(donne).some((c) => c !== 'journee' && c !== 'rep') || (p.titre && p.titre.length < t.trim().length - 2)) || p?.repete ? { p, donne, pareil, brut: t, avant } : null)
  }
  /** Le nom raccourci, une fois la phrase finie : on garde de quoi revenir en arrière. */
  const nomFini = () => {
    const court = (phrase?.brut === title && phrase.p?.titre) || title.replace(/\s+/g, ' ').trim()
    // la base garde 60 lettres : on coupe à un mot, et on le voit
    return court.length <= 60 ? court : court.slice(0, 60).replace(/\s+\S*$/, '')
  }
  /** Dans un événement déjà créé : le nom qu'on vient de changer se raccourcit aussi ; le jour et l'heure ne bougent pas. */
  const nomModifie = () => (event && title.trim() !== event.title ? titreCourtRdv(title.trim(), state.members.map((m) => m.display_name)) : title.trim())
  const rangerLeNom = () => {
    if (event && title.trim() && nomModifie() !== title.trim()) setTitle(nomModifie())
    if (event || !title.trim()) return
    const court = nomFini()
    if (phrase && phrase.brut === title) {
      // le jour et l'heure ont quitté le nom : ils sont acquis. La personne et le lieu y sont encore (« Dentiste Léa ») :
      // ils continuent de suivre ce qu'on écrit
      const donne: Rempli = { ...laisse.current?.donne }
      const avant: Rempli = { ...laisse.current?.avant }
      const vivant = { donne: { ...phraseDonne.current }, avant: { ...avantPhrase.current } }
      for (const c of ['date', 'fin', 'rep', 'notes', ...(phrase.p?.heure ? ['time', 'journee'] as const : []), ...(phrase.p?.fin ? ['journee'] as const : [])] as (keyof Rempli)[]) {
        if (vivant.donne[c] === undefined) continue
        ;(donne as Record<string, unknown>)[c] = vivant.donne[c]
        if (!(c in avant)) (avant as Record<string, unknown>)[c] = vivant.avant[c]
        delete vivant.donne[c]
        delete vivant.avant[c]
      }
      if (donne.time !== undefined) heureTouchee.current = true
      if (donne.journee !== undefined) journeeTouchee.current = true
      if (donne.fin !== undefined) plusieursTouche.current = true
      if (donne.rep !== undefined) repTouchee.current = true
      laisse.current = { donne, avant }
      avantPhrase.current = vivant.avant
      phraseDonne.current = vivant.donne
    }
    if (court !== title) setTitle(court)
  }
  const rangerRef = useRef(rangerLeNom)
  rangerRef.current = rangerLeNom
  const annulerPhrase = () => {
    if (!phrase) return
    sansPhrase.current = true
    poser(phrase.avant)
    heureTouchee.current = journeeTouchee.current = plusieursTouche.current = repTouchee.current = false
    avantPhrase.current = {}
    phraseDonne.current = {}
    laisse.current = null
    setTitle(phrase.brut)
    setPhrase(null)
  }
  const choisirHeure = (h: string) => {
    heureTouchee.current = true
    chiffresDits.current = true
    select()
    setTime(h)
  }

  const instant = (h: string, dou = heureDou) => (loin && dou === 'maison' ? instantA(date, h, loin.maison) : new Date(`${date}T${h}`))
  const choisirDou = (dou: 'ici' | 'maison') => {
    if (!loin || dou === heureDou) return
    if (!chiffresDits.current && time && date) {
      const la = lireA(instant(time), dou === 'maison' ? loin.maison : loin.ici)
      setDate(`${la.getFullYear()}-${pad(la.getMonth() + 1)}-${pad(la.getDate())}`)
      setTime(`${pad(la.getHours())}:${pad(la.getMinutes())}`)
    }
    douTouche.current = true
    setHeureDou(dou)
  }

  const { donnees, vacancesDe, erreur: erreurHoraires } = useCours(true)
  const avecHeure = !birthday && !journee && !!time && !!date
  // les horaires de la maison pas encore lus quand on touche « Ajouter » : le bouton le dit et l'ajout part tout seul
  // dès qu'ils sont là, ou au bout de 4 s sans eux (Elisa, 21 déc. : « rien ne se passe puis se passe ») ; avant, le
  // bouton était grisé et le toucher ne faisait rien
  const [attenteVerif, setAttenteVerif] = useState(false)
  const [sansVerif, setSansVerif] = useState(false)
  const verification = avecHeure && !donnees && !erreurHoraires && !sansVerif
  const horairesNonVerifies = avecHeure && !donnees && (erreurHoraires || sansVerif)
  const conflitPour = (dou: 'ici' | 'maison') => {
    if (!avecHeure) return null
    const debut = instant(time, dou)
    if (Number.isNaN(debut.getTime())) return null
    const concernes = state.members.filter(m => !participants.length || participants.includes(m.id))
    return conflitsAgenda({ debut, participants, kind, id: event?.id, repete: rep }, state.events, state.members, state.me.id,
      jour => !donnees ? [] : concernes.flatMap(m => vacancesDu(jour, vacancesDe(m)) ? [] : creneauxDuJour(donnees, m.id, jour)),
      maisonLoin())
  }
  const conflit = useMemo(() => conflitPour(heureDou), [avecHeure, time, date, participants, kind, event?.id, rep, state.events, state.members, state.me.id, donnees, vacancesDe, heureDou, loin]) // eslint-disable-line react-hooks/exhaustive-deps

  // ce qu'on propose sous « Lieu » : celui qui est choisi, puis les restos (un repas) ou les sorties (une sortie) de la
  // wishlist pas encore prévus ailleurs ; rien pour un rendez-vous, l'école ou des vacances
  const genresEnvie = genresPourEvenement({ kind })
  const envieProposees = !aUnLieuEnvie({ kind }) && !envie ? [] : [
    ...(envie ? [envie] : []),
    ...(aUnLieuEnvie({ kind }) && lieuxEnvie ? lieuxPourEvenement(lieuxEnvie, { id: event?.id ?? '', kind }, state.events).filter((x) => x.id !== envie?.id) : []),
  ].slice(0, 8)
  const labelEnvie = genresEnvie.length > 1 ? 'Resto ou sortie' : genresEnvie[0] === 'resto' ? 'Resto' : 'Sortie'

  const save = async () => {
    if (busy || jointure || !title.trim() || !date || sansJour || (!birthday && journee && !!fin && fin < date)) return
    if (verification) {
      setAttenteVerif(true)
      return
    }
    setAttenteVerif(false)
    // un texte dans « Visio » qui n'est pas un lien : on le montre plutôt que de le perdre
    if (visioTexte.trim() && !visio) {
      warn()
      setOuvert('visio')
      return
    }
    // en voyage, un rendez-vous dans plus de trois jours est peut-être pour le retour : on demande, une fois, de quelle heure on
    // parle ; celui de ce soir au restaurant est à l'heure d'ici
    let dou = heureDou
    if (loin && avecHeure && !dejaNote0 && !douTouche.current && instant(time, 'ici').getTime() - Date.now() > 3 * 86400000) {
      const i = await choisir({
        title: `${heure(time)}, à l’heure de quel endroit ?`,
        message: 'Il est dans plus de trois jours : c’est peut‑être pour ton retour.',
        actions: [{ label: `${villeDe(loin.maison)}, à la maison` }, { label: `${villeDe(loin.ici)}, ici` }],
      })
      if (i < 0) return
      dou = i === 0 ? 'maison' : 'ici'
      douTouche.current = true
      setHeureDou(dou)
    }
    const conflit = conflitPour(dou)
    if (conflit) {
      warn()
      const i = await choisir({
        title: conflitPareil && dejaNote ? 'Déjà dans l’agenda ce jour-là' : conflit.titre,
        message: conflit.details.join('\n'),
        actions: [{ label: 'Changer l’heure' }, { label: event ? 'Enregistrer quand même' : 'Ajouter quand même' }],
      })
      if (i !== 1) {
        // décaler : on revient sur les heures, qui font signe
        if (i === 0) window.setTimeout(() => {
          const h = document.querySelector('[aria-label="L’heure"]')
          montrerDans(h, 'center')
          rebond(h, 0.6)
        }, 250)
        return
      }
    }
    const allDay = birthday || journee || !time
    const starts = allDay ? new Date(`${date}T09:00`) : instant(time, dou)
    if (Number.isNaN(starts.getTime())) return
    const ends_on = !birthday && allDay && fin > date ? fin : null
    // d'où vient cette heure : ceux qui sont ailleurs la liront à côté de la leur. On corrige seulement le titre d'un événement
    // noté là-bas : il garde son endroit.
    const fuseau = allDay ? null : dejaNote0?.fuseau && !douTouche.current ? dejaNote0.fuseau : loin && dou === 'maison' ? loin.maison : fuseauDici()
    const r: Repete | null = birthday ? 'annee' : rep
    const champs = { sticker, title: event ? nomModifie() : nomFini(), kind, starts_at: starts.toISOString(), all_day: allDay, yearly: r === 'annee', weekly: r === 'semaine', ...(repOk ? { repete: r } : {}), ends_on, fuseau, lieu: lieu.trim() || null, visio: visio || null, description: description.trim() || null, members: participants, ...(!event ? acces : {}) }
    setBusy(true)
    let nouveau: string | void = undefined
    const ok = await run(
      // pas de notification : les confettis le disent déjà (Elisa, 21 novembre)
      async (api) => {
        if (event) {
          // qui voit l'événement d'abord : les préparatifs, l'album, la liste de cadeaux se remettent d'accord
          if (accesChange && peutReglerAcces) {
            const r = await api.reglerAccesEvenement(event.id, acces)
            const dit = [r.preparatifs_detaches ? `${r.preparatifs_detaches} préparatif${r.preparatifs_detaches > 1 ? 's' : ''} détaché${r.preparatifs_detaches > 1 ? 's' : ''}` : '', r.liens_retires ? `${r.liens_retires > 1 ? 'album et liste' : 'lien'} retiré${r.liens_retires > 1 ? 's' : ''}` : ''].filter(Boolean)
            if (dit.length) toast(`Confidentialité changée · ${dit.join(' · ')}`)
          }
          const change = seulementLeChange(ouvert0.current ?? event, champs)
          if (Object.keys(change).length) await api.updateEvent(event.id, change)
        } else nouveau = await api.addEvent(state.family.id, state.me.id, champs)
      },
    )
    if (ok) {
      const id = event?.id ?? nouveau
      // les choses à préparer, liées au nouvel événement
      const aPreparer = [...prep, prepEnAttente.current].map((t) => t.trim()).filter(Boolean)
      if (id && !event && peutPreparer && aPreparer.length) {
        for (const t of aPreparer) await run((a) => a.addItem(state.family.id, state.me.id, 'tache', t, null, id, acces))
      }
      // le resto ou la sortie choisi : relié à l'événement (un autre qui l'était ne l'est plus) ; la wishlist se relit
      const avant = event ? envieReliee : null
      if (id && (envie?.id ?? null) !== (avant?.id ?? null)) {
        try {
          if (avant) await api.modifierEnvieLieu(state.family.id, avant.id, { event_id: null })
          if (envie) await api.modifierEnvieLieu(state.family.id, envie.id, { event_id: id })
          window.dispatchEvent(new Event('nidoo-envies'))
        } catch (err) {
          toast(errorText(err), 'err')
        }
      }
      if (id && billet) {
        const b = billet
        await run((a) => a.ajouterBillet(state.family.id, state.me.id, id, b).then(() => undefined))
        window.dispatchEvent(new Event('nidoo-billets'))
      }
    }
    setBusy(false)
    if (ok) {
      success()
      confettis()
      if (horairesNonVerifies) toast(event ? 'Événement enregistré. Les emplois du temps n’ont pas pu être vérifiés.' : 'Événement ajouté. Les emplois du temps n’ont pas pu être vérifiés.', 'info')
      onClose()
    }
  }

  const saveRef = useRef(save)
  saveRef.current = save
  useEffect(() => {
    if (!attenteVerif) return
    if (!verification) {
      void saveRef.current()
      return
    }
    const t = window.setTimeout(() => setSansVerif(true), 4000)
    return () => window.clearTimeout(t)
  }, [attenteVerif, verification])

  // les raccourcis de date (Elisa, 3 déc.) : Aujourd'hui, Demain, Ce week-end, et « Autre » pour le calendrier ;
  // plus de Noël, Réveillon, Saint-Sylvestre (« une bonne idée saisonnière, mais ils encombrent le formulaire »)
  const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  const auj = new Date()
  const dans = (n: number) => {
    const d = new Date(auj)
    d.setDate(d.getDate() + n)
    return d
  }
  const court = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('fr-FR', o).replace(/^./, (c) => c.toUpperCase())
  type Raccourci = { label: string; v: string }
  // ce week-end : samedi (ou aujourd'hui, si c'est déjà le week-end)
  const weekEnd = auj.getDay() === 6 || auj.getDay() === 0 ? auj : dans(6 - auj.getDay())
  const jours: Raccourci[] = [
    { label: 'Aujourd’hui', v: iso(auj) },
    { label: 'Demain', v: iso(dans(1)) },
    { label: 'Ce week-end', v: iso(weekEnd) },
  ].filter((x, k, t) => t.findIndex((y) => y.v === x.v) === k)
  const surRaccourci = jours.some((j) => j.v === date)
  const choisirJour = (j: Raccourci) => {
    select()
    setDate(j.v)
    setJourChoisi(true)
  }
  // les anniversaires de la famille : ceux qu'on n'a pas encore, et ceux déjà dans l'agenda
  const autres = state.events.filter((e) => e.id !== event?.id)
  const sansAnniv = birthday ? state.members.filter((m) => !anniversaireDe(m, autres)) : []
  const avecAnniv = birthday ? state.members.map((m) => ({ m, e: anniversaireDe(m, autres) })).filter((x) => x.e) : []
  const HEURES = categorieDe(kind).heures
  const heure = (h: string) => { const [a, b] = h.split(':'); return heureLocale(+a, +b) ?? `${Number(a)}h${b}` }
  const dateDe = (v: string) => new Date(`${v || iso(auj)}T12:00`)
  const dateCourte = (v: string) => {
    if (!v) return 'Choisir'
    const d = dateDe(v)
    if (Number.isNaN(d.getTime())) return 'Choisir'
    const loin = d.getFullYear() !== auj.getFullYear() && (d < auj || d.getTime() - auj.getTime() > 330 * 86400000)
    return court(d, { weekday: 'short', day: 'numeric', month: 'short', ...(loin ? { year: 'numeric' } : {}) })
  }
  const ko = !birthday && journee && !!fin && fin < date
  const [importe] = useState([date, time, journee].join())
  const motImport = !!aVerifier?.mot && (aVerifier.sansDate ? !date : [date, time, journee].join() === importe)
  /** Ce qui manque : on y va, et le champ s'allume un instant. */
  const montrerManque = () => {
    if (ko) setOuvert(null)
    const el = document.getElementById(!title.trim() ? 'event-name' : !date || sansJour ? 'event-jours' : 'event-fin')
    const cadre = el?.closest('.champ-evt') ?? el
    montrerDans(el, 'center')
    if (cadre instanceof HTMLElement) {
      cadre.classList.remove('a-remplir')
      void cadre.offsetWidth
      cadre.classList.add('a-remplir')
    }
    if (!title.trim()) window.setTimeout(() => (el as HTMLInputElement | null)?.focus({ preventScroll: true }), 350)
  }
  const puce = (on: boolean, stable = false) => `presse cible ${stable ? 'min-w-0' : 'choix-pop shrink-0'} rounded-full px-3 py-[7px] text-[14.5px] font-semibold transition-[background-color,color,box-shadow] duration-200 ${couleurPuce(on)}`
  const repetitions = REPETITIONS.filter((o) => repOk || o.v === null || o.v === 'semaine' || o.v === 'annee')
  const repLabel = (r: Repete | null) => (r === 'annee' ? 'Chaque année' : r ? rythme({ starts_at: dateDe(date).toISOString(), yearly: false, repete: r }, dateDe(date)) ?? '' : 'Jamais')
  const ligne = 'flex min-h-[44px] items-center justify-between gap-3 text-corps'
  // qui est concerné, en un mot (la rangée de têtes se déplie)
  const nomDe = (id: string) => (id === state.me.id ? 'Moi' : state.members.find((m) => m.id === id)?.display_name ?? '')
  const touteLaMaison = !participants.length || participants.length === state.members.length && participants.length > 1
  const quiResume = touteLaMaison ? (state.members.length === 1 ? 'Moi' : `Tous (${state.members.length})`)
    : participants.length <= 2 ? participants.map(nomDe).join(' et ') : `${participants.length} personnes`
  const audience = libelleAcces(acces, nomDe)
  // qui voit l'événement : à la création, ou ensuite par son auteur (Elisa, 20 déc. : « on ne peut plus changer la
  // confidentialité de l'event ») ; une date de toute la maison sans auteur, par n'importe qui de la maison
  const peutReglerAcces = !event || event.created_by === state.me.id || (!event.created_by && familial(event))
  const accesAvant = event ? accesAgenda(event, state.me.id) : null
  // ce que la phrase a rempli, en une ligne sous le nom ; un détail changé du doigt n'y est plus
  const meme = (c: 'date' | 'time' | 'fin' | 'lieu', v: string) => phrase?.donne[c] === undefined || phrase.donne[c] === v
  const memeQui = !!phrase && JSON.stringify(phrase.donne.who ?? []) === JSON.stringify(who)
  const comprisDit = !phrase || birthday ? '' : [
    phrase.p ? phraseComprise({
      ...phrase.p,
      jour: meme('date', date) ? phrase.p.jour : null,
      heure: !journee && meme('time', time) ? phrase.p.heure : null,
      fin: meme('fin', fin) ? phrase.p.fin : null,
      repete: phrase.p.repete === rep ? rep : null,
      qui: memeQui ? phrase.p.qui : [],
      lieu: meme('lieu', lieu) ? phrase.p.lieu : null,
    }, nomDe, 'evenement') : '',
    (() => {
      const x = phrase.pareil
      const l = [
        x.time && !phrase.p?.heure && x.time === time && !journee ? heure(x.time) : '',
        x.lieu && x.lieu === lieu ? lieuCourt(x.lieu) : '',
        x.who && memeQui ? x.who.map(nomDe).filter(Boolean).join(', ') : '',
      ].filter(Boolean)
      return l.length ? `comme d’habitude : ${l.join(', ')}` : ''
    })(),
  ].filter(Boolean).join(' · ').replace(/^./, (c) => c.toUpperCase())
  // déjà noté ce jour-là, sous le même nom ou presque : on le dit, sans empêcher
  const conflitPareil = !event && conflit?.occupations.length === 1 && !!title.trim() && memeEvenement(conflit.occupations[0].titre, nomFini())
  const dejaNote = !event && !birthday && (!conflit || conflitPareil) && title.trim() && date
    ? state.events.find((e) => e.kind !== 'anniversaire' && memeEvenement(e.title, nomFini()) && occursOn(e, dateDe(date))) ?? null : null
  const idees = !event && peutPreparer ? ideesPreparatifs(nomFini(), kind, prep) : []
  const accesChange = !!accesAvant && (accesAvant.visibilite !== acces.visibilite || [...accesAvant.visible_par].sort().join() !== [...acces.visible_par].sort().join())
  const IconeAcces = familial(acces) ? House : acces.visibilite === 'prive' ? Lock : Users
  const notesResume = useMemo(() => {
    const lues = lireNotes(description)
    // Même résumé lisible que dans l'agenda : pas de longues URL coupées au milieu, le texte original reste dans le champ.
    return [lues.texte.trim(), ...lues.seuls.map((l) => l.nom)].filter(Boolean).join(' · ')
  }, [description])

  return (
    <Sheet title={event ? 'Modifier l’événement' : 'Nouvel événement'} tall cacherBasAuClavier onClose={() => {if(!busy) onClose()}} footer={
      // une fenêtre ouverte par-dessus (l'icône, le calendrier) : pas de « Ajouter à l'agenda » qui reste à l'écran. Il
      // s'efface en gardant sa place : retiré, puis remis, il faisait sauter toute la fiche de 47 px (21 déc.)
      <div className={`transition-opacity duration-200 ${choixIcone || calendrier ? 'pointer-events-none opacity-0' : ''}`}>
      <Btn onClick={save} disabled={busy || jointure || attenteVerif} manque={!title.trim() ? (birthday ? 'son prénom' : 'le nom de l’événement') : !date || sansJour ? (birthday ? 'le jour' : 'la date') : ko ? 'la date de fin' : null} onManque={montrerManque}>
        {busy || attenteVerif ? <Loader2 size={18} strokeWidth={2.6} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Check size={19} strokeWidth={3} />}
        {busy ? 'Enregistrement…' : attenteVerif ? 'Je vérifie les horaires…' : event ? 'Enregistrer' : 'Ajouter à l’agenda'}
      </Btn>
      </div>
    }>
      {/* tout dans une seule carte compacte (Elisa, 3 déc. : « trop de grandes cartes blanches, d'icônes, de fonds
          colorés ») ; les options se déplient au besoin */}
      <section className="fiche-evt rounded-groupe bg-carte px-4">
        {/* l'image de la catégorie, puis le nom ; toucher l'image déplie les huit catégories */}
        <div className="flex items-start gap-3 pb-2.5 pt-3">
          {/* l'image se voit touchable (Elisa, 3 déc. : « rien n'indique qu'elle est cliquable ») : un crayon au coin, et
              « Changer » dessous ; elle ouvre « Choisir une icône » */}
          <button type="button" onClick={() => (tap(), setOuvert(null), setChoixIcone(true))} aria-label={`Icône : ${sticker ? 'un dessin' : categorieDe(kind).label}. Choisir une icône`} aria-haspopup="dialog" className="presse flex w-14 shrink-0 flex-col items-center gap-1">
            <span className="relative flex h-[52px] w-14 items-center justify-center rounded-[16px] bg-teinte-doux">
              <span ref={imageEvt} className="inline-flex"><EventIcon event={{ kind, sticker }} size={32} /></span>
              {/* un crayon dans un rond, au coin (Elisa, 11 déc. : la petite flèche ne disait pas qu'on peut la changer) */}
              <span className="absolute -bottom-1.5 -right-1.5 grid h-6 w-6 place-items-center rounded-full bg-teinte text-white shadow-[0_2px_6px_rgba(104,64,204,0.35)] ring-2 ring-carte">
                <Pencil size={12} strokeWidth={2.8} aria-hidden="true" />
              </span>
            </span>
            <span className="mt-1.5 text-[12px] font-semibold leading-none text-teinte-fonce" aria-hidden="true">Changer</span>
          </button>
          <div className="champ-evt mt-0.5 flex min-w-0 flex-1 items-center rounded-[14px] bg-doux pl-3.5 pr-1 transition-shadow focus-within:shadow-[0_0_0_2px_rgba(112,80,213,0.35)]">
            {/* un long nom (« Déjeuner du dimanche chez Teta Nawal ») passe à la ligne : on le lit en entier, même sur un
                petit iPhone zoomé (les familles test, 10 déc.) */}
            <textarea ref={nom} id="event-name" required rows={1} aria-label={birthday ? 'Anniversaire de…' : 'Nom de l’événement'} className="block min-h-12 min-w-0 flex-1 resize-none overflow-hidden bg-transparent py-[11px] font-rond text-[18px] font-extrabold leading-[26px] text-encre outline-hidden field-sizing-content placeholder:font-sans placeholder:text-[16px] placeholder:font-medium placeholder:text-pale max-[380px]:text-[17px]" placeholder={dictee.etat === 'ecoute' ? 'J’écoute…' : birthday ? 'Son prénom' : event ? 'Nom de l’événement' : 'Dentiste mardi 14h30'} maxLength={event || birthday ? 60 : 140} value={title} onChange={e => devinerDuNom(e.target.value.replace(/\n/g, ' '))} onBlur={rangerLeNom} enterKeyHint="done" onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }} />
            {title && dictee.etat !== 'ecoute' && (
              <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => (tap(), devinerDuNom(''), nom.current?.focus())} aria-label="Effacer le nom" className="presse anim-pop flex h-9 w-9 shrink-0 items-center justify-center">
                <span className="flex h-[19px] w-[19px] items-center justify-center rounded-full bg-[rgba(60,56,82,0.32)] text-white"><X size={11} strokeWidth={3.4} /></span>
              </button>
            )}
            {/* le micro reste, un mot écrit : on continue sa phrase (l'audit du 28 déc.) */}
            {(!title || dictee.etat === 'ecoute' || !!Dictee()) && (
              <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => (tap(), dictee.demarrer())} aria-label={dictee.etat === 'ecoute' ? 'Arrêter la dictée' : 'Dicter le nom'} aria-pressed={dictee.etat === 'ecoute'} className={`presse anim-pop flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${dictee.etat === 'ecoute' ? 'micro-ecoute bg-rouge text-white' : 'text-teinte-fonce'}`}>
                <Mic size={18} strokeWidth={2.4} />
              </button>
            )}
          </div>
        </div>
        {comprisDit && <Compris className="-mt-0.5 mb-2.5 px-0.5" texte={comprisDit} onPointerDown={(e) => e.preventDefault()} onAnnuler={annulerPhrase} />}
        <Etage ouvert={!!(dictee.etat === 'clavier')}>{dictee.etat === 'clavier' && (
          <p className="-mt-1.5 mb-2.5 flex items-center gap-2 px-0.5 text-note font-semibold text-teinte-fonce" role="status">
            <Mic size={14} strokeWidth={2.6} className="shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1">Touche le micro du clavier et dis le nom.</span>
            <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => (tap(), dictee.fermer())} aria-label="Fermer l’aide de la dictée" className="presse -my-2 flex h-9 w-9 shrink-0 items-center justify-center text-brume">
              <X size={14} strokeWidth={2.6} />
            </button>
          </p>
        )}</Etage>
        {/* un anniversaire : la personne, sur une ligne (la toucher écrit aussi son prénom) */}
        {birthday ? (
          <div className="flex items-center gap-2.5 border-t border-trait py-2.5">
            <p className="shrink-0 text-note font-semibold text-brume">Pour</p>
            <Rangee ecart={6} choisi={who.join()} className="-mr-4 min-w-0 flex-1 py-0.5 pr-4" role="group" aria-label="Personne concernée">
              {[...sansAnniv, ...avecAnniv.map((x) => x.m)].map((m) => {
                const on = who.includes(m.id)
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      select()
                      if (on) return setWho(who.filter((x) => x !== m.id))
                      if (!who.length && (!title.trim() || state.members.some((x) => x.display_name === title.trim()))) setTitle(m.display_name)
                      setWho([...who, m.id])
                    }}
                    className={`presse choix-pop flex h-9 shrink-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-[14px] font-semibold transition-[background-color,color,box-shadow] duration-200 ${couleurPuce(on)}`}
                  >
                    <Avatar m={m} size={26} />
                    {m.id === state.me.id ? 'Moi' : m.display_name}
                  </button>
                )
              })}
            </Rangee>
          </div>
        ) : (
          <div className="border-t border-trait">
            <button type="button" onClick={() => deplier('qui')} aria-expanded={ouvert === 'qui'} className={`${ligne} presse-ligne presse-large w-full text-left`}>
              <span className="flex items-center gap-3"><Users size={19} strokeWidth={2.2} className="shrink-0 text-brume" aria-hidden="true" /> Qui participe ?</span>
              <span className="flex min-w-0 items-center gap-1 text-sous text-brume">
                <span key={quiResume} className="anim-entre truncate">{quiResume}</span>
                <ChevronRight size={16} className={`shrink-0 transition-transform duration-200 ${ouvert === 'qui' ? 'rotate-90' : ''}`} aria-hidden="true" />
              </span>
            </button>
            <Volet ouvert={ouvert === 'qui'} deborde={16} guider="contenu">
              <div className="pb-2"><WhoPicker value={participants} onChange={ids => setWho(ids.length || familial(acces) ? ids : [state.me.id])}
                famille={touteLaMaison}
                onFamille={() => setWho(familial(acces) ? [] : state.members.map(m => m.id))} />
                <p className="mt-1 w-full text-note text-brume text-wrap">Participer ne donne pas automatiquement accès à l’événement.</p>
              </div>
            </Volet>
          </div>
        )}
        {/* qui voit l'événement : une ligne comme « Qui participe ? » (l'icône dit la règle : la maison, le cadenas, des
            silhouettes) ; son auteur la déplie pour changer */}
        <div className="border-t border-trait">
          {peutReglerAcces ? (
            <>
              <button type="button" onClick={() => deplier('acces')} aria-expanded={ouvert === 'acces'} className={`${ligne} presse-ligne presse-large w-full text-left`}>
                <span className="flex min-w-0 items-center gap-3"><IconeAcces size={19} strokeWidth={2.2} className="shrink-0 text-brume" aria-hidden="true" /> Qui peut voir ?</span>
                <span className="flex min-w-0 items-center gap-1 text-sous text-brume">
                  <span key={audience} className="anim-entre truncate">{audience}</span>
                  <ChevronRight size={16} className={`shrink-0 transition-transform duration-200 ${ouvert === 'acces' ? 'rotate-90' : ''}`} aria-hidden="true" />
                </span>
              </button>
              <Volet ouvert={ouvert === 'acces'} deborde={16} guider="contenu">
                <div className="pb-3 pt-0.5">
                  <ChoixAcces evenement grand acces={choixAcces} onChange={setChoixAcces} members={state.members} moi={state.me.id} pour={null} />
                  <p className="mt-1.5 text-note text-brume text-pretty">
                    {accesChange && !familial(acces)
                      ? 'Les fichiers et les préparatifs suivent. Un album ou une liste de cadeaux reste, mais n’est plus lié à l’événement.'
                      : 'Ce choix s’applique aussi aux fichiers et aux préparatifs.'}
                  </p>
                </div>
              </Volet>
            </>
          ) : (
            <div className={ligne}>
              <span className="flex min-w-0 items-center gap-3"><IconeAcces size={19} strokeWidth={2.2} className="shrink-0 text-brume" aria-hidden="true" /> Qui peut voir ?</span>
              <span className="min-w-0 truncate text-sous text-brume">{audience}</span>
            </div>
          )}
        </div>
        {birthday && avecAnniv.length > 0 && (
          <p className="-mt-1 mb-2 flex items-start gap-1.5 px-0.5 text-note text-brume">
            <Cake size={14} className="mt-0.5 shrink-0 text-teinte" />
            <span>Déjà dans l’agenda : {avecAnniv.map(({ m, e }) => `${m.id === state.me.id ? 'toi' : m.display_name} (${new Date(e!.starts_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })})`).join(', ')}</span>
          </p>
        )}

        {/* Date et heure : des groupes distincts, « Autre » reste une action ; la valeur personnalisée figure à droite du titre. */}
        <div className="border-t border-trait py-2.5">
          {/* importé : ce que Mochi n'a pas trouvé, dit là où on le corrige ; dès qu'on y touche, le mot s'en va */}
          <Etage ouvert={motImport}>{motImport && (
            <p className="mb-2.5 flex items-center gap-2.5 rounded-[14px] bg-teinte-doux/70 py-2 pl-2 pr-3 text-note font-semibold text-encre" role="status">
              <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-carte" aria-hidden="true"><img src="./art/accueil/mochi-perplexe.webp" alt="" className="absolute -left-0.5 top-0 w-[50px] max-w-none" /></span>
              <span className="min-w-0 flex-1 text-pretty">{aVerifier!.mot}</span>
            </p>
          )}</Etage>
          {birthday ? (
            <button id="event-jours" type="button" onClick={() => (tap(), setCalendrier('date'))} aria-label={sansJour ? 'Choisir le jour de l’anniversaire' : `Le jour de l’anniversaire : ${dateDe(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`} className="champ-evt presse flex h-11 w-full items-center gap-2.5 rounded-[14px] bg-doux px-3.5 text-left text-corps font-semibold">
              <CalendarDays size={18} className="shrink-0 text-teinte" />
              <span key={sansJour ? 'choisir' : date} className={`anim-entre flex-1 ${sansJour ? 'text-brume' : ''}`}>{sansJour ? 'Choisir le jour' : `Le ${dateDe(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`}</span>
              <ChevronDown size={17} className="shrink-0 text-teinte" />
            </button>
          ) : (
            // quatre jours : deux rangées égales (« Autre » restait seul en dessous) ; trois : sur une ligne, sans jamais couper un
            // mot (« Aujourd'hu-i », 26 déc.), le dernier passe dessous sur un petit écran
            <div>
              <div className="mb-1.5 flex min-h-5 items-baseline justify-between gap-2 text-note font-semibold text-brume">
                <span>Date</span>
                {!surRaccourci && date && <span className="min-w-0 text-right text-teinte-fonce" aria-live="polite">{dateCourte(date)}</span>}
              </div>
              <div id="event-jours" className={`champ-evt rounded-[18px] gap-1.5 [&>button]:justify-center ${jours.length === 3 ? 'grid grid-cols-2' : 'flex flex-wrap [&>button]:flex-auto [&>button]:px-2.5!'}`} role="group" aria-label="La date">
                {jours.map((j) => (
                  <button key={j.v} type="button" aria-pressed={date === j.v} onClick={() => choisirJour(j)} className={puce(date === j.v, true)}>{j.label}</button>
                ))}
                <button type="button" onClick={() => (tap(), setCalendrier('date'))} aria-pressed={!surRaccourci && !!date} aria-label={surRaccourci || !date ? 'Autre date' : `Changer la date : ${dateCourte(date)}`} className={`${puce(!surRaccourci && !!date, true)} flex items-center gap-1.5`}>
                  <CalendarDays size={15} strokeWidth={2.4} className={`shrink-0 ${surRaccourci ? 'text-brume' : ''}`} aria-hidden="true" />
                  <span>Autre</span>
                </button>
              </div>
            </div>
          )}
          {birthday ? (
            <p className="mt-2 flex items-center gap-2 px-0.5 text-note text-brume"><Repeat size={14} className="text-teinte" /> Revient chaque année à cette date.</p>
          ) : (
            <>
              <Volet ouvert={!journee} deborde={16}>
                <div className="mt-3 border-t border-trait pt-2.5">
                  <div className="mb-1.5 flex min-h-5 items-baseline justify-between gap-2 text-note font-semibold text-brume">
                    <span>Heure</span>
                    {time && !HEURES.includes(time) && <span className="tabular-nums text-teinte-fonce" aria-live="polite">{heure(time)}</span>}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 max-[359px]:grid-cols-2" role="group" aria-label="L’heure">
                    {HEURES.map((h) => (
                      <button key={h} type="button" aria-pressed={time === h} onClick={() => choisirHeure(h)} className={`${puce(time === h, true)} px-1! tabular-nums`}>{heure(h)}</button>
                    ))}
                    <label className={`${puce(!!time && !HEURES.includes(time), true)} relative flex items-center justify-center gap-1 px-1! focus-within:ring-2 focus-within:ring-inset focus-within:ring-teinte`} data-on={!!time && !HEURES.includes(time)}>
                      <Clock size={15} strokeWidth={2.4} className={`shrink-0 ${HEURES.includes(time) ? 'text-brume' : ''}`} aria-hidden="true" />
                      <span>Autre</span>
                      <input aria-label="Choisir une autre heure" type="time" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" value={time} onChange={e => e.target.value && choisirHeure(e.target.value)} />
                    </label>
                  </div>
                </div>
                {loin && !birthday && time && date && (
                  <div className="pt-2.5" role="group" aria-label="À l’heure de quel endroit ?">
                    <Segments value={heureDou} onChange={choisirDou} options={[{ key: 'ici', label: `Heure ${elideDe(villeDe(loin.ici))}` }, { key: 'maison', label: `Heure ${elideDe(villeDe(loin.maison))}` }]} />
                    <p key={heureDou} className="anim-entre mt-1.5 px-0.5 text-note text-brume" role="status">Soit {vuDe(instant(time), heureDou === 'ici' ? loin.maison : loin.ici, new Date(`${date}T${time}`))}.</p>
                  </div>
                )}
              </Volet>
              <div className={`${ligne} mt-1`}>Toute la journée<Switch on={journee} onChange={(v) => { journeeTouchee.current = true; setJournee(v) }} label="Toute la journée" /></div>
              {/* la fin : le même jour, ou une autre date (sur plusieurs jours, sans interrupteur de plus) */}
              <Volet ouvert={journee} deborde={16}>
                <div className={ligne}>
                  Fin
                  <button id="event-fin" type="button" onClick={() => (tap(), plusieursTouche.current = true, setCalendrier('fin'))} aria-label={`Date de fin : ${fin > date ? dateCourte(fin) : 'le même jour'}`} className={`champ-evt presse flex items-center gap-1 rounded-full px-3 py-1.5 text-sous font-semibold ${fin > date ? 'bg-teinte-doux text-teinte-fonce' : 'bg-neutre text-encre'}`}>
                    <span key={fin}>{fin > date ? dateCourte(fin) : 'Le même jour'}</span>
                    <ChevronDown size={15} className="opacity-70" />
                  </button>
                </div>
              </Volet>
            </>
          )}
          {ko && <p role="alert" className="mt-2 px-0.5 text-note text-rouge">La fin doit être le même jour ou après le début.</p>}
          {verification && <p role="status" className="mt-2 text-note text-brume">Vérification des horaires…</p>}
          {horairesNonVerifies && <p role="status" className="mt-2 text-note text-peche-fonce">Emplois du temps indisponibles. Seuls les événements visibles ont été vérifiés.</p>}
          <Etage ouvert={!!dejaNote}>{dejaNote && (
            <p key={dejaNote.id} role="status" className="anim-entre mt-2.5 flex items-start gap-2.5 rounded-[14px] bg-peche-doux px-3 py-2.5 text-note text-encre">
              <CalendarClock size={17} strokeWidth={2.4} className="mt-0.5 shrink-0 text-peche-fonce" aria-hidden="true" />
              <span className="min-w-0 wrap-anywhere"><span className="block font-bold">Un événement similaire est déjà prévu ce jour-là</span>{dejaNote.title}{!dejaNote.all_day && ` · ${timeLabel(new Date(dejaNote.starts_at))}${aussiMaison(new Date(dejaNote.starts_at), dejaNote.fuseau)}`}</span>
            </p>
          )}</Etage>
          <Etage ouvert={!!(conflit && !(conflitPareil && dejaNote))}>{conflit && !(conflitPareil && dejaNote) && (
            <div key={conflit.jour.getTime()} role="status" className="anim-entre mt-2.5 flex items-start gap-2.5 rounded-[14px] bg-peche-doux px-3 py-2.5">
              <CalendarClock size={17} strokeWidth={2.4} className="mt-0.5 shrink-0 text-peche-fonce" />
              <p className="min-w-0 wrap-anywhere text-note text-encre">
                <span className="block font-bold">{conflit.titre}</span>
                {conflit.details.slice(0, 3).map((texte, i) => <span key={i} className="block wrap-anywhere">{texte}</span>)}
                {conflit.details.length > 3 && <span>+ {conflit.details.length - 3} {conflit.details.length === 4 ? 'autre conflit' : 'autres conflits'}</span>}
              </p>
            </div>
          )}</Etage>
        </div>

        {/* les options, repliées : un « + » les déplie ; une fois remplies, on lit ce qu'on a choisi */}
        <div className="border-t border-trait py-1">
          {!birthday && (
            <OptionEvt icone={Repeat} label="Répétition" valeur={rep ? repLabel(rep) : ''} ouvert={ouvert === 'rep'} onToggle={() => deplier('rep')}>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Répétition">
                {repetitions.map((o) => (
                  <button key={o.label} type="button" aria-pressed={rep === o.v} onClick={() => { select(); repTouchee.current = true; setRep(o.v); window.setTimeout(() => setOuvert(null), 260) }} className={puce(rep === o.v)}>{o.label}</button>
                ))}
              </div>
            </OptionEvt>
          )}
          <OptionEvt icone={MapPin} label="Lieu" valeur={lieuCourt(lieu)} ouvert={ouvert === 'lieu'} onToggle={() => deplier('lieu')}>
            <ChampsLieu valeur={lieuS} onChange={setLieuS} endroits={state.endroits} deja={lieuxConnus} onValider={() => setOuvert(null)} placeholderNom={categorieDe(kind).lieu} />
          </OptionEvt>
          {/* le resto ou la sortie de la wishlist (Elisa, 20 déc.) : sous le lieu, qu'il remplit */}
          {envieProposees.length > 0 && (
            <OptionEvt icone={genresEnvie.length === 1 && genresEnvie[0] === 'lieu' ? Ticket : Utensils} label={labelEnvie} valeur={envie?.titre ?? ''} ouvert={ouvert === 'envie'} onToggle={() => deplier('envie')}>
              <ChampLieuEnvie lieux={envieProposees} choisi={envie} onChoisir={choisirEnvie} />
            </OptionEvt>
          )}
          {/* le lien d'une réunion (Elisa, 18 déc.) : à côté du lieu, pas à sa place (une réunion peut avoir les deux) */}
          {((!birthday && kind !== 'vacances') || visioTexte) && (
            <OptionEvt icone={Video} label="Visio" valeur={visio ? nomVisio(visio) : ''} ouvert={ouvert === 'visio'} onToggle={() => deplier('visio')}>
              <ChampVisio valeur={visioTexte} onChange={setVisioTexte} onValider={() => setOuvert(null)} />
            </OptionEvt>
          )}
          {/* Même ligne et même hauteur à l'ajout comme au retrait : pas de saut de la fiche. Une corbeille désigne le fichier, jamais une seconde croix de fermeture. */}
          <div className="flex h-[52px] items-center gap-3" data-remonter>
            {billet ? (
              <>
                {billet.apercu ? <img src={billet.apercu} alt="" className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-trait" />
                  : <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-teinte-doux text-teinte-fonce"><FileText size={19} aria-hidden="true" /></span>}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-corps font-semibold">{nomPiece(billet)}</span>
                  <span className="block text-note text-brume">Pièce jointe à l’événement</span>
                </span>
                <button type="button" onClick={() => (tap(), setBillet(null))} aria-label="Retirer la pièce jointe" className="presse grid h-10 w-10 shrink-0 place-items-center rounded-full bg-doux text-rouge"><Trash2 size={18} strokeWidth={2.2} aria-hidden="true" /></button>
              </>
            ) : (
              <button type="button" disabled={jointure} aria-busy={jointure || undefined} onClick={() => (tap(), champFichier.current?.click())} className="presse-ligne presse-large flex h-full w-full items-center gap-3 text-left text-corps">
                <Paperclip size={19} strokeWidth={2.2} className="shrink-0 text-brume" aria-hidden="true" />
                <span className="flex-1">{jointure ? 'Un instant…' : 'Pièce jointe'}</span>
                <Plus size={18} strokeWidth={2.4} className="shrink-0 text-brume" aria-hidden="true" />
              </button>
            )}
            <input ref={champFichier} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void joindre(f) }} />
          </div>
          {!event && peutPreparer && (
            <OptionEvt icone={ListChecks} label="À préparer" valeur={prep.length ? `${prep.length} préparatif${prep.length > 1 ? 's' : ''}` : idees.length ? `${idees.length} idée${idees.length > 1 ? 's' : ''}` : ''} ouvert={ouvert === 'prep'} onToggle={() => deplier('prep')}>
              <ListeEcrite lignes={prep} onChange={setPrep} idees={idees} enAttente={prepEnAttente} nom="Ajouter une chose à préparer" dit="Une chose à préparer" />
            </OptionEvt>
          )}
          <OptionEvt icone={AlignLeft} label="Notes" valeur={notesResume} ouvert={ouvert === 'notes'} onToggle={() => deplier('notes')}>
            <textarea id="event-details" className="block min-h-[76px] w-full resize-none rounded-[14px] bg-doux px-3.5 py-3 text-corps outline-hidden transition-shadow placeholder:text-pale focus:shadow-[0_0_0_2px_rgba(112,80,213,0.35)]" placeholder={categorieDe(kind).notes} maxLength={500} value={description} onChange={e => setDescription(e.target.value)} aria-label="Notes" />
          </OptionEvt>
        </div>
      </section>
      {/* « Choisir une icône » : les huit illustrations des catégories, et un autre dessin si on veut */}
      {/* « Choisir une icône » : une seule fenêtre, deux onglets (Elisa, 3 déc. : « trop de fenêtres superposées »).
          La catégorie range l'événement (et donne son image) ; un sticker ne change que l'image : un gâteau ne fait
          pas d'un repas un anniversaire */}
      {choixIcone && (
        <Sheet title="Choisir une icône" onClose={() => (annulerFermetureIcone(), setChoixIcone(false), setOngletIcone('categories'))}>
          <Segments passage value={ongletIcone} onChange={(o) => setOngletIcone(o)} options={[{ key: 'categories', label: 'Catégories' }, { key: 'stickers', label: 'Stickers' }]} />
          {ongletIcone === 'categories' ? (
            <div key="cat" className="anim-entre mt-3 grid grid-cols-3 gap-2" role="group" aria-label="La catégorie">
              {CATEGORIES_PROPOSEES.map((k) => {
                const on = kind === k.key
                return (
                  <button key={k.key} type="button" aria-pressed={on} aria-label={k.label} onClick={(e) => { select(); kindChoisi.current = true; changeKind(k.key); setSticker(null); rebond(e.currentTarget.querySelector('img')); fermerIconeBientot() }}
                    className={`presse choix-pop flex h-[84px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-[16px] px-1 text-sous font-bold transition-[box-shadow,background-color,color] duration-200 ${on ? 'bg-teinte-doux text-teinte-fonce shadow-[inset_0_0_0_2px_#7050D5]' : 'bg-carte text-encre'}`}>
                    <span className={`flex transition-transform duration-200 ease-out motion-reduce:transition-none ${on ? '-translate-y-0.5 scale-110' : ''}`}>
                      <Art name={k.art} size={38} />
                    </span>
                    <span className="max-w-full truncate">{k.court}</span>
                  </button>
                )
              })}
            </div>
          ) : (
            <div key="stk" className="anim-entre mt-3">
              <StickerTray start="fete" hauteurGrille={236} onClose={() => setOngletIcone('categories')} onPick={(key) => { setSticker(key); fermerIconeBientot() }} />
            </div>
          )}
          <div className="mt-3 flex min-h-11 items-center justify-between gap-2 border-t border-trait px-0.5 pt-2">
            <p className="min-w-0 text-sous text-brume">
              Sélection : <span key={`${kind}-${sticker ?? ''}`} className="anim-fondu inline-block font-semibold text-encre">{sticker ? `un sticker · ${categorieDe(kind).label}` : categorieDe(kind).label}</span>
            </p>
            {sticker && <button type="button" onClick={() => (tap(), setSticker(null))} className="presse min-h-11 shrink-0 px-1 text-sous font-semibold text-teinte-fonce">Enlever le sticker</button>}
          </div>
        </Sheet>
      )}
      {calendrier && (
        <ChoixDate
          titre={calendrier === 'fin' ? 'Jusqu’au' : birthday ? 'Le jour de l’anniversaire' : 'Choisir une date'}
          value={calendrier === 'fin' ? fin || date : date}
          min={calendrier === 'fin' ? date : undefined}
          debut={calendrier === 'fin' ? date : undefined}
          sansAnnee={birthday && calendrier === 'date'}
          onChoisir={(v) => (calendrier === 'fin' ? setFin(v) : (setDate(v), setJourChoisi(true)))}
          onClose={() => setCalendrier(null)}
        />
      )}
    </Sheet>
  )
}

/** Une option de la fiche « Nouvel événement », repliée : son nom et un « + » ; remplie, ce qu'on a choisi (en
 *  entier : long, il passe sous le nom au lieu de finir par « … », 27 déc.). */
function OptionEvt({ icone: I, label, valeur, ouvert, onToggle, children, alerte, valeurDessous = valeur.length > 17 }: { icone: typeof CalendarDays; label: string; valeur: string; valeurDessous?: boolean; ouvert: boolean; onToggle: () => void; children: React.ReactNode; alerte?: string }) {
  return (
    <div data-remonter>
      <button type="button" onClick={onToggle} aria-expanded={ouvert} className="presse-ligne presse-large flex min-h-[44px] w-full items-center gap-3 text-left text-corps">
        <I size={19} strokeWidth={2.2} className="shrink-0 text-brume" aria-hidden="true" />
        <span className={valeurDessous ? 'min-w-0 flex-1 py-2' : 'flex-1'}>
          {label}
          {valeurDessous && !ouvert && <span className="line-clamp-4 wrap-anywhere text-sous font-semibold text-encre">{valeur}</span>}
        </span>
        {valeurDessous && !ouvert ? (
          <ChevronRight size={16} className="shrink-0 text-brume" aria-hidden="true" />
        ) : valeur && !ouvert ? (
          <span key={valeur} className="anim-entre max-w-[52%] truncate text-sous font-semibold text-encre">{valeur}</span>
        ) : (
          <Plus size={18} strokeWidth={2.4} className={`shrink-0 text-brume transition-transform duration-200 ${ouvert ? 'rotate-45' : ''}`} aria-hidden="true" />
        )}
      </button>
      {/* un avertissement : en orange, sous la ligne, même repliée */}
      {alerte && <p className="anim-entre -mt-1 flex gap-1.5 pb-2.5 pl-8 text-note text-peche-fonce" role="status"><TriangleAlert size={14} strokeWidth={2.4} className="mt-[3px] shrink-0" aria-hidden="true" />{alerte}</p>}
      <Volet ouvert={ouvert} deborde={16} guider="cadre">
        <div className="pb-3 pt-0.5">{children}</div>
      </Volet>
    </div>
  )
}

/** Les actions de calendrier et de partage se trouvent sous les détails du rendez-vous. */
export function BadgeCompteARebours({ at, reference }: { at: Date; reference?: Date }) {
  const label = libelleCompteAReboursAnniversaire(at, reference)
  if (!label) return null
  // du texte violet, plus une pastille (Elisa, 11 déc.)
  return <span className="block w-fit text-note font-semibold text-teinte-fonce">{label}</span>
}

export function EventDetailSheet({ event, at: choisie, onClose }: { event: FamEvent; at?: Date; onClose: () => void }) {
  const { state, run, toast, api } = useHome()
  const ev = state.events.find((x) => x.id === event.id) ?? event // la version à jour, après une modification
  const [modif, setModif] = useState(false)
  const [copie, setCopie] = useState(false)
  // « Modifier » refermé, la fiche revient où on l'avait laissée
  const lieu = useRef(0)
  const [toutLire, setToutLire] = useState(false)
  const [tousLesGens, setTousLesGens] = useState(false)
  // les choses à faire pour cet événement (Elisa, 21 novembre) : tout le monde peut en ajouter et en cocher
  const peutLier = useLienTaches(api, state.items)
  // ce qui n'était pas encore lu à l'ouverture se déplie, au lieu de pousser la fiche d'un coup
  const apresCoup = useRef(false)
  // (« Modifier » refermé : la fiche revient entière, sans redéplier ses préparatifs ; Elisa, 26 déc. : « ça saute »)
  useEffect(() => { apresCoup.current = !modif && !copie }, [modif, copie])
  const taches = uneParSerie(state.items.filter((i) => i.kind === 'tache' && i.event_id === ev.id))
  // ajouter une adresse sans passer par « Modifier » (Elisa, 21 novembre : « de ici pouvoir mettre une adresse »)
  const [ajoutLieu, setAjoutLieu] = useState(false)
  const [lieuS, setLieuS] = useState<LieuSaisi>(LIEU_VIDE)
  const [lieuArrive, setLieuArrive] = useState(false)
  const lieuxConnus = useMemo(() => [...new Set([...state.events].sort((a, b) => b.starts_at.localeCompare(a.starts_at)).map((e) => e.lieu?.trim()).filter((x): x is string => !!x))], [state.events])
  const enregistrerLieu = async () => {
    const l = composerLieu(lieuS)
    if (!l) return
    ;(document.activeElement as HTMLElement | null)?.blur?.()
    setAjoutLieu(false)
    setLieuArrive(true)
    window.setTimeout(() => setLieuArrive(false), 1600)
    const ok = await run((a) => a.updateEvent(ev.id, { lieu: l }), undefined, (st) => ({ ...st, events: st.events.map((x) => (x.id === ev.id ? { ...x, lieu: l } : x)) }))
    if (ok) success()
    else {
      setLieuS(lireLieu(l))
      setAjoutLieu(true)
    }
  }
  const at = dateEvenementAffichee(ev, choisie)
  // l'activité en direct (appli iPhone) : ce rendez-vous sur l'écran verrouillé et dans l'île dynamique,
  // proposé quand il commence dans la journée (iOS la garde 8 heures au plus)
  const bientot = !!suivable(ev)
  // l'état de l'iPhone, tenu à jour d'où qu'il change (Elisa, 19 déc. : « quand on modifie, des fois, le toggle part ») :
  // la fiche ne garde plus sa propre copie, lue une fois à l'ouverture, qu'une modification de l'événement laissait
  // en arrière ; et une lecture qui échoue ne retire plus l'interrupteur (src/lib/direct.ts)
  const etat = useEtatDirect()
  // relu à l'ouverture, et après chaque modification de l'heure
  useEffect(() => void etatDirect(), [ev.id, ev.starts_at, ev.all_day])
  // ce qu'on vient de choisir, le temps que l'iPhone réponde
  const [voulu, setVoulu] = useState<boolean | null>(null)
  const surIPhone = etat.ids.includes(ev.id)
  useEffect(() => { if (voulu !== null && surIPhone === voulu) setVoulu(null) }, [surIPhone, voulu])
  const direct = { possible: etat.possible, suivi: voulu ?? surIPhone }
  const basculerDirect = async (oui: boolean) => {
    setVoulu(oui)
    if (!oui) return void retirerRendezVous(ev)
    const r = await suivreRendezVous(ev, state.members, state.me.id, state.endroits)
    if (r === 'lancee') return success()
    setVoulu(null)
    toast(r === 'refusee' ? 'Active les activités en direct dans les réglages de Nidoo sur ton iPhone.' : 'Impossible de l’afficher sur l’écran verrouillé pour le moment.', 'err')
  }
  const author = state.members.find((m) => m.id === ev.created_by)
  // seule la personne qui l'a ajouté peut le modifier ou le supprimer (Elisa, 21 novembre) ;
  // un événement familial dont l'auteur n'est plus dans la maison reste modifiable par tous
  // et son propre anniversaire, même ajouté par un proche : c'est le sien (Elisa, 29 nov. : « avec l'accord du membre »)
  const peutModifier = peutModifierEvenement(ev, state.members, state.me)
  const fin = finDe(ev, at)
  const d0 = new Date()
  d0.setHours(0, 0, 0, 0)
  // la date en court (Elisa, 3 déc. : « Du 31 déc. 2026 au 22 janv. 2027 ») ; un seul jour garde son nom
  const quand = quandCourt(at, fin, { plusieurs: joursEnPlus(ev) > 0, journee: ev.all_day, long: true, fuseau: ev.fuseau })
  const diff = joursAvantDate(at, d0)
  const birthday = ev.kind === 'anniversaire'
  const soon = diff < 0 ? fin < d0 ? 'Passé' : 'En ce moment' : birthday ? libelleCompteAReboursAnniversaire(at, d0) : diff === 0 ? 'Aujourd’hui' : diff === 1 ? 'Demain' : diff <= 60 ? `Dans ${diff} jours` : null
  if (modif && peutModifier) return <EventSheet event={ev} onClose={() => setModif(false)} />
  // « Dupliquer » : la même fiche, à enregistrer comme un nouvel événement (avec ses choses à préparer)
  if (copie) return <EventSheet modele={ev} prep0={taches.filter(familial).map((t) => t.title)} onClose={() => setCopie(false)} />
  const concernes = (ev.members ?? []).length ? devant(state.members.filter((m) => ev.members!.includes(m.id)), state.me.id) : []
  // à neuf, la liste des prénoms prenait cinq lignes : « Tout le monde sauf Papi et toi », et tous d'un toucher (23 déc.)
  const qui = quiParticipe(state.members, ev.members, state.me.id)
  const beaucoup = concernes.length > 4
  // l'anniversaire d'un membre : sa tête à la place de l'image
  const fete = birthday ? state.members.find((m) => anniversaireDe(m, [ev])) : undefined
  // plus de « Supprimer ? » à confirmer : la fiche redescend, l'événement se barre à sa place et « Annuler » le rend (Elisa,
  // 17 déc.). Toute une série, elle, se confirme encore : on n'en voit qu'une date ici.
  const supprimer = async () => {
    const serie = repeteDe(ev)
    if (serie && !(await confirmer({ title: `Supprimer « ${titreCalendrier(ev)} » ?`, message: serie === 'annee' ? 'Il revient chaque année : toutes ses dates partent de l’agenda de la famille.' : 'Toutes ses dates partent de l’agenda de la famille.', confirm: serie === 'annee' ? 'Supprimer' : 'Supprimer toute la série', destructive: true }))) return
    choc()
    onClose()
    void retirerSurPlace({
      cle: cleEvenement(ev.id),
      nom: titreCalendrier(ev),
      feuille: true,
      faire: async () => {
        await finDuPli()
        await run((api) => api.deleteEvent(ev.id))
      },
    })
  }
  const calendrier = async () => {
    // une de nos adresses (« École ») : le calendrier du téléphone reçoit aussi l'adresse, le nom seul n'y dirait rien
    let aAjouter = ev.lieu ? { ...ev, lieu: lieuComplet(ev.lieu, state.endroits) } : ev
    if (repeteDe(ev)) {
      const choix = await choisir({
        title: 'Ajouter à mon calendrier',
        message: quand,
        actions: [{ label: 'Cette date seulement' }, { label: 'Toute la série' }],
      })
      if (choix < 0) return
      if (choix === 0) {
        aAjouter = {
          ...aAjouter,
          id: `${ev.id}-${todayKey(at)}`,
          starts_at: at.toISOString(),
          ends_on: joursEnPlus(ev) ? todayKey(fin) : null,
          weekly: false,
          yearly: false,
          repete: null,
        }
      }
    }
    const r = await ajouterAuCalendrier(aAjouter)
    if (r === 'ajoute') success()
    else if (r === 'safari') toast('Le navigateur s’ouvre : touche « Ajouter » pour le mettre dans ton calendrier', 'info')
  }
  const partager = async () => {
    const r = await partagerTexte(`${titreCalendrier(ev)} : ${quand.charAt(0).toLowerCase()}${quand.slice(1)}${ev.lieu ? `, ${lieuComplet(ev.lieu, state.endroits)}` : ''}${ev.visio ? `\nVisio : ${ev.visio}` : ''}${ev.description ? `\n${ev.description}` : ''}`)
    if (r === 'copie') toast('Copié : tu peux le coller dans un message')
  }
  // le lieu : une de nos adresses (« École ») mène à son point exact ; sinon le texte, tel qu'il est écrit
  // la visio (Elisa, 18 déc.) : sa ligne à elle ; un lien de visio collé dans le lieu (avant qu'elle ait son champ) y
  // passe, le lieu garde le reste
  const visio = visioDe(ev)
  const avecVisio = visioDuLieu(ev.lieu)
  const lieuEv = avecVisio ? avecVisio.reste || null : ev.lieu ?? null
  const lieuVu = lieuEv ? lieuAffiche(lieuEv, state.endroits) : null
  const route = lieuEv ? routeEvenement({ ...ev, lieu: lieuEv }, state.endroits) : null
  const lienColle = lienDuLieu(lieuEv)
  const notes = lireNotes(ev.description)
  const actions = [
    // « Mon calendrier » (Elisa, 3 déc.) : celui du téléphone, pas l'agenda de NIDOO
    familial(ev) && { icone: CalendarPlus, mot: 'Mon calendrier', onClick: () => void calendrier() },
    familial(ev) && { icone: Share, mot: 'Partager', onClick: () => void partager() },
    peutModifier && { icone: PenLine, mot: 'Modifier', onClick: () => setModif(true) },
  ].filter((g): g is GesteRond => !!g)
  // « ··· » (Elisa, 3 déc.) : la suppression n'est plus un gros bouton rouge en bas, elle attend dans ce menu
  const options = async () => {
    tap()
    const choix: { label: string; destructive?: boolean; go: () => void }[] = [
      ...(peutModifier ? [{ label: 'Modifier', go: () => setModif(true) }] : []),
      ...(familial(ev) || peutModifier ? [{ label: 'Dupliquer', go: () => setCopie(true) }] : []),
      ...(peutModifier ? [{ label: 'Supprimer l’événement', destructive: true, go: () => void supprimer() }] : []),
    ]
    const i = await choisir({ title: titreCalendrier(ev), actions: choix.map(({ label, destructive }) => ({ label, destructive })) })
    if (i >= 0) choix[i].go()
  }

  return (
    <Sheet title={estFete(ev) ? 'Fête' : categorieDe(ev.kind).label} onClose={onClose} lieu={lieu}>
      {/* l'événement d'abord, et rien d'autre dans sa carte (Elisa, 3 déc. : « l'événement doit rester l'information
          principale ») ; ses options dans « ··· », en haut à droite */}
      <div className="fiche-rendez-vous">
        <div className="min-w-0 flex-1">
          {(soon || repeteDe(ev)) && (
            // « Demain · Chaque année » : une ligne de texte au-dessus du titre, plus deux pastilles
            <div className="mb-1 flex flex-wrap items-center gap-x-2.5 text-note font-semibold">
              {soon && (birthday && diff >= 0 ? <BadgeCompteARebours at={at} reference={d0} /> : <span className="text-teinte-fonce">{soon}</span>)}
              {repeteDe(ev) && (
                <span className="flex items-center gap-1 text-brume">
                  <Repeat size={12} strokeWidth={2.6} aria-hidden="true" /> {repeteDe(ev) === 'annee' ? 'Chaque année' : rythme(ev, at)}
                </span>
              )}
            </div>
          )}
          <h3 className="wrap-break-word font-rond text-titre2 leading-tight">{titreCalendrier(ev)}</h3>
          {!familial(ev) && (
            <p className="mt-1 flex items-center gap-1 wrap-anywhere text-note text-teinte-fonce">
              {/* le cadenas : moi seul ; partagé avec certaines personnes, leurs silhouettes (Elisa, 20 déc.) */}
              {accesAgenda(ev, state.me.id).visibilite === 'prive' ? <Lock size={14} className="shrink-0" aria-hidden="true" /> : <Users size={14} className="shrink-0" aria-hidden="true" />} {libelleAcces(accesAgenda(ev, state.me.id), id => state.members.find(m => m.id === id)?.display_name)}
            </p>
          )}
          <p className="mt-1 text-sous text-encre/80">{quand}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end self-stretch">
          {(familial(ev) || peutModifier) && <button type="button" onClick={() => void options()} aria-label="Plus d’options" className="presse -mr-1.5 -mt-1.5 grid h-10 w-10 place-items-center rounded-full text-teinte-fonce">
            <Ellipsis size={21} aria-hidden="true" />
          </button>}
          <span className="fiche-rendez-vous-art relative" aria-hidden="true">
            {fete ? (
              <>
                <Avatar m={fete} size={48} mood />
                <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-carte shadow-carte"><EventIcon event={ev} size={20} /></span>
              </>
            ) : <EventIcon event={ev} size={50} />}
          </span>
        </div>
      </div>

      {/* sur l'écran verrouillé (Elisa, 19 déc. : « plus haut ») : juste sous l'événement, avec son « Aujourd'hui ».
          C'est le geste du jour même, il ne reste pas caché sous les billets et l'album. S'il arrive après coup
          (le premier état lu de l'iPhone), il se déplie en douceur au lieu de pousser la fiche d'un coup. */}
      {/* (un peu de marge autour de la carte, rendue en dessous : son ombre n'est pas coupée par le volet) */}
      {/* l'heure passée, une activité encore à l'écran (« Ton billet », « Rejoindre », « Y aller ») garde son interrupteur */}
      <Volet ouvert={(bientot || direct.suivi) && direct.possible} deborde={2} className={(bientot || direct.suivi) && direct.possible ? '-mb-1.5' : ''}>
        <div className="pb-1.5">
        <div className="mt-3 flex items-center gap-3 rounded-groupe bg-carte py-2.5 pl-3.5 pr-3 shadow-carte">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[#241B4D] text-[#CFC1FF]">
            <Timer size={20} strokeWidth={2.3} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-appel font-semibold">Sur l’écran verrouillé</span>
            <span className="block text-note text-brume">{bientot ? 'Le compte à rebours, aussi dans l’île dynamique' : 'C’est l’heure : le raccourci est sur l’écran verrouillé'}</span>
          </span>
          <Switch on={direct.suivi} label="Suivre ce rendez-vous sur l’écran verrouillé" onChange={(v) => void basculerDirect(v)} />
        </div>
        </div>
      </Volet>

      <div className="groupe mt-3">
        {visio && (
          <button type="button" onClick={() => (tap(), ouvrirAdresse(visio))} className="presse-ligne block w-full text-left">
            <Info icone={<Video size={18} strokeWidth={2.3} />} fleche>
              <span className="block wrap-break-word font-semibold">{nomVisio(visio)}</span>
              <span className="block text-note font-semibold text-teinte-fonce">Rejoindre la réunion</span>
            </Info>
          </button>
        )}
        {/* une réunion en visio n'a pas besoin qu'on lui demande une adresse */}
        {!lieuEv && !visio && peutModifier && (ajoutLieu ? (
          <form className="anim-entre border-b border-trait p-3" onSubmit={(e) => { e.preventDefault(); void enregistrerLieu() }}>
            <ChampsLieu valeur={lieuS} onChange={setLieuS} endroits={state.endroits} deja={lieuxConnus} />
            <div className="mt-2.5 flex gap-2">
              <button type="button" onClick={() => (tap(), setAjoutLieu(false), setLieuS(LIEU_VIDE))} className="presse min-h-11 flex-1 rounded-full bg-doux text-sous font-semibold text-encre">Annuler</button>
              <button type="submit" disabled={!composerLieu(lieuS)} className="presse flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-teinte text-sous font-bold text-white transition-opacity disabled:opacity-40">
                <Check size={17} strokeWidth={3} /> Enregistrer
              </button>
            </div>
          </form>
        ) : (
          <button type="button" onClick={() => (tap(), setAjoutLieu(true))} className="presse-ligne block w-full text-left">
            <Info icone={<MapPin size={18} strokeWidth={2.3} />} fleche>
              <span className="block font-semibold text-teinte-fonce">Ajouter une adresse</span>
              <span className="text-note text-brume">Pour l’itinéraire et le calendrier</span>
            </Info>
          </button>
        ))}
        {lieuEv && (
          <button type="button" onClick={() => route && (tap(), suivreRoute(route))} disabled={!route} className={`presse-ligne block w-full text-left disabled:opacity-100 ${lieuArrive ? 'ligne-arrive' : ''}`}>
            {/* une de nos adresses : son nom, et l'adresse en dessous */}
            {/* sans adresse ni lieu enregistré (« Chez Mamie ») : le nom seul, pas d'itinéraire (Elisa, 3 déc.) */}
            <Info icone={lieuVu?.endroit ? <IconeEndroit nom={lieuVu.endroit.nom} size={18} /> : <MapPin size={18} strokeWidth={2.3} />} fleche={!!route}>
              <span className={`block wrap-break-word ${lieuVu?.endroit || lireLieu(lieuEv).nom ? 'font-semibold' : ''}`}>{lienColle ? lienColle.reste || lienColle.lien.nom : lieuVu?.titre ?? lieuEv}</span>
              {lieuVu?.detail && !lienColle && <span className="block wrap-break-word text-note text-brume">{lieuVu.detail}</span>}
              {/* ce que fait la ligne, en violet : on voit qu'elle se touche (Elisa, 17 déc.) */}
              {route && <span className="block text-note font-semibold text-teinte-fonce">{'lien' in route ? `Ouvrir ${route.lien.nom}` : 'Voir l’itinéraire'}</span>}
            </Info>
          </button>
        )}
        {/* le lieu a un numéro (la crèche, l'école) : l'appeler d'ici (Elisa, 1ᵉʳ déc.) */}
        {lieuVu?.endroit?.telephone && (
          <a href={lienAppel(lieuVu.endroit.telephone)} onClick={() => tap()} className="presse-ligne block w-full text-left">
            <Info icone={<Phone size={18} strokeWidth={2.3} className="text-vert-fonce" />}>
              <span className="block wrap-break-word font-semibold">Appeler {lieuVu.endroit.nom}</span>
              <span className="text-note text-brume">{numeroAvecDrapeau(lieuVu.endroit.telephone)}</span>
            </Info>
          </a>
        )}
        <Info icone={concernes.length ? <Users size={18} strokeWidth={2.3} /> : <House size={18} strokeWidth={2.3} />} dernier={!notes.morceaux.length && !notes.seuls.length}>
          {beaucoup ? (
            <>
              <button type="button" onClick={() => (tap(), setTousLesGens((x) => !x))} aria-expanded={tousLesGens} aria-label={`${qui} : ${tousLesGens ? 'replier la liste' : `voir les ${concernes.length} personnes`}`} className="presse -my-2 flex min-h-11 w-full items-center gap-2.5 text-left">
                <span className="shrink-0 max-[379px]:hidden" aria-hidden="true"><MemberStack ids={concernes.map((m) => m.id)} size={26} max={2} /></span>
                <span className="min-w-0 flex-1">{qui}</span>
                <ChevronRight size={17} className={`shrink-0 text-pale transition-transform duration-200 ${tousLesGens ? 'rotate-90' : ''}`} aria-hidden="true" />
              </button>
              <Volet ouvert={tousLesGens}>
                <ul className="flex flex-wrap gap-1.5 pt-3" aria-label="Les participants">
                  {concernes.map((m) => (
                    <li key={m.id} className="flex items-center gap-1.5 rounded-full bg-doux py-1 pl-1 pr-3 text-note font-semibold">
                      <Avatar m={m} size={26} /> {m.id === state.me.id ? 'Toi' : m.display_name}
                    </li>
                  ))}
                </ul>
              </Volet>
            </>
          ) : (
            <span className="flex items-center gap-2">
              {concernes.length > 0 && <span className="shrink-0"><MemberStack ids={concernes.map((m) => m.id)} size={26} /></span>}
              <span className="min-w-0">{qui}</span>
            </span>
          )}
        </Info>
        {notes.morceaux.length > 0 && (
          <Info icone={<AlignLeft size={18} strokeWidth={2.3} />} dernier={!notes.seuls.length}>
            {/* un toucher déplie le texte ; un lien dans la phrase, lui, s'ouvre */}
            <div onClick={() => setToutLire((x) => !x)} className="whitespace-pre-wrap wrap-break-word" style={toutLire ? undefined : { display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
              <TexteNotes morceaux={notes.morceaux} />
            </div>
          </Info>
        )}
        {notes.seuls.map((l, k) => {
          const Icone = iconeLien(l)
          return (
            <a key={l.url} {...versLien(l)} onClick={() => tap()} className="presse-ligne block w-full text-left">
              <Info icone={<Icone size={18} strokeWidth={2.3} />} fleche dernier={k === notes.seuls.length - 1}>
                <span className="block wrap-anywhere font-semibold text-teinte-fonce">{libelleLien(l)}</span>
              </Info>
            </a>
          )
        })}
      </div>
      {/* le billet, gardé avec l'événement, à montrer le jour J (Elisa, 12 déc.) */}
      <BilletsEvenement key={`${state.me.id}:${ev.id}`} eventId={ev.id} createur={ev.created_by} />
      {/* sa wishlist et son album (Elisa, 15 déc.) */}
      {familial(ev) && <LiensEvenement ev={ev} fete={fete} passe={fin < d0} onPartir={onClose} />}
      {peutLier && <ArriveeDouce apres={apresCoup.current}><PreparationEvenement ev={ev} taches={taches} passe={fin < d0} /></ArriveeDouce>}
      {/* les trois actions dans une seule carte (avant : trois cartes) */}
      {actions.length > 0 && <Ronds gestes={actions} className="groupe mt-3 px-2 py-3.5" />}

      {/* qui l'a ajouté : en bas, en petit (Elisa, 3 déc.) */}
      {author && (
        <p className="mt-4 flex items-center justify-center gap-1.5 text-note text-brume">
          <Avatar m={author} size={18} />
          {/* « Sortie ajoutée par toi » (Elisa, 21 déc.) */}
          {`${AJOUTE_PAR[estFete(ev) ? 'evenement' : ev.kind] ?? 'Événement ajouté par'} ${author.id === state.me.id ? 'toi' : author.display_name}`}
        </p>
      )}
    </Sheet>
  )
}


/** En bas de la fiche : « Sortie ajoutée par toi » (Elisa, 21 déc.), le nom du genre accordé */
const AJOUTE_PAR: Partial<Record<string, string>> = {
  anniversaire: 'Anniversaire ajouté par', evenement: 'Fête ajoutée par', rdv: 'Rendez-vous ajouté par', activite: 'Activité ajoutée par',
  repas: 'Repas ajouté par', sortie: 'Sortie ajoutée par', vacances: 'Vacances ajoutées par',
}
