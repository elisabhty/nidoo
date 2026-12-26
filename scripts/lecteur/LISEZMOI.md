# Le lecteur de photos et de documents de Nidoo

Tout se calcule dans le téléphone : `src/lib/lecture`. Ses outils sont dans `public/lecteur` (16 Mo en tout, serrés en gzip ; l'appli
n'en prend que ce qu'il faut, une seule fois : `src/lib/lecture/outils.ts`). Après un changement de fichier, changer `VERSION` là-bas.

| Fichier | Ce que c'est | D'où | Licence |
|---|---|---|---|
| `ort-wasm-simd.wasm`, `ort-wasm.wasm` | le moteur (le second pour les iPhone restés à iOS 15) | onnxruntime-web 1.17.3 | MIT |
| `lignes.onnx` | trouve les lignes d'écriture | PaddleOCR PP-OCRv6 « det tiny » (format ONNX de RapidOCR) | Apache 2.0 |
| `lettres.onnx`, `lettres.json` | lit les lettres (réduit au français : `elague.py`) | PaddleOCR PP-OCRv6 « rec tiny » | Apache 2.0 |
| `visages.onnx` | trouve un visage | YuNet (OpenCV Zoo) | MIT |
| `regard.onnx` | regarde l'image (`export.py`, en 8 bits) | TinyCLIP ViT-8M/16 | MIT |
| `tetes.json` | ce qu'on en déduit : coupe, couleur, lunettes, barbe, teint, tranche d'âge | appris ici | à nous |

Les têtes de `tetes.json` : `crops.py` découpe les visages, `maitre.py` les montre à un grand réseau (SigLIP 2, Apache 2.0, qui ne va pas dans
l'appli), `etiquettes.py` lui pose les questions, `eleves.py` cale ses réponses sur 198 visages étiquetés à l’œil par Claude (`vrai.json`) et les apprend
au petit réseau, `ages.py` fait de même pour la tranche d'âge et le style, `ecrire.py` écrit le fichier.
Images d'apprentissage : SFHQ-T2I (visages dessinés, aucune personne réelle) et FairFace (Kärkkäinen et Joo, CC BY 4.0). Le lecteur ne reconnaît
personne, et ne dit rien de l'origine de quelqu'un : ce n'est pas demandé, et FairFace n'a servi que pour l'âge et le style.

Mesuré le 26 déc. 2026 : sur 1 499 visages réels jamais vus, style juste à 96 % quand il se prononce (sinon il propose des deux), tranche d'âge
juste à 68 % (la date de naissance la remplace dès qu'on l'a) ; sur 198 visages, couleur des cheveux 85 %, couverts ou non 94 %, barbe 90 %,
lunettes 94 %, teint au bon cran ou à côté 98 %.
