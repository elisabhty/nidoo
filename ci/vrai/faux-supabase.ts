// À la place de la base, pour l'essai : quelqu'un est connecté, rien n'est compté ni gardé.
const suite = (fin: unknown): unknown => new Proxy(() => undefined, { get: (_, k) => (k === 'then' ? (ok: (v: unknown) => void) => ok(fin) : () => suite(fin)), apply: () => suite(fin) })
export const createClient = () => ({ auth: { getUser: async () => ({ data: { user: { id: 'essai' } } }) }, from: () => suite({ data: null, count: 0, error: null }) })
