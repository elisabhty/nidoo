// L'humeur d'un proche, dite comme on la dirait, et une idée pour lui répondre (Elisa, 27 déc. : « une petite suggestion
// personnalisée selon son humeur »). Rien ne suppose un homme ou une femme : « a un coup de fatigue », pas « est fatigué ».

type Dite = { /** « Aujourd'hui, Mamie Jo … » */ debut: string; mot: string; idee: string }
const DITES: Record<string, Dite> = {
  heureux: { debut: 'est', mot: 'au top', idee: 'Partage sa bonne humeur\u202f!' },
  fete: { debut: 'est', mot: 'en joie', idee: 'Et si vous fêtiez ça ensemble\u202f?' },
  motive: { debut: 'déborde', mot: 'd’enthousiasme', idee: 'Partage son enthousiasme\u202f!' },
  serein: { debut: 'se sent', mot: 'zen', idee: 'Et si tu lui envoyais une jolie photo\u202f?' },
  nostalgique: { debut: 'se sent', mot: 'un peu nostalgique', idee: 'Et si tu lui envoyais un joli souvenir\u202f?' },
  bof: { debut: 'se sent', mot: 'un peu bof', idee: 'Et si tu lui envoyais un petit mot ?' },
  fatigue: { debut: 'a', mot: 'un coup de fatigue', idee: 'Un câlin à distance\u202f?' },
  malade: { debut: 'ne se sent', mot: 'pas en forme', idee: 'Envoie-lui un peu de réconfort.' },
  stresse: { debut: 'ressent', mot: 'du stress', idee: 'Et si tu lui proposais un moment pour souffler\u202f?' },
  agace: { debut: 'ressent', mot: 'un peu d’agacement', idee: 'Un petit mot ou un peu d’espace, selon ses envies.' },
  triste: { debut: 'a', mot: 'un coup de mou', idee: 'Rappelle-lui que tu es là si besoin.' },
  chagrin: { debut: 'se sent', mot: 'triste', idee: 'Et si tu prenais de ses nouvelles\u202f?' },
}
/** Rien si l'humeur n'est pas connue (une plus récente que cette version de l'appli). */
export const humeurDite = (cle: string | null | undefined): Dite | null => (cle && DITES[cle]) || null
