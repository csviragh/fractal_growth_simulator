# Fractal Growth Simulator

Interactive **2D Diffusion-Limited Aggregation (DLA)** in the browser. Particles random-walk from a ring around the cluster and stick on contact, growing a fractal dendrite in real time.

## Stack

- [Vite](https://vite.dev/) + TypeScript
- Canvas 2D rendering (no framework)

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

## Build

```bash
npm run build
npm run preview
```

## Controls

| Control | Effect |
| --- | --- |
| **Seed** | Deterministic PRNG seed (resets on change) |
| **Stickiness** | Probability a walker sticks when adjacent to the cluster |
| **Max particles** | Target cluster size |
| **Speed** | Simulation budget per frame |
| **Color by age** | Teal (old) → amber (new) |
| **Pause / Reset** | Freeze or restart with current settings |

## How it works

1. A seed particle is placed at the grid center.
2. Walkers spawn on a circle just outside the current cluster radius.
3. Each walker takes a lattice random walk until it touches an occupied neighbor.
4. With probability *stickiness*, it joins the cluster; otherwise it keeps walking.
5. Walkers that drift too far are discarded and respawned.

Lower stickiness tends to produce denser, more filled-in branches; higher stickiness favors sparse, dendritic growth.
