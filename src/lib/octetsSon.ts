/** Un son rangé dans l'appli. Sur iPhone, Capacitor livre les fichiers audio sans statut (status 0, `ok` faux) même quand tout
 *  va bien : on regarde s'ils sont arrivés, pas leur statut (Elisa, 31 déc. : « Ce son n'est pas arrivé » sur les dix sons doux).
 *  Un fichier absent, lui, fait échouer fetch dans l'appli, et répond 404 sur le web. */
export async function octetsSon(adresse: string): Promise<ArrayBuffer> {
  const r = await fetch(adresse)
  if (!r.ok && r.status !== 0) throw new Error(String(r.status))
  const b = await r.arrayBuffer()
  if (!b.byteLength) throw new Error('son vide')
  return b
}
