// Les outils du lecteur : le moteur et les petits réseaux (public/lecteur, faits par scripts/lecteur). Pris une seule fois, quand on lit une
// première photo ou un premier document, puis gardés dans le téléphone.

/** À changer quand un fichier de public/lecteur change : les téléphones reprennent les neufs. */
const VERSION = 'v1'
/** Avec l'appli ; sinon sur le site de Nidoo (une appli mise à jour à distance ne les a pas en elle : scripts/maj-paquet.mjs). */
const adresses = () => [...new Set([new URL('./lecteur/', document.baseURI).href, 'https://elisabhty.github.io/nidoo/lecteur/'])]

const ouvrir = () =>
  new Promise<IDBDatabase>((ok, ko) => {
    const r = indexedDB.open('nidoo-lecteur', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('outils')
    r.onsuccess = () => ok(r.result)
    r.onerror = () => ko(r.error)
  })
async function base<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const b = await ouvrir()
  try {
    return await new Promise<T>((ok, ko) => {
      const q = f(b.transaction('outils', mode).objectStore('outils'))
      q.onsuccess = () => ok(q.result)
      q.onerror = () => ko(q.error)
    })
  } finally {
    b.close()
  }
}
/** Un fichier de gzip commence toujours ainsi ; une page d'accueil rendue à la place d'un fichier absent, jamais. */
const bon = (b: ArrayBuffer) => { const t = new Uint8Array(b, 0, Math.min(2, b.byteLength)); return t[0] === 0x1f && t[1] === 0x8b }

/** Le fichier, encore serré ; échoue avec « reseau » s'il n'est ni gardé, ni dans l'appli, ni joignable. */
export async function outil(nom: string): Promise<ArrayBuffer> {
  const cle = `${VERSION}/${nom}`, garde = await base<ArrayBuffer | undefined>('readonly', (s) => s.get(cle)).catch(() => undefined)
  if (garde) return garde
  for (const a of adresses()) {
    // (un réseau qui s'endort au milieu : on n'attend pas pour toujours)
    const c = new AbortController(), t = setTimeout(() => c.abort(), 120_000)
    try {
      const r = await fetch(`${a}${nom}.bin?${VERSION}`, { signal: c.signal })
      const b = r.ok ? await r.arrayBuffer() : null
      if (!b || !bon(b)) continue
      // les anciens s'en vont, celui-ci reste (s'il n'y a plus de place, on le reprendra)
      // (une copie : l'original part tout de suite chez le travailleur)
      const copie = b.slice(0)
      void base('readwrite', (s) => s.put(copie, cle)).then(() => base('readonly', (s) => s.getAllKeys())).then((k) => { for (const x of k) if (!String(x).startsWith(`${VERSION}/`)) void base('readwrite', (s) => s.delete(x)) }).catch(() => undefined)
      return b
    } catch {
      // l'adresse suivante
    } finally {
      clearTimeout(t)
    }
  }
  throw new Error('reseau')
}

/** Un tout petit programme qui ne passe que là où le processeur sait compter par quatre (iOS 16.4 et plus). */
const PAR_QUATRE = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 2, 1, 0, 10, 30, 1, 28, 0, 65, 0, 253, 15, 253, 12, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 253, 186, 1, 26, 11])
/** Le moteur qui va avec ce téléphone. */
export const moteurDici = () => (WebAssembly.validate(PAR_QUATRE) ? 'ort-wasm-simd.wasm' : 'ort-wasm.wasm')

/** Les outils sont-ils déjà dans le téléphone ? */
export const gardes = async (noms: string[]) => { const l: IDBValidKey[] = await base('readonly', (s) => s.getAllKeys()).catch(() => []); return noms.every((n) => l.includes(`${VERSION}/${n}`)) }
