import { createRng } from './rng'

export type DlaParams = {
  /** Grid width/height in cells (square). */
  size: number
  /** Stick probability on contact, 0–1. */
  stickiness: number
  /** Target number of aggregated particles (including seed). */
  maxParticles: number
  /** PRNG seed. */
  seed: number
}

export type StuckParticle = {
  x: number
  y: number
  /** Attachment order, starting at 0 for the seed. */
  age: number
}

const DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]

export class DlaSimulator {
  readonly size: number
  stickiness: number
  maxParticles: number

  private occupied: Uint8Array
  private rng: () => number
  private seedValue: number
  private cx: number
  private cy: number

  /** Squared radius of farthest stuck particle from center. */
  private radiusSq = 0
  /** Active walker, or null when spawning. */
  private walker: { x: number; y: number } | null = null
  private walkSteps = 0

  particles: StuckParticle[] = []
  running = true

  constructor(params: DlaParams) {
    this.size = params.size
    this.stickiness = params.stickiness
    this.maxParticles = params.maxParticles
    this.seedValue = params.seed
    this.rng = createRng(params.seed)
    this.occupied = new Uint8Array(params.size * params.size)
    this.cx = (params.size / 2) | 0
    this.cy = (params.size / 2) | 0
    this.placeSeed()
  }

  get count(): number {
    return this.particles.length
  }

  get complete(): boolean {
    return this.particles.length >= this.maxParticles
  }

  reset(params?: Partial<DlaParams>): void {
    if (params?.size != null && params.size !== this.size) {
      throw new Error('Grid size cannot change on reset; create a new simulator.')
    }
    if (params?.stickiness != null) this.stickiness = params.stickiness
    if (params?.maxParticles != null) this.maxParticles = params.maxParticles
    if (params?.seed != null) this.seedValue = params.seed

    this.rng = createRng(this.seedValue)
    this.occupied.fill(0)
    this.particles = []
    this.radiusSq = 0
    this.walker = null
    this.walkSteps = 0
    this.running = true
    this.placeSeed()
  }

  /**
   * Advance the simulation. Returns newly stuck particles this call.
   * `budget` is roughly how many random-walk steps to spend.
   */
  step(budget: number): StuckParticle[] {
    if (!this.running || this.complete) return []

    const newlyStuck: StuckParticle[] = []
    let spent = 0

    while (spent < budget && !this.complete) {
      if (!this.walker) {
        this.spawnWalker()
        if (!this.walker) break
      }

      const w = this.walker
      const dir = DIRS[(this.rng() * 4) | 0]!
      w.x += dir[0]
      w.y += dir[1]
      this.walkSteps++
      spent++

      // Escaped far from the cluster — respawn
      const dx = w.x - this.cx
      const dy = w.y - this.cy
      const killR = Math.sqrt(this.radiusSq) + 40
      if (dx * dx + dy * dy > killR * killR || this.outOfBounds(w.x, w.y)) {
        this.walker = null
        continue
      }

      if (this.hasOccupiedNeighbor(w.x, w.y)) {
        if (this.rng() <= this.stickiness) {
          const stuck = this.stick(w.x, w.y)
          if (stuck) newlyStuck.push(stuck)
          this.walker = null
        }
        // else bounce continues from current cell
      }

      // Safety: abandon pathological long walks
      if (this.walkSteps > 50_000) {
        this.walker = null
      }
    }

    if (this.complete) this.running = false
    return newlyStuck
  }

  private placeSeed(): void {
    this.stick(this.cx, this.cy)
  }

  private stick(x: number, y: number): StuckParticle | null {
    const i = y * this.size + x
    if (this.occupied[i]) return null
    this.occupied[i] = 1
    const age = this.particles.length
    const p: StuckParticle = { x, y, age }
    this.particles.push(p)
    const dx = x - this.cx
    const dy = y - this.cy
    this.radiusSq = Math.max(this.radiusSq, dx * dx + dy * dy)
    return p
  }

  private spawnWalker(): void {
    const r = Math.max(8, Math.sqrt(this.radiusSq) + 5)
    // Cap spawn radius so we stay inside the grid
    const maxR = Math.min(r, this.size / 2 - 2)
    if (maxR < 2) {
      this.running = false
      return
    }
    const theta = this.rng() * Math.PI * 2
    const x = Math.round(this.cx + Math.cos(theta) * maxR)
    const y = Math.round(this.cy + Math.sin(theta) * maxR)
    if (this.outOfBounds(x, y) || this.occupied[y * this.size + x]) {
      this.walker = null
      return
    }
    this.walker = { x, y }
    this.walkSteps = 0
  }

  private outOfBounds(x: number, y: number): boolean {
    return x < 1 || y < 1 || x >= this.size - 1 || y >= this.size - 1
  }

  private hasOccupiedNeighbor(x: number, y: number): boolean {
    for (const [dx, dy] of DIRS) {
      const nx = x + dx
      const ny = y + dy
      if (nx < 0 || ny < 0 || nx >= this.size || ny >= this.size) continue
      if (this.occupied[ny * this.size + nx]) return true
    }
    return false
  }
}
