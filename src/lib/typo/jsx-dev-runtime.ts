import * as React from 'react/jsx-dev-runtime'
import { parler } from '../../langues/parole'
import { soigner } from './insecable'
type JsxDev = (type: unknown, props: unknown, ...reste: unknown[]) => unknown
const { Fragment, jsxDEV: dev } = React as unknown as { Fragment: unknown; jsxDEV: JsxDev }
export { Fragment }
export const jsxDEV: JsxDev = (type, props, ...reste) => dev(type, soigner(type, parler(type, props)), ...reste)
