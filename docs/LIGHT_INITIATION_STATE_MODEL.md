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

The scheduler reports deterministic batches and sequence numbers. The shared swarm field applies white, violet, and deterministic per-particle HSL colors from those batches. Phase configuration is injectable so later visual calibration does not require changing state-machine logic.

## Bounded work and readiness

The scheduler never stores or queues particle objects. The caller supplies the current active particle count and a viewport-derived capacity. Each update emits no more than the remaining capacity; excess due emissions are counted as dropped rather than accumulated as an unbounded backlog.

Readiness is a tunable density ratio against the supplied visible capacity. The initiation screen currently supplies a capacity of 1,800 particles and a 72% readiness ratio (1,296 active particles). The shared swarm renderer has a hard limit of 2,048 particles. The field recycles slots after 180 seconds so the three-phase cycle can continue without unbounded geometry growth. Device/viewport profiling should tune capacity, lifetime, and ratio before treating these defaults as final.

## Power detection

- Android uses a small Capacitor plugin around the sticky `ACTION_BATTERY_CHANGED` broadcast. It observes only while the app is foregrounded and requires no runtime permission.
- Browsers use `navigator.getBattery()` only when available.
- If neither source is supported, the adapter returns `supported: false`; the presentation layer must offer manual start.
- Charger removal is informational only after the one-time trigger.

## Scope status

Implemented in the current stacked increments:

- Deterministic three-phase scheduler and native/browser/manual power detection.
- Minimal charger-initiation screen, three-jump trigger animation, and transition burst.
- Fixed-capacity 3D field attached to the existing `ParticleSwarmController`, `ParticleSwarmRenderer`, and single `VisualEngine` frame loop.
- Bounded slot recycling, phase colors/sizes, density readiness cue, pause/resume, and early shaping without clearing the field.
- Two-touch pinch travel mapped to North, South, East, and West; accessible directional buttons use the same mapping.
- Progressive four-lobe volumetric emergence around a bright central particle core, with a surrounding 3D lattice. Orbit rotation becomes available after all four directions are shaped.

Still not complete or device-verified:

- Persisted formation identity and reliable re-entry after process death/reboot.
- Physical charger event testing across Android versions, low-power/thermal behavior, reduced-motion review, and frame-time profiling on representative phones.
- Fine-tuning the reference geometry, explicit connection/negative-space authoring, and visual review from all 360-degree angles.

The next implementation slice should add stable persistence/re-entry and device/performance verification to this same shared particle population and renderer. Do not create a second renderer or animation loop.


## Compass gesture contract

A shaping pinch uses two touch pointers. Both fingers must move, the centroid must travel at least 18 CSS pixels, and the distance between the fingers must change by at least 6%. The dominant centroid axis chooses the direction: up = North, down = South, right = East, left = West. A gesture emits one direction event and then resets on release/cancel. A stationary pinch or a two-finger translation without pinching is deliberately not assigned an arbitrary direction.

The accessible N/S/E/W buttons call the same field-shaping method. The first meaningful direction input transitions the scheduler into shaping and freezes particle lifetimes; existing particles remain available while the other three lobes are formed. After all four directions are shaped, orbit rotation is enabled.

Each directional group is drawn from the shared population into a curved volumetric lobe around a bright central nucleus. The unshaped population remains distributed in a lightly perturbed 3D lattice, preserving visible gaps between the four lobes.


## Persistence and re-entry

The scheduler and particle field expose versioned `toJSON()` / `fromJSON()` snapshots. The field snapshot retains a stable `formationId`, active slot positions, age/lifetime state, phase appearance, direction assignments, compass progress, and scheduler counters. The app checkpoints to the local device's `localStorage` every 15 seconds and on shaping, pause/resume, visibility changes, and page teardown.

When the app is backgrounded during emergence, the scheduler pauses and the field is checkpointed. Returning to the app resumes the saved workspace without requiring another charger connection. A user-paused or shaping field remains paused/shaping after re-entry. Invalid or version-incompatible snapshots are rejected before restoration; the app clears the damaged snapshot and rebuilds a fresh field rather than loading partially corrupted particle state.

Persistence is local to the device. If browser storage is unavailable or quota-limited, the current session still works, but cross-process/reboot restoration cannot be guaranteed.
