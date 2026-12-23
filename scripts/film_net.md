# Le film « Découvrir mon nid », plus net (23 déc. 2026)

Le film d'origine (720 × 1280, 1,3 Mb/s, commit 49ac13f) était agrandi presque deux fois sur l'iPhone : flou.
Il a été redessiné image par image sur le processeur avec Real-ESRGAN (realesr-general-x4v3, le même réseau que
`scripts/nettete.py`), 86 % du résultat et 14 % de l'image d'origine, puis réduit à 1080 × 1920 ; on lui a rendu le grain de
la laine du film d'origine et ses couleurs exactes (le ciel de `src/screens/decouvrirNid.css` est mesuré sur ses bords).
Le son n'a pas été touché. H.264, crf 22, 3,3 Mo. Les deux affiches (`nid-porte.jpg`, `nid-porte-fin.jpg`) sont sa première et
sa dernière image.
