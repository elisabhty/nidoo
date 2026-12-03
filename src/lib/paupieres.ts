// Les paupières des compagnons (components/pet.tsx : il cligne des yeux, il dort les yeux fermés). Pour chaque espèce :
// le rayon de ses yeux (en fraction de son image carrée, contour sombre compris), et la couleur de son pelage juste
// au-dessus (haut) et un peu plus sombre (bas de la paupière). Mesuré par scripts/banc/paupieres.py (puis le chien, le
// panda et le koala un peu assombris à l'œil) ; le milieu des yeux vient de lib/animaux.ts.

export type Paupiere = { r: number; haut: string; bas: string }

export const PAUPIERES: Record<string, Paupiere> = {
  chat: { r: 0.0625, haut: '#F0B97A', bas: '#D9A76E' },
  chien: { r: 0.0575, haut: '#DFB284', bas: '#CCA176' },
  lapin: { r: 0.0488, haut: '#F2E2CD', bas: '#DACCB9' },
  renard: { r: 0.0587, haut: '#E97219', bas: '#D26716' },
  panda: { r: 0.05, haut: '#2B2723', bas: '#24201D' },
  koala: { r: 0.0525, haut: '#A1988F', bas: '#918983' },
  pingouin: { r: 0.05, haut: '#F2E4D2', bas: '#DACEBE' },
  hibou: { r: 0.0725, haut: '#EDD3B6', bas: '#D5BEA4' },
}
