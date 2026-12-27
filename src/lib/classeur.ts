// Un vrai classeur Excel (.xlsx), écrit sur le téléphone : il s'ouvre dans Excel, Numbers et Google Sheets avec de vraies dates et de
// vrais montants (un .csv arrivait en texte, ou tout dans une colonne, selon la langue de l'ordinateur). Un .xlsx est un zip de petits
// fichiers XML ; rien n'y est compressé, et c'est bien assez petit.
import { decimales, signe, signeDevant } from './devise'
export type Case = string | number | null | { euros: number; /** recalculé par Excel si on corrige une ligne */ f?: string } | { jour: string }
export type Page = { nom: string; largeurs: number[]; /** la première ligne est le titre des colonnes */ lignes: Case[][]; /** la dernière est un total */ total?: boolean }

const TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc = (b: Uint8Array) => {
  let c = 0xffffffff
  for (const x of b) c = TABLE[(c ^ x) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
/** Un zip sans compression. */
export function zip(fichiers: [string, string][]): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder(), morceaux: Uint8Array[] = [], index: Uint8Array[] = []
  let place = 0
  const entete = (champs: [number, 2 | 4][]) => {
    const v = new DataView(new ArrayBuffer(champs.reduce((s, [, t]) => s + t, 0)))
    let i = 0
    for (const [x, t] of champs) (t === 2 ? v.setUint16(i, x, true) : v.setUint32(i, x, true), (i += t))
    return new Uint8Array(v.buffer)
  }
  for (const [nom, texte] of fichiers) {
    const n = enc.encode(nom), d = enc.encode(texte), c = crc(d)
    // (le 1er janvier 1980 : la date des fichiers du zip ne dit rien d'utile)
    const commun: [number, 2 | 4][] = [[20, 2], [0x800, 2], [0, 2], [0, 2], [33, 2], [c, 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2]]
    const local = entete([[0x04034b50, 4], ...commun])
    index.push(entete([[0x02014b50, 4], [20, 2], ...commun, [0, 2], [0, 2], [0, 2], [0, 4], [place, 4]]), n)
    morceaux.push(local, n, d)
    place += local.length + n.length + d.length
  }
  const t = index.reduce((s, x) => s + x.length, 0)
  const tout = [...morceaux, ...index, entete([[0x06054b50, 4], [0, 2], [0, 2], [fichiers.length, 2], [fichiers.length, 2], [t, 4], [place, 4], [0, 2]])]
  const sortie = new Uint8Array(tout.reduce((s, x) => s + x.length, 0))
  let i = 0
  for (const x of tout) (sortie.set(x, i), (i += x.length))
  return sortie
}

const xml = (t: string) => t.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const colonne = (n: number): string => (n < 26 ? String.fromCharCode(65 + n) : colonne(Math.floor(n / 26) - 1) + String.fromCharCode(65 + (n % 26)))
const TETE = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
// 0 texte, 1 titre, 2 euros, 3 date, 4 total (texte), 5 total (euros)
/** « 1 234,50 € », « £1,234.50 », « 12 500 F CFA » */
const FORMAT = () => { const n = decimales() ? `#,##0.${'0'.repeat(decimales())}` : '#,##0', s = `&quot;${signe()}&quot;`; return signeDevant() ? `${s}${signe().length > 1 ? '\\ ' : ''}${n}` : `${n}\\ ${s}` }
const STYLES = () => `${TETE}<styleSheet xmlns="${NS}"><numFmts count="2"><numFmt numFmtId="164" formatCode="${FORMAT()}"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEDE6FF"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="6"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="165" applyNumberFormat="1"><alignment horizontal="left"/></xf><xf fontId="1" applyFont="1"/><xf numFmtId="164" fontId="1" applyNumberFormat="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`

function feuille(p: Page): string {
  const lignes = p.lignes.map((l, r) => {
    const fin = p.total && r === p.lignes.length - 1
    return `<row r="${r + 1}">${l.map((c, i) => {
      const a = `r="${colonne(i)}${r + 1}"`
      if (c === null || c === '') return ''
      if (typeof c === 'object' && 'euros' in c) return `<c ${a} s="${fin ? 5 : 2}">${c.f ? `<f>${c.f}</f>` : ''}<v>${(c.euros / 100).toFixed(2)}</v></c>`
      if (typeof c === 'object') return `<c ${a} s="3"><v>${Math.round(Date.parse(`${c.jour}T00:00Z`) / 864e5) + 25569}</v></c>`
      if (typeof c === 'number') return `<c ${a}><v>${c}</v></c>`
      return `<c ${a} s="${r === 0 ? 1 : fin ? 4 : 0}" t="inlineStr"><is><t xml:space="preserve">${xml(c)}</t></is></c>`
    }).join('')}</row>`
  }).join('')
  const large = Math.max(...p.lignes.map((l) => l.length))
  return `${TETE}<worksheet xmlns="${NS}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${p.largeurs.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${lignes}</sheetData>${p.lignes.length > 2 ? `<autoFilter ref="A1:${colonne(large - 1)}${p.lignes.length - (p.total ? 1 : 0)}"/>` : ''}</worksheet>`
}

export function classeur(pages: Page[]): Uint8Array<ArrayBuffer> {
  const n = pages.map((_, i) => i + 1)
  return zip([
    ['[Content_Types].xml', `${TETE}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${n.map((i) => `<Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${TETE}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${TETE}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets>${pages.map((p, i) => `<sheet name="${xml(p.nom)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${TETE}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${n.map((i) => `<Relationship Id="rId${i}" Type="${REL}/worksheet" Target="worksheets/sheet${i}.xml"/>`).join('')}<Relationship Id="rId${n.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', STYLES()],
    ...pages.map((p, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, feuille(p)]),
  ])
}
