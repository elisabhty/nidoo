// Le lien d'une réunion en visio (Elisa, 18 déc. : « pouvoir mettre le lien d'une réunion dans agenda -> pouvoir la
// rejoindre via le widget quand c'est renseigné, ou le lieu »). Gardé à part du lieu (events.visio), il se rejoint
// d'un toucher : depuis la fiche, la liste, et le bouton « Rejoindre » du widget « Prochaines dates ».
import { lienDuLieu } from './liensNotes'
import type { FamEvent } from './types'

/** Les services de visio qu'on reconnaît, et leur nom. (Le serveur a la même liste : private.visio_de.) */
const SERVICES: readonly (readonly [RegExp, string])[] = [
  [/(^|\.)zoom\.(us|com)$/, 'Zoom'],
  [/^meet\.google\.com$/, 'Google Meet'],
  [/(^|\.)teams\.(microsoft|live)\.com$/, 'Teams'],
  [/^facetime\.apple\.com$/, 'FaceTime'],
  [/(^|\.)whereby\.com$/, 'Whereby'],
  [/(^|\.)webex\.com$/, 'Webex'],
  [/^meet\.jit\.si$/, 'Jitsi'],
]

const hote = (url: string) => {
  try {
    return new URL(url).hostname.toLowerCase()
  } catch {
    return ''
  }
}

/** « Zoom », « Google Meet »… ; null pour un lien qui n'est pas celui d'une visio connue. */
export function serviceVisio(url: string | null | undefined): string | null {
  const h = url ? hote(url) : ''
  return (h && SERVICES.find(([r]) => r.test(h))?.[1]) || null
}

/** Le nom à montrer : le service (« Zoom »), sinon le site (« visio.mairie.fr »). */
export function nomVisio(url: string): string {
  return serviceVisio(url) ?? (hote(url).replace(/^www\./, '') || 'Visio')
}

const LIENS = /\bhttps?:\/\/[^\s<>"']+/gi

/** Le lien de la réunion dans ce qu'on a collé : le lien seul, ou une invitation entière (celle de Zoom ou de Teams
 *  a plusieurs liens : on prend celui de la visio). */
export function lireVisio(texte: string | null | undefined): string | null {
  const liens = liensDe(texte)
  return liens.find((u) => serviceVisio(u)) ?? liens[0] ?? null
}
function liensDe(texte: string | null | undefined): string[] {
  return [...(texte ?? '').matchAll(LIENS)]
    .map((m) => m[0].replace(/[).,;!?»]+$/, ''))
    .filter((u) => {
      try {
        const x = new URL(u)
        return /^https?:$/.test(x.protocol) && x.hostname.includes('.')
      } catch {
        return false
      }
    })
}

/** La visio d'un événement : son lien, ou (les anciens) un lien de visio collé dans le champ du lieu. */
export function visioDe(ev: Pick<FamEvent, 'visio' | 'lieu'>): string | null {
  if (ev.visio?.trim()) return ev.visio.trim()
  const colle = lienDuLieu(ev.lieu)
  return colle && serviceVisio(colle.lien.url) ? colle.lien.url : null
}

/** D'autres liens qui ouvrent une visio, reconnus sur l'accueil : un appel WhatsApp, la visio d'une mairie, d'une école
 *  (« visio.mairie-annecy.fr », « webconf.numerique.gouv.fr »)… */
const AUTRES = /^call\.whatsapp\.com$|(^|[.-])(visio|visioconf\w*|webconf\w*|meet|meeting|bbb)[.-]/
const enVisio = (url: string) => !!serviceVisio(url) || AUTRES.test(hote(url))

/** Sur l'accueil : sa visio, ou celle collée dans son lieu ou ses notes. Elle passe toujours avant l'adresse, quelle que soit
 *  l'appli (Elisa, 25 déc. : « privilégie le Meet s'il y a un itinéraire », « pas forcément Meet mais réunion en visio »). */
export function visioMontree(ev: Pick<FamEvent, 'visio' | 'lieu' | 'description'>): string | null {
  return visioDe(ev) ?? [...liensDe(ev.lieu), ...liensDe(ev.description)].find(enVisio) ?? null
}

/** Un lien de visio collé dans le lieu (avant qu'il ait son champ) : il passe dans « Visio » quand on modifie
 *  l'événement, le reste du lieu reste où il est. */
export function visioDuLieu(lieu: string | null | undefined): { visio: string; reste: string } | null {
  const colle = lienDuLieu(lieu)
  return colle && serviceVisio(colle.lien.url) ? { visio: colle.lien.url, reste: colle.reste } : null
}
