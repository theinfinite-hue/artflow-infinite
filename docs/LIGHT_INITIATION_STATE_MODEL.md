# L.I.G.H.T. initiation — state model and implementation boundary

## Reversible product assumptions

To keep implementation moving without silently closing open product decisions:

- **Phase B means 8 particles per second**, not eight particles for the entire 314-second phase. This is the most coherent reading beside the adjacent per-second rates; the phase configuration remains replaceable.
- **The four directions are North, South, East, and West (N/S/E/W).** This records the likely intended interpretation of the original shorthand and can be changed without changing scheduler identity.
- **Charging triggers initiation once.** Unplugging after the initial trigger does not reset or pause the field. The app owns pause/resume.
- **Shaping may begin before the readiness cue.** Readiness is an invitation, not a lock or mandatory wait.
- Unsupported power detection must show a clear manual-start affordance; it must never pretend a charging event was detected.

## State transitions

```text
idle --charger/manual--> triggering --burst complete--> emitting
emitting --density threshold reached--> ready
emitting/ready --pause--> paused --resume--> emitting/ready
emitting/ready/paused --begin shaping--> shaping
```

The trigger is accepted once per controller instance. The initial burst is represented by a 1.2-second deterministic transition window for the UI animation. The scheduler begins emission only after that window completes.

## Particle phases

Each phase lasts 314,000 ms and the sequence repeats:

| Phase | Rate | Relative size | Color treatment |
|---|---:|---:|---|
| A | 10/sec | 1.00 | white |
| B | 8/sec | 1.25 | violet |
| C | 10/sec | 1.10 | distinct per-particle colors |

The scheduler reports deterministic batches and sequence numbers; the renderer remains responsible for deriving actual per-particle color values. Phase configuration is injectable so later visual calibration does not require changing state-machine logic.

## Bounded work and readiness

The scheduler never stores or queues particle objects. The caller supplies the current active particle count and a viewport-derived capacity. Each update emits no more than the remaining capacity; excess due emissions are counted as dropped rather than accumulated as an unbounded backlog.

Readiness is a tunable density ratio against the supplied visible capacity. The initial default is 72% of capacity, not a fixed global particle count. Device/viewport profiling should tune the capacity and ratio before treating the default as final.

## Power detection

- Android uses a small Capacitor plugin around the sticky `ACTION_BATTERY_CHANGED` broadcast. It observes only while the app is foregrounded and requires no runtime permission.
- Browsers use `navigator.getBattery()` only when available.
- If neither source is supported, the adapter returns `supported: false`; the presentation layer must offer manual start.
- Charger removal is informational only after the one-time trigger.

## Scope status

This increment establishes the deterministic scheduler, power adapter, Android charging bridge, and automated tests. It does **not** yet claim the initiation screen, 3D particle-field presentation, pinch-to-compass shaping, persistence/re-entry, or real-device charging behavior are complete. Those are the next implementation slices and must reuse the existing VisualEngine and shared particle population rather than creating a second renderer or animation loop.
