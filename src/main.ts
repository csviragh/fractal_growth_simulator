import './style.css'
import { DlaSimulator } from './dla'
import { clearCanvas, drawParticle, drawParticles } from './render'

const GRID = 320
const CELL = 2
const CANVAS = GRID * CELL

const app = document.querySelector<HTMLDivElement>('#app')!
app.innerHTML = `
  <div class="shell">
    <header class="header">
      <div class="brand">
        <span class="brand-mark" aria-hidden="true"></span>
        <h1>Fractal Growth</h1>
      </div>
      <p class="tagline">2D Diffusion-Limited Aggregation (DLA)</p>
    </header>

    <main class="layout">
      <section class="stage" aria-label="Simulation canvas">
        <canvas id="canvas" width="${CANVAS}" height="${CANVAS}"></canvas>
        <div class="stats" id="stats">0 particles</div>
      </section>

      <aside class="controls" aria-label="Simulation controls">
        <label class="field">
          <span>Seed</span>
          <input id="seed" type="number" min="0" step="1" value="42" />
        </label>

        <label class="field">
          <span>Stickiness <em id="stickiness-val">0.85</em></span>
          <input id="stickiness" type="range" min="0.05" max="1" step="0.05" value="0.85" />
        </label>

        <label class="field">
          <span>Max particles <em id="max-val">4000</em></span>
          <input id="maxParticles" type="range" min="200" max="12000" step="100" value="4000" />
        </label>

        <label class="field">
          <span>Speed <em id="speed-val">40</em></span>
          <input id="speed" type="range" min="1" max="200" step="1" value="40" />
        </label>

        <label class="toggle">
          <input id="colorByAge" type="checkbox" checked />
          <span>Color by age</span>
        </label>

        <div class="actions">
          <button id="pause" type="button">Pause</button>
          <button id="reset" type="button" class="primary">Reset</button>
        </div>

        <p class="hint">
          Walkers diffuse from a ring around the cluster and stick on contact.
          Higher stickiness grows bushier dendrites; lower stickiness fills in denser branches.
        </p>
      </aside>
    </main>
  </div>
`

const canvas = document.querySelector<HTMLCanvasElement>('#canvas')!
const ctx = canvas.getContext('2d')!
const statsEl = document.querySelector<HTMLDivElement>('#stats')!
const seedInput = document.querySelector<HTMLInputElement>('#seed')!
const stickinessInput = document.querySelector<HTMLInputElement>('#stickiness')!
const stickinessVal = document.querySelector<HTMLElement>('#stickiness-val')!
const maxInput = document.querySelector<HTMLInputElement>('#maxParticles')!
const maxVal = document.querySelector<HTMLElement>('#max-val')!
const speedInput = document.querySelector<HTMLInputElement>('#speed')!
const speedVal = document.querySelector<HTMLElement>('#speed-val')!
const colorByAgeInput = document.querySelector<HTMLInputElement>('#colorByAge')!
const pauseBtn = document.querySelector<HTMLButtonElement>('#pause')!
const resetBtn = document.querySelector<HTMLButtonElement>('#reset')!

let sim = new DlaSimulator({
  size: GRID,
  stickiness: Number(stickinessInput.value),
  maxParticles: Number(maxInput.value),
  seed: Number(seedInput.value) || 0,
})

function renderOptions() {
  return {
    colorByAge: colorByAgeInput.checked,
    maxAge: Math.max(sim.count, Number(maxInput.value)),
    cellSize: CELL,
  }
}

function fullRedraw(): void {
  clearCanvas(ctx, CANVAS, CANVAS)
  drawParticles(ctx, sim.particles, renderOptions())
  updateStats()
}

function updateStats(): void {
  const status = sim.complete ? ' · done' : sim.running ? '' : ' · paused'
  statsEl.textContent = `${sim.count.toLocaleString()} / ${sim.maxParticles.toLocaleString()} particles${status}`
}

function syncLabels(): void {
  stickinessVal.textContent = Number(stickinessInput.value).toFixed(2)
  maxVal.textContent = maxInput.value
  speedVal.textContent = speedInput.value
}

function hardReset(): void {
  sim = new DlaSimulator({
    size: GRID,
    stickiness: Number(stickinessInput.value),
    maxParticles: Number(maxInput.value),
    seed: Number(seedInput.value) || 0,
  })
  pauseBtn.textContent = 'Pause'
  fullRedraw()
}

stickinessInput.addEventListener('input', () => {
  syncLabels()
  sim.stickiness = Number(stickinessInput.value)
})

maxInput.addEventListener('input', () => {
  syncLabels()
  sim.maxParticles = Number(maxInput.value)
  if (sim.complete && sim.count < sim.maxParticles) {
    sim.running = true
    pauseBtn.textContent = 'Pause'
  }
  updateStats()
})

speedInput.addEventListener('input', syncLabels)

colorByAgeInput.addEventListener('change', fullRedraw)

pauseBtn.addEventListener('click', () => {
  if (sim.complete) return
  sim.running = !sim.running
  pauseBtn.textContent = sim.running ? 'Pause' : 'Resume'
  updateStats()
})

resetBtn.addEventListener('click', hardReset)

seedInput.addEventListener('change', hardReset)

let needsAgeRepaint = false

function frame(): void {
  if (sim.running && !sim.complete) {
    // Budget scales with speed: each unit ≈ ~80 walk steps
    const budget = Number(speedInput.value) * 80
    const newly = sim.step(budget)
    const opts = renderOptions()

    if (opts.colorByAge && newly.length > 0) {
      // Newest particles shift the age scale — cheap periodic full redraw
      needsAgeRepaint = true
    }

    for (const p of newly) {
      drawParticle(ctx, p, opts)
    }

    if (needsAgeRepaint && sim.count % 80 === 0) {
      fullRedraw()
      needsAgeRepaint = false
    } else {
      updateStats()
    }

    if (sim.complete) {
      pauseBtn.textContent = 'Done'
      fullRedraw()
    }
  }
  requestAnimationFrame(frame)
}

syncLabels()
fullRedraw()
requestAnimationFrame(frame)
