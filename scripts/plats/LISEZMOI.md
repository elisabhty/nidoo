# Les plats en feutrine (Elisa, 27 déc. 2026)

Chaque recette a son plat : `public/art/plats/<id>.webp`, détouré, avec son ombre douce, 460 px au plus. L'appli le pose sur la couleur
de sa catégorie (`platDe`, `src/lib/recettes.ts`) : cartes, fiche, menus de la semaine, accueil, PDF.

Dessinés avec ElevenLabs (gpt-image-2.5-sunburst, 2240 × 1680, qualité haute, fond transparent, 471 crédits la planche), en 21 planches
de 4 × 3. Les planches ne sont pas dans le dépôt (9 Mo chacune) : elles sont dans ElevenLabs, sous ces numéros.

- P01 `hUufhzwM05BPrgAqvgh7` : D01 W18 W07 W01 Q23 Q02 SN3 VN2 Q24 Q35 D08 DV01
- P02 `NuwhnwZtHU2s9Oa5T0fG` : Q01 Q03 Q04 Q05 Q06 Q07 Q08 Q09 Q10 Q11 Q12 Q13
- P03 `amRNpGNQHQUugvn0ryex` : Q14 Q15 Q16 Q17 Q18 Q19 Q20 Q21 Q22 Q25 Q26 Q27
- P04 `VfR2yoJtnZPi65hI4E1a` : Q28 Q29 Q30 Q31 Q32 Q33 Q34 Q36 Q37 Q38 Q39 Q40
- P05 `dh8EioWUHJe4JgBr7sxd` : Q41 Q42 Q43 Q44 Q45 Q46 Q47 W02 W03 W04 W05 W06
- P06 `v5wcQeJUF0QRsyA2lYL4` : W08 W09 W10 W11 W12 W13 W14 W15 W16 W17 W19 W20
- P07 `6WnP4HD6aRXliJf8dYQo` : W21 F01 F02 F03 F04 F05 F06 F07 F08 F09 F10 F11
- P08 `yORxWn0nIc2WBMHUyLQI` : F12 F13 F14 E01 E02 E03 E04 E05 E06 E07 E08 E09
- P09 `bHOk2TOeSUUhWzbSnTZP` : E10 E11 D02 D03 D04 D05 D06 D07 D09 D10 D11 D12
- P10 `ipbYcVghEMdSCZt5UEP4` : D13 D14 D15 D16 D17 D18 D19 D20 D28 D21 D22 D23
- P11 `6BuWPhHLqiXZqCNsBxm9` : D24 D25 D26 D27 US2 MA1 MA2 MA3 DZ1 DZ2 DZ3 DZ4
- P12 `E7Rttf4o7iFnmgwMahNA` : TN1 TN2 TN3 FR1 FR2 FR3 BE1 BE2 BE3 DE1 DE2 CI1
- P13 `QeVieiaq3DoUQDQUvNMr` : CI2 CI3 CD1 CD2 SN1 SN2 US1 US3 UK1 AR1 BR1 MX1
- P14 `pn43NjttAkMQAxuwpQGO` : VN1 IN1 TH1 ES1 VG01 VG02 VG03 VG04 VG05 VG06 VG07 VG08
- P15 `BY0DmeIyXdJIBkfH4t7R` : VG09 VG10 VG11 VG12 VG13 VG14 VG15 VG16 VG17 VG18 VG19 VG20
- P16 `oGlY4xCBG4EHClzgn8kE` : VG21 SG01 SG02 SG03 SG04 SG05 SG06 SG07 SG08 KT01 KT02 KT03
- P17 `z7iMWUWqSMVztmqbC0ts` : KT04 KT05 KT06 KT07 KT08 EQ01 EQ02 EQ03 EQ04 EQ05 EQ06 EQ07
- P18 `LAMGk2NLmH2jsiJ002d2` : TK01 TK02 TK03 TK04 TK05 TK06 TK07 TK08 TK09 TK10 TK11 TK12
- P19 `gtFaBrQN6gMxiSnBczuu` : TK13 TK14 TK15 TK16 TK17 TK18 TK19 TK20 TK21 TK22 TK23 BB01
- P20 `lyVsbIm8EyFFYomMOMdI` : BB02 BB03 BB04 BB05 BB06 BB07 DV02 DV03 DV04 DV05 DV06 DV07
- P21 `is5Sa8MpurL2DvX0q7UP` : DV08 DV09 DV10 DV11 DV12 L01 L02 L03 L04 L05 L06
- P22 `qFQRnKCqFH3p17dlpR00` : BE3, refait seul (Elisa, 27 déc. : « elles ont l'air énormes, fais attention aux proportions »). L'image (1024 × 768,
  237 crédits) est posée dans la première case d'une planche vide.
- P23 `emzThQvIF7YGN2FCip4Y` : BO01 BO02 BO03 BO04 BO05 BO06 BO07 BO08 BO09 BO10 BO11 BO12, les boissons (Elisa, 2 janv. ; 2048 × 1536, 422 crédits).

**Les proportions** : dans la description, dire la taille du plat (« a full-size 27 cm dinner plate ») et celle de l'aliment par rapport à lui (« one fifth
of the plate's width »). Sans ça, le dessin grossit les petites choses.

Une nouvelle recette : la dessiner dans le même style (« needle-felted wool… same three-quarter angle… transparent background »), poser la
planche dans `$PLATS/src/P24.png`, ajouter sa ligne dans `planches.json`, puis `python3 scripts/plats/decoupe.py P24` et copier
`$PLATS/out/<id>.webp` dans `public/art/plats`. `tests/grains.test.mjs` vérifie qu'aucune recette n'est sans plat.

`purees.py` : sur les purées et compotes des bébés de moins d'un an, rien n'est posé (ni pomme crue, ni petits pois entiers).
