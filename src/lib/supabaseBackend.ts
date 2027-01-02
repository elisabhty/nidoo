import type { CalendrierEcole } from './calendrierScolaire'
import { evenementVisible } from './accesAgenda'
import { accentuer } from './accents'
import { folderAsset } from './folderMedia'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { SUPABASE_KEY, SUPABASE_URL } from '../config'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { jeuConnu } from './jeux'
import { auVraiJour, fuseauMaison } from './fuseau'
import { sansDoublons } from './partiesUniques'
import { jourMaison, type AnneeState, type MotMaison, type Secret } from './parties'
import { ENDROITS_MAX, nomPris, nomPropre, RAYON } from './endroits'
import { numeroPropre } from './telephone'
import { compteGarde, garderCompte, oublierCompte } from './trousseau'
import { gestesRendus, suivreJetonDirect } from './gesteDirect'
import type { AdventDoor, AppFlag, Answer, Apercu, Backend, Billet, DemandePassee, PersonneBloquee, Game, Partie, HouseCare, Pet, Circle, Drawing, DrawingData, Endroit, FamEvent, Family, FamilyState, Folder, JoinRequest, LienListe, LiveEvent, LiveInvite, MyRequest, FolderItem, FolderMember, ListItem, Member, Moment, PhotoLue, PollVote, RecetteAjoutee, RecetteEcrite, Reaction, StarEntry, Thought, Ecrit } from './types'
import type { Menu } from './menus'
import type { EtatBudget } from './budget'
import type { PrefsCuisine } from './cuisine'
import type { FicheAllergies } from './allergies'
import type { FicheHabitudes } from './habitudes'
import type { LigneJournal } from './journalPartage'
import type { ClesPartage, Partage } from './partages'
import { compressImage, daysAgoKey, todayKey, uid } from './util'
import { createSignedUrlCache } from './signedUrls'
import { ancienGenre } from './categories'
import { fuseauDici, type Changement, type ReglageNuits, type Reveil } from './nuits'
import type { ApercuDeux, Deux, CopieDeux, Historique, Piece } from './deuxMaisons'
import { lienDurable, type DocumentALire } from './lienImport'
import { lectureTraduite, recetteTraduite } from './traduction'
import type { LienLu } from './lecture/lien'
import type { ApercuDistant } from './apercuLien'
import type { EnvieLieu } from './envies'
import type { CategoriePerso } from './categoriesTaches'
import { hm, type Cours, type CoursEnfant, type CoursLu, type ExceptionCours, type PartageCours, type Pret, type Seance, type Zone } from './cours'

/** La base refuse une catégorie qu'elle ne connaît pas encore (avant 20261129160000_agenda_categories.sql). */
const refusCategorie = (e: { code?: string; message?: string } | null) => !!e && e.code === '23514' && /events_kind_check/.test(e.message ?? '')
import { ecrireCopie, effacerCopies, lireCopie } from './cacheEtat'
import { rangerAllergies } from './copieAllergies'
import { demanderIdentite } from './connexion'

/** Durée des liens signés des photos, en jours. */
const LIENS_JOURS = 7
let liensTimer: number | undefined
import { emptyCounts, type WeeklyCounts } from './weekly'
import { evenementDuLienAgenda } from './agendaLu'
import { langue, locale, suivre } from '../langues/parole'

// ───── Les commentaires du fil ─────
// Un commentaire est un moment qui répond à une publication (colonne reply_to, ajoutée par
// supabase/migrations/20261127150000_commentaires.sql). Tant qu'elle n'est pas là, le fil marche sans commentaires ;
// on regarde de nouveau, au plus une fois par minute, et dès qu'elle existe on ne regarde plus.
// Même chose pour les vidéos du fil (colonnes video_path et poster_path, supabase/migrations/20261127210000_videos_fil.sql).
const colonnesVues = new Map<string, { ok: boolean; at: number }>()
let sbCommentaires: SupabaseClient | null = null
async function colonneEnBase(colonne: 'reply_to' | 'video_path' | 'deleted_at' | 'photos' | 'hors_fil' | 'modifie_le' | 'vise') {
  const vu = colonnesVues.get(colonne)
  if (vu?.ok || (vu && Date.now() - vu.at < 60000) || !sbCommentaires) return vu?.ok ?? false
  const { error } = await sbCommentaires.from('moments').select(colonne).limit(1)
  colonnesVues.set(colonne, { ok: !error, at: Date.now() })
  return !error
}
/** Ce qui lit les photos et les documents dans le téléphone, chargé à la première lecture. */
const lecteur = () => import('./lecture/lecteur')
/** Ce qui fait d'un lien une recette, une envie ou un événement, dans le téléphone. */
const duLien = () => import('./lecture/lien')
/** Avant de lire ce qu'une page dit : sa langue et celle du téléphone (une recette en anglais se lit en français). */
const dansSaLangue = async (t: LienLu) => { if (!('carte' in t)) await import('../langues/lectureLangue').then((m) => m.preparerLecture([t.titre, t.legende || t.page.slice(0, 4000), t.recette?.nom, t.recette?.ingredients.join(' '), t.recette?.etapes.join(' ')].filter(Boolean).join(' '))).catch(() => undefined); return t }
const commentairesEnBase = () => colonneEnBase('reply_to')
const videosEnBase = () => colonneEnBase('video_path')
// …et plusieurs photos par publication (colonne photos, supabase/migrations/20261129120000_plusieurs_photos.sql)
const photosEnBase = () => colonneEnBase('photos')
// …et le défi photo gardé hors du fil (colonne hors_fil, supabase/migrations/20261129140000_defi_hors_fil.sql)
const horsFilEnBase = () => colonneEnBase('hors_fil')
// …et modifier son commentaire (colonne modifie_le, supabase/migrations/20261202230000_modifier_commentaire.sql)
const modifiablesEnBase = () => colonneEnBase('modifie_le')
// …et le message précis auquel une réponse répond (colonne vise, supabase/migrations/20261214120000_reponse_visee.sql)
const viseEnBase = () => colonneEnBase('vise')
/** Tous les fichiers d'une publication (pour les effacer avec elle). */
const fichiersDe = (m: Moment) => [m.image_path, m.audio_path, m.video_path, m.poster_path, ...(m.photos ?? [])].filter((x): x is string => !!x)
// …et pour la corbeille de 30 jours (supabase/migrations/20261127230000_corbeille.sql)
const corbeilleEnBase = () => colonneEnBase('deleted_at')

function check<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message)
  return r.data
}

// ───── Nos adresses ─────
// La table « endroits » (supabase/migrations/20261126013000_endroits.sql) les partage avec toute la famille. Tant
// qu'elle n'est pas là, elles sont gardées sur ce téléphone (les autres ne les voient pas) ; le jour où elle existe,
// elles rejoignent la maison toutes seules.
const COLONNES_ENDROIT = 'id, family_id, nom, adresse, lat, lon, rayon_m, created_at, telephone'
const cleEndroits = (fid: string) => `nidoo.endroits.${fid}`
const bonEndroit = (e: unknown): e is Endroit => {
  const x = e as Partial<Endroit> | null
  return !!x && typeof x.id === 'string' && typeof x.nom === 'string' && Number.isFinite(x.lat) && Number.isFinite(x.lon) && Number.isFinite(x.rayon_m)
}
function lireEndroits(fid: string): Endroit[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(cleEndroits(fid)) ?? '[]')
    return Array.isArray(v) ? v.filter(bonEndroit) : []
  } catch {
    return []
  }
}
function ecrireEndroits(fid: string, liste: Endroit[]) {
  try {
    if (liste.length) localStorage.setItem(cleEndroits(fid), JSON.stringify(liste))
    else localStorage.removeItem(cleEndroits(fid))
  } catch {
    /* stockage refusé : elles resteront le temps de la session */
  }
}
/** La table est absente depuis peu : on ne l'a pas redemandée. */
const PAS_DEMANDE = 'PAS_DEMANDE'
/** Une tâche pour une ou plusieurs personnes : la première dans assigned_to, les autres dans aussi_a. */
const versAssignesBase = (pour: string | readonly string[] | null | undefined) => {
  const ids = pour == null ? [] : typeof pour === 'string' ? [pour] : [...new Set(pour)]
  return { assigned_to: ids[0] ?? null, ...(ids.length > 1 ? { aussi_a: ids.slice(1) } : {}) }
}
/** La base répond qu'elle ne connaît pas la table (elle n'a pas encore reçu la migration). */
const tableAbsente = (e: { code?: string; message: string }) => /PGRST205|42P01/.test(e.code ?? '') || /schema cache|does not exist/i.test(e.message)
const colonneAbsente = (e: { code?: string; message: string }) => /42703|PGRST204/.test(e.code ?? '') || /column .* does not exist/i.test(e.message)
const fonctionAbsente = (e: { code?: string; message: string }) => /PGRST202|42883/.test(e.code ?? '') || /could not find the function/i.test(e.message)
/** La base garde la trace des gardes de nuit, et ne les montre qu'aux deux parents (null : on ne sait pas encore). */
let nuitsEnTrace: boolean | null = null
/** La base ne garde pas encore le fuseau d'un événement (20261226200000_evenement_fuseau.sql) : il s'enregistre sans. */
let sansFuseau = false
// une base sans l'heure des tâches (20261226230000_siri_repond_et_change.sql) : la tâche s'écrit sans elle
let sansHeure = false
/** La base ne garde pas encore l'image d'une attention pour les widgets (20261225050000_widgets_photos_gestes.sql) : vu quand
 *  (0 : elle la garde). */
let sansVignette = 0
/** La base ne connaît pas encore les deux maisons d'un enfant : vu quand (0 : elle les connaît). */
let sansDeux = 0
/** La base sait mettre des cœurs sur les réponses et laisser modifier la sienne (migration
 *  20261204090000_reponses_vivantes) : null tant qu'on ne sait pas ; on redemande toutes les quinze minutes. */
let coeursEnBase: boolean | null = null
let coeursVuLe = 0
// Mon numéro (members.telephone, migration 20261201140000_telephones.sql) : tant que la base ne le connaît pas, il
// reste sur ce téléphone, et monte tout seul le jour où elle le connaît.
const cleNumero = (memberId: string) => `nidoo.numero.${memberId}`
function lireNumero(memberId: string): string | null {
  try {
    return localStorage.getItem(cleNumero(memberId))
  } catch {
    return null
  }
}
function garderNumero(memberId: string, numero: string | null) {
  try {
    if (numero) localStorage.setItem(cleNumero(memberId), numero)
    else localStorage.removeItem(cleNumero(memberId))
  } catch {
    /* rien */
  }
}

