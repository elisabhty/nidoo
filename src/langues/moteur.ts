// NIDOO dans plusieurs langues (Elisa, 27 déc. : « une traduction de l'appli dans toutes les langues principales, widgets,
// activités et notifications également »). Les écrans restent écrits en français, comme toujours : la traduction se fait au
// moment d'afficher (src/lib/typo, le rendu de React), avec les dictionnaires de src/langues/textes. Une phrase neuve,
// pas encore traduite, s'affiche en français en attendant.
//
// Une phrase se retrouve de trois façons : telle quelle (« Mes proches ») ; avec ce qui change (« {0} photos ajoutées ») ;
// ou par morceaux (« demain · Dentiste »). Ce qu'une personne a écrit (un prénom, un message) n'est pas touché.
import { MONTANT } from '../lib/devises'
export type Langue = 'fr' | 'en' | 'es' | 'pt' | 'it' | 'de'
export type Dico = Record<string, string>

type Modele = { re: RegExp; vers: string; lettres: number; trous: number; /** les trous où « 9 h » est une heure, pas une durée (« à {0} ») */ heures: number[]; /** les trous qui citent quelqu'un (« … », ou après deux-points) */ cites: number[] }

const normal = (t: string) => t.replace(/[\u2060\u00ad]/g, '').replace(/\u2011/g, '-').replace(/[\s\u00a0\u202f]+/g, ' ').replace(/'/g, '’').trim()
const echappe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** La place d'un élément (une icône, un mot en gras) dans une phrase : un caractère à lui. */
export const PLACE = 0xe100
const RE_PLACE = /[\ue100-\ue1ff]/, PLACES = /[\ue100-\ue1ff]/g, SEULE = /^[\ue100-\ue1ff]$/
const mots = (t: string) => t.toLowerCase().match(/[a-zà-ÿœæ]{2,}/g) ?? []
const maj = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const min = (t: string) => t.charAt(0).toLowerCase() + t.slice(1)

/** « Bonjour. Ça va ? » → les deux phrases. (Pas de « (?<= » ici : l'iPhone d'avant iOS 16.4 ne le connaît pas.) */
export function parPhrases(t: string): string[] {
  const l: string[] = []
  const re = /[.!?…]+[»)]?\s+(?=[A-ZÀ-Ý«\d])/g
  let de = 0
  for (let m = re.exec(t); m; m = re.exec(t)) { l.push(t.slice(de, m.index + m[0].trimEnd().length)); de = m.index + m[0].length }
  return de ? [...l, t.slice(de)] : [t]
}

export type Traducteur = { /** « À toi » sur un vêtement (il est à toi) n'est pas « À toi » dans un jeu : la ligne « À toi|boutique » du dictionnaire */ sens: (t: string, quoi: string) => string; tr: (t: string) => string; phrase: (t: string) => string | null; manques: Map<string, number>; /** des noms viennent d'être ajoutés */ oublier: () => void }

/** Un traducteur pour ce dictionnaire. `propres` : les noms que la maison a donnés (« Rose » n'est pas une couleur) ;
 *  `dits` : ce que quelqu'un a écrit (un message, une tâche) : tel quel, sauf s'il est mot pour mot dans le dictionnaire. */
