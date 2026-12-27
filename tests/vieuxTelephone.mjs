// Un iPhone d'avant iOS 16.4, pour les tests du lecteur : son RegExp refuse de regarder en arrière.
//   NIDOO_VIEUX=1 node --import ./tests/vieuxTelephone.mjs --test tests/lecture.test.mjs tests/liensLus.test.mjs
const N = globalThis.RegExp
const refuse = (m, f) => { if (/\(\?<[=!]/.test(m instanceof N ? m.source : String(m))) throw new SyntaxError('Invalid regular expression: invalid group specifier name'); return new N(m, f) }
globalThis.RegExp = new Proxy(N, { construct: (_, [m, f]) => refuse(m, f), apply: (_, __, [m, f]) => refuse(m, f) })
