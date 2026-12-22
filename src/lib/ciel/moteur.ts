// Le ciel de « La maison s'éveille » (src/screens/Eveil.tsx) : un canevas où tournent les vraies étoiles. Tant qu'on ne
// sait pas où l'on est, elles glissent doucement ; dès qu'on le sait, la voûte file (les traînées d'une longue pose),
// se pose exactement comme elle est au-dessus de chez toi, et la plus belle constellation se dessine, trait par trait.
// S'y ajoute une étoile dorée, qui n'est pas dans les catalogues : la phrase qu'on vient de dire à sa maison.
import { note, sonsActives } from '../sons'
import type { Constellation } from './etoiles'
import { heureSiderale, horizon, laPlusBelle, lune, milieu, projeter, quelCiel } from './voute'

const COULEURS = ['#cddcff', '#ffffff', '#ffeac6', '#ffcf9e']
const adoucir = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
const sortir = (t: number) => 1 - (1 - t) ** 3
const borne = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
/** L'écart entre deux directions, par le plus court (-180 à 180). */
const ecart = (de: number, a: number) => ((a - de + 540) % 360) - 180
type Point = { x: number; y: number }

export type CielPose = { constellation: string; vers: number; haut: number; quand: Date; enDirect: boolean }
type Vol = { de: Point; a: Point; courbe: number; debut: number; duree: number; fini: () => void }

export class Moteur {
  private g: CanvasRenderingContext2D
  private L = 0
  private H = 0
  private image = 0
  private etoiles: readonly number[] = []
  private constellations: readonly Constellation[] = []
  // où l'on est, l'heure du ciel, et où l'on regarde
  private lat = 47
  private sideral = 0
  private regard = { vers: 160, haut: 42 }
  private elan = { vers: 0, haut: 0 }
  private voyage: { debut: number; duree: number; lat: [number, number]; sideral: [number, number]; vers: [number, number]; haut: [number, number] } | null = null
  private avant: Float32Array = new Float32Array(0)
  private quand = new Date()
  private principale: Constellation | null = null
  private dessin = 0 // quand les traits ont commencé (0 : pas encore)
  private pose = false
  private dernier = 0
  private tenu = false
  /** ce qu'il y a sous l'étoile dorée, le temps que le ciel file */
  private tampon: HTMLCanvasElement | null = null
  private dessous: { x: number; y: number; l: number; h: number } | null = null
  // l'étoile dorée, en pixels
  private or: Point | null = null
  private vol: Vol | null = null
  private poussiere: { x: number; y: number; vx: number; vy: number; ne: number; vie: number }[] = []
  private rondes: { x: number; y: number; ne: number; c: string }[] = []
  /** le bas des textes : au-dessus, les étoiles s'effacent (une étoile au bout d'un mot se lit comme un point) */
  sousLesTextes = 0
  /** à quelle hauteur de l'écran on regarde (0 en haut, 1 en bas) */
  centre = 0.44
  /** plus le ciel est calme, moins il éclaire (les scènes où il n'est qu'un décor) */
  force = 0.5
  private forceVue = 0

  constructor(private c: HTMLCanvasElement, private calme: boolean) {
    this.g = c.getContext('2d')!
    this.mesurer()
    this.sideral = heureSiderale(new Date(), 2)
  }

  async charger() {
    const d = await import('./etoiles')
    this.etoiles = d.ETOILES
    this.constellations = d.CONSTELLATIONS
    this.avant = new Float32Array((d.ETOILES.length / 4) * 2).fill(NaN)
  }

  mesurer() {
    const r = this.c.getBoundingClientRect()
    const k = Math.min(2, window.devicePixelRatio || 1)
    this.L = this.c.offsetWidth || r.width
    this.H = this.c.offsetHeight || r.height
    this.c.width = Math.round(this.L * k)
    this.c.height = Math.round(this.H * k)
    this.g.setTransform(k, 0, 0, k, 0, 0)
    this.avant.fill(NaN)
  }

