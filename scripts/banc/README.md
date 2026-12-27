# Le banc d'essai des personnages

Tout ce qui sert à vérifier — et à fabriquer — ce dont les figurines ont besoin pour changer de cheveux et
d'habits sans défaut. Rien de tout ça n'est dans l'appli : ce sont des outils de travail (Python 3, `pip install
numpy scipy pillow opencv-contrib-python-headless rembg onnxruntime playwright`).

## Voir les 105 figurines avec le vrai code de l'appli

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

Les trois « Deux tresses » (fi8 enfant, fa7 ado, f20 adulte) viennent d'une seule planche : `tresses/tout.sh` les refait de bout en
bout (détourage, masques, calques, visages). Leurs tresses tombent DEVANT le haut (`DEVANT`, `parts_ecrire.py`) ; derrière elles, la
manche ou le bras est reconstitué dans le calque du haut. Un modèle à suivre pour d'autres coiffures posées devant l'épaule.

Les seize figurines d'Asie du Sud-Est, d'Inde et d'Extrême-Orient (f21, h20, fa8, fi9, gi8, gf7, gm7, b7, fi10, gi9, gf8, gm8, b8, ga7,
gf9, gm9) viennent de quatre planches : `seize/tout.sh` les refait. À savoir pour des cheveux noirs : le blanc du papier reste
dans les boucles et dans la fente entre le bras et le corps (`soin.py`), les sourcils se confondent avec la frange (`SOURCIL`,
`masques.py`), et les mèches fines d'une frange se déclarent dans `zones_cheveux.py` (`'test':'noir'`, et `'front'` entre elles).

Les quatre barbus (h21, h22 et gm10 : une longue barbe posée sur le pull ; h23 : moustache et bouc) : `barbes/tout.sh`. Leur barbe est dans
le calque de la tête et passe devant tous les habits (`DEVANT`, `parts_ecrire.py`) ; dessous, le haut est reconstitué (`SOUS`,
`calques.py`). La bouche, au milieu de la barbe, se déclare en « non » de peau dans `zones_cheveux.py`.

Les figurines avec du vitiligo (`v: true` dans `persos.ts` : f19, h19, fi7, gi7) : leurs taches claires ne ressemblent
pas à leur peau, l'anatomie les range dans les habits (mains, cou, bras). `vitiligo_peau.py`, une seule fois juste après
l'anatomie, les rend à la peau ; les jambes nues de fi7 aussi (sa robe est partagée aux hanches). Ces quatre-là ont
été générées une par une : `scripts/decoupe_personnage_seul.py image.jpg <id>.webp` les découpe (fond enfermé entre
les jambes compris).

## Les masques HD : une part, pas un oui ou un non (`decoupes/`, 25 déc. 2026)

`public/art/persos/hd/<id>-m.webp` (600 × 880) ne dit plus « peau ou pas » : il dit COMBIEN. Rouge = part de peau, vert = part
de cheveux, de 0 à 255. Bleu = ce qu'est le reste : 10 haut, 20 bas, 30 et 38 comme avant, **50 une monture, un bijou, une
perle, un serre-tête**, 85 un sourcil, 170 la bouche, 255 l'iris ; sous des cheveux, 1 à 9 = une tresse posée devant l'habit.
`teinture.ts` s'en sert pour refaire chaque mélange avec les nouvelles couleurs : un masque « oui ou non » laisse un fil de
l'ancienne couleur autour de tout ce qui change (racines, sourcils, lunettes, mains).

- `decoupes/tout.py [id…]` refait ces masques d'après `sources/masques/` (l'ancien contour, au pixel près) et les figurines.
  Sans rien changer d'autre, il redonne exactement ceux de l'appli : `git diff` reste vide. Pour une nouvelle figurine : poser
  son masque « oui ou non » (`anatomie.py`, `hd_personnages.py`) dans `sources/masques/`, lancer `tout.py <id>`, regarder.
- Dans l'ordre : `matte.py` (les cheveux, démêlés par matting en forme close, `pip install pymatting`), avec les relevés à la
  main de `zones_cheveux.py` ; `parts_ecrire.py` ; `montures.py` (les 16 paires de lunettes, suivies en déroulant chaque cercle
  autour de son verre) ; `peau_corps.py` (mains, bras, cou démêlés de l'habit) ; `peau_parts.py`, avec `releves_peau.py`.
- `cheveux_fonds.py` : les calques de la tête et des cheveux de derrière (`<id>-c.webp`), d'après la même part. Il part de calques
  bruts (dans `$DECOUPES/hd_calques_avant/`), une seule fois.
- `petites.py` : les petites copies 300 × 440, à relancer quand une grande a changé.

- Les calques de la tête et du haut (`<id>-c.webp`), là où l'habit d'origine les coupait : `bords_mentons.py` (le bas du menton et de
  la barbe, lissé sur la vraie ligne), `bords_calques.py` (mèches, voiles, tresses : trous bouchés, lambeaux ôtés ; cheveux du fond
  sans miettes), `bords_hauts.py` (son propre haut sous ses cheveux, qu'on voit sous une veste).
- Les pieds et le bas : `restes_blancs.py` (un bout du fond blanc d'origine collé à une chaussure blanche, trouvé en suivant le
  contour vers le dedans, ou relevé à la main : `TRACES`), `bords_pieds.py` (trois cas à part), `liseres_fins.py` (le dernier pixel du
  contour, plus clair que ce qu'il borde), `ourlets.py` (**les deux calques du bas** : le pantalon s'arrête à son vrai ourlet, la
  chaussure est tout ce qui est dessous et monte un peu derrière lui ; jambes nues, collants : `TIGES`, la chaussure passe devant,
  comme `JAMBES_NUES` dans `habille.ts`), `flancs.py` (le bord du bas derrière la main), `bords_troues.py` (des pixels à moitié
  transparents dans l'épaisseur du bord).
- `chevilles.py` (dernière étape de `tout.py`) : un bout de cheville entre l'ourlet et une chaussure, que le masque ne voyait pas.
- **`DEPART=<commit> bash bords_tout.sh [id…]` les enchaîne tous, dans l'ordre**, à partir des images de ce commit, sans perte (`CHAINE=1`) ;
  `finir.py` ne comprime qu'une fois, au bout. `vue_figurines.py` montre ensuite tout ce qui a changé, zone par zone : avant, après.
- Une barbe au milieu de cheveux longs (h12), une tresse sur l'épaule (f11, fa5) sont dites « devant » dans `parts_ecrire.py`
  (`DEVANT`) : tout le reste des cheveux passe derrière un col qui monte (`derriereLeCol`, `habille.ts`).

**Les habits de la boutique** (`public/art/tenue/`) : `<nom>-p.webp` est lui aussi une part de peau, douce au bord (mains, cou).
Une veste a en plus `<nom>-d.webp`, le fond de son col : il passe DERRIÈRE le cou, d'un bord à l'autre. `cols_habits.py` et
`cols_vestes.py` les ont faits (encolures relevées à la loupe ; ils partent des images brutes, à poser dans
`$DECOUPES/avant/tenue/`). La couture où la marionnette coupe les bras est dans `src/lib/manches.ts` (`manches.py`, et `MAIN` pour
celles que le chemin le plus sombre ne trouve pas : du blanc sur du blanc) ; `vue_coutures.py` la trace sur chaque habit.

**Regarder.** Toujours avec le vrai code de l'appli, sur un fond coloré, et dans les cas qui montrent les défauts :
`vue_cheveux.py nom 1 9` (cheveux noirs ou roses), `vue_peaux.py nom loin [1 9]` (la peau la plus éloignée de la sienne, et d'autres cheveux avec : c'est
là que tout se voit), `vue_mains.py`, `vue_yeux.py`, `vue_mouvement.py` (en mouvement, tenues au hasard) ; puis `loupe_planche.py` pour agrandir un
coin d'une planche, et `loupe_masque.py sortie id:x0,y0,x1,y1` pour voir le dessin et la carte des matières côte à côte.
`vue_cols.py nom habits=… ids=…` (les encolures en gros), `vue_bras.py nom habit` (bras levés, cadré sur les flancs), `vue_couches.py sortie
id:x0,y0,x1,y1` (figurine, tête, cheveux du fond, les deux ensemble) et `vue_habilles.py` + `compact.py` (tout le monde dans le même habit).
`vue_hasard.py nom graine [tous]` (tout le monde dans une tenue au hasard, à l'arrêt ou en plein geste : à refaire après chaque changement), `vue_hanches.py`
(les hanches, bras levés), `vue_calques_appli.py id habits` (les calques tels que l'appli les fait).
`restes_peau.py`, `encoches.py`, `coins_blancs.py` cherchent tout seuls (peau restée claire, contour ébréché, blanc du fond).

**À savoir.** Un WebP avec perte garde la couleur à demi-résolution : réenregistrer plusieurs fois la même image lave les détails
fins (un anneau d'or devenait mauve). Repartir de l'original, écrire une seule fois, avec `use_sharp_yuv=True` (`fraicheur.py`,
`garde`). Et une image retouchée l'est aussi dans son calque et dans sa petite copie.

`sources/boutique-25dec-*.webp` : les planches d'origine des habits refaits ce jour-là (vêtements, bas et accessoires, jean et jupe).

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

Pour vérifier un habit sur les 105 figurines, une planche sur fond sombre (un trou ou un liseré s'y voit tout de suite) :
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

Toute nouvelle figurine : `python3 scripts/grains_personnages.py` ensuite, pour savoir où un grain de beauté peut se poser sur son visage.
