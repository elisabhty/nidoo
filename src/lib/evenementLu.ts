// Ce qu'un billet, un lien ou une invitation donne à l'agenda (src/lib/lecture) : l'événement pré-rempli, et ce
// qu'il reste à vérifier. Une date qu'on n'a pas lue ne s'invente pas : elle reste à choisir, et la fiche le dit (avant, elle
// tombait sur le samedi suivant sans prévenir). Testé à part : tests/evenementLu.test.mjs.
import { heureLocale } from '../langues/dates'
import type { EvenementLu } from './lienImport'
import type { EventKind, FamEvent } from './types'

/** `sansDate` : le jour reste à choisir ; `mot` : la seule chose à regarder avant d'ajouter. */
export type AVerifier = { sansDate: boolean; mot: string | null }

const VIDE: EvenementLu = { genre: 'sortie', titre: '', date: '', heure: '', date_fin: '', heure_fin: '', lieu: '', note: '', image: null, lien: '', site: '' }
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const midi = (j: string) => new Date(`${j}T12:00`)
const long = (j: string, ici: Date) => {
  const d = midi(j), jour = d.getDate() === 1 ? '1er' : String(d.getDate())
  return `${jour} ${d.toLocaleDateString('fr-FR', { month: 'long', ...(d.getFullYear() !== ici.getFullYear() ? { year: 'numeric' } : {}) })}`
}

export function evenementLu(l: Partial<EvenementLu>, familyId: string, maintenant = new Date()): { modele: FamEvent; aVerifier: AVerifier } {
  const x = { ...VIDE, ...l }, auj = iso(maintenant)
  const kind: EventKind = x.argent ? 'autre' : x.genre === 'rien' ? 'sortie' : x.genre
  const demain = new Date(maintenant)
  demain.setDate(demain.getDate() + 1)
  const [a, m, j] = (x.date || iso(demain)).split('-').map(Number)
  const [h, mi] = (x.heure || '00:00').split(':').map(Number)
  const fin = x.date && x.date_fin > x.date ? x.date_fin : null
  // une expo « jusqu'au 4 mai » : elle se note, on choisit le jour où on y va
  const jusqua = !x.date && x.date_fin >= auj ? x.date_fin : ''
  // « de 14h30 à 17h30 » : l'heure où l'on vient le rechercher se note aussi (Siri le fait déjà)
  const finit = x.heure && x.heure_fin > x.heure && !fin ? heureLocale(+x.heure_fin.slice(0, 2), +x.heure_fin.slice(3, 5)) ?? `${Number(x.heure_fin.slice(0, 2))}h${x.heure_fin.slice(3)}` : ''
  const mot = !x.titre && !x.date && !x.date_fin ? null
    : jusqua ? `C’est jusqu’au ${long(jusqua, maintenant)}. Choisis le jour où tu y vas.`
    : !x.date ? `${x.heure ? 'Date non trouvée' : 'Date et heure non trouvées'}. Choisis le jour.`
    : (fin ?? x.date) < auj ? 'Cette date est déjà passée. Vérifie-la.'
    : x.argent ? 'C’est le jour où payer. Personne d’autre ne le voit.'
    : !x.heure && !fin && kind !== 'vacances' ? 'Heure non trouvée. Ajoute-la si tu la connais.'
    : null
  return {
    modele: {
      id: '',
      family_id: familyId,
      title: x.titre.slice(0, 80),
      kind,
      starts_at: new Date(a, m - 1, j, h, mi).toISOString(),
      all_day: !x.heure,
      yearly: false,
      created_by: null,
      lieu: x.lieu || null,
      description: [jusqua && `Jusqu’au ${long(jusqua, maintenant)}`, finit && `Jusqu’à ${finit}`, x.note, x.lien].filter(Boolean).join('\n') || null,
      members: [],
      ends_on: fin,
      // (une facture, son montant, sa pièce jointe : pour soi d'abord ; on l'ouvre aux autres d'un toucher)
      ...(x.argent ? { visibilite: 'prive' as const } : {}),
    },
    aVerifier: { sansDate: !x.date, mot },
  }
}

/** D'où vient ce qu'on lit : ce qu'on en dit, et ce qu'on propose quand il n'y a rien dedans. */
export type Source = 'lien' | 'photo' | 'pdf' | 'texte' | 'qr'
export const MOCHI_LIT: Record<Source, string> = {
  lien: 'Mochi ouvre ton lien…',
  photo: 'Mochi regarde ta photo…',
  pdf: 'Mochi lit ton document…',
  texte: 'Mochi lit ton texte…',
  qr: 'Mochi ouvre ton QR code…',
}
/** Rien trouvé : un conseil qui aide vraiment, et la suite d'un toucher (`reprise` : le geste, `bouton` : ses mots). */
export const RIEN: Record<Source, { conseil: string; bouton: string; reprise: 'photo' | 'pdf' | 'qr' }> = {
  lien: { conseil: 'Une capture de la page marche souvent mieux.', bouton: 'Essayer une capture', reprise: 'photo' },
  photo: { conseil: 'Essaie avec la date bien visible.', bouton: 'Choisir une autre photo', reprise: 'photo' },
  pdf: { conseil: 'Une capture du billet marche souvent mieux.', bouton: 'Essayer une capture', reprise: 'photo' },
  texte: { conseil: 'Une capture du message marche souvent mieux.', bouton: 'Essayer une capture', reprise: 'photo' },
  qr: { conseil: 'Essaie avec une photo du billet entier.', bouton: 'Prendre le billet en photo', reprise: 'photo' },
}
/** Ce qui a empêché de lire. `limite` : réessayer ne servirait à rien aujourd'hui. */
export const SOUCIS: Record<string, { titre: string; conseil: string }> = {
  reseau: { titre: 'Tu es hors ligne', conseil: 'Réessaie dès que le réseau revient.' },
  lien: { titre: 'Ce lien ne s’ouvre pas', conseil: 'Vérifie l’adresse, ou essaie une capture.' },
  page: { titre: 'Cette page ne se laisse pas lire', conseil: 'Une capture marche souvent mieux.' },
  document: { titre: 'Ce fichier ne se lit pas', conseil: 'Essaie une photo ou une capture.' },
  gros: { titre: 'Ce PDF est trop lourd', conseil: 'Une capture du billet ira très bien.' },
  verrou: { titre: 'Ce PDF est fermé', conseil: 'Il a un mot de passe : fais une capture.' },
  limite: { titre: 'C’est tout pour aujourd’hui', conseil: 'La limite d’imports du jour est atteinte.' },
  indisponible: { titre: 'La lecture est en pause', conseil: 'Réessaie dans un petit moment.' },
}
export const SOUCI = { titre: 'Mochi n’a pas réussi à lire', conseil: 'Essaie une capture, ou crée-le à la main.' }
