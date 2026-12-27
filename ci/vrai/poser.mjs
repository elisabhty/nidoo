// Pose l'essai dans l'appli construite (dist) : le script, les images, et plus de mise à jour à distance.
import { cpSync, readFileSync, writeFileSync } from 'node:fs'
const d = process.argv[2] ?? 'dist'
cpSync('ci/vrai/public', `${d}/essai`, { recursive: true })
const h = readFileSync(`${d}/index.html`, 'utf8')
if (!h.includes('essai/essai.js')) writeFileSync(`${d}/index.html`, h.replace('</head>', '<script src="./essai/essai.js"></script></head>'))
