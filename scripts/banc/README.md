# Le banc d'essai des personnages

Tout ce qui sert à vérifier — et à fabriquer — ce dont les figurines ont besoin pour changer de cheveux et
d'habits sans défaut. Rien de tout ça n'est dans l'appli : ce sont des outils de travail (Python 3, `pip install
numpy scipy pillow opencv-contrib-python-headless rembg onnxruntime playwright`).

## Voir les 82 figurines avec le vrai code de l'appli

`banc.html` (à la racine) et `src/banc.tsx` affichent une grille de `<Character>` décrite dans l'adresse de la page.
`banc.py` la construit (`vite build -c vite.banc.config.ts`), la sert et la photographie :

```python
import banc
banc.construire()
b = banc.Banc()
b.rendre([{'a': banc.avatar(pid, porte=('torsade', 'jean'), x=10), 'n': pid} for pid in banc.IDS], '/tmp/planche.png')
```

C'est le premier réflexe avant de toucher à `personnalise.ts`, `teinture.ts`, `persos.ts` ou `Character.tsx` : une
planche de toutes les figurines, dans la tenue ou la couleur qu'on change.

## L'anatomie d'une figurine

Le masque de chaque figurine (`public/art/persos/<id>-m.webp`) dit, pixel par pixel : sa peau (rouge), ses cheveux
(vert), les traits de son visage et ses habits d'origine (bleu : 255 iris, 170 bouche, 85 sourcils, 10 haut, 20 bas,
30 jambes couvertes, 38 chaussures). Il est fabriqué par :

- `peau_variantes.py` — la peau, lue dans les autres couleurs de peau de la figurine : ce qui change de couleur
  comme la peau d'une image à l'autre EST de la peau (rien à deviner) ;
- `sam.py` — Segment Anything (Meta), pour découper les cheveux et les habits à partir de quelques points sûrs ;
- `anatomie.py` — assemble le tout (cache dans /tmp/t/anat) ;
- `masques_ecrire.py --ecrire` — écrit les masques ; `tenues_ecrire.py` — écrit `src/lib/tenues.ts` (où finit le
  haut d'origine, où commencent les chaussures, la couleur d'un collant).

Après avoir ajouté ou redessiné une figurine : `python3 sam.py <id>` puis `masques_ecrire.py --ecrire` et
`tenues_ecrire.py`, et une planche pour vérifier.

Les figurines avec du vitiligo (`v: true` dans `persos.ts` : f19, h19, fi7, gi7) : leurs taches claires ne ressemblent
pas à leur peau, l'anatomie les range dans les habits (mains, cou, bras). `vitiligo_peau.py`, une seule fois juste après
l'anatomie, les rend à la peau ; les jambes nues de fi7 aussi (sa robe est partagée aux hanches). Ces quatre-là ont
été générées une par une : `scripts/decoupe_personnage_seul.py image.jpg <id>.webp` les découpe (fond enfermé entre
les jambes compris).

## Les défauts de détourage

`decoupe_reparer.py` — ce que le détourage a mangé là où du blanc touchait le fond blanc d'origine : la jambe de
fi6, les baskets blanches dans les autres couleurs de peau (reprises sur la figurine de départ).
`manches_miroir.py` — la manche droite de h14 (chemise blanche) et de fa2 (sous-pull blanc), rongée par le détourage
dans toutes leurs peaux : refaite d'après la manche gauche, en miroir (masque compris).

`habits_liseres.py` — le liseré blanc (fil, miettes) laissé autour des habits de la boutique (`acc-*`, `mode-*`) par
le détourage sur fond blanc : redétourés avec rembg, la marinière et les huit compagnons démélangés ; le fond blanc
enfermé dans la montre, la couronne de fleurs et la pince du nœud devient transparent.

`figurines_detourage.py --tout` — le détourage des 82 figurines repris d'un coup, en une seule écriture par image
(toutes les peaux) : l'anneau clair autour des mains (`mains_contour.py`, masque compris ; `--completer` pour une main
dont le masque n'avait qu'un morceau), le fond blanc resté entre les jambes et entre les chaussures, les bosses, les
miettes détachées, le liseré blanc du contour. `chaussures_contour.py` — polit le contour en escalier des chaussures
claires.

`masques_cheveux.py --ecrire` — les « cheveux » du masque qui sont en fait le haut de la figurine (le haut de la capuche
de fa1, un trait en travers du pull de gm2) : rangés dans les cheveux, ils repassaient devant tous les habits.

Pour vérifier un habit sur les 82 figurines, une planche sur fond sombre (un trou ou un liseré s'y voit tout de suite) :
`b.rendre(cases, sortie, transparent=True)` puis composer chaque case sur un fond foncé. Et toujours un gros plan à la
taille de la toile ou plus (`Banc(echelle=3)`) autour du col, des épaules et des mains : à 150 px de large, un trou de
trois pixels, un bord en escalier ou une ailette au-dessus d'une épaule ne se voient pas.

## Les hauts et les vestes « portés » (`hab-*.webp`)

- `habits_encolures.py --ecrire` — retire les restes à demi transparents de la poupée dans le trou du col.
- `chemise_col.py --ecrire` — éclaircit l'intérieur du col de la chemise (un pavé sombre contre le cou).
- `sweat_poignets.py --ecrire` — rend plein l'intérieur des poignets du sweat (on voyait le fond à travers, sur les bébés).
- `vestes_epaules.py --ecrire` — mesure le contour du haut de chaque veste (les pointes de son col, la ligne de ses
  épaules) et écrit `src/lib/epaules.ts` : un haut porté sous une veste n'est visible qu'entre les deux pointes ou
  sous cette ligne (`sousVeste`, dans `Character.tsx`). À relancer si l'image d'une veste change.
- `HABITS` (`src/lib/persos.ts`) : les repères de chaque habit. `cy` — où commence le devant du col, au milieu — se
  relit sur l'image (la première ligne pleine de la colonne du milieu) : la tête et le cou ne repassent jamais devant
  plus bas que ça.

Ces scripts réécrivent une image compressée : une seule fois chacun. Pour en enchaîner deux sur la même image, repartir
de celle du dépôt (`git show HEAD:…`) et n'écrire qu'à la fin.

## Les compagnons (les animaux)

Même principe pour les huit compagnons (`public/art/pet-<espèce>.webp`) et ce qu'ils portent :

- `animaux.py --ecrire` — mesure chaque animal sur son image (ses yeux, son crâne sans les oreilles, la largeur de sa
  tête, son corps sans sa queue, ses pattes) et écrit `src/lib/animaux.ts` et `public/art/pet-<espèce>-corps.webp`
  (le masque à la forme duquel le pull est découpé). `src/lib/habitsAnimaux.ts` pose chaque habit d'après ces
  repères ; `components/pet.tsx` redessine la tête par-dessus ce qui se porte au cou.
- `habits_animaux.py --ecrire` — retire l'ombre portée et le liseré blanc dessinés dans les images de l'animalerie
  (habits, paniers, jouets, gamelle). Une image déjà nettoyée est laissée telle quelle.
- `habits_icones.py --ecrire` — redétoure les quatre habits de la garde-robe (bord doux, sans liseré ni reste
  d'ombre, d'après leur image d'origine et rembg) sans les déplacer dans leur image, et écrit leur icône recadrée pour
  les boutiques (`habit-*-icone.webp`).
- `animaux_decoupe.py --ecrire` — comble ce que le détourage avait mordu (la tête du lapin et du panda), d'après la
  planche d'origine (`sources/compagnons.jpg`).
- `pull_corps.py --ecrire` — écrit `public/art/habit-pull-corps.webp`, le pull sans manches des compagnons qui n'ont
  pas de bras (chat, chien, lapin, renard, panda, koala) : le tricot continue jusqu'aux bords, et le masque du corps
  le découpe. Dans `animaux.py`, `XC` corrige le milieu du corps quand la queue le fausse (le renard), et le masque du
  corps ne dépasse pas 1,12 fois sa largeur (sinon le pull s'évasait comme une jupe).

Le banc sait aussi montrer un compagnon : une case `{'pet': 'renard', 'habit': 'habit:pull'}`.

Après avoir changé une image de compagnon : `animaux.py --ecrire`, une planche pour vérifier, et — au prochain
changement natif seulement, car toucher à `ios/` demande de refaire l'appli — `python3 scripts/widgets_images.py`
pour que les widgets reprennent la nouvelle image.

