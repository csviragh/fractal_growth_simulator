import type { StuckParticle } from './dla'

export type RenderOptions = {
  colorByAge: boolean
  maxAge: number
  cellSize: number
}

/** Map age fraction 0–1 → teal → amber palette. */
export function ageColor(t: number): string {
  const u = Math.min(1, Math.max(0, t))
  // Deep teal (seed) → cyan → gold (newest)
  const r = Math.round(12 + u * 230)
  const g = Math.round(90 + u * 110)
  const b = Math.round(120 - u * 90)
  return `rgb(${r},${g},${b})`
}

export function clearCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void {
  ctx.fillStyle = '#0b1218'
  ctx.fillRect(0, 0, width, height)
}

export function drawParticles(
  ctx: CanvasRenderingContext2D,
  particles: readonly StuckParticle[],
  options: RenderOptions,
): void {
  const { colorByAge, maxAge, cellSize } = options
  const denom = Math.max(1, maxAge - 1)

  for (const p of particles) {
    ctx.fillStyle = colorByAge ? ageColor(p.age / denom) : '#5ec8c0'
    ctx.fillRect(p.x * cellSize, p.y * cellSize, cellSize, cellSize)
  }
}

export function drawParticle(
  ctx: CanvasRenderingContext2D,
  p: StuckParticle,
  options: RenderOptions,
): void {
  const denom = Math.max(1, options.maxAge - 1)
  ctx.fillStyle = options.colorByAge
    ? ageColor(p.age / denom)
    : '#5ec8c0'
  ctx.fillRect(p.x * options.cellSize, p.y * options.cellSize, options.cellSize, options.cellSize)
}
