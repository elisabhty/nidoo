// Les personnages déjà habillés, gardés sur l'appareil : au lancement, toute la famille arrive habillée tout de suite au
// lieu d'être recomposée à chaque fois (environ 0,3 s par personne). Ce ne sont que des images, refaites si elles manquent.
const BASE = 'nidoo-tenues', TABLE = 'images', MAX = 120
/** plus : ce qui va avec l'image (la place de chaque membre d'une marionnette : marionnettes.ts) */
type Gardee = { at: number; type: string; octets: ArrayBuffer; plus?: string }

let base: Promise<IDBDatabase> | null = null
const ouvrir = () =>
  (base ??= new Promise((ok, ko) => {
    const r = indexedDB.open(BASE, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(TABLE).createIndex('at', 'at')
    r.onsuccess = () => {
      // iOS ferme parfois la base quand l'appli dort : on la rouvrira
      r.result.onclose = () => { base = null }
      ok(r.result)
    }
    r.onerror = () => { base = null; ko(r.error) }
  }))

export const lireTenue = async (cle: string): Promise<string | null> => (await lireTenueAvec(cle))?.url ?? null

export async function lireTenueAvec(cle: string): Promise<{ url: string; plus?: string } | null> {
  try {
    const db = await ouvrir()
    const g = await new Promise<Gardee | undefined>((ok, ko) => {
      const r = db.transaction(TABLE).objectStore(TABLE).get(cle)
      r.onsuccess = () => ok(r.result as Gardee | undefined)
      r.onerror = () => ko(r.error)
    })
    return g?.octets?.byteLength ? { url: URL.createObjectURL(new Blob([g.octets], { type: g.type })), plus: g.plus } : null
  } catch {
    base = null
    return null
  }
}

export async function garderTenue(cle: string, image: Blob, plus?: string): Promise<void> {
  try {
    const octets = await image.arrayBuffer()
    const db = await ouvrir()
    const s = db.transaction(TABLE, 'readwrite').objectStore(TABLE)
    s.put({ at: Date.now(), type: image.type, octets, ...(plus ? { plus } : {}) } satisfies Gardee, cle)
    // on garde les plus récentes : les essais de la boutique s'effacent d'eux-mêmes
    const n = s.count()
    n.onsuccess = () => {
      let trop = n.result - MAX
      if (trop <= 0) return
      const c = s.index('at').openCursor()
      c.onsuccess = () => {
        if (!c.result || trop-- <= 0) return
        c.result.delete()
        c.result.continue()
      }
    }
  } catch {
    base = null
  }
}
