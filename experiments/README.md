# Particle Field Experiments

The [Living Particle Field harness](./particle-field-harness.html) is a development-only visual instrument. It is not linked from the production UI and does not alter the active renderer.

## Run locally

From the repository root:

```sh
npm install
npm run dev -- --host 0.0.0.0
```

Open `http://127.0.0.1:5173/experiments/particle-field-harness.html` in the browser on the same device.

The harness supports pointer/touch impulses, orbit/zoom, pause, reset, and a fixed-step simulation loop with bounded catch-up after tab suspension.

## Compare workload sizes

The `grid` query parameter sets both lattice dimensions (valid range 8–80). The `dpr` parameter caps device pixel ratio (valid range 0.5–2).

Examples:

- `?grid=16&dpr=1` — 256 particles, DPR cap 1
- `?grid=28&dpr=1.5` — 784 particles, DPR cap 1.5
- `?grid=40&dpr=1.5` — 1,600 particles, DPR cap 1.5
- `?grid=56&dpr=1` — 3,136 particles, DPR cap 1

## Observe · Discover · Build measurement record

For each run, record:

- device model and OS build;
- browser and version;
- grid dimension, particle count, actual DPR, viewport dimensions;
- warm-up duration and observation duration;
- displayed FPS and average frame interval;
- battery level/charging state and thermal state when available;
- whether the device was cool, warm, or thermally throttling;
- interaction used (idle, repeated impulses, orbit/zoom).

Repeat each workload at least three times under comparable conditions. Compare like-for-like runs; do not infer battery or thermal efficiency from a short desktop/browser run. The overlay is a lightweight frame-rate estimate, not a profiler or a power meter.

## Scope

This harness explores the current bounded 2D lattice with z-axis displacement. It does not establish the complete multidimensional particle grammar, organic morphology, or negative-space topology described in ArtFlow's broader direction. It does not attach particles to live LivingForms. The production mesh renderer remains unchanged until the visual and device evidence supports a safe integration.
