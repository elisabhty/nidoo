// Le rendu de React, avec la ponctuation française soignée au passage (insecable.ts). Branché dans vite.config.ts.
import { Fragment, jsx as jsxReact, jsxs as jsxsReact } from 'react/jsx-runtime'
import { parler } from '../../langues/parole'
import { soigner } from './insecable'
type Rendu = typeof jsxReact
export { Fragment }
export const jsx: Rendu = (type, props, key) => jsxReact(type, soigner(type, parler(type, props)), key)
export const jsxs: Rendu = (type, props, key) => jsxsReact(type, soigner(type, parler(type, props)), key)