export function createSupabaseBackend(): Backend {
  const personnagesEnvoyes = new Map<string, NonNullable<MyRequest['moi']>>()
  /** « notifier » peut envoyer (supabase/functions/notifier, sorte « etat ») : un oui se retient, un non se redemande */
  let envoiPret = false
  const envoiPossible = async () => (envoiPret ||= !!((await sb.functions.invoke('notifier', { body: { sorte: 'etat' } }).catch(() => null))?.data as { pret?: boolean } | null)?.pret)
  const sb: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'nidoo.auth' },
  })
  /** Ce qu'un lien dit de lui-même (fonction lire-lien, mode « texte », sans IA). Erreurs : « lien », « page », « limite », « connexion », « reseau ». */
  const demanderTexte = async (url: string): Promise<LienLu> => {
    const { data, error } = await sb.functions.invoke('lire-lien', { body: { url, mode: 'texte' } })
    if (error) {
      const raison = await (error as { context?: Response }).context?.json?.().then((j: { erreur?: string }) => j?.erreur, () => undefined)
      throw new Error(raison ?? 'reseau')
    }
    const l = data as LienLu | { erreur: string } | null
    if (!l || 'erreur' in l) throw new Error(l?.erreur ?? 'reseau')
    return l
  }
  // un lien partagé se lit une fois : le formulaire où il se range reprend ce qui vient d'être lu, sans rouvrir la page
  const lus = new Map<string, { quand: number; l: LienLu }>()
  const lireTexte = async (url: string): Promise<LienLu> => {
    const vu = lus.get(url)
    if (vu && Date.now() - vu.quand < 180_000) return vu.l
    const l = await dansSaLangue(await demanderTexte(url))
    if (!('carte' in l)) {
      l.lien = lienDurable(l.lien)
      // un diaporama : les noms sont souvent écrits sur les photos, le téléphone les lit
      if (l.photos?.length && (await duLien()).photosALire(l)) {
        window.dispatchEvent(new Event('nidoo-lit-photos'))
        l.surPhotos = await lecteur().then((x) => x.lirePhotosLien(l.photos!)).catch(() => [])
      }
    }
    if (lus.size > 5) lus.delete(lus.keys().next().value!)
    lus.set(url, { quand: Date.now(), l })
    return l
  }
  sbCommentaires = sb
  // le compte de cet iPhone, gardé pour une réinstallation (lib/trousseau.ts)
  sb.auth.onAuthStateChange((quoi, session) => {
    if (session?.refresh_token) garderCompte(session.refresh_token)
    else if (quoi === 'SIGNED_OUT') oublierCompte()
  })
  // Les liens des photos durent 7 jours et sont gardés sur l'appareil (renouvelés au bout de 6) : une photo garde
  // la même adresse d'un lancement à l'autre, donc le téléphone la ressort de son cache au lieu de la retélécharger.
  const signedUrls = createSignedUrlCache(
    async (bucket, paths) => {
      const { data, error } = await sb.storage.from(bucket).createSignedUrls(paths, LIENS_JOURS * 86400)
      if (error) throw new Error(error.message)
      return (data ?? []).flatMap((item) => item.path && item.signedUrl ? [{ path: item.path, signedUrl: item.signedUrl }] : [])
    },
    undefined,
    (LIENS_JOURS - 1) * 86400000,
    {
      lire: async () => (userId ? ((await lireCopie<Record<string, { url: string; refreshAt: number }>>('liens', userId))?.valeur ?? null) : null),
      ecrire: (liens) => {
        if (!userId) return
        window.clearTimeout(liensTimer)
        const u = userId
        liensTimer = window.setTimeout(() => void ecrireCopie('liens', u, liens), 2000)
      },
    },
  )
  // Le diaporama pour la télé, en flux HLS (src/lib/teleHls.ts). Tout s'appelle `nom-…` (« tele-… » : retiré avec le
  // reste au bout de 3 h s'il est resté).
  const lienTeleHls = async (nom: string, blob: Blob, signal?: AbortSignal) => {
    const { enHls, publierHls } = await import('./teleHls')
    const fichiers = await enHls(blob)
    const poses: string[] = []
    const retirer = async () => {
      if (poses.length) await sb.storage.from('dossiers').remove(poses).catch(() => undefined)
    }
    try {
      const url = await publierHls(fichiers, {
        poser: async (chemin, contenu, type) => {
          if (signal?.aborted) throw new Error('ANNULEE')
          // Chemin unique par séance. Le dossier autorise la création, pas l'écrasement.
          check(await sb.storage.from('dossiers').upload(`${nom}-${chemin}`, contenu, { contentType: type }))
          poses.push(`${nom}-${chemin}`)
        },
        signer: async (chemins) => {
          if (signal?.aborted) throw new Error('ANNULEE')
          const { data, error } = await sb.storage.from('dossiers').createSignedUrls(chemins.map((c) => `${nom}-${c}`), 3 * 3600)
          const adresse = (c: string) => data?.find((d) => d.path === `${nom}-${c}`)?.signedUrl
          if (error || chemins.some((c) => !adresse(c))) throw new Error(error?.message ?? 'LIEN_TELE')
          return new Map(chemins.map((c) => [c, adresse(c)!]))
        },
      })
      return { url, retirer }
    } catch (e) {
      await retirer()
      throw e
    }
  }
  const removeUnusedAsset = async (path: string) => {
    const [items, covers] = await Promise.all([
      sb.from('folder_items').select('id').or(`image_path.eq.${path},media_path.eq.${path}`).limit(1),
      sb.from('folders').select('id').eq('cover_path', path).limit(1),
    ])
    if (!items.error && !covers.error && !items.data?.length && !covers.data?.length) await sb.storage.from('dossiers').remove([path])
  }
  let userId = ''
  /** le jeton Apple de cet iPhone, inscrit pour les notifications de ce compte */
  let appareil = ''
  let suivreLangue: (() => void) | null = null
  const direLangue = async () => { if (appareil) await sb.rpc('enregistrer_langue', { p_jeton: appareil, p_langue: locale() }).then(() => undefined, () => undefined) }
  /** Le mot mystère se cherche dans la langue la plus parlée de la maison : chacun dit la
   *  sienne en ouvrant l'appli, puis à chaque fois qu'il la change dans ses réglages. */
  const motDit = new Map<string, string>()
  const langueDuMotDe = async (fid: string) => {
    const l = langue()
    if (motDit.get(fid) === l) return sb.from('mot_langues').select('langue').eq('family_id', fid).maybeSingle()
    const r = await sb.rpc('mot_ma_langue', { p_family: fid, p_langue: l })
    if (!r.error) motDit.set(fid, l)
    return r
  }
  suivre(() => { for (const f of abonnes.values()) f() })
  const traits = new Map<string, DrawingData>()
  /** Les fichiers de ces attentions (leur photo, et leur image pour les widgets), pour les effacer avec elles. */
  const fichiersAttentions = async (colonne: 'id' | 'from_member', valeurs: string[]) => {
    type L = { photo_path: string | null; vignette_path?: string | null }
    let r: { data: unknown; error: { code?: string; message: string } | null } = await sb.from('drawings').select('photo_path, vignette_path').in(colonne, valeurs)
    if (r.error && colonneAbsente(r.error)) r = await sb.from('drawings').select('photo_path').in(colonne, valeurs)
    return [...new Set(((check(r) ?? []) as L[]).flatMap((d) => [d.photo_path, d.vignette_path]).filter((x): x is string => !!x))]
  }
  // Nos adresses : la table est-elle là (null : pas encore regardé) ; et son temps réel, sur un canal à part (un canal
  // qui écoute une table inconnue est refusé en entier : celui de la famille ne doit pas en dépendre).
  let endroitsEnBase: boolean | null = null
  let endroitsVusLe = 0
  const derniers = new Map<string, Endroit[]>()
  const abonnes = new Map<string, () => void>()
  const canauxEndroits = new Map<string, RealtimeChannel>()
  const enMontee = new Set<string>()
  const ecouterEndroits = (fid: string) => {
    const onChange = abonnes.get(fid)
    if (!onChange || canauxEndroits.has(fid) || endroitsEnBase !== true) return
    const ch = sb.channel(`famille:${fid}:endroits`)
    ch.on('postgres_changes', { event: '*', schema: 'public', table: 'endroits', filter: `family_id=eq.${fid}` }, onChange)
    ch.subscribe()
    canauxEndroits.set(fid, ch)
  }
  /** Quand on a regardé la cabane aux oiseaux, maison par maison. */
  const cabaneVue = new Map<string, number>()
  const canauxCoeurs = new Map<string, RealtimeChannel>()
  const ecouterCoeurs = (fid: string) => {
    const onChange = abonnes.get(fid)
    if (!onChange || canauxCoeurs.has(fid) || coeursEnBase !== true) return
    const ch = sb.channel(`famille:${fid}:coeurs`)
    ch.on('postgres_changes', { event: '*', schema: 'public', table: 'answer_hearts', filter: `family_id=eq.${fid}` }, onChange)
    ch.subscribe()
    canauxCoeurs.set(fid, ch)
  }
  /** Les adresses de la maison : celles de la base, ou celles de ce téléphone tant que la base ne sait pas les garder. */
  const nosEndroits = async (fid: string, r: { data: unknown; error: { code?: string; message: string } | null }): Promise<Pick<FamilyState, 'endroits' | 'endroitsPartages'>> => {
    const gardes = lireEndroits(fid)
    if (r.error) {
      // la table manque (pas encore installée) : on la redemandera dans un quart d'heure
      if (r.error.message !== PAS_DEMANDE && tableAbsente(r.error)) {
        endroitsEnBase = false
        endroitsVusLe = Date.now()
      }
      // une autre erreur (le réseau) : ce qu'on savait déjà
      if (endroitsEnBase !== false) return { endroits: derniers.get(fid) ?? gardes, endroitsPartages: endroitsEnBase !== null || !gardes.length }
      return { endroits: gardes, endroitsPartages: false }
    }
    endroitsEnBase = true
    ecouterEndroits(fid)
    let liste = (r.data ?? []) as Endroit[]
    if (gardes.length) {
      // gardées ici en attendant : elles montent à la maison (sauf un nom que la famille a déjà pris entre-temps)
      const neuves = gardes.filter((g) => !nomPris(g.nom, liste))
      // une seule montée à la fois : deux chargements qui se croisent ne les envoient pas deux fois
      if (!neuves.length || enMontee.has(fid)) liste = [...liste, ...neuves]
      else {
        enMontee.add(fid)
        try {
          const mises = await sb.from('endroits').insert(neuves.map((g) => ({ family_id: fid, nom: g.nom, adresse: g.adresse, lat: g.lat, lon: g.lon, rayon_m: g.rayon_m, telephone: g.telephone ?? null }))).select(COLONNES_ENDROIT)
          if (mises.error) liste = [...liste, ...neuves] // pas cette fois : elles restent ici, on réessaiera
          else liste = [...liste, ...((mises.data ?? []) as Endroit[])]
          if (!mises.error) ecrireEndroits(fid, [])
        } finally {
          enMontee.delete(fid)
        }
      }
      if (!neuves.length) ecrireEndroits(fid, [])
    }
    derniers.set(fid, liste)
    return { endroits: liste, endroitsPartages: true }
  }
  // Un seul canal privé par famille pour les invitations à dessiner à deux.
  const canaux = new Map<string, Promise<RealtimeChannel>>()
  const ecouteurs = new Map<string, Set<(m: { payload: LiveInvite }) => void>>()
  // « X écrit… » : sur le même canal privé de la famille
  const ecrivains = new Map<string, Set<(p: { m: string; quoi: Ecrit | null }) => void>>()
  const canalFamille = (fid: string, ecoute?: (m: { payload: LiveInvite }) => void) => {
    if (ecoute) {
      if (!ecouteurs.has(fid)) ecouteurs.set(fid, new Set())
      ecouteurs.get(fid)!.add(ecoute)
    }
    let p = canaux.get(fid)
    if (!p) {
      p = sb.realtime.setAuth().then(
        () =>
          new Promise<RealtimeChannel>((res, rej) => {
            const ch = sb.channel(`nidoo:famille:${fid}`, { config: { private: true, broadcast: { self: false } } })
            ch.on('broadcast', { event: 'invite' }, (m) => ecouteurs.get(fid)?.forEach((f) => f(m as unknown as { payload: LiveInvite })))
            ch.on('broadcast', { event: 'ecrit' }, (m) => {
              const p = (m as unknown as { payload: { m: string; quoi: Ecrit | null } }).payload
              if (p?.m) ecrivains.get(fid)?.forEach((f) => f(p))
            })
            ch.subscribe((st) => {
              if (st === 'SUBSCRIBED') res(ch)
              else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') {
                canaux.delete(fid)
                rej(new Error('RESEAU'))
              }
            })
          }),
      )
      canaux.set(fid, p)
    }
    return p
  }

  return {
    mode: 'supabase',
    async enviesLieux(fid) {
      const { data, error } = await sb.from('envies_lieux').select('*').eq('family_id', fid).order('created_at', { ascending: false })
      if (error) throw new Error(error.message)
      return (data ?? []) as EnvieLieu[]
    },
    async ajouterEnvieLieu(fid, e) {
      const { data, error } = await sb.from('envies_lieux').insert({ family_id: fid, ...e }).select('*').single()
      if (error) throw new Error(error.message)
      return data as EnvieLieu
    },
    async modifierEnvieLieu(fid, id, patch) {
      const { error } = await sb.from('envies_lieux').update(patch).eq('family_id', fid).eq('id', id)
      if (error) throw new Error(error.message)
    },
    async envieLieuAussi(_fid, id, oui) {
      const { error } = await sb.rpc('envie_lieu_aussi', { p_id: id, p_oui: oui })
      if (error) throw new Error(error.message)
    },
    async reagirEnvieLieu(_fid, id, emoji) {
      const { error } = await sb.rpc('envie_lieu_reagir', { p_id: id, p_emoji: emoji })
      if (error) throw new Error(error.message)
    },
    async retirerEnvieLieu(fid, id) {
      const { error } = await sb.from('envies_lieux').delete().eq('family_id', fid).eq('id', id)
      if (error) throw new Error(error.message)
    },
    // (un lien : le serveur ouvre la page, le téléphone la lit ; src/lib/lecture/lien.ts)
    async lireEnvie(url) {
      const ecrit = evenementDuLienAgenda(url)
      if (ecrit) return (await import('./lecture/envie')).envieDeLAgenda(ecrit)
      const [t, { envieDe }] = await Promise.all([lireTexte(url), duLien()])
      const l = envieDe(t)
      // les accents qui manqueraient encore (« Marche de Noel » → « Marché de Noël », Elisa, 21 déc.)
      return { ...l, titre: accentuer(l.titre), adresse: accentuer(l.adresse), liste: l.liste?.map((e) => ({ ...e, titre: accentuer(e.titre), adresse: accentuer(e.adresse) })) }
    },
    async chercherArticle(code) {
      // un code qui commence par 2 est celui du magasin (le fromage à la coupe, la viande pesée) : deux magasins, deux articles
      if (/^2(?:\d{7}|\d{11,12})$/.test(code)) return null
      const { data, error } = await sb.functions.invoke('chercher-prix', { body: { code } })
      if (error) {
        const raison = await (error as { context?: Response }).context?.json?.().then((j: { erreur?: string }) => j?.erreur, () => undefined)
        throw new Error(raison ?? 'reseau')
      }
      const r = data as { nom?: string; prix?: string; marchand?: string; image?: string | null; erreur?: string } | null
      if (!r || r.erreur !== undefined) throw new Error(r?.erreur ?? 'reseau')
      return r.nom ? { nom: r.nom.replace(/^[A-ZÀ-Ý][A-ZÀ-Ý&' -]+\s(?:SA\/NV|SAS|SA|SARL|GMBH|LTD|INC|NV|BV|SPA)\s+(?=\S)/, ''), prix: r.prix ?? '', marchand: r.marchand ?? '', image: r.image ?? null } : null
    },
    // ───── Un lien, puis une photo, un PDF, un texte (lus dans le téléphone : src/lib/lecture) ─────
    async lireEvenement(url) {
      const ecrit = evenementDuLienAgenda(url)
      if (ecrit) return (await import('./lecture/evenement')).avecGenre(ecrit)
      const [t, { evenementDe }] = await Promise.all([lireTexte(url), duLien()])
      return evenementDe(t)
    },
    async lireEvenementDocument(doc) {
      return (await lecteur()).lireEvenementIci(doc)
    },
    async lireEnvieDocument(doc) {
      return (await lecteur()).lireEnvieIci(doc)
    },
    async envies(fid) {
      const [w, r, l] = await Promise.all([
        sb.from('gift_wishes').select('*').eq('family_id', fid).order('created_at', { ascending: false }),
        sb.from('gift_reservations').select('wish_id,family_id,member_id,a_plusieurs').eq('family_id', fid),
        // « * » : l'événement relié (event_id) vient avec dès que la base le garde, et rien ne manque avant
        sb.from('gift_lists').select('*').eq('family_id', fid),
      ])
      if (w.error || r.error) throw new Error(w.error?.message ?? r.error?.message)
      // sans les listes gardées, la wishlist se montre quand même (comme avant : les listes de ses envies)
      return { wishes: w.data ?? [], reservations: r.data ?? [], listes: l.error ? [] : l.data ?? [] }
    },
    async ajouterEnvie(fid, wish) {
      const { data, error } = await sb.from('gift_wishes').insert({ family_id: fid, ...wish }).select('id').single()
      if (error) throw new Error(error.message)
      return data.id
    },
    async modifierEnvie(fid, id, patch) {
      const { error } = await sb.from('gift_wishes').update(patch).eq('family_id', fid).eq('id', id)
      if (error) throw new Error(error.message)
    },
    async retirerEnvie(fid, id) {
      const { error } = await sb.from('gift_wishes').delete().eq('family_id', fid).eq('id', id)
      if (error) throw new Error(error.message)
    },
    async ecrireListeEnvie(fid, ownerId, cle, etat) {
      const ligne = () => sb.from('gift_lists')
      if (!etat) {
        const { error } = await ligne().delete().eq('family_id', fid).eq('owner_id', ownerId).eq('cle', cle)
        if (error) throw new Error(error.message)
        return
      }
      // pas d'upsert : il réécrirait aussi la clé et la personne, que la règle ne laisse pas changer
      const maj = await ligne().update({ masquee: etat.masquee }).eq('family_id', fid).eq('owner_id', ownerId).eq('cle', cle).select('cle')
      if (maj.error) throw new Error(maj.error.message)
      if (maj.data?.length) return
      const { error } = await ligne().insert({ family_id: fid, owner_id: ownerId, cle, masquee: etat.masquee })
      // déjà créée par quelqu'un d'autre au même moment : on la met à jour
      if (error?.code === '23505') return void await ligne().update({ masquee: etat.masquee }).eq('family_id', fid).eq('owner_id', ownerId).eq('cle', cle)
      if (error) throw new Error(error.message)
    },
    async liensEvenements(fid) {
      const { data, error } = await sb.from('gift_lists').select('owner_id,cle,event_id').eq('family_id', fid).not('event_id', 'is', null)
      // la colonne manque (une base sans 20261215220655_liens_evenements.sql) : on n'en parle pas
      if (error?.code === '42703' || error?.code === 'PGRST204') return null
      if (error) throw new Error(error.message)
      return (data ?? []) as LienListe[]
    },
    async lierListe(fid, ownerId, cle, eventId) {
      const maj = () => sb.from('gift_lists').update({ event_id: eventId }).eq('family_id', fid).eq('owner_id', ownerId).eq('cle', cle).select('cle')
      const r = await maj()
      if (r.error) throw new Error(r.error.message)
      if (r.data?.length || !eventId) return
      // la liste n'a pas encore sa ligne (à créer, ou d'avant les listes gardées)
      const { error } = await sb.from('gift_lists').insert({ family_id: fid, owner_id: ownerId, cle, masquee: false, event_id: eventId })
      if (error?.code === '23505') return void check(await maj())
      if (error) throw new Error(error.message)
    },
    async reserverEnvie(fid, id, memberId, geste, dejaMoi = false) {
      const { error } = geste !== 'retirer'
        ? dejaMoi
          ? await sb.from('gift_reservations').update({ a_plusieurs: geste === 'plusieurs' }).eq('family_id', fid).eq('wish_id', id).eq('member_id', memberId)
          : await sb.from('gift_reservations').insert({ family_id: fid, wish_id: id, member_id: memberId, a_plusieurs: geste === 'plusieurs' })
        : await sb.from('gift_reservations').delete().eq('family_id', fid).eq('wish_id', id).eq('member_id', memberId)
      if (error) throw new Error(error.code === '23505' ? 'Ce cadeau vient d’être réservé.' : error.message)
    },

    // ───── Depuis un lien (supabase/functions/lire-lien) ─────
    async lireLien(url, pour) {
      const [t, { lectureDe }] = await Promise.all([lireTexte(url), duLien()])
      return lectureTraduite(lectureDe(t, pour))
    },
    async lireRecette(url, texte) {
      // un texte collé se lit ici, sans l'envoyer
      if (!url && texte) return { recette: (await lecteur()).lireRecetteTexte(texte), image: null, lien: '' }
      const [t, { recetteDe, VOIR_LA_VIDEO }] = await Promise.all([lireTexte(url), duLien()])
      return { recette: await recetteTraduite(recetteDe(t, texte), VOIR_LA_VIDEO), image: 'carte' in t ? null : t.image, lien: 'carte' in t ? url : t.lien }
    },
    async lireRecetteDocument(fichiers) {
      return (await lecteur()).lireRecetteIci(fichiers)
    },
    async recettesAjoutees(fid) {
      const { data, error } = await sb.from('recettes_ajoutees').select('*').eq('family_id', fid).order('created_at', { ascending: false })
      if (error) throw new Error(error.message)
      return (data ?? []) as RecetteAjoutee[]
    },
    async garderRecette(fid, r) {
      const { data, error } = await sb.from('recettes_ajoutees').insert({ family_id: fid, ...r }).select('*').single()
      if (error) throw new Error(error.message)
      return data as RecetteAjoutee
    },
    async corrigerRecette(fid, id, recette) {
      const { error } = await sb.from('recettes_ajoutees').update({ recette }).eq('family_id', fid).eq('id', id)
      if (error) throw new Error(error.message)
    },
    async retirerRecette(fid, id) {
      const { error } = await sb.from('recettes_ajoutees').delete().eq('family_id', fid).eq('id', id)
      if (error) throw new Error(error.message)
    },
    async lirePhoto(image) {
      return (await lecteur()).lirePhotoIci(image)
    },
    async apercuLien(url) {
      const { data, error } = await sb.functions.invoke('lire-lien', { body: { url, mode: 'apercu' } })
      if (error) {
        const raison = await (error as { context?: Response }).context?.json?.().then((j: { erreur?: string }) => j?.erreur, () => undefined)
        throw new Error(raison ?? 'reseau')
      }
      const a = data as (ApercuDistant & { erreur?: undefined }) | { erreur: string } | null
      if (!a || a.erreur !== undefined) throw new Error(a?.erreur ?? 'reseau')
      // (un profil Instagram ne montre que sa page de connexion : la carte dirait « Connexion • Instagram »)
      if (/^(?:connexion|se connecter|log ?in|sign in)\b/i.test(a.titre ?? '') && /\/(?:accounts\/)?(?:login|connexion)/.test(a.lien ?? '')) throw new Error('page')
      return a as ApercuDistant
    },

    // ───── Les plannings scolaires (supabase/migrations/20261210050000_cours.sql) ─────
    // Au démarrage, ne charger ni les séances ni les sept autres tables de l’agenda.
    async abonnementsCours(fid) {
      const { data, error } = await sb.from('cours_enfants').select('*').eq('family_id', fid).not('ical_nom', 'is', null)
      if (error) throw new Error(error.message)
      return { enfants: (data ?? []) as CoursEnfant[] }
    },
    async cours(fid) {
      // les séances de Pronote : de lundi dernier à dans trois semaines
      const depuis = new Date(Date.now() - 8 * 86400000).toISOString()
      const jusqua = new Date(Date.now() + 22 * 86400000).toISOString()
      const [c, s, e, p, z, pa, ex, ca] = await Promise.all([
        sb.from('cours').select('id, family_id, member_id, jour, debut, fin, titre, salle, semaine, preparatifs').eq('family_id', fid),
        // (« * » : genre, journee et fuseau arrivent avec la migration 20261228210000 ; `fin` : des vacances commencées il y a dix jours comptent)
        sb.from('cours_seances').select('*').eq('family_id', fid).gte('fin', depuis).lt('debut', jusqua).order('debut').limit(2000),
        // « * » : ical_fichier arrive avec la migration 20261211000000 ; sans elle, la vue des cours marche quand même
        sb.from('cours_enfants').select('*').eq('family_id', fid),
        sb.from('cours_prets').select('member_id, jour, libelle, par').eq('family_id', fid).gte('jour', depuis.slice(0, 10)),
        sb.from('cours_reglages').select('zone').eq('family_id', fid).maybeSingle(),
        // le réglage de mon emploi du temps (le seul que la base me laisse lire) ; absent avant la migration 20261211120000
        sb.from('cours_partages').select('member_id, mode, avec').eq('family_id', fid).maybeSingle(),
        // les cours changés pour un seul jour ; absents avant la migration 20261219180308
        sb.from('cours_exceptions').select('cours_id, member_id, jour, annule, debut, fin, titre, salle, preparatifs').eq('family_id', fid).gte('jour', depuis.slice(0, 10)),
        // le calendrier scolaire de chaque enfant ; absent avant la migration 20261228235500
        sb.from('calendriers_ecole').select('member_id, pays, region, etablissement, debut, jours, periodes, ecartes, lu_at, maj_at').eq('family_id', fid),
      ])
      const err = c.error ?? s.error ?? e.error ?? p.error ?? z.error ?? (pa.error && !tableAbsente(pa.error) ? pa.error : null) ?? (ex.error && !tableAbsente(ex.error) ? ex.error : null) ?? (ca.error && !tableAbsente(ca.error) ? ca.error : null)
      if (err) throw new Error(err.message)
      return {
        cours: ((c.data ?? []) as Cours[]).map((x) => ({ ...x, debut: hm(x.debut), fin: hm(x.fin) })),
        seances: (s.data ?? []) as Seance[],
        enfants: (e.data ?? []) as CoursEnfant[],
        prets: (p.data ?? []) as Pret[],
        zone: ((z.data as { zone: Zone | null } | null)?.zone ?? null),
        partage: pa.error ? null : ((pa.data as PartageCours | null) ?? null),
        exceptions: ex.error ? [] : ((ex.data ?? []) as ExceptionCours[]).map((x) => ({ ...x, debut: x.debut ? hm(x.debut) : null, fin: x.fin ? hm(x.fin) : null })),
        ...(ca.error ? {} : { calendriers: (ca.data ?? []) as CalendrierEcole[] }),
      }
    },
    async ajouterCours(fid, liste) {
      if (!liste.length) return
      const { error } = await sb.from('cours').insert(liste.map((c) => ({ ...c, family_id: fid })))
      if (error) throw new Error(error.message)
    },
    async modifierCours(fid, id, patch) {
      const { error } = await sb.from('cours').update(patch).eq('family_id', fid).eq('id', id)
      if (error) throw new Error(error.message)
    },
    async retirerCours(fid, ids) {
      if (!ids.length) return
      const { error } = await sb.from('cours').delete().eq('family_id', fid).in('id', ids)
      if (error) throw new Error(error.message)
    },
    async changerCoursCeJour(fid, e) {
      const { error } = await sb.from('cours_exceptions').upsert({ ...e, family_id: fid, maj_le: new Date().toISOString() }, { onConflict: 'cours_id,jour' })
      if (error) throw new Error(error.message)
    },
    async retablirCoursCeJour(fid, coursId, jour) {
      const { error } = await sb.from('cours_exceptions').delete().eq('family_id', fid).eq('cours_id', coursId).eq('jour', jour)
      if (error) throw new Error(error.message)
    },
    async reglerSemaineA(fid, memberId, lundi) {
      const { error } = await sb.from('cours_enfants').upsert({ member_id: memberId, family_id: fid, semaine_a: lundi }, { onConflict: 'member_id' })
      if (error) throw new Error(error.message)
    },
    async cocherPret(fid, memberId, jour, libelle, oui) {
      const par = oui ? ((await sb.from('members').select('id').eq('family_id', fid).eq('user_id', userId).maybeSingle()).data as { id: string } | null)?.id ?? null : null
      const { error } = oui
        ? await sb.from('cours_prets').upsert({ family_id: fid, member_id: memberId, jour, libelle, par }, { onConflict: 'member_id,jour,libelle', ignoreDuplicates: true })
        : await sb.from('cours_prets').delete().eq('family_id', fid).eq('member_id', memberId).eq('jour', jour).eq('libelle', libelle)
      if (error) throw new Error(error.message)
    },
    async reglerZone(fid, zone) {
      const { error } = await sb.from('cours_reglages').upsert({ family_id: fid, zone }, { onConflict: 'family_id' })
      if (error) throw new Error(error.message)
    },
    async reglerCalendrier(_fid, memberId, fiche, vu) {
      return check(await sb.rpc('regler_calendrier_ecole', { p_membre: memberId, p_x: fiche, p_vu: vu })) as CalendrierEcole | null
    },
    async reglerPartageCours(fid, { mode, avec }) {
      const moi = ((await sb.from('members').select('id').eq('family_id', fid).eq('user_id', userId).maybeSingle()).data as { id: string } | null)?.id
      if (!moi) throw new Error('PAS_MEMBRE')
      const { error } = await sb.from('cours_partages').upsert(
        { member_id: moi, family_id: fid, mode, avec: mode === 'selection' ? avec.filter((id) => id !== moi) : [], maj_le: new Date().toISOString() },
        { onConflict: 'member_id' },
      )
      if (error) throw new Error(error.message)
    },
    async lireEmploiDuTemps(image) {
      return (await lecteur()).lireEmploiIci(image)
    },
    async synchroniserCours(fid, memberId, o = {}) {
      const { data, error } = await sb.functions.invoke('sync-ical', { body: { famille: fid, membre: memberId, auto: o.auto, url: o.url, ics: o.ics, nom: o.nom, fuseau: fuseauMaison() ?? fuseauDici() ?? undefined, oublier: o.oublier } })
      if (error) {
        const raison = await (error as { context?: Response }).context?.json?.().then((j: { erreur?: string }) => j?.erreur, () => undefined)
        throw new Error(raison ?? 'reseau')
      }
      const r = data as { ok?: boolean; nb?: number; erreur?: string } | null
      if (!r?.ok) throw new Error(r?.erreur ?? 'reseau')
      // une ancienne sync-ical ne connaît pas les fichiers : elle répond « ok » sans rien lire
      if (o.ics !== undefined && typeof r.nb !== 'number') throw new Error('reseau')
    },

    // ───── Les nuits du bébé (supabase/migrations/20261209010000_nuits_bebe.sql) ─────
    // Un mois à la demande, hors du cache partagé des huit derniers jours.
    async historiqueNuits(fid, bebe, debut, fin) {
      const reveils: Reveil[] = []
      for (;;) {
        const { data, error } = await sb.from('nuit_reveils').select('id, family_id, bebe_id, member_id, kind, cote, at, commentaire, ml')
          .eq('family_id', fid).eq('bebe_id', bebe).gte('at', debut).lt('at', fin)
          .order('at').order('id').range(reveils.length, reveils.length + 399)
        if (error) throw error
        reveils.push(...data as Reveil[])
        if (data.length < 400) break
      }
      // La base conserve les 30 derniers changements par bébé.
      if (nuitsEnTrace === false) return { reveils }
      const { data: changements, error } = await sb.from('nuit_changements').select('id, bebe_id, par, at, avant, apres')
        .eq('family_id', fid).eq('bebe_id', bebe).gte('at', debut).order('at', { ascending: false }).limit(30)
      if (error) throw error
      return { reveils, changements: changements as Changement[] }
    },
    async nuits(fid) {
      const depuis = new Date(Date.now() - 8 * 86400000).toISOString()
      // (la base d'avant 20261224010000_nuits_parents.sql ne connaît ni la trace, ni « déjà prises » : on s'en passe)
      const neuve = nuitsEnTrace !== false
      const [r, v, p, c] = await Promise.all([
        sb.from('nuits').select('*').eq('family_id', fid),
        sb.from('nuit_reveils').select('id, family_id, bebe_id, member_id, kind, cote, at, commentaire, ml').eq('family_id', fid).gte('at', depuis).order('at', { ascending: false }).limit(400),
        neuve ? sb.rpc('nuits_prises', { p_family: fid }) : null,
        neuve ? sb.from('nuit_changements').select('id, bebe_id, par, at, avant, apres').eq('family_id', fid).order('at', { ascending: false }).limit(30) : null,
      ])
      if (r.error && tableAbsente(r.error)) return null
      if (r.error || v.error) throw new Error(r.error?.message ?? v.error?.message)
      if (p?.error && !fonctionAbsente(p.error)) throw new Error(p.error.message)
      if (p) nuitsEnTrace = !p.error
      const reglages = ((r.data ?? []) as (ReglageNuits & { updated_at?: string })[]).map(({ updated_at: _, ...x }) => x)
      return { reglages, reveils: (v.data ?? []) as Reveil[], prises: (p?.data ?? []) as string[], changements: (c?.data ?? []) as Changement[], trace: !!nuitsEnTrace }
    },
    async reglerNuits(fid, r) {
      const { fuseau, ...sans } = r
      const { error } = await sb.from('nuits').upsert({ ...sans, ...(nuitsEnTrace ? { fuseau: fuseau ?? null } : {}), family_id: fid, updated_at: new Date().toISOString() }, { onConflict: 'bebe_id' })
      if (error) throw new Error(error.message)
    },
    async noterReveil(fid, r) {
      const { error } = await sb.from('nuit_reveils').insert({ ...r, family_id: fid })
      if (error) throw new Error(error.message)
    },
    async retirerReveil(fid, id) {
      const { error } = await sb.from('nuit_reveils').delete().eq('family_id', fid).eq('id', id)
      if (error) throw new Error(error.message)
    },
    // ───── Un enfant, deux maisons (supabase/migrations/…_deux_maisons.sql) ─────
    async deuxMaisons(fid) {
      if (sansDeux && Date.now() - sansDeux < 10 * 60000) return null
      const { data, error } = await sb.rpc('mes_deux_maisons', { p_family: fid })
      if (error && fonctionAbsente(error)) { sansDeux = Date.now(); return null }
      if (error) throw new Error(error.message)
      sansDeux = 0
      return (data ?? []) as Deux[]
    },
    async relierEnfant(_fid, enfant, moi, autre, lien) {
      return check(await sb.rpc('relier_enfant', { p_enfant: enfant, p_moi: moi, p_autre: autre, p_lien: lien ?? null })) as string
    },
    async deuxAgir(id, _fid, action, x = {}) {
      check(await sb.rpc('deux_agir', { p_enfant: id, p_action: action, p_x: x }))
    },
    async deuxHistorique(id) {
      const { data, error } = await sb.rpc('deux_historique', { p_enfant: id })
      if (error && fonctionAbsente(error)) return null
      if (error) throw new Error(error.message)
      return data as Historique
    },
    async deuxDocument(id, du, au) {
      const { data, error } = await sb.rpc('deux_document', { p_enfant: id, p_du: du, p_au: au })
      if (error && fonctionAbsente(error)) return null
      if (error) throw new Error(error.message)
      return data as Piece
    },
    async deuxCopies() {
      const { data, error } = await sb.rpc('mes_copies_deux')
      if (error && fonctionAbsente(error)) return []
      if (error) throw new Error(error.message)
      return (data ?? []) as CopieDeux[]
    },
    async effacerCopieDeux(id) {
      check(await sb.rpc('effacer_copie_deux', { p_id: id }))
    },
    async deuxApercu(jeton) {
      return (check(await sb.rpc('deux_apercu', { p_jeton: jeton })) as ApercuDeux | null) ?? null
    },
    async deuxRejoindre(jeton, fid, enfants) {
      return check(await sb.rpc('deux_rejoindre', { p_jeton: jeton, p_family: fid, p_enfants: enfants })) as string
    },
    async cuisine(fid) {
      const { data, error } = await sb.from('cuisine').select('prefs').eq('family_id', fid).maybeSingle()
      if (error) throw new Error(error.message)
      return (data?.prefs as PrefsCuisine | undefined) ?? null
    },
    async garderCuisine(fid, prefs) {
      const { error } = await sb.from('cuisine').upsert({ family_id: fid, prefs, updated_at: new Date().toISOString() })
      if (error) throw new Error(error.message)
    },
    ecouterCuisine(fid, cb) {
      // (un canal par écoute, comme pour les menus)
      const ch = sb.channel(`cuisine:${fid}:${uid()}`)
      ch.on('postgres_changes', { event: '*', schema: 'public', table: 'cuisine', filter: `family_id=eq.${fid}` }, () => cb())
      ch.subscribe()
      return () => void sb.removeChannel(ch)
    },
    async allergies(fid) {
      const { data, error } = await sb.rpc('lire_allergies', { p_family: fid })
      // la base n'a pas encore cette table : personne n'a pu y noter d'allergie
      if (error?.code === 'PGRST202') return []
      if (error) throw new Error(error.message)
      return (data as FicheAllergies[] | null) ?? []
    },
    async garderAllergies(membre, s) {
      check(await sb.rpc('garder_allergies', { p_membre: membre, p_statut: s.statut, p_liste: s.liste, p_consigne: s.consigne, p_prevenir: s.prevenir, p_visibilite: s.acces.visibilite, p_visible_par: s.acces.visible_par }))
    },
    async effacerAllergies(membre) {
      check(await sb.rpc('effacer_allergies', { p_membre: membre }))
    },
    async habitudes(fid) {
      const { data, error } = await sb.rpc('lire_habitudes', { p_family: fid })
      if (error?.code === 'PGRST202') return []
      if (error) throw new Error(error.message)
      return (data as FicheHabitudes[] | null) ?? []
    },
    async garderHabitudes(membre, liste, acces) {
      check(await sb.rpc('garder_habitudes', { p_membre: membre, p_liste: liste, p_visibilite: acces.visibilite, p_visible_par: acces.visible_par }))
    },
    async partages(fid) {
      return (check(await sb.rpc('mes_partages', { p_family: fid })) as Partage[] | null) ?? []
    },
    async partagerFiche(id, membre, s) {
      return check(await sb.rpc('partager_fiche', { p_id: id, p_membre: membre, p_x: s })) as ClesPartage
    },
    async retirerPartage(id) {
      check(await sb.rpc('retirer_partage', { p_id: id }))
    },
    async suspendrePartage(id, oui) {
      check(await sb.rpc('suspendre_partage', { p_id: id, p_oui: oui }))
    },
    async historiquePartage(id) {
      return (check(await sb.rpc('historique_partage', { p_id: id })) as LigneJournal[] | null) ?? []
    },
    async partagesVus(membre, correction) {
      check(await sb.rpc('partages_vus', { p_membre: membre, p_correction: correction ?? null }))
    },
    async menus(fid, du, au) {
      const { data, error } = await sb.from('menus').select('*').eq('family_id', fid).gte('jour', du).lte('jour', au).order('jour').order('ordre')
      if (error) throw new Error(error.message)
      return (data ?? []) as Menu[]
    },
    async poserMenus(fid, plats) {
      if (!plats.length) return
      const { error } = await sb.from('menus').insert(plats.map(({ created_at: _c, ...m }) => ({ ...m, family_id: fid })))
      if (error) throw new Error(error.message)
    },
    async changerMenu(fid, id, o) {
      const { error } = await sb.from('menus').update(o).eq('family_id', fid).eq('id', id)
      if (error) throw new Error(error.message)
    },
    async retirerMenus(fid, ids) {
      if (!ids.length) return
      const { error } = await sb.from('menus').delete().eq('family_id', fid).in('id', ids)
      if (error) throw new Error(error.message)
    },
    ecouterMenus(fid, cb) {
      // un canal par écoute : « Ma semaine » et le rappel des repas (dans les Courses) écoutent en même temps, et
      // deux écoutes du même canal font planter la seconde (« cannot add callbacks after subscribe() »)
      const ch = sb.channel(`menus:${fid}:${uid()}`)
      ch.on('postgres_changes', { event: '*', schema: 'public', table: 'menus', filter: `family_id=eq.${fid}` }, () => cb())
      ch.subscribe()
      return () => void sb.removeChannel(ch)
    },
    // ───── Le budget (supabase/migrations/20261226203000_budget.sql, 20261227170000_plusieurs_budgets.sql) ─────
    async budget(fid, depuis) {
      return check(await sb.rpc('lire_budgets', { p_family: fid, p_depuis: depuis })) as EtatBudget
    },
    async noterDepense(fid, d) {
      check(await sb.rpc('noter_depense', { p_family: fid, p_id: d.id, p_ou: d.ou, p_total: d.total, p_jour: d.jour, p_poste: d.poste, p_articles: d.articles, p_prive: d.prive, p_mensuel: d.mensuel, p_enveloppe: d.enveloppe ?? null }))
    },
    async retirerDepense(_fid, id, suite = false) {
      check(await sb.rpc('retirer_depense', { p_id: id, p_suite: suite }))
    },
    async reglerRepere(fid, repere) {
      check(await sb.rpc('regler_repere', { p_family: fid, p_repere: repere }))
    },
    async reglerAccesBudget(fid, a) {
      check(await sb.rpc('regler_acces_budget', { p_family: fid, p_visibilite: a.visibilite, p_visible_par: a.visible_par }))
    },
    async garderEnveloppe(fid, e) {
      check(await sb.rpc('garder_enveloppe', { p_family: fid, p_id: e.id, p_nom: e.nom, p_image: e.image, p_montant: e.montant, p_mensuel: e.mensuel, p_visibilite: e.acces?.visibilite ?? null, p_visible_par: e.acces?.visible_par ?? null }))
    },
    async rangerEnveloppe(_fid, id, ranger) {
      check(await sb.rpc('ranger_enveloppe', { p_id: id, p_ranger: ranger }))
    },
    async supprimerEnveloppe(_fid, id) {
      check(await sb.rpc('supprimer_enveloppe', { p_id: id }))
    },
    ecouterBudget(fid, cb) {
      const ch = sb.channel(`budget:${fid}:${uid()}`)
      for (const table of ['budgets', 'enveloppes']) ch.on('postgres_changes', { event: '*', schema: 'public', table, filter: `family_id=eq.${fid}` }, () => cb())
      ch.subscribe()
      return () => void sb.removeChannel(ch)
    },
    ecouterNuits(fid, cb) {
      const ch = sb.channel(`nuits:${fid}`)
      for (const table of ['nuits', 'nuit_reveils']) ch.on('postgres_changes', { event: '*', schema: 'public', table, filter: `family_id=eq.${fid}` }, () => cb())
      ch.subscribe()
      return () => void sb.removeChannel(ch)
    },


    async start() {
      const { data } = await sb.auth.getSession()
      if (data.session) {
        userId = data.session.user.id
        return userId
      }
      // Une session est gardée sur l'appareil mais n'a pas pu être prolongée (pas de réseau à cet instant) : surtout
      // ne pas ouvrir un nouveau compte invisible par-dessus — on perdrait sa famille. On réessaiera.
      // (Une session vraiment révoquée est retirée de l'appareil par la bibliothèque : on ne passe pas ici.)
      let gardee = false
      try {
        gardee = !!JSON.parse(localStorage.getItem('nidoo.auth') ?? 'null')?.refresh_token
      } catch {
        /* stockage indisponible ou illisible */
      }
      if (gardee) throw new Error('Failed to fetch (session)')
      // L'appli vient d'être réinstallée : le trousseau de l'iPhone se souvient du compte, et la maison revient avec lui.
      const jeton = await compteGarde()
      if (jeton) {
        const retour = await sb.auth.refreshSession({ refresh_token: jeton })
        if (retour.data.session) {
          userId = retour.data.session.user.id
          return userId
        }
        // pas de réseau, ou le serveur ne répond pas : on réessaiera (surtout pas de compte neuf par-dessus)
        const statut = (retour.error as { status?: number } | null)?.status ?? 0
        if (statut < 400 || statut === 429 || statut >= 500) throw new Error('Failed to fetch (session)')
        oublierCompte()
      }
      // Pas de mot de passe à retenir : chaque téléphone reçoit un compte invisible,
      // qu'on peut ensuite rattacher à un e-mail depuis « Notre famille ».
      const r = await sb.auth.signInAnonymously()
      if (r.error || !r.data.user) {
        throw new Error(/anonymous/i.test(r.error?.message ?? '') ? 'ANONYME_DESACTIVE' : (r.error?.message ?? 'NON_CONNECTE'))
      }
      userId = r.data.user.id
      return userId
    },

    async circles() {
      const mine = check(await sb.from('members').select('*').eq('user_id', userId).order('joined_at')) as Member[]
      if (!mine.length) return []
      const fams = check(await sb.from('families').select('*').in('id', mine.map((m) => m.family_id))) as Family[]
      return mine
        .map((me) => ({ me, family: fams.find((f) => f.id === me.family_id)! }))
        .filter((c): c is Circle => !!c.family)
    },

    async createFamily(i) {
      return check(
        await sb.rpc(i.compagnon ? 'create_family_with_pet' : 'create_family', {
          ...(i.compagnon ? { p_species: i.compagnon.species, p_pet_name: i.compagnon.name } : {}),
          p_name: i.name, p_house_type: i.houseType, p_display_name: i.displayName, p_avatar: i.avatar, p_color: i.color,
        }),
      ) as string
    },

    async apercuInvitation(code) {
      return check(await sb.rpc('apercu_invitation', { p_code: code })) as Apercu
    },

    async joinFamily(i) {
      personnagesEnvoyes.clear()
      const id = check(await sb.rpc('join_family', { p_code: i.code, p_display_name: i.displayName, p_avatar: i.avatar, p_color: i.color })) as string | null
      if (!id) throw new Error('CODE_INCONNU')
      return id
    },
    async myRequests() {
      const rs = (check(await sb.rpc('my_requests')) ?? []) as MyRequest[]
      // mon personnage, lu dans ma demande elle-même (une fois) : jamais un autre que celui que la famille voit
      if (rs.some((r) => !personnagesEnvoyes.has(r.id))) {
        const { data } = await sb.from('join_requests').select('id, display_name, avatar, color').in('id', rs.map((r) => r.id))
        for (const { id, ...moi } of (data ?? []) as { id: string; display_name: string; avatar: string; color: string }[]) personnagesEnvoyes.set(id, moi)
      }
      return rs.map((r) => ({ ...r, moi: personnagesEnvoyes.get(r.id) }))
    },
    async cancelRequest(id) {
      check(await sb.from('join_requests').delete().eq('id', id))
    },
    async previentAcceptation() {
      const { data, error } = await sb.rpc('previent_acceptation')
      if (error || typeof data !== 'boolean') return null
      // sans la clé d'Apple dans Supabase, rien ne partirait : l'écran ne promet pas de prévenir
      return (await envoiPossible()) ? { inscrit: data } : null
    },
    async rappelerDemande(id) {
      if (!(await envoiPossible())) return null
      const { data, error } = await sb.rpc('rappeler_demande', { p_request: id })
      // la base ne connaît pas encore les rappels
      if (error?.code === 'PGRST202') return null
      const dit = check({ data, error }) as string
      return dit === 'envoye' ? 'envoye' : dit === 'trop_tot' ? 'trop-tot' : null
    },
    async answerRequest(id, accept) {
      check(await sb.rpc('answer_request', { p_request: id, p_accept: accept }))
    },
    async refuserEtProteger(id, o) {
      return (check(await sb.rpc('refuser_et_proteger', { p_request: id, p_bloquer: o.bloquer, p_nouveau_code: o.nouveauCode })) as string | null) ?? null
    },
    async personnesBloquees(fid) {
      return (check(await sb.from('personnes_bloquees').select('id, display_name, avatar, color, bloque_par, created_at').eq('family_id', fid).order('created_at', { ascending: false })) ?? []) as PersonneBloquee[]
    },
    async debloquerPersonne(id) {
      check(await sb.rpc('debloquer_personne', { p_id: id }))
    },
    async historiqueDemandes(fid) {
      return (check(await sb.from('demandes_historique').select('id, display_name, avatar, color, issue, repondu_par, repondu_le').eq('family_id', fid).order('repondu_le', { ascending: false }).limit(100)) ?? []) as DemandePassee[]
    },
    async reglerAcces(fid, r) {
      check(await sb.rpc('regler_acces', { p_family: fid, p_invite: r.qui_invite ?? null, p_accepte: r.qui_accepte ?? null, p_proches: r.invitation_proches ?? null }))
    },
    async claimWeekly(fid) {
      return check(await sb.rpc('claim_weekly', { p_family: fid })) as string
    },
    async renewInvite(fid) {
      check(await sb.rpc('renew_invite', { p_family: fid }))
    },
    async setRole(memberId, role) {
      check(await sb.rpc('set_member_role', { p_member: memberId, p_role: role }))
    },
    async addChild(fid, i) {
      check(await sb.rpc('add_child', { p_family: fid, p_name: i.displayName, p_avatar: i.avatar, p_color: i.color }))
    },
    async removeMember(memberId) {
      check(await sb.rpc('remove_member', { p_member: memberId }))
    },
    async retirerEtBloquer(memberId, nouveauCode) {
      return (check(await sb.rpc('retirer_et_bloquer', { p_member: memberId, p_nouveau_code: nouveauCode })) as string | null) ?? null
    },

    async load(fid) {
      // Les oiseaux oubliés trop longtemps s'envolent avant qu'on regarde le jardin ; le compagnon, lui, ne part
      // jamais (migration 20261203230000_compagnon_reste : tant qu'elle n'est pas passée, cet appel échoue et rien ne
      // part ; l'ancien check_garden faisait partir le compagnon au 4e jour sans repas).
      // (ce que la base sait faire, demandé une fois par lancement, part en même temps : à la toute première ouverture, l'appli
      // posait une quinzaine de questions l'une après l'autre, et la maison attendait ; Elisa, 27 déc.)
      const sait = Promise.all([commentairesEnBase(), videosEnBase(), photosEnBase(), horsFilEnBase(), modifiablesEnBase(), corbeilleEnBase()])
      sait.catch(() => undefined)
      // (tous les quarts d'heure, pas à chaque case cochée : la maison attendait sa réponse avant de se lire. Elisa, 27 déc. : « lente »)
      if (Date.now() - (cabaneVue.get(fid) ?? 0) > 15 * 60000) {
        cabaneVue.set(fid, Date.now())
        await sb.rpc('check_cabane', { p_family: fid }).then(
          () => undefined,
          () => undefined,
        )
      }
      const since = new Date(Date.now() - 14 * 86400000).toISOString()
      const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString()
      const [family, members, requests, weekly, moments, pollVotes, folders, folderMembers, folderItems, reactions, thoughts, drawings, events, items, answers, house, stars, cares, pets, stock, owned, games, jeux2, motJour, motLangue, flags, advent, positions, adresses] = await Promise.all([
        sb.from('families').select('*').eq('id', fid).single(),
        sb.from('members').select('*').eq('family_id', fid).order('joined_at'),
        // Lisibles seulement par les responsables (RLS) : vide pour les autres.
        sb.from('join_requests').select('*').eq('family_id', fid).eq('status', 'attente').order('created_at'),
        sb.rpc('weekly_challenge', { p_family: fid }),
        // les publications et leurs commentaires (le fil façon Facebook) : un peu plus qu'avant
        sb.from('moments').select('*').eq('family_id', fid).order('created_at', { ascending: false }).limit(200),
        sb.from('poll_votes').select('moment_id, member_id, family_id, option_index, choix').eq('family_id', fid),
        sb.from('folders').select('*').eq('family_id', fid).order('created_at'),
        sb.from('folder_members').select('folder_id, member_id').eq('family_id', fid),
        sb.from('folder_items').select('*').eq('family_id', fid).order('created_at').limit(2000),
        sb.from('reactions').select('moment_id, member_id, emoji').eq('family_id', fid),
        sb.from('thoughts').select('*').eq('family_id', fid).gte('created_at', since).order('created_at', { ascending: false }).limit(80),
        sb.from('drawings').select('id, family_id, from_member, to_member, created_at, photo_path').eq('family_id', fid).order('created_at', { ascending: false }).limit(30),
        sb.from('events').select('*').eq('family_id', fid).order('starts_at'),
        sb.from('list_items').select('*').eq('family_id', fid).order('created_at'),
        sb.from('daily_answers').select('id, member_id, day, question_key, answer, photo_path, created_at').eq('family_id', fid).eq('day', todayKey()),
        sb.from('house_items').select('item_key, unlocked_at').eq('family_id', fid),
        // (assez pour toute une journée d'une grande famille : on y lit ce qu'il reste à gagner, etoilesDuJour.ts)
        sb.from('star_log').select('id, member_id, reason, amount, created_at').eq('family_id', fid).order('created_at', { ascending: false }).limit(120),
        sb.from('house_care').select('item_key, day, member_id, created_at').eq('family_id', fid).gte('day', daysAgoKey(6)),
        sb.from('pets').select('species, name, love, outfit, bed, adopted_at, collection').eq('family_id', fid),
        sb.from('family_stock').select('item_key, qty').eq('family_id', fid),
        sb.from('shop_items').select('item_key').eq('family_id', fid),
        sb.from('games').select('*').eq('family_id', fid).or(`status.eq.en_cours,updated_at.gt."${weekAgo}"`).order('updated_at', { ascending: false }).limit(40),
        // Les jeux à plusieurs et le mot mystère : s'ils manquent (base pas encore à jour), l'appli marche sans.
        sb.from('parties').select('*').eq('family_id', fid).or(`status.eq.en_cours,updated_at.gt."${weekAgo}"`).order('updated_at', { ascending: false }).limit(40),
        sb.from('mot_maison').select('day, mots, motifs, auteurs, trouve, etoiles, solution, reprise, langue').eq('family_id', fid).gte('day', daysAgoKey(2)).order('day', { ascending: false }).limit(4),
        langueDuMotDe(fid),
        // Les interrupteurs à distance et l'Avent : s'ils manquent, l'appli marche quand même (sans calendrier).
        sb.from('app_flags').select('key, enabled, starts_at, ends_at'),
        sb.from('advent_doors').select('year, day, opened_by, opened_at').eq('family_id', fid),
        // Où sont mes proches : si la table manque (base pas encore à jour), l'appli marche sans ; sans les réglages
        // (pour un temps, approximative, « Bien arrivé ! »), sans eux.
        // (plus de carte des proches : on ne lit que « qui », pour effacer la sienne — finDuPartage.tsx)
        sb.from('positions').select('member_id').eq('family_id', fid),
        // Nos adresses : si la table manque, elles sont gardées sur ce téléphone (voir plus haut). On ne la redemande
        // qu'une fois tous les quarts d'heure : le jour où elle arrive, l'appli s'en aperçoit toute seule.
        endroitsEnBase === false && Date.now() - endroitsVusLe < 15 * 60000
          ? Promise.resolve({ data: null, error: { message: PAS_DEMANDE } })
          : sb.from('endroits').select(COLONNES_ENDROIT).eq('family_id', fid).order('created_at'),
      ])
      const lePet = ((check(pets) ?? []) as Pet[])[0]
      // son prénom, celui que la famille lui a donné
      const pet = lePet ?? null
      const mem = check(members) as Member[]
      const me = mem.find((m) => m.user_id === userId)
      if (!me) throw new Error('PAS_MEMBRE')
      // mon numéro gardé ici en attendant la base : il monte dès qu'elle le connaît, sinon on le montre quand même
      const numerosPartages = mem.length > 0 && 'telephone' in mem[0]
      const garde = lireNumero(me.id)
      if (garde !== null) {
        if (!numerosPartages) me.telephone = garde || null
        else {
          const r = await sb.from('members').update({ telephone: garde || null }).eq('id', me.id)
          if (!r.error) {
            me.telephone = garde || null
            garderNumero(me.id, null)
          }
        }
      }
      const moms = check(moments) as Moment[]
      const reponses = (check(answers) ?? []) as Answer[]
      // Tout ce qui complète la maison se demande ensemble, et on attend le tout une seule fois.
      const ensemble: Promise<unknown>[] = []
      const enMemeTemps = (f: () => Promise<unknown>) => { ensemble.push(f()) }
      // les cœurs sur les réponses du jour (si la base les connaît)
      enMemeTemps(async () => { if (reponses.length && (coeursEnBase !== false || Date.now() - coeursVuLe > 15 * 60000)) {
        const r = await sb.from('answer_hearts').select('answer_id, member_id').in('answer_id', reponses.map((a) => a.id))
        if (!r.error) {
          coeursEnBase = true
          for (const a of reponses) a.coeurs = (r.data as { answer_id: string; member_id: string }[]).filter((c) => c.answer_id === a.id).map((c) => c.member_id)
          ecouterCoeurs(fid)
        } else if (tableAbsente(r.error)) {
          coeursEnBase = false
          coeursVuLe = Date.now()
        }
      } })
      // Photos du fil et de la question du jour : même espace privé, lisible par la famille.
      const paths = [...moms.flatMap(fichiersDe), ...reponses.map((a) => a.photo_path)].filter((x): x is string => !!x)
      if (paths.length) enMemeTemps(async () => {
        const byPath = await signedUrls('moments', paths)
        for (const m of moms) {
          m.image_url = m.image_path ? (byPath.get(m.image_path) ?? null) : null
          m.audio_url = m.audio_path ? (byPath.get(m.audio_path) ?? null) : null
          m.video_url = m.video_path ? (byPath.get(m.video_path) ?? null) : null
          m.poster_url = m.poster_path ? (byPath.get(m.poster_path) ?? null) : null
          if (m.photos?.length) m.photo_urls = m.photos.map((x) => byPath.get(x) ?? null)
        }
        for (const a of reponses) a.photo_url = a.photo_path ? (byPath.get(a.photo_path) ?? null) : null
      })
      // Photos et couvertures des dossiers : liens signés, lisibles par les seuls membres.
      const dossiers = (check(folders) ?? []) as Folder[]
      const contenus = (check(folderItems) ?? []) as FolderItem[]
      const fichiers = [...new Set([...contenus.flatMap((i) => [i.image_path, i.media_path]), ...dossiers.map((d) => d.cover_path)].filter((x): x is string => !!x))]
      if (fichiers.length) enMemeTemps(async () => {
        const byPath = await signedUrls('dossiers', fichiers)
        for (const i of contenus) {
          i.image_url = i.image_path ? (byPath.get(i.image_path) ?? null) : null
          i.media_url = i.media_path ? (byPath.get(i.media_path) ?? null) : null
        }
        for (const d of dossiers) d.cover_url = d.cover_path ? (byPath.get(d.cover_path) ?? null) : null
      })
      // Un geste déjà rendu depuis le widget ou l'île dynamique est vu : l'appli ne redemande pas d'y répondre.
      const gestes = (check(thoughts) ?? []) as Thought[]
      enMemeTemps(async () => {
        const rendus = await gestesRendus()
        const repondus = gestes.filter((t) => !t.seen_at && rendus.has(t.id))
        if (!repondus.length) return
        const le = new Date().toISOString()
        for (const t of repondus) t.seen_at = le
        void sb.from('thoughts').update({ seen_at: le }).in('id', repondus.map((t) => t.id)).then(() => undefined, () => undefined)
      })
      // Dessins : les traits ne sont téléchargés qu'une fois, puis gardés en mémoire.
      const dessins = (check(drawings) ?? []) as Omit<Drawing, 'data'>[]
      const manquants = dessins.filter((d) => !traits.has(d.id)).map((d) => d.id)
      if (manquants.length) enMemeTemps(async () => {
        for (const r of check(await sb.from('drawings').select('id, data').in('id', manquants)) as { id: string; data: DrawingData }[]) traits.set(r.id, r.data)
      })
      // Photos des instants : liens signés, lisibles seulement par ceux qui voient l'instant.
      const fonds = dessins.map((d) => d.photo_path).filter((x): x is string => !!x)
      if (fonds.length) enMemeTemps(async () => {
        const byPath = await signedUrls('instants', fonds)
        for (const d of dessins) d.photo_url = d.photo_path ? (byPath.get(d.photo_path) ?? null) : null
      })
      // le memory photos est retiré (21 déc.) : ses anciennes parties ne sont plus montrées
      const parties = ((check(games) ?? []) as Game[]).filter(jeuConnu)
      const groupes = (jeux2.data ?? []) as Partie[]
      // Devine l'année : les photos, lisibles par la famille
      const cartes = [...new Set(groupes.flatMap((p) => (p.kind === 'annee' ? (p.state as AnneeState).photos : [])))]
      if (cartes.length) enMemeTemps(async () => {
        const byPath = await signedUrls('jeux', cartes)
        for (const p of groupes) if (p.kind === 'annee') p.photos = (p.state as AnneeState).photos.map((x) => byPath.get(x) ?? null)
      })
      const endroits = nosEndroits(fid, adresses)
      ensemble.push(endroits)
      await Promise.all(ensemble)
      const [commentaires, videos, photos, defiHorsFil, modifiables, enBase] = await sait
      // Plus de corbeille (Elisa, 19 déc. : « il n'y aura pas les trucs de 30 jours conservés ») : supprimer efface tout de
      // suite. Ce qui était encore à la corbeille (la base ne la montre qu'à la personne qui l'a remplie) part pour de
      // bon, sans attendre 30 jours ; un album supprimé emporte ses souvenirs avec lui.
      const corbeille = false
      const jete = (x: { deleted_at?: string | null }) => !!x.deleted_at
      const perime = jete
      const albumsVivants = new Set(dossiers.filter((d) => !jete(d) && !dossiers.some((r) => r.id === d.root_id && jete(r))).map((d) => d.id))
      // un album à la corbeille : ce qu'il contient encore (ses photos, vidéos et notes partent avec lui)
      const contenuDe = (id: string) => {
        const l = contenus.filter((i) => !jete(i) && (i.folder_id === id || i.root_id === id))
        return { photos: l.filter((i) => i.kind === 'photo').length, videos: l.filter((i) => i.kind === 'video').length, notes: l.filter((i) => i.kind === 'note' || i.kind === 'dessin').length }
      }
      const jetes = { moments: moms.filter((m) => jete(m) && !perime(m)), folders: dossiers.filter((d) => jete(d) && !perime(d)).map((d) => ({ ...d, contenu: contenuDe(d.id) })), folderItems: contenus.filter((i) => jete(i) && !perime(i)) }
      if (enBase) {
        const vieux = { moments: moms.filter(perime), folders: dossiers.filter(perime), folderItems: contenus.filter(perime) }
        if (vieux.moments.length || vieux.folders.length || vieux.folderItems.length)
          void (async () => {
            for (const m of vieux.moments) await this.deleteMoment(m).catch(() => undefined)
            for (const i of vieux.folderItems) await this.deleteFolderItem(i).catch(() => undefined)
            for (const d of vieux.folders) await this.deleteFolder(d).catch(() => undefined)
          })()
      }
      const state: FamilyState = {
        family: check(family) as Family,
        me,
        members: mem,
        requests: (check(requests) ?? []) as JoinRequest[],
        weekly: (() => {
          const w = check(weekly) as { counts: Partial<WeeklyCounts>; claimed: string | null } | null
          return { counts: { ...emptyCounts(), ...w?.counts }, claimed: w?.claimed ?? null }
        })(),
        moments: moms.filter((m) => !jete(m)),
        pollVotes: (check(pollVotes) ?? []) as PollVote[],
        folders: dossiers.filter((d) => albumsVivants.has(d.id)),
        folderMembers: (check(folderMembers) ?? []) as FolderMember[],
        folderItems: contenus.filter((i) => !jete(i) && albumsVivants.has(i.folder_id)),
        reactions: (check(reactions) ?? []) as Reaction[],
        thoughts: gestes,
        drawings: dessins.filter((d) => traits.has(d.id)).map((d) => ({ ...d, data: traits.get(d.id)! })),
        events: ((check(events) ?? []) as FamEvent[]).filter(e => evenementVisible(e, me.id)).map(auVraiJour),
        items: (check(items) ?? []) as ListItem[],
        answers: reponses,
        ...(coeursEnBase ? { reponsesVivantes: true } : {}),
        houseItems: (check(house) as { item_key: string }[]).map((h) => h.item_key),
        houseSince: {
          ...Object.fromEntries((check(house) as { item_key: string; unlocked_at: string }[]).map((h) => [h.item_key, h.unlocked_at])),
          ...(pet ? { compagnon: pet.adopted_at } : {}),
        },
        pet,
        stock: Object.fromEntries(((check(stock) ?? []) as { item_key: string; qty: number }[]).map((x) => [x.item_key, x.qty])),
        owned: ((check(owned) ?? []) as { item_key: string }[]).map((x) => x.item_key),
        starLog: (check(stars) ?? []) as StarEntry[],
        cares: (check(cares) ?? []) as HouseCare[],
        games: parties,
        parties: sansDoublons(groupes),
        // (le jour de la maison, qui vient d'arriver avec elle : à Fort-de-France, à 20 h, c'est encore le mot d'aujourd'hui)
        mot: ((motJour.data ?? []) as MotMaison[]).find((x) => x.day === jourMaison(new Date(), (family.data as Family | null)?.fuseau ?? 'Europe/Paris')) ?? null,
        motLangue: (motLangue.data ?? null) as FamilyState['motLangue'],
        flags: Object.fromEntries(((flags.data ?? []) as ({ key: string } & AppFlag)[]).map(({ key, ...f }) => [key, f])),
        advent: (advent.data ?? []) as AdventDoor[],
        positions: (positions.data ?? []) as { member_id: string }[],
        commentaires,
        videos,
        photos,
        defiHorsFil,
        modifiables,
        corbeille,
        jetes,
        ...(await endroits),
        numerosPartages,
      }
      return state
    },

    subscribe(fid, onChange) {
      const ch = sb.channel(`famille:${fid}`)
      for (const table of ['members', 'join_requests', 'weekly_rewards', 'moments', 'poll_votes', 'folders', 'folder_members', 'folder_items', 'reactions', 'thoughts', 'drawings', 'events', 'list_items', 'daily_answers', 'house_items', 'house_care', 'pets', 'family_stock', 'shop_items', 'games', 'parties', 'mot_maison', 'mot_langues', 'advent_doors', 'positions']) {
        ch.on('postgres_changes', { event: '*', schema: 'public', table, filter: `family_id=eq.${fid}` }, onChange)
      }
      ch.on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'families', filter: `id=eq.${fid}` }, onChange)
      // Rattraper les écritures entre la lecture et l’abonnement, puis celles
      // perdues pendant chaque coupure. Un secours tant que le canal est indisponible.
      let termine = false
      let secours: ReturnType<typeof setInterval> | undefined
      ch.subscribe((statut) => {
        if (termine) return
        if (statut === 'SUBSCRIBED') {
          clearInterval(secours)
          secours = undefined
          onChange()
        } else if (secours === undefined) {
          secours = setInterval(() => {
            if (!termine && !document.hidden && navigator.onLine) onChange()
          }, 30000)
        }
      })
      abonnes.set(fid, onChange)
      ecouterEndroits(fid)
      return () => {
        termine = true
        clearInterval(secours)
        void sb.removeChannel(ch)
        abonnes.delete(fid)
        const e = canauxEndroits.get(fid)
        canauxEndroits.delete(fid)
        if (e) void sb.removeChannel(e)
        const c = canauxCoeurs.get(fid)
        canauxCoeurs.delete(fid)
        if (c) void sb.removeChannel(c)
      }
    },

    // ───── Jeux en famille : les coups passent par des fonctions SQL qui vérifient tout (0017_jeux.sql) ─────
    async soiree(famille, jeu, action, id, manche, valeur) {
      return check(await sb.rpc('soiree', { p_famille: famille, p_jeu: jeu, p_action: action, p_id: id ?? null, p_manche: manche ?? null, p_valeur: valeur ?? null }))
    },
    suivreSoiree(id, actualiser) {
      const canal = sb.channel(`soiree-${id}`).on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'soirees', filter: `id=eq.${id}`,
      }, actualiser).subscribe((statut) => { if (statut === 'SUBSCRIBED') actualiser() })
      return () => { void sb.removeChannel(canal) }
    },
    async inviterJeu(fid, jeu, nom, a) {
      return (check(await sb.rpc('inviter_jeu', { p_family: fid, p_jeu: jeu, p_nom: nom.slice(0, 80), p_a: a })) as number) ?? 0
    },
    async invitationJeu(fid) {
      return check(await sb.rpc('mes_invitations_jeu', { p_family: fid })) as { id: string; de: string; jeu: string; nom: string; cree: string } | null
    },
    async soireesActives(famille) {
      const { data } = await sb.from('soirees').select('jeu, joueurs').eq('family_id', famille).gt('maj', new Date(Date.now() - 15 * 60000).toISOString())
      return (data ?? []).filter((s) => s.joueurs?.length)
    },
    async startGame(fid, opponent, kind) {
      return check(await sb.rpc('start_game', { p_family: fid, p_kind: kind, p_opponent: opponent, p_photos: null })) as string
    },
    async playGame(game, move) {
      check(await sb.rpc('play_game', { p_game: game.id, p_move: move }))
    },
    async quitGame(id) {
      check(await sb.rpc('quit_game', { p_game: id }))
    },
    async startPartie(fid, kind, players, setup = {}, photos) {
      const paths: string[] = []
      try {
        for (const p of photos ?? []) {
          const path = `${fid}/${uid()}.jpg`
          check(await sb.storage.from('jeux').upload(path, await compressImage(p, 900, 0.82), { contentType: 'image/jpeg' }))
          paths.push(path)
        }
        const config = kind === 'annee' ? { ...setup, photos: paths } : setup
        return check(await sb.rpc('start_partie', { p_family: fid, p_kind: kind, p_players: players, p_setup: config })) as string
      } catch (e) {
        if (paths.length) await sb.storage.from('jeux').remove(paths)
        throw e
      }
    },
    async actPartie(p, action) {
      return (check(await sb.rpc('act_partie', { p_partie: p.id, p_action: action })) ?? {}) as Record<string, unknown>
    },
    async secretPartie(p) {
      return (check(await sb.rpc('secret_partie', { p_partie: p.id })) ?? {}) as Secret
    },
    async quitPartie(id) {
      check(await sb.rpc('quit_partie', { p_partie: id }))
    },
    async motProposer(fid, mot, rang, l) {
      return check(await sb.rpc('mot_proposer', { p_family: fid, p_mot: mot, p_rang: rang, p_langue: l })) as MotMaison
    },
    // ───── L'étoile du jour (supabase/migrations/20261222193000_sans_serie.sql) ─────
    async etoileDuJour(fid) {
      return check(await sb.rpc('etoile_du_jour', { p_family: fid })) as { gain: number }
    },
    // ───── « À deux, on porte ! » : les records et les étoiles (supabase/migrations/20261120183500_porte.sql) ─────
    async porteRecords(fid, memberId) {
      const rows = check(await sb.from('porte_records').select('niveau, etoiles, temps').eq('family_id', fid).eq('member_id', memberId)) as { niveau: number; etoiles: number; temps: number }[]
      return Object.fromEntries(rows.map((r) => [r.niveau, { e: r.etoiles, t: Number(r.temps) }]))
    },
    // ───── La position gardée avant le 25 déc. (supabase/migrations/20261121220000_positions.sql) ─────
    async arreterPosition(fid) {
      check(await sb.rpc('position_arreter', { p_family: fid }))
    },
    // ───── Nos adresses (supabase/migrations/20261126013000_endroits.sql) ─────
    async enregistrerEndroit(fid, e) {
      const nom = nomPropre(e.nom)
      if (!nom) throw new Error('ENDROIT_NOM')
      const champs = { nom, adresse: e.adresse?.trim().slice(0, 200) || null, lat: Math.round(e.lat * 1e5) / 1e5, lon: Math.round(e.lon * 1e5) / 1e5, rayon_m: e.rayon_m ?? RAYON, telephone: numeroPropre(e.telephone) }
      const gardes = lireEndroits(fid)
      const ici = e.id ? gardes.findIndex((x) => x.id === e.id) : -1
      if (endroitsEnBase !== false && ici < 0) {
        const r = e.id ? await sb.from('endroits').update(champs).eq('id', e.id) : await sb.from('endroits').insert({ family_id: fid, ...champs })
        if (!r.error) return
        if (!tableAbsente(r.error)) throw new Error(r.error.message)
        endroitsEnBase = false
      }
      // la base ne sait pas (encore) les garder : sur ce téléphone, avec les mêmes règles
      if (nomPris(nom, gardes, e.id)) throw new Error('ENDROIT_EXISTE')
      if (ici >= 0) gardes[ici] = { ...gardes[ici], ...champs }
      else {
        if (gardes.length >= ENDROITS_MAX) throw new Error('ENDROITS_COMPLET')
        gardes.push({ id: uid(), family_id: fid, ...champs, created_at: new Date().toISOString() })
      }
      ecrireEndroits(fid, gardes)
    },
    async supprimerEndroit(fid, id) {
      const gardes = lireEndroits(fid)
      if (gardes.some((x) => x.id === id)) return ecrireEndroits(fid, gardes.filter((x) => x.id !== id))
      if (endroitsEnBase === false) return
      check(await sb.from('endroits').delete().eq('id', id))
    },
    async widgetCle(fid) {
      return (check(await sb.rpc('widget_cle', { p_family: fid })) as string) ?? ''
    },
    async widgetFuseau(fid, fuseau) {
      check(await sb.rpc('widget_fuseau', { p_family: fid, p_fuseau: fuseau }))
    },
    async porteFini(fid, niveau, etoiles, temps) {
      return check(await sb.rpc('porte_fini', { p_family: fid, p_niveau: niveau, p_etoiles: etoiles, p_temps: Math.round(temps * 10) / 10 })) as { gain: number }
    },
    // ───── Dessiner à deux : canaux privés de Supabase Realtime (règles dans 0014_dessin_a_deux.sql) ─────
    async inviteLive(fid, from, to, jeu, salle) {
      const session = uid()
      const ch = await canalFamille(fid)
      const r = await ch.send({ type: 'broadcast', event: 'invite', payload: { session, from, to, at: Date.now(), ...(jeu ? { jeu } : {}), ...(salle ? { salle } : {}) } satisfies LiveInvite })
      if (r !== 'ok') throw new Error('RESEAU')
      return session
    },
    onLiveInvite(fid, me, cb) {
      let ch: RealtimeChannel | null = null
      let off = false
      const ecoute = (m: { payload: LiveInvite }) => {
        const inv = m.payload
        if (inv?.to === me && Date.now() - inv.at < 120000) cb(inv)
      }
      void canalFamille(fid, ecoute)
        .then((c) => {
          if (off) return
          ch = c
        })
        .catch(() => undefined)
      return () => {
        off = true
        if (ch) ecouteurs.get(fid)?.delete(ecoute)
      }
    },
    joinLive(fid, session, me, on) {
      const ch = sb.channel(`nidoo:dessin:${fid}:${session}`, { config: { private: true, broadcast: { self: false } } })
      ch.on('broadcast', { event: 'live' }, (m) => on(m.payload as LiveEvent))
      let pret = false
      const file: LiveEvent[] = []
      void sb.realtime.setAuth().then(() =>
        ch.subscribe((st) => {
          if (st !== 'SUBSCRIBED') return
          pret = true
          for (const e of file.splice(0)) void ch.send({ type: 'broadcast', event: 'live', payload: e })
        }),
      )
      void me
      return {
        send(e) {
          if (pret) void ch.send({ type: 'broadcast', event: 'live', payload: e })
          else file.push(e)
        },
        leave() {
          setTimeout(() => void sb.removeChannel(ch), 300)
        },
      }
    },

    async mesHumeurs(membre, debut, fin) {
      return check(await sb.from('humeurs_privees').select('jour,humeur,note').eq('membre', membre).gte('jour', debut).lt('jour', fin)) ?? []
    },
    async humeurPassee(membre, jour, humeur, note) {
      if (jour >= todayKey()) throw new Error('HUMEUR_DATE')
      if (humeur) check(await sb.from('humeurs_privees').upsert({ membre, jour, humeur, note }))
      else check(await sb.from('humeurs_privees').delete().eq('membre', membre).eq('jour', jour))
    },
    async setMood(memberId, mood, note, jourPersonnel) {
      if (jourPersonnel) {
        check(await sb.rpc('partager_mon_humeur', { p_membre: memberId, p_jour: jourPersonnel, p_humeur: mood, p_note: note }))
        return
      }
      const membre = check(await sb.from('members').update({ mood, mood_note: mood ? note : null })
        .eq('id', memberId).select('id').maybeSingle())
      if (!membre) throw new Error('HUMEUR_NON_ENREGISTREE')
    },
    async updateMember(memberId, patch) {
      check(await sb.from('members').update(patch).eq('id', memberId))
    },
    async enregistrerNumero(memberId, numero) {
      const n = numeroPropre(numero)
      const r = await sb.from('members').update({ telephone: n }).eq('id', memberId)
      if (!r.error) return garderNumero(memberId, null)
      if (!colonneAbsente(r.error)) throw new Error(r.error.message)
      // la base ne sait pas (encore) le garder : sur ce téléphone en attendant
      garderNumero(memberId, n)
    },
    // dans les métadonnées de mon compte (auth.users) : la famille ne les voit pas
    async naissanceGardee() {
      const { data } = await sb.auth.getUser()
      const v: unknown = data.user?.user_metadata?.naissance
      return typeof v === 'string' && /^\d{2}-\d{2}$/.test(v) ? v : null
    },
    async garderNaissance(mmjj) {
      const r = await sb.auth.updateUser({ data: { naissance: mmjj } })
      if (r.error) throw new Error(r.error.message)
    },
    async reglerDevise(fid, devise, { detectee = false, de, taux, rond = false } = {}) {
      check(await sb.rpc('regler_devise', { p_family: fid, p_devise: devise, p_detectee: detectee, p_de: de ?? null, p_taux: taux ?? null, p_rond: rond }))
    },
    async reglerFuseau(fid, fuseau, trouve = false, avant = null) {
      check(await sb.rpc('regler_fuseau', { p_family: fid, p_fuseau: fuseau, p_detecte: trouve, p_avant: avant }))
    },
    async updateFamily(familyId, patch) {
      check(await sb.from('families').update(patch).eq('id', familyId))
    },
    async leave(memberId) {
      check(await sb.from('members').delete().eq('id', memberId))
    },

    async deleteAccount() {
      // D'abord mes fichiers (photos et vocaux du fil, photos de mes dessins), tant qu'on sait encore lesquels
      // sont à moi ; puis la base efface tout le reste (public.delete_my_account), et on se déconnecte.
      try {
        const mes = (check(await sb.from('members').select('id').eq('user_id', userId)) as { id: string }[]).map((m) => m.id)
        if (mes.length) {
          // « * » : les colonnes des vidéos peuvent ne pas exister encore
          const mo = check(await sb.from('moments').select('*').in('member_id', mes)) as Moment[]
          const fichiers = mo.flatMap(fichiersDe)
          for (let i = 0; i < fichiers.length; i += 100) await sb.storage.from('moments').remove(fichiers.slice(i, i + 100))
          const photos = await fichiersAttentions('from_member', mes)
          for (let i = 0; i < photos.length; i += 100) await sb.storage.from('instants').remove(photos.slice(i, i + 100))
        }
      } catch {
        /* les fichiers restants ne sont plus reliés à personne ; on efface quand même le compte */
      }
      const r = await sb.rpc('delete_my_account')
      if (r.error) throw new Error(r.error.message)
      await sb.auth.signOut().catch(() => undefined)
      // plus rien de cette maison ne reste sur l'appareil
      window.clearTimeout(liensTimer)
      await effacerCopies()
      rangerAllergies()
    },

    async attachHouseMemory(fid, memberId, m) {
      const path = `${fid}/${m.id}.jpg`
      const up = await sb.storage.from('moments').upload(path, m.blob, { contentType: 'image/jpeg' })
      if (up.error) throw new Error(up.error.message)
      const r = await sb.rpc('accrocher_souvenir_maison', { p_family: fid, p_member: memberId, p_id: m.id, p_image: path, p_partager: m.partager, p_attendu: m.attendu, p_places: m.places })
      if (r.error) {
        // Sur une réponse SQL explicite, la transaction a échoué. Si le réseau a
        // coupé, on ne détruit pas un fichier qui a peut-être été accroché.
        if (/^(P0001|22|23|42)/.test(r.error.code ?? '')) await sb.storage.from('moments').remove([path]).catch(() => undefined)
        throw new Error(r.error.message)
      }
    },
    async postMoment(fid, memberId, m) {
      let image_path: string | null = null
      if (m.blob) {
        image_path = `${fid}/${uid()}.jpg`
        const up = await sb.storage.from('moments').upload(image_path, m.blob, { contentType: 'image/jpeg' })
        if (up.error) throw new Error(up.error.message)
      }
      // les photos en plus de la première, envoyées ensemble (la publication attend qu'elles soient toutes là)
      let photos: string[] = []
      if (m.blob && m.photos?.length) {
        const envoi = await Promise.all(
          m.photos.slice(0, 9).map(async (b) => {
            const chemin = `${fid}/${uid()}.jpg`
            const up = await sb.storage.from('moments').upload(chemin, b, { contentType: 'image/jpeg' })
            return { chemin, ok: !up.error, message: up.error?.message }
          }),
        )
        photos = envoi.filter((x) => x.ok).map((x) => x.chemin)
        const rate = envoi.find((x) => !x.ok)
        if (rate) {
          await sb.storage.from('moments').remove([...(image_path ? [image_path] : []), ...photos]).catch(() => undefined)
          throw new Error(rate.message ?? 'ENVOI_PHOTOS')
        }
      }
      let audio_path: string | null = null
      if (m.audio) {
        const type = m.audio.blob.type.split(';')[0] || 'audio/mp4'
        const ext = type.includes('webm') ? 'webm' : type.includes('ogg') ? 'ogg' : type.includes('mpeg') ? 'mp3' : type.includes('aac') ? 'aac' : 'm4a'
        audio_path = `${fid}/${uid()}.${ext}`
        const up = await sb.storage.from('moments').upload(audio_path, m.audio.blob, { contentType: type })
        if (up.error) throw new Error(up.error.message)
      }
      let video_path: string | null = null
      let poster_path: string | null = null
      if (m.video) {
        const type = m.video.blob.type.split(';')[0] || 'video/mp4'
        video_path = `${fid}/${uid()}.${type.includes('quicktime') ? 'mov' : type.includes('webm') ? 'webm' : 'mp4'}`
        const up = await sb.storage.from('moments').upload(video_path, m.video.blob, { contentType: type })
        if (up.error) throw new Error(up.error.message)
        if (m.video.affiche) {
          poster_path = `${fid}/${uid()}.jpg`
          const ua = await sb.storage.from('moments').upload(poster_path, m.video.affiche, { contentType: 'image/jpeg' })
          if (ua.error) poster_path = null
        }
      }
      const vise = m.replyTo && m.vise && m.vise !== m.replyTo && (await viseEnBase()) ? m.vise : null
      const r = await sb.from('moments').insert({
          family_id: fid, member_id: memberId, image_path, body: m.body?.trim() || null, challenge: m.challenge ?? null,
          audio_path, duree: m.audio ? Math.max(1, Math.min(300, Math.round(m.audio.duree))) : m.video ? Math.max(1, Math.min(300, Math.round(m.video.duree))) : null, ondes: m.audio ? m.audio.ondes.slice(0, 64) : null, sticker: m.sticker?.slice(0, 60) || null, poll_options: m.pollOptions ?? null,
          // un commentaire, une vidéo : seulement quand il y en a (les colonnes peuvent ne pas exister encore)
          ...(m.replyTo ? { reply_to: m.replyTo } : {}),
          ...(vise ? { vise } : {}),
          ...(m.apercuLienMasque ? { apercu_lien_masque: m.apercuLienMasque } : {}),
          ...(m.apercuLien ? { apercu_lien: m.apercuLien } : {}),
          ...(video_path ? { video_path, poster_path } : {}),
          ...(photos.length ? { photos } : {}),
          ...(m.horsFil && m.challenge ? { hors_fil: true } : {}),
          // sur les widgets de la famille (« Photos et dessins », supabase/migrations/20261212170000_photo_widget.sql)
          ...(m.widget && image_path ? { widget: true } : {}),
        })
      if (r.error) {
        // la publication n'est pas partie : ses fichiers non plus
        const envoyes = [image_path, audio_path, video_path, poster_path, ...photos].filter((x): x is string => !!x)
        if (envoyes.length) await sb.storage.from('moments').remove(envoyes).catch(() => undefined)
        throw new Error(r.error.message)
      }
    },
    async votePoll(moment, memberId, choix) {
      const n = moment.poll_options?.length ?? 0, liste = typeof choix === 'number' ? [choix] : choix
      if (!n || liste.some((i) => !(i >= 0 && i < n))) throw new Error('SONDAGE_INVALIDE')
      if (!liste.length) return void check(await sb.from('poll_votes').update({ choix: [] }).eq('moment_id', moment.id).eq('member_id', memberId))
      check(await sb.from('poll_votes').upsert({ moment_id: moment.id, family_id: moment.family_id, member_id: memberId, option_index: liste[0], ...(typeof choix === 'number' ? {} : { choix }) }, { onConflict: 'moment_id,member_id' }))
    },
    ecrit(fid, memberId, quoi) {
      void canalFamille(fid)
        .then((ch) => ch.send({ type: 'broadcast', event: 'ecrit', payload: { m: memberId, quoi } }))
        .catch(() => {})
    },
    onEcrit(fid, me, cb) {
      if (!ecrivains.has(fid)) ecrivains.set(fid, new Set())
      const f = (p: { m: string; quoi: Ecrit | null }) => p.m !== me && cb(p)
      ecrivains.get(fid)!.add(f)
      void canalFamille(fid).catch(() => {})
      return () => void ecrivains.get(fid)?.delete(f)
    },
    async jeter(table, id) {
      check(await sb.rpc('corbeille_jeter', { p_table: table, p_id: id }))
    },
    async restaurer(table, id) {
      check(await sb.rpc('corbeille_restaurer', { p_table: table, p_id: id }))
    },
    async modifierCommentaire(moment, body) {
      check(await sb.rpc('commentaire_modifier', { p_id: moment.id, p_body: body.trim().slice(0, 1000) }))
    },
    async deleteMoment(moment) {
      const fichiers = fichiersDe(moment)
      if (fichiers.length) await sb.storage.from('moments').remove(fichiers)
      check(await sb.from('moments').delete().eq('id', moment.id))
    },
    // ───── Dossiers
    async createFolder(fid, f) {
      if (f.parentId) throw new Error('Les dossiers imbriqués ne sont plus disponibles.')
      return check(
        await sb.rpc('create_folder', { p_family: fid, p_name: f.name.trim(), p_parent: f.parentId ?? null, p_members: f.memberIds ?? [], ...(f.reserve ? { p_reserve: true } : {}) }),
      ) as string
    },
    async renameFolder(id, name) {
      check(await sb.from('folders').update({ name: name.trim() }).eq('id', id))
    },
    async decrireAlbum(id, description) {
      check(await sb.from('folders').update({ description }).eq('id', id))
    },
    async albumsDecrits() {
      const { error } = await sb.from('folders').select('description').limit(1)
      return !error
    },
    async setFolderCover(folder, cover) {
      let path: string | null = null
      if (cover && 'blob' in cover) {
        path = `${folder.root_id}/couverture-${uid()}.jpg`
        const up = await sb.storage.from('dossiers').upload(path, cover.blob, { contentType: 'image/jpeg' })
        if (up.error) throw new Error(up.error.message)
      } else if (cover) {
        path = cover.path
      }
      check(await sb.from('folders').update({ cover_path: path }).eq('id', folder.id))
      // Une ancienne couverture envoyée exprès (pas une photo du dossier) n'a plus d'usage.
      if (folder.cover_path && folder.cover_path !== path && folder.cover_path.includes('/couverture-')) {
        await sb.storage.from('dossiers').remove([folder.cover_path])
      }
    },
    async lierAlbum(id, eventId) {
      const r = check(await sb.from('folders').update({ event_id: eventId }).eq('id', id).select('id'))
      // la règle ne laisse faire que la personne qui gère l'album : rien n'a changé, on le dit
      if (!r?.length) throw new Error('PAS_ADMIN')
    },
    async reglerAccesAlbum(id, a) {
      check(await sb.rpc('regler_acces_album', { p_folder: id, p_reserve: a.reserve, p_members: a.memberIds }))
    },
    async albumsPrives() {
      const { error } = await sb.from('folders').select('reserve').limit(1)
      return !error
    },
    async setFolderMembers(rootId, memberIds) {
      check(await sb.rpc('set_folder_members', { p_folder: rootId, p_members: memberIds }))
    },
    async leaveFolder(rootId, memberId) {
      check(await sb.from('folder_members').delete().eq('folder_id', rootId).eq('member_id', memberId))
    },
    async deleteFolder(folder) {
      // Le dossier, ses sous-dossiers et leur contenu partent en base ; on efface aussi leurs fichiers.
      const all = (check(await sb.from('folders').select('id, parent_id, cover_path').eq('root_id', folder.root_id)) ?? []) as Pick<Folder, 'id' | 'parent_id' | 'cover_path'>[]
      const ids = new Set([folder.id])
      for (let grew = true; grew; ) {
        grew = false
        for (const d of all) if (d.parent_id && ids.has(d.parent_id) && !ids.has(d.id)) ids.add(d.id), (grew = true)
      }
      const rows = (check(await sb.from('folder_items').select('image_path,media_path').in('folder_id', [...ids])) ?? []) as { image_path: string | null; media_path: string | null }[]
      const covers = all.filter((d) => ids.has(d.id) && d.cover_path?.includes('/couverture-')).map((d) => d.cover_path!)
      check(await sb.from('folders').delete().eq('id', folder.id))
      const paths = [...rows.flatMap((r) => [r.image_path, r.media_path]), ...covers].filter((p): p is string => !!p)
      if (paths.length) await sb.storage.from('dossiers').remove(paths)
    },
    async lienTele(folder, blob, o) {
      const asset = folderAsset('video', blob)
      // dans le dossier de l'album (seuls ses membres y ont accès), sans ligne dans l'album : il n'y apparaît pas
      const nom = `${folder.root_id}/tele-${uid()}`
      const path = `${nom}.${asset.extension}`
      // celles d'avant qu'on n'a pas pu retirer (l'appli fermée d'un coup) : au-delà de 3 h, leur lien ne marche plus
      const { data: vieilles } = await sb.storage.from('dossiers').list(folder.root_id, { search: 'tele-', limit: 100 })
      const perimees = (vieilles ?? []).filter((f) => f.name.startsWith('tele-') && Date.now() - Date.parse(f.created_at ?? '') > 3 * 3600000).map((f) => `${folder.root_id}/${f.name}`)
      if (perimees.length) await sb.storage.from('dossiers').remove(perimees).catch(() => undefined)
      if (o?.signal?.aborted) return null
      if (o?.hls) {
        const flux = await lienTeleHls(nom, blob, o.signal).catch(() => null)
        if (flux) return { ...flux, hls: true }
      }
      if (o?.signal?.aborted) return null
      check(await sb.storage.from('dossiers').upload(path, blob, { contentType: asset.mime }))
      const retirer = async () => void (await sb.storage.from('dossiers').remove([path]).catch(() => undefined))
      try {
        if (o?.signal?.aborted) throw new Error('ANNULEE')
        const { data, error } = await sb.storage.from('dossiers').createSignedUrl(path, 3 * 3600)
        if (error || !data?.signedUrl) throw new Error(error?.message ?? 'LIEN_TELE')
        return { url: data.signedUrl, hls: false, retirer }
      } catch (e) {
        await retirer()
        throw e
      }
    },
    async addFolderItem(folder, memberId, i) {
      let path: string | null = null
      if (i.blob) {
        const asset = folderAsset(i.kind, i.blob)
        path = `${folder.root_id}/${uid()}.${asset.extension}`
        check(await sb.storage.from('dossiers').upload(path, i.blob, { contentType: asset.mime }))
      }
      try {
        const r = check(await sb.from('folder_items').insert({
          folder_id: folder.id, author_id: memberId, kind: i.kind, title: i.title?.trim() || null, body: i.body?.trim() || null,
          image_path: i.kind === 'photo' || i.kind === 'dessin' ? path : null,
          media_path: i.kind === 'audio' || i.kind === 'video' ? path : null,
          source_moment_id: i.sourceMomentId ?? null,
        }).select('id').single())
        return (r as { id: string }).id
      } catch (error) {
        if (path) await sb.storage.from('dossiers').remove([path])
        throw error
      }
    },
    async updateFolderItem(id, patch) {
      check(await sb.from('folder_items').update({ title: patch.title?.trim() || null, body: patch.body?.trim() || null }).eq('id', id).eq('kind', 'note').select('id').single())
    },
    async deleteFolderItem(item) {
      check(await sb.from('folder_items').delete().eq('id', item.id))
      if (item.image_path) await removeUnusedAsset(item.image_path)
      if (item.media_path) await removeUnusedAsset(item.media_path)
    },

    async react(moment, memberId, emoji) {
      if (!emoji) {
        check(await sb.from('reactions').delete().eq('moment_id', moment.id).eq('member_id', memberId))
      } else {
        check(
          await sb.from('reactions').upsert(
            { moment_id: moment.id, member_id: memberId, family_id: moment.family_id, emoji },
            { onConflict: 'moment_id,member_id' },
          ),
        )
      }
    },

    async sendThought(fid, from, to, kind, message, scene) {
      check(await sb.from('thoughts').insert({ family_id: fid, from_member: from, to_member: to, kind, message: message?.trim() || null, ...(scene === undefined ? {} : { scene }) }))
    },
    async sendThoughts(fid, from, to, kind, message, scenes) {
      if (!to.length) return []
      const texte = message?.trim() || null
      const r = check(await sb.from('thoughts').insert(to.map((t) => ({ family_id: fid, from_member: from, to_member: t, kind, message: texte, scene: scenes?.[t] ?? null }))).select('id'))
      return ((r ?? []) as { id: string }[]).map((x) => x.id)
    },
    async markSeen(ids) {
      if (ids.length) check(await sb.from('thoughts').update({ seen_at: new Date().toISOString() }).in('id', ids))
    },
    async sendDrawing(fid, from, to, data, photo) {
      const instants = sb.storage.from('instants')
      const poses: string[] = []
      const poser = async (b: Blob) => {
        const chemin = `${fid}/${uid()}.jpg`
        check(await instants.upload(chemin, b, { contentType: 'image/jpeg' }))
        poses.push(chemin)
        return chemin
      }
      // telle qu'on la voit, pour le widget « Photos et dessins » de celui qui la reçoit (une photo nue : la photo elle-même) ;
      // si cette image échoue, l'attention part quand même. Les deux fichiers partent en même temps, pas l'un après l'autre
      const avec = Date.now() - sansVignette > 15 * 60e3
      const [envoiPhoto, envoiVignette] = await Promise.allSettled([
        photo ? poser(photo) : null,
        avec ? import('./vignette').then(({ estNue, vignetteDe }) => (photo && estNue(data) ? null : vignetteDe(data, photo ?? null).then((b) => (b ? poser(b) : null)))) : null,
      ])
      if (envoiPhoto.status === 'rejected') {
        if (poses.length) await instants.remove(poses).catch(() => undefined)
        throw envoiPhoto.reason
      }
      const photo_path = envoiPhoto.value
      const nue = avec && envoiVignette.status === 'fulfilled' && !envoiVignette.value && photo_path && (await import('./vignette')).estNue(data)
      const vignette_path = nue ? photo_path : envoiVignette.status === 'fulfilled' ? envoiVignette.value : null
      const ligne = { family_id: fid, from_member: from, to_member: to, data, photo_path }
      let r = await sb.from('drawings').insert({ ...ligne, ...(avec ? { vignette_path } : {}) })
      if (avec && r.error && colonneAbsente(r.error)) {
        sansVignette = Date.now()
        if (vignette_path && vignette_path !== photo_path) await instants.remove([vignette_path]).catch(() => undefined)
        r = await sb.from('drawings').insert(ligne)
      }
      if (r.error && poses.length) await instants.remove(poses)
      check(r)
    },
    async deleteDrawing(id) {
      const fichiers = await fichiersAttentions('id', [id])
      check(await sb.from('drawings').delete().eq('id', id))
      if (fichiers.length) await sb.storage.from('instants').remove(fichiers)
      traits.delete(id)
    },

    async addEvent(fid, memberId, { fuseau: dit, ...e }) {
      // (Siri, un import, une sortie de la wishlist : l'heure est celle de ce téléphone)
      const fuseau = e.all_day ? null : dit ?? fuseauDici()
      const ligne = { family_id: fid, created_by: memberId, ...e, ...(fuseau && !sansFuseau ? { fuseau } : {}) }
      let r = await sb.from('events').insert(ligne).select('id').single()
      if (r.error && ligne.fuseau && colonneAbsente(r.error)) {
        sansFuseau = true
        delete ligne.fuseau
        r = await sb.from('events').insert(ligne).select('id').single()
      }
      // une base qui n'a pas encore les catégories (repas, sortie, vacances, autre, école) : rangé en « événement »
      if (refusCategorie(r.error)) r = await sb.from('events').insert({ ...ligne, kind: ancienGenre(ligne.kind) }).select('id').single()
      check(r)
      return (r.data as { id: string } | null)?.id
    },
    // ───── Les billets d'un événement (compartiment « billets ») ─────
    async billets(fid, eventId) {
      const { data, error } = await sb.from('evenement_billets').select('*').eq('family_id', fid).eq('event_id', eventId).order('created_at')
      if (error) throw new Error(error.message)
      const liste = (data ?? []) as Omit<Billet, 'url'>[]
      const liens = await signedUrls('billets', liste.map((b) => b.chemin)).catch(() => new Map<string, string>())
      return liste.map((b) => ({ ...b, url: liens.get(b.chemin) ?? null }))
    },
    async billetsDeLaMaison(fid) {
      const { data, error } = await sb.from('evenement_billets').select('event_id, type, nom').eq('family_id', fid)
      if (error) throw new Error(error.message)
      return (data ?? []) as { event_id: string; type: string; nom: string }[]
    },
    async ajouterBillet(fid, memberId, eventId, f) {
      const ext = f.type === 'application/pdf' ? 'pdf' : f.type === 'image/png' ? 'png' : f.type === 'image/webp' ? 'webp' : 'jpg'
      const chemin = `${fid}/${eventId}/${crypto.randomUUID()}.${ext}`
      const up = await sb.storage.from('billets').upload(chemin, f.blob, { contentType: f.type })
      if (up.error) throw new Error(up.error.message)
      const { data, error } = await sb.from('evenement_billets').insert({ family_id: fid, event_id: eventId, chemin, type: f.type, nom: f.nom.slice(0, 120), ajoute_par: memberId }).select('*').single()
      if (error) {
        await sb.storage.from('billets').remove([chemin]).catch(() => undefined)
        throw new Error(error.message)
      }
      const liens = await signedUrls('billets', [chemin]).catch(() => new Map<string, string>())
      return { ...(data as Omit<Billet, 'url'>), url: liens.get(chemin) ?? null }
    },
    async retirerBillet(fid, b) {
      // le fichier d'abord : la règle du compartiment regarde encore la ligne (le créateur de l'événement peut retirer)
      await sb.storage.from('billets').remove([b.chemin])
      const { error } = await sb.from('evenement_billets').delete().eq('family_id', fid).eq('id', b.id)
      if (error) throw new Error(error.message)
    },
    async reglerAccesEvenement(id, acces) {
      const r = await sb.rpc('regler_acces_evenement', { p_event: id, p_visibilite: acces.visibilite, p_visible_par: acces.visible_par })
      check(r)
      const d = (r.data ?? {}) as { preparatifs_detaches?: number; liens_retires?: number }
      return { preparatifs_detaches: d.preparatifs_detaches ?? 0, liens_retires: d.liens_retires ?? 0 }
    },
    async updateEvent(id, patch) {
      const envoyer = (p: typeof patch) =>
        sb
          .from('events')
          .update({
            ...(patch.title !== undefined ? { title: patch.title.trim().slice(0, 60) } : {}),
            ...(patch.kind !== undefined ? { kind: patch.kind } : {}),
            ...(patch.sticker !== undefined ? { sticker: patch.sticker } : {}),
            ...(patch.starts_at !== undefined ? { starts_at: patch.starts_at } : {}),
            ...(patch.all_day !== undefined ? { all_day: patch.all_day } : {}),
            ...(patch.yearly !== undefined ? { yearly: patch.yearly } : {}),
            ...(patch.weekly !== undefined ? { weekly: patch.weekly } : {}),
            ...(patch.repete !== undefined ? { repete: patch.repete } : {}),
            ...(patch.ends_on !== undefined ? { ends_on: patch.ends_on } : {}),
            ...(patch.description !== undefined ? { description: patch.description?.trim() || null } : {}),
            ...(patch.lieu !== undefined ? { lieu: patch.lieu?.trim().slice(0, 200) || null } : {}),
            ...(patch.visio !== undefined ? { visio: patch.visio?.trim().slice(0, 500) || null } : {}),
            ...(patch.members ? { members: patch.members } : {}),
            ...(patch.fuseau !== undefined && !sansFuseau ? { fuseau: patch.fuseau } : {}),
          })
          .eq('id', id)
          .select('id')
      let r = await envoyer(patch)
      if (r.error && patch.fuseau !== undefined && !sansFuseau && colonneAbsente(r.error)) {
        sansFuseau = true
        r = await envoyer(patch)
      }
      if (refusCategorie(r.error) && patch.kind) r = await envoyer({ ...patch, kind: ancienGenre(patch.kind) })
      // personne n'a été changé : on n'en a pas le droit (seul l'auteur, ou la personne dont c'est l'anniversaire)
      if (!r.error && !(r.data ?? []).length) throw new Error('AUTEUR_SEUL')
      check(r)
    },
    async deleteEvent(id) {
      const r = await sb.from('events').delete().eq('id', id).select('id')
      if (!r.error && !(r.data ?? []).length) throw new Error('AUTEUR_SEUL')
      check(r)
    },

    async addItem(fid, memberId, kind, title, assignedTo, eventId, acces, echeance, categorie, repete, heure, id) {
      const ligne = {
        ...(id ? { id } : {}),
        ...(heure && echeance && kind === 'tache' && !sansHeure ? { heure } : {}),
        ...(echeance ? { echeance } : {}),
        ...(categorie && kind === 'tache' ? { categorie } : {}),
        ...(repete && kind === 'tache' ? { repete } : {}),
        family_id: fid, created_by: memberId, kind, title: title.trim(), ...versAssignesBase(assignedTo), ...(eventId ? { event_id: eventId } : {}),
        // une tâche de toute la maison s'écrit comme avant (la base sans la migration 20261211130000 l'accepte)
        ...(acces && acces.visibilite !== 'famille' ? { visibilite: acces.visibilite, visible_par: acces.visible_par } : {}),
      }
      const r = await sb.from('list_items').insert(ligne)
      if (r.error && ligne.heure && colonneAbsente(r.error)) {
        sansHeure = true
        const { heure: _, ...sans } = ligne
        check(await sb.from('list_items').insert(sans))
        return
      }
      // (dite à Siri sans réseau, et finalement déjà partie : une seule fois)
      if (id && r.error?.code === '23505') return
      check(r)
    },
    async categoriesTaches(fid) {
      const { data, error } = await sb.from('categories_taches').select('id, family_id, nom, emoji, created_by, created_at').eq('family_id', fid).order('created_at')
      // une base sans la migration 20261221001000 : seulement les catégories proposées
      if (error) {
        if (tableAbsente(error)) return []
        throw new Error(error.message)
      }
      return (data ?? []) as CategoriePerso[]
    },
    async ajouterCategorieTache(fid, memberId, c) {
      const { data, error } = await sb.from('categories_taches').insert({ family_id: fid, created_by: memberId, nom: c.nom.trim().slice(0, 24), emoji: c.emoji }).select('id, family_id, nom, emoji, created_by, created_at').single()
      if (error) throw new Error(error.message)
      return data as CategoriePerso
    },
    async modifierCategorieTache(fid, id, c) {
      check(await sb.from('categories_taches').update({ nom: c.nom.trim().slice(0, 24), emoji: c.emoji }).eq('family_id', fid).eq('id', id))
    },
    async retirerCategorieTache(fid, id) {
      check(await sb.from('categories_taches').delete().eq('family_id', fid).eq('id', id))
    },
    async updateTask(id, patch) {
      if (!Object.keys(patch).length) return
      const { heure, ...reste } = patch, ecrire = (h: boolean) => sb.from('list_items').update({ ...reste, ...(h && heure !== undefined ? { heure } : {}), ...(patch.title !== undefined ? { title: patch.title.trim().slice(0, 80) } : {}) }).eq('id', id).eq('kind', 'tache').select('id')
      let r = await ecrire(!sansHeure)
      if (r.error && heure !== undefined && !sansHeure && colonneAbsente(r.error)) (sansHeure = true, r = await ecrire(false))
      check(r)
      if (!r.data?.length) throw new Error('Cette tâche n’est plus disponible.')
    },
    async toggleItem(item, memberId) {
      // un proche vient de la cocher, et ce téléphone ne le savait pas encore : c'est lui qui l'a faite (1er janv.)
      const r = await sb.from('list_items').update({ done: !item.done, done_by: item.done ? null : memberId }).eq('id', item.id).eq('done', item.done).select('id')
      check(r)
      if (r.data?.length || item.kind !== 'tache') return
      const la = await sb.from('list_items').select('id').eq('id', item.id)
      check(la)
      if (!la.data?.length) throw new Error('Cette tâche n’est plus disponible.')
    },
    async linkItem(id, eventId) {
      check(await sb.from('list_items').update({ event_id: eventId }).eq('id', id))
    },
    async repetitions() {
      // la colonne repete existe-t-elle ? (ajoutée par 20261121170000_repeter.sql)
      const { error } = await sb.from('events').select('repete').limit(1)
      return !error
    },
    async tachesRepetees() {
      // la colonne repete des tâches existe-t-elle ? (ajoutée par 20261222120000_taches_repetees.sql)
      const { error } = await sb.from('list_items').select('repete').limit(1)
      return !error
    },
    async accesTaches() {
      // la colonne visibilite existe-t-elle ? (ajoutée par 20261211130000_taches_acces.sql)
      const { error } = await sb.from('list_items').select('visibilite').limit(1)
      return !error
    },
    async lienTaches() {
      // la colonne event_id existe-t-elle ? (ajoutée par 20261121160000_taches_evenements.sql)
      const { error } = await sb.from('list_items').select('event_id').limit(1)
      return !error
    },
    async renameItem(id, title) {
      check(await sb.from('list_items').update({ title: title.trim().slice(0, 80) }).eq('id', id))
    },
    async deleteItem(id) {
      const r = await sb.from('list_items').delete().eq('id', id).select('id')
      check(r)
      return !!r.data?.length
    },

    async answer(fid, memberId, questionKey, answer, photo) {
      let photo_path: string | null = null
      if (photo) {
        photo_path = `${fid}/${uid()}.jpg`
        check(await sb.storage.from('moments').upload(photo_path, await compressImage(photo, 1400, 0.82), { contentType: 'image/jpeg' }))
      }
      check(await sb.from('daily_answers').insert({ family_id: fid, member_id: memberId, question_key: questionKey, answer: answer.trim(), photo_path, day: todayKey() }))
    },
    async enregistrerAppareil(jeton) {
      appareil = jeton
      // une base sans les notifications des proches (migration pas encore passée) : on ne dit rien
      await sb.rpc('enregistrer_appareil', { p_jeton: jeton })
      // ses notifications arrivent dans la langue de l'appli (une base sans …_langue_appareils.sql : en français, comme avant)
      suivreLangue ??= suivre(() => void direLangue())
      void direLangue()
      // et ce qu'il faut pour ouvrir son île dynamique quand un geste arrive (iOS 17.2 ; une base d'avant ne le garde pas)
      void suivreJetonDirect((direct) => void sb.rpc('enregistrer_direct', { p_jeton: jeton, p_direct: direct }).then(() => undefined, () => undefined))
    },
    async reglagesNotifications() {
      type R = { data: { cours?: boolean; taches: boolean; reponses: boolean; gestes?: boolean; demandes?: boolean; maisons?: boolean; nuits?: boolean; relais?: boolean; jeux?: boolean; mot?: boolean } | null; error: { code?: string; message: string } | null }
      let r = (await sb.from('reglages_notifications').select('taches, reponses, gestes, demandes, maisons, nuits, relais, jeux, mot, cours').maybeSingle()) as R
      const sansCours = !!r.error && colonneAbsente(r.error)
      if (sansCours) r = (await sb.from('reglages_notifications').select('taches, reponses, gestes, demandes, maisons, nuits, relais, jeux, mot').maybeSingle()) as R
      // (une base sans …_notifications_textes.sql : pas encore de réglage pour les jeux)
      const sansJeux = !!r.error && colonneAbsente(r.error)
      if (sansJeux) r = (await sb.from('reglages_notifications').select('taches, reponses, gestes, demandes, maisons, nuits, relais').maybeSingle()) as R
      // (une base sans …_notifications_maisons_nuits.sql : pas encore de réglage pour les deux maisons ni pour les nuits)
      const sansNuits = !!r.error && colonneAbsente(r.error)
      if (sansNuits) r = (await sb.from('reglages_notifications').select('taches, reponses, gestes, demandes').maybeSingle()) as R
      // (une base sans 20261225050000_widgets_photos_gestes.sql : pas de réglage pour les gestes)
      const sansGestes = !!r.error && colonneAbsente(r.error)
      if (sansGestes) r = (await sb.from('reglages_notifications').select('taches, reponses').maybeSingle()) as R
      if (r.error) return null
      return { ...(sansCours ? {} : { cours: r.data?.cours ?? true }), taches: r.data?.taches ?? true, reponses: r.data?.reponses ?? true, ...(sansGestes ? {} : { gestes: r.data?.gestes ?? true, demandes: r.data?.demandes ?? true }), ...(sansNuits ? {} : { maisons: r.data?.maisons ?? true, nuits: r.data?.nuits ?? true, relais: r.data?.relais ?? false }), ...(sansJeux ? {} : { jeux: r.data?.jeux ?? true, mot: r.data?.mot ?? true }) }
    },
    async reglerNotifications(reglages) {
      check(await sb.from('reglages_notifications').upsert({ ...reglages }, { onConflict: 'user_id' }))
    },
    async coeurReponse(fid, answer, memberId, on) {
      if (on) check(await sb.from('answer_hearts').upsert({ answer_id: answer.id, member_id: memberId, family_id: fid }, { onConflict: 'answer_id,member_id', ignoreDuplicates: true }))
      else check(await sb.from('answer_hearts').delete().eq('answer_id', answer.id).eq('member_id', memberId))
    },
    async modifierReponse(fid, answer, texte, photo) {
      let chemin: string | null = photo === 'garder' ? (answer.photo_path ?? null) : null
      if (photo instanceof Blob) {
        chemin = `${fid}/${uid()}.jpg`
        check(await sb.storage.from('moments').upload(chemin, await compressImage(photo, 1400, 0.82), { contentType: 'image/jpeg' }))
      }
      const r = await sb.rpc('reponse_modifier', { p_id: answer.id, p_answer: texte.trim(), p_photo_path: chemin })
      if (r.error) {
        if (photo instanceof Blob && chemin) await sb.storage.from('moments').remove([chemin]).catch(() => undefined)
        throw new Error(r.error.message)
      }
      // l'ancienne photo, remplacée ou retirée
      if (answer.photo_path && answer.photo_path !== chemin) await sb.storage.from('moments').remove([answer.photo_path]).catch(() => undefined)
    },
    async supprimerReponse(answer) {
      check(await sb.rpc('reponse_supprimer', { p_id: answer.id }))
      if (answer.photo_path) await sb.storage.from('moments').remove([answer.photo_path]).catch(() => undefined)
    },
    async care(fid, key) {
      return check(await sb.rpc('care_item', { p_family: fid, p_key: key })) as number
    },
    async buyFood(fid) {
      return check(await sb.rpc('buy_food', { p_family: fid })) as number
    },
    async pet(fid, key) {
      return check(await sb.rpc('pet_animal', { p_family: fid, p_key: key })) as number
    },
    async buyItem(fid, key) {
      check(await sb.rpc('buy_item', { p_family: fid, p_key: key }))
    },
    async adoptPet(fid, species, name, prixAttendu) {
      check(await sb.rpc('adopt_pet_confirmed', { p_family: fid, p_species: species, p_name: name.trim(), p_prix: prixAttendu ?? null }))
    },
    async dressPet(fid, patch) {
      check(await sb.rpc('dress_pet', { p_family: fid, p_outfit: patch.outfit ?? '', p_bed: patch.bed ?? '', p_name: patch.name }))
    },
    async giveTreat(fid) {
      return check(await sb.rpc('give_treat', { p_family: fid })) as number
    },
    async playPet(fid, toy) {
      return check(await sb.rpc('play_pet', { p_family: fid, p_toy: toy })) as number
    },
    async brushPet(fid) {
      const r = await sb.rpc('brush_pet', { p_family: fid })
      if (r.error && fonctionAbsente(r.error)) return 0
      return check(r) as number
    },
    async openAdvent(fid, day) {
      check(await sb.rpc('open_advent_door', { p_family: fid, p_day: day }))
    },
    async unlock(fid, key) {
      check(await sb.rpc('unlock_item', { p_family: fid, p_key: key }))
    },

    async compte() {
      const { data, error } = await sb.auth.getUser()
      if (error || !data.user) throw new Error(error?.message ?? 'NON_CONNECTE')
      const relies = (data.user.identities ?? []).map((i) => i.provider)
      return { fournisseur: (['apple', 'google'] as const).find((f) => relies.includes(f)) ?? null, email: data.user.email || null }
    },
    async connecter(f, relier) {
      const identite = await demanderIdentite(f)
      if (!identite) return false
      const r = relier ? await sb.auth.linkIdentity(identite) : await sb.auth.signInWithIdToken(identite)
      if (r.error) throw r.error
      const u = 'user' in r.data ? r.data.user : null
      if (!u) throw new Error('CONNEXION_ECHEC')
      userId = u.id
      return true
    },
    async deconnecter() {
      // cet iPhone ne reçoit plus les notifications de ce compte
      if (appareil) await sb.rpc('oublier_appareil', { p_jeton: appareil }).then(() => undefined, () => undefined)
      await sb.auth.signOut({ scope: 'local' })
      oublierCompte()
      window.clearTimeout(liensTimer)
      await effacerCopies()
      rangerAllergies()
    },
  }
}