  partir() {
    const tour = (t: number) => {
      this.image = requestAnimationFrame(tour)
      // posé et sans personne dessus : une image sur deux suffit (la batterie)
      if (this.dernier && !this.voyage && !this.tenu && !this.vol && !this.poussiere.length && t - this.dernier < 30) return
      this.peindre(t, Math.min(60, t - (this.dernier || t)))
      this.dernier = t
    }
    this.image = requestAnimationFrame(tour)
  }
  arreter() {
    cancelAnimationFrame(this.image)
  }

  /** Le ciel d'ici : la voûte y va en filant, puis s'arrête et se dessine. */
  placer(lat: number, lon: number, deja = false): CielPose | null {
    const { quand, enDirect } = quelCiel(new Date(), lat, lon)
    const sid = heureSiderale(quand, lon)
    const m = laPlusBelle(this.constellations, lat, sid)
    this.quand = quand
    this.principale = m?.c ?? null
    const vise = { vers: m?.vers ?? 180, haut: borne(m?.haut ?? 45, 28, 66) }
    this.pose = false
    this.dessin = 0
    this.elan = { vers: 0, haut: 0 }
    if (this.calme || deja) {
      this.lat = lat
      this.sideral = sid
      this.regard = vise
      this.avant.fill(NaN)
      this.poser(performance.now())
    } else {
      // la voûte file toujours dans le bon sens (d'est en ouest), d'au moins un tiers de tour
      const de = this.sideral
      let a = de + ((((sid - de) % 360) + 360) % 360)
      if (a - de < 130) a += 360
      this.voyage = {
        debut: performance.now(), duree: 3600, lat: [this.lat, lat], sideral: [de, a],
        vers: [this.regard.vers, this.regard.vers + ecart(this.regard.vers, vise.vers)], haut: [this.regard.haut, vise.haut],
      }
    }
    return m ? { constellation: m.c.nom, vers: m.vers, haut: m.haut, quand, enDirect } : null
  }
  private poser(t: number) {
    this.voyage = null
    this.pose = true
    this.dessin = t
    if (sonsActives() && !this.calme) [0, 1, 2, 3, 4].forEach((i) => note(i, i * 0.24, 0.09))
  }

  // ───── le doigt : on regarde autour de soi ─────
  tenir() { this.tenu = true; this.elan = { vers: 0, haut: 0 } }
  glisser(dx: number, dy: number) {
    if (!this.pose) return
    const k = 57.3 / this.echelle
    const d = { vers: (-dx * k) / Math.max(0.35, Math.cos((this.regard.haut * Math.PI) / 180)), haut: dy * k }
    this.elan = { vers: this.elan.vers * 0.6 + d.vers * 0.4, haut: this.elan.haut * 0.6 + d.haut * 0.4 }
    this.tourner(d)
  }
  private tourner(d: { vers: number; haut: number }) {
    this.regard = { vers: (this.regard.vers + d.vers + 360) % 360, haut: borne(this.regard.haut + d.haut, 16, 78) }
  }
  lacher() { this.tenu = false }
  /** Toucher une étoile : elle répond d'une note, plus aiguë quand elle est haute. */
  toucher(x: number, y: number): boolean {
    if (!this.pose) return false
    let mieux = -1, d0 = 30
    for (let i = 0; i < this.avant.length / 2; i++) {
      const d = Math.hypot(this.avant[2 * i] - x, this.avant[2 * i + 1] - y) + this.etoiles[4 * i + 2] * 0.25
      if (d < d0) (mieux = i, d0 = d)
    }
    if (mieux < 0) return false
    this.rondes.push({ x: this.avant[2 * mieux], y: this.avant[2 * mieux + 1], ne: performance.now(), c: COULEURS[this.etoiles[4 * mieux + 3]] })
    note(Math.round(8 * (1 - borne(y / this.H, 0, 1))), 0, 0.16)
    return true
  }

