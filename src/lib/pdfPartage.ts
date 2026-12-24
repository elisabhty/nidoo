// Partager un PDF depuis l'appli. Le préparer peut prendre trop de temps pour l'iPhone, qui veut alors un nouveau toucher :
// une petite fenêtre le propose.
import { choisir } from '../components/ui'
import { partager } from './pdfBase'

export async function partagerFichier(f: File): Promise<void> {
  if (await partager(f)) return
  const i = await choisir({ title: 'Ton PDF est prêt', message: f.name, actions: [{ label: 'Partager ou enregistrer' }] })
  if (i === 0) await partager(f)
}
