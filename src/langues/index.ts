// La langue de l'appli : tout est dans parole.ts (sans React, pour ce qui se calcule hors de l'écran) ; ici, de quoi se
// réafficher quand elle change.
import { useSyncExternalStore } from 'react'
import { langue, suivre, type Langue } from './parole'

export * from './parole'
export const useLangue = (): Langue => useSyncExternalStore(suivre, langue)
