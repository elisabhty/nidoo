# Les images des courses

Chaque article a une image en feutrine de 120 px, dans `public/art/courses/`. Le tableau « image : articles » est dans
`src/lib/coursesIcones.ts` ; le premier nom de la ligne est celui que l'image montre.

- `planches.py` : les 240 images ajoutées le 27 décembre 2026, en huit planches de 6 x 5 (`python3 planches.py C1` écrit la
  description à donner à ElevenLabs : gpt-image-2.5-sunburst, 2240 x 1680, qualité haute, fond transparent).
- `decoupe.py` : découpe les planches (`COURSES=/tmp/courses python3 decoupe.py C1`).
- Une quarantaine de plats (risotto, tiramisu, poke…) reprennent l'image de leur recette (`public/art/plats/`), sans l'ombre.
- `lapin` (planche C3) n'est pas utilisée : l'animal entier faisait de la peine ; le lapin montre des morceaux de viande.
- Jamais de marque ni de logo sur une image : une canette noire pour les zéros, une orange pour les sodas à l'orange.

Les marques reconnues (« Fanta », « Coca zéro », « Nutella »…) sont dans `src/lib/coursesMarques.ts`.
Après un changement : `node scripts/siri_cerveau.mjs`.