/** Relit une date ou une heure ; `devant` : le petit mot qu'elle prend au milieu d'une phrase (« el », « am »). */
export type Reste = ((t: string, heure?: boolean) => string) & { devant?: (t: string) => string; plage?: (t: string) => string | null }
export function traducteur(dico: Dico, propres: () => ReadonlySet<string>, reste: Reste = (t: string) => t, bas: (t: string) => string = min, dits: () => ReadonlySet<string> = () => new Set(), citer: (t: string) => string = (t) => `«${t}»`): Traducteur {
  const exact = new Map<string, string>()
  const index = new Map<string, Modele[]>()
  const freq = new Map<string, number>()
  const modeles: { m: Modele; mots: string[] }[] = []
  for (const fr in dico) {
    const vers = dico[fr]
    if (!vers) continue
    if (!fr.includes('{0}')) { exact.set(fr, vers); continue }
    const nu = fr.replace(/\{\d+\}/g, ' ')
    const m: Modele = { re: new RegExp(`^${fr.split(/(\{\d+\})/).map((x, i, l) => (/^\{\d+\}$/.test(x) ? (/^ (?:h|min)(?![a-zà-ÿ])/.test(l[i + 1] ?? '') ? '(\\d+|[\\ue100-\\ue1ff])' : '([\\s\\S]*?)') : echappe(x))).join('')}$`), vers, lettres: nu.replace(/[^a-zA-ZÀ-ÿœŒ]/g, '').length + (nu.match(/[«»?!.,:…·]/g) ?? []).length / 100, trous: (fr.match(/\{\d+\}/g) ?? []).length, heures: [...fr.matchAll(/(?:^|[\s(])(?:à|vers|dès|jusqu’à|avant|après|entre) \{(\d+)\}|de \{(\d+)\}(?= à \{)/gi)].map((x) => Number(x[1] ?? x[2])), cites: [...fr.matchAll(/(?:[«:·“]|\n) ?\{(\d+)\}/g)].map((x) => Number(x[1])) }
    const l = [...new Set(mots(nu))]
    modeles.push({ m, mots: l })
    for (const x of l) freq.set(x, (freq.get(x) ?? 0) + 1)
  }
  // chaque phrase à trous est rangée sous son mot le plus rare : on n'essaie que celles qui ont une chance
  for (const { m, mots: l } of modeles) {
    const cle = l.sort((a, b) => freq.get(a)! - freq.get(b)!)[0] ?? ''
    const d = index.get(cle)
    if (d) d.push(m); else index.set(cle, [m])
  }
  for (const l of index.values()) l.sort((a, b) => b.lettres - a.lettres || a.trous - b.trous)

  const cache = new Map<string, string>()
  /** « Copié » puis « ! » : en espagnol, la phrase s'ouvre aussi (« ¡Copiado! », « ¿Con quién? ») ; la dernière, s'il y en a plusieurs */
  const ESPAGNOL = Object.values(dico).some((v) => v.includes('¿'))
  const ouvrir = (r: string, fin: string) => {
    const d = !ESPAGNOL ? null : fin === '!' ? '¡' : fin === '?' ? '¿' : null, x = /^([\s\S]*[.!?…] )?([^a-zA-ZÀ-ÿ¡¿«\d]*)([\s\S]*)$/.exec(r)
    return !d || !x || x[3].includes(d) ? r + fin : (x[1] ?? '') + x[2] + d + x[3] + fin
  }
  const manques = new Map<string, number>()

  const enTete = (t: string | null) => (t === null ? null : maj(t))
  const enBas = (t: string | null) => (t === null ? null : bas(t))
  const mot = (t: string): string | null => {
    const e = exact.get(t)
    if (e !== undefined) return e
    const m = exact.get(min(t)) ?? null
    if (m !== null && t !== min(t)) return maj(m)
    const M = exact.get(maj(t)) ?? null
    return M !== null && t !== maj(t) ? bas(M) : null
  }
  /** Ce qui remplit un trou : un nom reste, un nombre reste, un mot de l'appli se traduit. */
  const contenu = (t: string, fond: number, heure = false): string => {
    const x = t.trim()
    if (/^\d[\d ]*,\d+$/.test(normal(x))) return t.replace(x, () => reste(normal(x)))
    if (!x || !/[a-zA-ZÀ-ÿ]/.test(x) || propres().has(x)) return t
    if (HEURE.test(x)) return t.replace(x, () => reste(normal(x), heure))
    // « Au tour {0} » reçoit « de Papa » ou « d’Olivier » (lib/elision.ts) : le petit mot est français, le nom reste
    const petit = /^(?:(?:de la|de|du|des|que) |(?:de l’|d’|qu’) ?)(?=\S)/.exec(x)
    const seul = petit && x.slice(petit[0].length)
    if (seul && propres().has(seul)) return t.replace(x, () => seul)
    // (« de Léa et Tom » : pareil)
    if (seul && / et |, /.test(seul) && seul.split(/ et |, /).every((y) => propres().has(y))) return t.replace(x, () => chercher(seul, fond + 1) ?? seul)
    if (seul && /^(?:de|d’) ?$/.test(petit![0])) { const y = mot(seul); if (y !== null) return t.replace(x, () => y) }
    const r = chercher(normal(x), fond + 1)
    if (r !== null) return t.replace(x, () => r)
    const q = /^« ?([^«»]+?) ?»(?: ?([?!.:]))?$/.exec(normal(x))
    if (q) return t.replace(x, () => citer(chercher(q[1], fond + 1) ?? q[1]) + (q[2] ?? ''))
    if (petit && /^(?:de|d’|que|qu’) ?$/.test(petit[0])) return t.replace(x, () => contenu(seul!, fond + 1))
    return t.replace(/[\s\u00a0\u202f]+([?!:;])$/, '$1')
  }
  /** « 9 h », « 9 h 38 », « 9h38 » : après « à », une heure ; ailleurs, une durée (les heures de l'appli passent par heureLocale). */
  const HEURE = /^\d{1,2}\s?h(?:\s?\d{2})?$/
  const uneHeure = (x: string) => HEURE.test(x) || /^\d{1,2}[:.]\d{2}(?:\s?(?:[ap]\.?\s?m\.?|uhr))?$|^\d{1,2}\s?(?:[ap]\.?\s?m\.?|uhr)$/i.test(x) || SEULE.test(x)
  /** « 9 h », « 1 h 20 », « 45 min » : une durée ou une heure, pas un mot. */
  const duree = (x: string) => /^\d+(?:[.,]\d+)? ?(?:h|min|s|j|kg|g|km|m|cm|l|ml|cl|dl|oz|°c|€|%)(?: ?\d{1,2}(?: ?min)?)?$/i.test(x) || MONTANT.test(x)
  const sur = (t: string): boolean => { const x = normal(t.replace(PLACES, ' ')); return !x || !/[a-zA-ZÀ-ÿ]/.test(x) || propres().has(x) || dits().has(x) || duree(x) || mot(x) !== null || reste(x) !== x }

  // « Appeler le plombier » n'est pas « Appeler {0} », ni « Depuis le calendrier de ton école » « Depuis le {0} » : un trou
  // rempli par du français inconnu ne se traduit pas à moitié, sauf si c'est quelqu'un de la maison qui l'a écrit
  const DU_FRANCAIS = /(?:^|[ (])(?:le|la|les|du|des|de|un|une|mon|ma|mes|ton|ta|tes|son|sa|ses|au|aux|à|chez|qui|que|pour|en|et|ou|dans|avec|sur|ce|cette|tu|je|il|elle|on|nous|vous|ils|elles)(?= |$)|(?:^|[ (])[ldnscjtm]’(?=\S)/i
  const VERBE = /^[A-ZÀ-Ýa-zà-ÿœ]+(?:er|ir|re) (?:l’|(?:le|la|les|un|une|des|du|de la|mon|ma|mes|ton|ta|tes|son|sa|ses) )/
  const ecrit = (n: string) => dits().has(n) || propres().has(n)
  /** « Chez Lulu, brunch du dimanche, Le Marais, Paris » : un titre, puis un lieu */
  const toutEcrit = (n: string): boolean => {
    const v = n.split(', ')
    const suite = (i: number): boolean => { if (i === v.length) return true; for (let j = v.length; j > i; j--) { const x = v.slice(i, j).join(', '); if ((ecrit(x) || (j === i + 1 && !DU_FRANCAIS.test(x) && !/^[a-zà-ÿœ]/.test(x))) && suite(j)) return true } return false }
    return ecrit(n) || (v.length < 8 && suite(0))
  }
  const mele = (m: Modele, g: RegExpExecArray, fond: number) => g.slice(1).some((x, i) => {
    const n = normal(x ?? '')
    if (/^(?:[·:,;]|[!?](?: |$))/.test(n)) return true
    // « Anniversaire de Léa · Dans 5 jours » n'est pas l'anniversaire de « Léa · Dans 5 jours » : les morceaux d'abord
    if (n.includes(' · ') && !m.cites.includes(i)) return true
    // une icône prise avec du texte inconnu (« Papa ce soir » + un cadenas)
    if (RE_PLACE.test(n) && /[a-zA-ZÀ-ÿ]/.test(n)) return chercher(n, fond + 2) === null && !toutEcrit(normal(n.replace(PLACES, ' ')))
    if (m.cites.includes(i) || /^« [^«»]+ »$/.test(n)) return false
    const nu = n.replace(/^(?:de |d’|que |qu’)(?=\S)/, '')
    // (un mot français inconnu, sans majuscule, « Garde alternée » : pas davantage)
    return (DU_FRANCAIS.test(nu) || /^[a-zà-ÿœ]/.test(nu)) && !toutEcrit(n) && !toutEcrit(nu) && chercher(n, fond + 2, true) === null
  })
  /** (`net`) ce qui remplit chaque trou est connu, un nom, ou écrit par quelqu'un */
  const complet = (g: RegExpExecArray, fond: number) => g.slice(1).every((x) => { const n = normal((x ?? '').replace(PLACES, ' ')), nu = n.replace(/^(?:de |d’|que |qu’)(?=\S)/, ''); return sur(n) || sur(nu) || dits().has(n) || dits().has(nu) || duree(n) || chercher(n, fond + 1, true) !== null })
  function parModele(t: string, fond: number, net = false): string | null {
    const vus = new Set<string>(['', ...mots(t)])
    let mieux: { m: Modele; g: RegExpExecArray } | null = null
    for (const w of vus) {
      for (const m of index.get(w) ?? []) {
        if (mieux && (m.lettres < mieux.m.lettres || (m.lettres === mieux.m.lettres && m.trous >= mieux.m.trous))) break
        const g = m.re.exec(t)
        if (!g) continue
        // « {0} et {1} » : trop peu pour être sûr, sauf si ce qui l'entoure est connu
        if (m.lettres < 5 && !g.slice(1).every(sur)) continue
        // « {0} à {1} » relie une heure (« Dentiste à 14 h »), jamais un lieu ni quelqu'un (« À toi »)
        if (m.lettres < 3 && m.heures.some((i) => !uneHeure(normal(g[i + 1] ?? '')))) continue
        // « Acheter le cadeau de Papa » n'est pas un cadeau qui vient de lui : après un verbe, « {0} de {1} » ne suffit pas
        if (m.lettres < 3 && VERBE.test(normal(g[1] ?? ''))) continue
        if (m.heures.some((i) => / · /.test(g[i + 1] ?? ''))) continue   // « à 18 h 30 · Parc » : l'heure, puis le lieu
        if (mele(m, g, fond) || (net && !complet(g, fond))) continue
        mieux = { m, g }
        break
      }
    }
    if (!mieux) return null
    const { m, g } = mieux
    // « Accueillir Moka → » : la flèche du bouton reste au bout, elle ne suit pas le nom (« Mokka → aufnehmen »)
    const bout = /^([\s\S]*\S) *([\ue100-\ue1ff]+)$/.exec(t), dernier = normal(g[g.length - 1] ?? '')
    if (bout && /[a-zA-ZÀ-ÿ]/.test(dernier) && dernier.endsWith(bout[2]) && fond < 3) { const r = chercher(bout[1], fond + 1, net); if (r !== null) return `${r} ${bout[2]}` }
    // « Retirer Léa ? » dans « Retirer {0} » : le signe est à la phrase, pas au prénom (« ¿Quitar a Léa? »), sauf dans ce que quelqu'un a écrit
    // (en allemand, le verbe passe après : « Léa entfernen? », pas « Léa? entfernen »)
    const q = ESPAGNOL || !/\{@?\d+\}$/.test(m.vers) ? /^([\s\S]*[^.…:!?\s])\s?([!?])$/.exec(t) : null
    if (q && /[!?]$/.test(dernier) && !m.cites.includes(g.length - 2) && !dits().has(dernier)) { const r = parModele(q[1], fond, net); if (r !== null) return ouvrir(r, q[2]) }
    const dit = m.vers.replace(/\{(@?)(\d+)\}/g, (_, quand: string, i: string) => {
      const x = g[Number(i) + 1] ?? ''
      // « revient chez toi {1} » : « vendredi » y devient « el viernes », « am Freitag » ; « demain » reste « mañana »
      return (quand && reste.plage?.(normal(x))) || (quand ? reste.devant?.(x) ?? '' : '') + contenu(x, fond, m.heures.includes(Number(i)))
    })
    // « Acheter le cadeau » → « Das Geschenk kaufen » : le trou passé en tête prend la majuscule de la phrase (pas « iPhone », gardé tel quel)
    const tete = /^\{(\d+)\}/.exec(m.vers), mis = tete ? g[Number(tete[1]) + 1] ?? '' : ''
    return tete && /^[A-ZÀ-Ý]/.test(t) && /^[a-zà-ÿœ]/.test(dit) && !dit.startsWith(mis) ? maj(dit) : dit
  }

  function parListe(t: string, fond: number): string | null {
    const v = t.split(', ')
    if (v.length > 1 && v.length < 12) {
      // « Papa, demain, 18 h » : tout doit être connu (une phrase avec des virgules n'est pas une liste)
      const r = v.map((x) => (/^\d+$|^[A-Z]$|^\d{1,2}[:.]\d{2}(?:\s?[AP]M)?$/.test(x) || propres().has(x) ? x : /^(?:[6-9]|1\d|2[0-3]) ?h(?: ?\d{2})?$/.test(x) ? reste(x, true) : duree(x) ? reste(x) : chercher(x, fond + 1, true) ?? (dits().has(x) ? x : null)))
      // « Juste toi et moi pour organiser, je te laisse choisir les dates » : un message, pas une liste. Une moitié qu'on ne sait pas dire,
      // et il reste entier dans ses mots (1er janv. ; « Chez Mamie, Annecy » se dit quand même)
      if (deQuelquun && r.some((x, i) => x === v[i] && /^[a-zà-ÿœ]/.test(v[i]) && DU_FRANCAIS.test(v[i]) && !propres().has(v[i]))) return null
      if (r.every((x) => x !== null) && r.some((x, i) => x !== v[i])) return r.join(', ')
      // « Tu préfères ?, Deux choix, un seul possible. » : un morceau peut avoir sa propre virgule
      if (r[0] !== null && v.length > 2) {
        const suite = (i: number): string[] | null => {
          if (i === v.length) return []
          for (let j = v.length; j > i; j--) { const x = j === i + 1 ? r[i] : mot(v.slice(i, j).join(', ')); if (x != null) { const y = suite(j); if (y) return [x, ...y] } }
          return null
        }
        const y = suite(0)
        if (y) return y.join(', ')
      }
    }
    return null
  }

  /** « lait, œufs et 3 avocats », « lundi à 10 h et jeudi à 9 h » : seulement si tout en est connu. */
  const ET = dico['{0} et {1}']
  function parEt(t: string, fond: number): string | null {
    const x = ET ? /^(.+) et (.+?)$/.exec(t) : null
    if (!x || t.length > 240) return null
    const un = (y: string) => (propres().has(y) ? y : chercher(y, fond + 1, true) ?? (dits().has(y) ? y : null))
    const b = un(x[2]), a = b === null ? null : x[1].split(', ').map(un)
    return a && a.every((y) => y !== null) ? ET.replace('{0}', () => a.join(', ')).replace('{1}', () => b!) : null
  }

  /** On est dans ce que quelqu'un a écrit : ses morceaux aussi. */
  let deQuelquun = false
  /** `net` : seulement si tout est connu (un morceau d'une liste), jamais une traduction à moitié. */
  function chercher(t: string, fond = 0, net = false): string | null {
    const avant = deQuelquun
    if (t.length > 24 && dits().has(t)) deQuelquun = true
    try { return trouver(t, fond, net) } finally { deQuelquun = avant }
  }
  function trouver(t: string, fond: number, net: boolean): string | null {
    if (/^\d[\d ]*,\d+(?: ?%)?$/.test(t) || MONTANT.test(t)) { const d = reste(t); return d !== t ? d : null }   // « 1,5 » : « 1.5 » en anglais
    if (!t || !/[a-zA-ZÀ-ÿ]/.test(t)) return null
    // « 0 vote » (singulier en français) : « 0 votes » ailleurs
    if (/(?:^|[^\d,.:]) ?0 [a-zà-ÿœ]{3,}/.test(t)) { const p = t.replace(/(^|[^\d,.:])0 ([a-zà-ÿœ]{3,})(?![a-zà-ÿœ])/g, (x, a: string, w: string) => (/[sx]$/.test(w) ? x : `${a}0 ${w}s`)); if (p !== t) { const r = chercher(p, fond + 1, true); if (r !== null) return r } }
    if (/[!?…]\.$/.test(t)) t = t.slice(0, -1)   // « … à ton tour !. » (une question, puis le point de la phrase)
    if (propres().has(t)) return t   // un nom de la maison reste ce qu'il est
    const e = mot(t)
    if (e !== null) return e
    const d = reste(t)   // une date, une durée
    if (d !== t) return d
    if (fond > 3) return null
    // écrit par quelqu'un : traduit seulement si tout en est connu (« Appeler Léa », « Farine et œufs », « Anniversaire de Tom »)
    if (dits().has(t)) net = true
    // une icône au bord d'un texte connu (la pastille, puis « Chez toi »)
    const bord = /^([\ue100-\ue1ff ]*)([^\ue100-\ue1ff]+?)([\ue100-\ue1ff ]*)$/.exec(t)
    if (bord && (bord[1] || bord[3])) { const r = mot(bord[2]); if (r !== null) return bord[1] + r + bord[3] }
    // une liste dont tout est connu (avant les phrases à trous, qui avaleraient ses virgules)
    // (dans une notification, on ne sait pas ce qui vient de quelqu'un : pas de liste, src/langues/notifier.ts)
    const liste = t.includes(', ') && !(dits() as { tout?: boolean }).tout ? parListe(t, fond) : null
    if (liste !== null) return liste
    // (« Il y a 9 h » se retrouve dans « il y a {0} », et « à 14 h » dans « À {0} »)
    const m = parModele(t, fond, net) ?? (/^[A-ZÀ-Ý]/.test(t) ? enTete(parModele(min(t), fond, net)) : /^[a-zà-ÿœ]/.test(t) ? enBas(parModele(maj(t), fond, net)) : null)
    if (m !== null) return m
    const et = parEt(t, fond)
    if (et !== null) return et
    // « Take out the trash demain à 18 h » : ce que quelqu'un a écrit, puis quand
    for (const d of dits()) if (t.length > d.length + 2 && t.startsWith(d) && t[d.length] === ' ') { const r = chercher(t.slice(d.length + 1), fond + 1, true); if (r !== null) return `${d} ${r}` }
    // une icône ou un nombre au bord (« À faire 6 ») : le texte se traduit, il garde sa place
    if (bord && (bord[1] || bord[3])) { const r = chercher(bord[2], fond + 1, net); if (r !== null) return bord[1] + r + bord[3] }
    // par morceaux : « demain · Dentiste », puis phrase par phrase, puis ce qui suit un émoji ou une puce
    const ph = parPhrases(t)
    // (« Fais ceci. Ajoute l'huile : une cuillère. » se coupe d'abord aux phrases, pas aux deux-points)
    for (const sep of [' · ', '\n', ' | ', '. ', ' — ', ' – ', ' ; ', ' : ']) {
      if (sep === '. ') {
        if (ph.length > 1) { const r = ph.map((x) => chercher(x, fond + 1, net)); if (net ? r.every((x) => x !== null) : r.some((x) => x !== null)) return ph.map((x, i) => r[i] ?? x).join(' ') }
        continue
      }
      if (!t.includes(sep)) continue
      const l = t.split(sep), r = l.map((x) => chercher(x.trim(), fond + 1, net))
      if (net && r.some((x, i) => x === null && /[a-zA-ZÀ-ÿ]/.test(l[i]))) return null
      // (« Idée cadeau : Un week-end à la mer » : le titre se traduit, ce que la personne a écrit reste)
      if (r.some((x) => x !== null) && (sep !== ' : ' || l.length === 2)) return l.map((x, i) => r[i] ?? x).join(sep === ' : ' ? ': ' : sep === ' ; ' ? '; ' : sep)
    }
    const p = /^([^a-zA-ZÀ-ÿœŒ«]+)([\s\S]*?)((?: \(\+?[\d ]+\))?[^a-zA-ZÀ-ÿœŒ»?!.…)]*)$/.exec(t)
    if (p && (p[1] || p[3]) && p[2]) { const r = chercher(p[2], fond + 1, net); if (r !== null) return p[1] + r + p[3] }
    const f = /^(.*[^.…:!?])(\.|…|\.\.\.| :|:| !| \?)$/.exec(t)
    if (f) { const r = mot(f[1]) ?? parModele(f[1], fond, net); if (r !== null) return ouvrir(r, f[2].trim()) }
    // « 2 à 6 » (joueurs, ans, personnes)
    const plage = /^(\d+) à (\d+)$/.exec(t)
    if (plage) return `${plage[1]}–${plage[2]}`
    return null
  }

  const tr = (t: string): string => {
    const c = cache.get(t)
    if (c !== undefined) return c
    const n = normal(t)
    let r = t
    // (« 12 500 F CFA », « 84,20 € » : un montant, pas du français)
    if (n && MONTANT.test(n)) { const x = reste(n); if (x !== n) r = x }
    else if (n && /[a-zA-ZÀ-ÿ]{2}|^[àÀ]|^[A-Z]-\d|^\d[\d ]*,\d+(?: ?%)?$/.test(n) && !propres().has(n)) {
      const x = chercher(n)
      if (x === null) { if (!RE_PLACE.test(n) && !dits().has(n)) manques.set(n, (manques.get(n) ?? 0) + 1) }
      else r = /^\s*/.exec(t)![0] + x + /\s*$/.exec(t)![0]
    }
    if (cache.size > 6000) cache.clear()
    cache.set(t, r)
    return r
  }
  return { tr, sens: (t, quoi) => exact.get(`${normal(t)}|${quoi}`) ?? tr(t), phrase: (t) => chercher(normal(t)), manques, oublier: () => cache.clear() }
}

// ───── Le rendu : les textes d'un élément, avec ce qu'il y a au milieu ─────

type Enfant = unknown
/** « Il reste <b>3 jours</b> avant Noël » : la phrase entière se traduit, et le gras prend la place que veut la langue. */
export function traduireEnfants(c: Enfant, t: Traducteur): Enfant {
  if (typeof c === 'string') return t.tr(c)
  if (!Array.isArray(c)) return c
  const texte = c.some((x) => typeof x === 'string' && /[a-zA-ZÀ-ÿ]/.test(x))
  if (!texte) return c.some(Array.isArray) ? c.map((x) => (Array.isArray(x) ? traduireEnfants(x, t) : x)) : c
  // une liste qui n'est que du texte et des nombres, ou une phrase coupée par des éléments
  const places: Enfant[] = []
  let entier = ''
  for (const x of c) {
    if (typeof x === 'string' || typeof x === 'number') entier += x
    else if (x === null || x === undefined || typeof x === 'boolean') continue
    else { entier += String.fromCharCode(PLACE + places.length); places.push(Array.isArray(x) ? traduireEnfants(x, t) : x) }
  }
  if (places.length < 200) {
    const n = normal(entier), r = t.phrase(entier)
    if (r !== null && n) {
      const l: Enfant[] = []
      const complet = /^\s*/.exec(entier)![0] + r + /\s*$/.exec(entier)![0]
      const pris = new Set<number>()
      let mot = ''
      for (const ch of complet) {
        const i = ch.charCodeAt(0) - PLACE
        if (i >= 0 && i < places.length && !pris.has(i)) { if (mot) l.push(mot); mot = ''; l.push(places[i]); pris.add(i) } else mot += ch
      }
      if (mot) l.push(mot)
      // (un élément que la phrase traduite aurait oublié reste là, à la fin)
      places.forEach((x, i) => { if (!pris.has(i)) l.push(x) })
      return l
    }
  }
  return c.map((x) => (typeof x === 'string' ? t.tr(x) : Array.isArray(x) ? traduireEnfants(x, t) : x))
}
export const LUS = ['placeholder', 'aria-label', 'title', 'alt', 'label', 'aria-description', 'aria-valuetext', 'aria-roledescription', 'aria-placeholder'] as const
const SAUF = new Set<unknown>(['style', 'script'])
export function traduireProps<P>(type: unknown, props: P, t: Traducteur): P {
  // (un composant passe ses textes à ses balises : c'est là qu'ils se traduisent, une seule fois ; « <>…</> » est un symbole)
  if (SAUF.has(type) || !props) return props
  const p = props as Record<string, unknown>
  if (p.translate === 'no') return props
  let neuf: Record<string, unknown> | null = null
  if (typeof type !== 'string' && typeof type !== 'symbol') {
    // les icônes (lucide) fabriquent leurs balises sans passer par ici : leur nom lu par VoiceOver se traduit tout de suite
    const v = p['aria-label']
    if (typeof v !== 'string' || !v) return props
    const r = t.tr(v)
    return (r === v ? props : { ...p, 'aria-label': r }) as P
  }
  for (const k of LUS) {
    const v = p[k]
    if (typeof v === 'string' && v) { const r = t.tr(v); if (r !== v) (neuf ??= { ...p })[k] = r }
  }
  // (dans un « textarea », l'exemple gris se traduit, jamais ce que la personne écrit)
  if (type !== 'textarea' && p.children !== undefined && p.children !== null) { const c = traduireEnfants(p.children, t); if (c !== p.children) (neuf ??= { ...p }).children = c }
  return (neuf ?? props) as P
}
