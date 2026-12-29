# Particle Interface Research & Experiment Protocol

**Purpose:** Make particle-native interface research independently reproducible and safe to co-develop. This protocol separates published findings from transfer hypotheses and measured ArtFlow results.

## Evidence labels

Every proposal, pull request, benchmark, and research note must label claims as one of:

- **Published evidence:** what the cited source directly reports.
- **Transfer hypothesis:** why that result might apply to ArtFlow.
- **Implementation observation:** behavior observed in the project, with commit and test context.
- **Measured result:** quantified outcome from a reproducible experiment.
- **Unverified idea:** plausible direction with no supporting measurement yet.

A cited paper does not validate an ArtFlow implementation merely because the concepts sound related.

## Attributed research map

| Research area | Primary source | Appropriate transfer hypothesis | Explicit limit |
|---|---|---|---|
| Wave-optical prime encoding | Petersen et al. (2019), *Simple Wave-Optical Superpositions as Prime Number Sieves*, [DOI 10.1103/PhysRevLett.122.090201](https://doi.org/10.1103/PhysRevLett.122.090201) | Prime/modular point sets may offer candidate spatial spectra and phase patterns | Does not establish better legibility, touch accuracy, or swarm coordination |
| UAV light-show planning | Huang et al. (2021), *On Unmanned Aerial Vehicles Light Show Systems*, [DOI 10.3390/app11167687](https://doi.org/10.3390/app11167687) | Assignment and trajectory planning may reduce crossing artifacts during morphs | A screen swarm may not need full multi-agent assignment |
| Multi-agent formation control | Chen et al. (2023), *A Survey of An Intelligent Multi-Agent Formation Control*, [DOI 10.3390/app13105934](https://doi.org/10.3390/app13105934) | Compare local, position-based, and behavior-based coordination strategies | A survey is not a performance result for this renderer |
| Graph-wave swarm interaction | Origane & Kurabayashi (2022), *Wave-Type Interaction within a Robotic Swarm System*, [DOI 10.3390/sym14081578](https://doi.org/10.3390/sym14081578) | Local graph coupling may coordinate waves and estimate collective geometry | Does not prove graph coupling beats direct target springs |
| Mean-field swarm models | Elamvazhuthi & Berman (2020), *Mean-field models in swarm robotics: a survey*, [DOI 10.1088/1748-3190/ab49a4](https://doi.org/10.1088/1748-3190/ab49a4) | Coarse density guidance may reduce global per-particle work at scale | Must be profiled against the current typed-array controller |

## Required null hypotheses and baselines

No candidate is assumed superior in advance. Unless the experiment makes a documented case otherwise, compare against:

1. Stable index-to-target mapping with direct spring convergence.
2. Regular grid formation.
3. Poisson-disk distribution.
4. Seeded random distribution.

Prime-derived layouts, graph waves, dynamic assignment, and mean-field density guidance are candidates—not defaults. Keep particle count, device, viewport, target formations, time budget, and random seed matched across comparisons.

## Standard experiment procedure

1. Record the exact source commit and experiment implementation version.
2. State the question, transfer hypothesis, null hypothesis, and expected failure modes.
3. Fix and record particle count, seed, viewport, device-pixel ratio, target formations, controller parameters, and touch path.
4. Warm up the renderer for at least 10 seconds before measurement.
5. Record at least 30 seconds of steady-state behavior and at least 10 repeated transitions per formation pair.
6. For touch experiments, record contact coordinates, radius, impulse strength, duration, and whether the target changes during recovery.
7. Run the same experiment against the baselines.
8. Report raw observations, summary statistics, negative results, and confounders.
9. Verify keyboard-only operation, screen-reader naming, region hit areas, and reduced-motion fallback.
10. Do not merge performance claims into product documentation until another contributor can reproduce the result.

## Required measurements

| Dimension | Measurement |
|---|---|
| Formation fidelity | Target-position RMS error and final residual error |
| Convergence | Settling time and transition completion rate |
| Touch response | Peak local displacement, affected radius, recovery time |
| Continuity | Destination convergence under repeated touch and mid-transition target changes |
| Interaction | Missed activations, ambiguous overlaps, action latency |
| Readability | Human legibility rating at defined mobile/desktop viewports |
| Runtime | Frame-time median/p95, dropped frames, CPU time, memory |
| Stability | NaN/Infinity state, disconnected clusters, density variation |
| Device behavior | Thermal state, sustained frame rate, battery/power observations when available |
| Accessibility | Keyboard traversal, focus visibility, screen-reader labels, reduced-motion behavior |

## Reproducibility record

Use this minimum record for each run:

```json
{
  "experiment_id": "touch-recovery-grid-vs-graph",
  "source_commit": "full-git-sha",
  "algorithm": "direct-spring",
  "baseline": "poisson-disk",
  "seed": 104729,
  "particle_count": 1536,
  "viewport_css_px": [390, 844],
  "device_pixel_ratio": 2,
  "device": "manufacturer and model",
  "os_browser": "OS and browser versions",
  "warmup_seconds": 10,
  "measurement_seconds": 30,
  "formation_pair": ["home", "compass"],
  "touch": {
    "radius_css_px": 24,
    "strength": 110,
    "during_transition": true
  },
  "metrics": {
    "target_rms": null,
    "settling_ms": null,
    "touch_recovery_ms": null,
    "frame_ms_median": null,
    "frame_ms_p95": null,
    "dropped_frames": null,
    "memory_mb": null
  },
  "limitations": [],
  "negative_results": []
}
```

Replace every null with a measured value or explain why it could not be measured. Never fabricate missing values.

## Contribution lanes

- **Research proposal:** identify a primary source, summarize its actual finding, state a transfer hypothesis and null hypothesis, and propose a controlled baseline comparison.
- **Implementation:** change one bounded layer; preserve the shared controller and VisualEngine frame ownership; add deterministic tests.
- **Accessibility:** demonstrate keyboard, screen-reader, and reduced-motion behavior with the visual particle layer enabled and disabled.
- **Performance:** include device metadata and raw or reproducible frame-time measurements.
- **Documentation:** preserve source attribution and explicitly label evidence, hypothesis, and result.

Use the GitHub issue forms in `.github/ISSUE_TEMPLATE/` to submit research proposals and implementation contributions. Keep experiments independent and reviewable; do not add a second renderer, simulation loop, or semantic action registry.