  // ───── l'étoile dorée ─────
  /** Elle monte de la maison jusqu'à sa place, ou redescend d'où elle est. */
  envoler(de: Point | null, a: Point, courbe: number, duree: number): Promise<void> {
    const depart = de ?? this.or ?? a
    if (this.calme) {
      this.or = a
      return Promise.resolve()
    }
    return new Promise((fini) => { this.vol = { de: depart, a, courbe, debut: performance.now(), duree, fini } })
  }
  /** La Lune à l'écran, si on la voit (l'étoile dorée ne se pose pas devant). */
  ouLune(): Point | null {
    const m = lune(this.quand)
    const p = this.ecran(m.ra, m.dec)
    return p && p.haut > 0 ? { x: p.x, y: p.y } : null
  }
  placerOr(p: Point | null) { this.or = p; this.vol = null }
  /** Une gerbe de lumière, là où elle se pose. */
  eclater(p: Point, n = 26) {
    if (this.calme) return
    const t = performance.now()
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 130
      this.poussiere.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, ne: t, vie: 600 + Math.random() * 700 })
    }
  }

  private get echelle() { return Math.min(this.L, 460, this.H * (this.H < 640 ? 0.43 : 0.56)) * 0.74 }
  private ecran(ra: number, dec: number): (Point & { haut: number }) | null {
    const h = horizon(ra, dec, this.lat, this.sideral)
    if (h.haut < -3) return null
    const p = projeter(h, this.regard)
    return p && { x: this.L / 2 + p.x * this.echelle, y: this.H * this.centre + p.y * this.echelle, haut: h.haut }
  }
  /** Les textes en haut et l'horizon en bas : les étoiles y pâlissent. */
  private clarte(p: { y: number; haut: number }) {
    return borne((p.haut + 2) / 9, 0, 1) * (this.sousLesTextes ? borne((p.y - this.sousLesTextes + 30) / 50, 0.2, 1) : 1)
  }
  /** Les traits et les noms, eux, disparaissent tout à fait sous les textes. */
  private clarteTrait(p: { y: number; haut: number }) {
    return borne((p.haut + 2) / 9, 0, 1) * borne((p.y - this.sousLesTextes - 6) / 26, 0, 1)
  }

  private peindre(t: number, dt: number) {
    const { g, L, H } = this
    this.forceVue += (this.force - this.forceVue) * Math.min(1, dt / 420)
    let vitesse = 0
    const v = this.voyage
    if (v) {
      const u = borne((t - v.debut) / v.duree, 0, 1), e = adoucir(u)
      const mix = ([a, b]: [number, number]) => a + (b - a) * e
      const avant = this.sideral
      this.lat = mix(v.lat)
      this.sideral = mix(v.sideral)
      this.regard = { vers: (mix(v.vers) + 360) % 360, haut: mix(v.haut) }
      vitesse = Math.abs(this.sideral - avant) / Math.max(1, dt)
      if (u >= 1) this.poser(t)
    } else if (!this.pose) this.sideral += dt * 0.0011
    else if (!this.tenu && (Math.abs(this.elan.vers) > 0.004 || Math.abs(this.elan.haut) > 0.004)) {
      this.tourner(this.elan)
      this.elan = { vers: this.elan.vers * 0.94, haut: this.elan.haut * 0.94 }
    }

    // les traînées : l'image d'avant s'efface lentement quand le ciel file, d'un coup sinon
    const file = vitesse > 0.012
    const d = this.dessous
    this.dessous = null
    if (d && file) {
      g.clearRect(d.x, d.y, d.l, d.h)
      g.drawImage(this.tampon!, d.x, d.y, d.l, d.h)
    }
    if (file) {
      g.globalCompositeOperation = 'destination-out'
      // une longue pose : plus il file, plus la traînée dure (en temps, pas en images : pareil sur tous les iPhone)
      g.fillStyle = `rgba(0,0,0,${1 - Math.exp(-dt / borne(vitesse * 4200, 60, 620))})`
      g.fillRect(0, 0, L, H)
      g.globalCompositeOperation = 'source-over'
    } else g.clearRect(0, 0, L, H)

    // les étoiles, par paquets de même couleur et de même taille (quelques tracés, pas mille)
    const n = this.etoiles.length / 4
    g.lineCap = 'round'
    const paquets = new Map<string, { p: Path2D; c: string; a: number; r: number }>()
    for (let i = 0; i < n; i++) {
      const mag = this.etoiles[4 * i + 2] / 10
      const p = this.ecran(this.etoiles[4 * i] / 100, this.etoiles[4 * i + 1] / 100)
      const dehors = !p || p.x < -40 || p.x > L + 40 || p.y < -40 || p.y > H + 40
      const x0 = this.avant[2 * i], y0 = this.avant[2 * i + 1]
      this.avant[2 * i] = dehors ? NaN : p.x
      this.avant[2 * i + 1] = dehors ? NaN : p.y
      if (dehors) continue
      const vif = i < 70 && !file && !this.calme ? 0.78 + 0.22 * Math.sin(t / (260 + (i % 9) * 70) + i * 1.7) : 1
      const a = Math.round(borne(1.12 - mag * 0.17, 0.26, 1) * this.clarte(p) * vif * 8) / 8
      if (a <= 0) continue
      const r = borne(2.75 - mag * 0.46, 0.62, 3.1), rr = Math.round(r * 2.5) / 2.5
      const cle = `${this.etoiles[4 * i + 3]}|${a}|${rr}`
      let q = paquets.get(cle)
      if (!q) paquets.set(cle, (q = { p: new Path2D(), c: COULEURS[this.etoiles[4 * i + 3]], a, r: rr }))
      if (file && !Number.isNaN(x0) && Math.hypot(p.x - x0, p.y - y0) < 90) {
        q.p.moveTo(x0, y0)
        q.p.lineTo(p.x, p.y)
      } else {
        q.p.moveTo(p.x + rr, p.y)
        q.p.arc(p.x, p.y, rr, 0, 7)
      }
    }
    for (const q of paquets.values()) {
      g.globalAlpha = q.a * this.forceVue
      if (file) {
        g.strokeStyle = q.c
        g.lineWidth = q.r * 1.25
        g.stroke(q.p)
      } else {
        g.fillStyle = q.c
        g.fill(q.p)
      }
    }
    // les plus brillantes ont un halo
    if (!file) for (let i = 0; i < Math.min(n, 16); i++) {
      const x = this.avant[2 * i], y = this.avant[2 * i + 1]
      if (Number.isNaN(x)) continue
      this.lueur(x, y, 15 - i * 0.5, COULEURS[this.etoiles[4 * i + 3]], 0.34 * this.forceVue * (this.sousLesTextes && y < this.sousLesTextes ? 0.2 : 1))
    }
    g.globalAlpha = 1
    if (this.pose) {
      this.peindreLune()
      this.peindreTraits(t)
    }
    this.peindreRondes(t)
    this.peindreOr(t, dt, file)
  }

  private lueur(x: number, y: number, r: number, c: string, a: number) {
    const { g } = this
    const d = g.createRadialGradient(x, y, 0, x, y, r)
    d.addColorStop(0, c)
    d.addColorStop(1, `${c}00`)
    g.globalAlpha = a
    g.fillStyle = d
    g.fillRect(x - r, y - r, 2 * r, 2 * r)
    g.globalAlpha = 1
  }

  private peindreLune() {
    const m = lune(this.quand)
    const p = this.ecran(m.ra, m.dec)
    if (!p || p.haut < 0) return
    const { g } = this
    const r = 13, a = this.clarte(p) * this.forceVue
    if (a < 0.05) return
    this.lueur(p.x, p.y, 58, '#fff3d6', 0.42 * a * (0.35 + 0.65 * m.part))
    g.save()
    g.globalAlpha = a
    g.translate(p.x, p.y)
    // penchée comme le Soleil l'éclaire, à peu près : la part éclairée est du côté où il se couche ou se lève
    g.rotate((m.croit ? 1 : -1) * 0.5)
    g.fillStyle = '#5b4a9c'
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill()
    const s = m.croit ? 1 : -1
    const l = r * (1 - 2 * m.part)
    g.fillStyle = '#fff6df'
    g.beginPath()
    g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, s < 0)
    g.ellipse(0, 0, Math.abs(l), r, 0, Math.PI / 2, -Math.PI / 2, s > 0 ? l > 0 : l < 0)
    g.fill()
    g.globalAlpha = a * 0.16
    g.fillStyle = '#8a7a5a'
    for (const [x, y, q] of [[-3, -4, 3], [4, 1, 2.4], [-1, 5, 2]]) { g.beginPath(); g.arc(x, y, q, 0, 7); g.fill() }
    g.restore()
  }

  private peindreTraits(t: number) {
    const { g } = this
    const age = t - this.dessin
    for (const c of this.constellations) {
      const elle = c === this.principale
      // d'abord la plus belle, trait par trait ; ses voisines ensuite, à peine
      const u = this.calme ? 1 : elle ? borne(age / 1700, 0, 1) : borne((age - 1500) / 1400, 0, 1)
      if (!u) continue
      const pts = c.lignes.map((l) => {
        const r: ((Point & { haut: number }) | null)[] = []
        for (let i = 0; i < l.length; i += 2) r.push(this.ecran(l[i] / 100, l[i + 1] / 100))
        return r
      })
      const total = pts.reduce((k, l) => k + l.length - 1, 0)
      let k = 0
      let bas = 0, x0 = 1e9, x1 = -1e9
      g.strokeStyle = elle ? '#ffdf9c' : '#d9c8ff'
      g.lineWidth = elle ? 1.7 : 1
      for (const l of pts) for (let i = 1; i < l.length; i++, k++) {
        const a = l[i - 1], b = l[i]
        if (!a || !b || Math.hypot(a.x - b.x, a.y - b.y) > this.L) continue
        const w = borne(u * total - k, 0, 1)
        if (!w) continue
        g.globalAlpha = (elle ? 0.85 : 0.22) * Math.min(this.clarteTrait(a), this.clarteTrait(b)) * this.forceVue
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(a.x + (b.x - a.x) * w, a.y + (b.y - a.y) * w); g.stroke()
        bas = Math.max(bas, a.y, b.y); x0 = Math.min(x0, a.x, b.x); x1 = Math.max(x1, a.x, b.x)
      }
      if (u < 1 || !bas || c.rang < 3) continue
      const m = milieu(c)
      const p = this.ecran(m.ra, m.dec)
      if (!p || p.x < 42 || p.x > this.L - 42) continue
      const nom = c.nom.replace(/^(le|la|les) /, '').replace(/^l’/, '')
      g.globalAlpha = (elle ? 0.95 : 0.5) * (elle ? 1 : this.clarteTrait(p)) * this.forceVue * (this.calme ? 1 : borne((age - (elle ? 1700 : 2900)) / 500, 0, 1))
      g.fillStyle = elle ? '#ffe6b0' : '#e3d8ff'
      g.font = `${elle ? 600 : 500} ${elle ? 16 : 11.5}px 'Fredoka Variable', system-ui, sans-serif`
      g.textAlign = 'center'
      g.fillText(nom, elle ? borne((x0 + x1) / 2, 60, this.L - 60) : p.x, elle ? bas + 24 : p.y)
    }
    g.globalAlpha = 1
  }

  private peindreRondes(t: number) {
    const { g } = this
    this.rondes = this.rondes.filter((r) => t - r.ne < 700)
    for (const r of this.rondes) {
      const u = (t - r.ne) / 700
      g.globalAlpha = 1 - u
      g.strokeStyle = r.c
      g.lineWidth = 1.6
      g.beginPath(); g.arc(r.x, r.y, 4 + sortir(u) * 24, 0, 7); g.stroke()
      this.lueur(r.x, r.y, 22, r.c, 0.6 * (1 - u))
    }
    g.globalAlpha = 1
  }

  /** Quand le ciel file, l'image d'avant reste en partie : la lueur de l'étoile dorée, posée au même endroit, s'ajouterait
   *  à elle-même (un disque jaune). On garde ce qu'il y a dessous, et l'image suivante le remet avant de continuer. */
  private garderDessous(o: Point) {
    const k = this.c.width / Math.max(1, this.L), r = 50
    const x = Math.max(0, Math.round((o.x - r) * k)), y = Math.max(0, Math.round((o.y - r) * k)), l = Math.min(this.c.width - x, Math.round(2 * r * k)), h = Math.min(this.c.height - y, Math.round(2 * r * k))
    if (l <= 0 || h <= 0) return
    const c = (this.tampon ??= document.createElement('canvas'))
    if (c.width !== l || c.height !== h) { c.width = l; c.height = h }
    const g = c.getContext('2d')!
    g.clearRect(0, 0, l, h)
    g.drawImage(this.c, x, y, l, h, 0, 0, l, h)
    this.dessous = { x: x / k, y: y / k, l: l / k, h: h / k }
  }

  private peindreOr(t: number, dt: number, file: boolean) {
    const { g } = this
    const v = this.vol
    if (v) {
      const u = borne((t - v.debut) / v.duree, 0, 1), e = adoucir(u)
      const m = { x: (v.de.x + v.a.x) / 2 + v.courbe, y: Math.min(v.de.y, v.a.y) - Math.abs(v.courbe) * 0.2 + Math.abs(v.de.y - v.a.y) * 0.25 }
      const p = { x: (1 - e) ** 2 * v.de.x + 2 * e * (1 - e) * m.x + e * e * v.a.x, y: (1 - e) ** 2 * v.de.y + 2 * e * (1 - e) * m.y + e * e * v.a.y }
      // sa traînée de poussière
      for (let i = 0; i < 2; i++) this.poussiere.push({ x: p.x + (Math.random() - 0.5) * 6, y: p.y + (Math.random() - 0.5) * 6, vx: (Math.random() - 0.5) * 22, vy: 8 + Math.random() * 26, ne: t, vie: 420 + Math.random() * 620 })
      this.or = p
      if (u >= 1) {
        this.vol = null
        v.fini()
      }
    }
    this.poussiere = this.poussiere.filter((p) => t - p.ne < p.vie)
    g.fillStyle = '#ffe3a3'
    for (const p of this.poussiere) {
      p.x += (p.vx * dt) / 1000
      p.y += (p.vy * dt) / 1000
      p.vx *= 0.97
      const u = 1 - (t - p.ne) / p.vie
      g.globalAlpha = u * 0.9
      g.beginPath(); g.arc(p.x, p.y, 0.5 + u * 1.7, 0, 7); g.fill()
    }
    g.globalAlpha = 1
    const o = this.or
    if (!o) return
    const bat = this.calme ? 1 : 0.88 + 0.12 * Math.sin(t / 420)
    if (file) this.garderDessous(o)
    this.lueur(o.x, o.y, 46 * bat, '#ffc863', 0.5)
    this.lueur(o.x, o.y, 17, '#fff2cc', 0.95)
    g.save()
    g.translate(o.x, o.y)
    if (!this.calme) g.rotate(Math.sin(t / 1700) * 0.12)
    g.fillStyle = '#fff8e2'
    g.beginPath()
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4, r = i % 2 ? 2.7 : (i % 4 ? 10 : 14) * bat
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    g.closePath(); g.fill()
    g.restore()
  }
}
