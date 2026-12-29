# Particle Interface Research Notes

**Purpose:** Attribute external research that may inform ArtFlow's particle-native interface. These studies do not validate ArtFlow code; they motivate testable engineering hypotheses.

## Evidence and transfer boundary

### 1. Wave-optical prime-number encoding

**Documented source:** T. C. Petersen, M. Ceko, I. D. Svalbe, M. J. Morgan, A. I. Bishop, and D. M. Paganin (2019), “Simple Wave-Optical Superpositions as Prime Number Sieves,” Physical Review Letters 122, 090201. DOI: https://doi.org/10.1103/PhysRevLett.122.090201.

The paper encodes prime numbers in zeros and phase singularities of superposed wave fields, with related diffraction and resonator examples.

**Transfer hypothesis:** modular or prime-derived point layouts may generate distinctive spatial spectra or phase structures for particle formations.

**Does not establish:** that prime-derived layouts improve touch accuracy, interface legibility, swarm coordination, or rendering performance. Compare against regular grids, Poisson-disk distributions, and randomized controls at equal density.

### 2. Local wave interaction in robotic swarms

**Documented source:** Yuki Origane and Daisuke Kurabayashi (2022), “Wave-Type Interaction within a Robotic Swarm System for Decentralized Estimation of Global Geometric States,” Symmetry 14(8), 1578. DOI: https://doi.org/10.3390/sym14081578.

The authors study local neighbor interactions and phase dynamics related to graph-Laplacian modes, showing in simulation how wave-type interaction can help agents estimate global geometric properties from local interaction.

**Transfer hypothesis:** local graph neighborhoods and coupled phase state may support coherent particle waves or estimates of formation deformation without global per-particle coordination.

**Does not establish:** that a browser particle interface should use the same controller, or that graph coupling will outperform direct target interpolation. Benchmark stability, convergence, and frame cost first.

### 3. UAV light-show formation planning

**Documented source:** Jie Huang, Guoqing Tian, Jiancheng Zhang, and Yutao Chen (2021), “On Unmanned Aerial Vehicles Light Show Systems: Algorithms, Software and Hardware,” Applied Sciences 11(16), 7687. DOI: https://doi.org/10.3390/app11167687.

The paper describes collision-aware formation transformation, dynamic task assignment, and trajectory planning for multi-UAV light shows, including outdoor experiments.

**Transfer hypothesis:** particle-to-target assignment and dynamic reassignment may reduce crossing or trajectory conflicts when one formation morphs into another.

**Does not establish:** that full multi-agent assignment is necessary for screen particles. Start with stable index mapping and compare only when it produces measurable path crossings, density artifacts, or poor convergence.

### 4. Mean-field models in swarm robotics

**Documented source:** Karthik Elamvazhuthi and Spring Berman (2020), “Mean-field models in swarm robotics: a survey,” Bioinspiration & Biomimetics 15(1), 015001. DOI: https://doi.org/10.1088/1748-3190/ab49a4.

The survey describes macroscopic fluid approximations for coverage, task allocation, self-assembly, consensus, and environmental mapping. Such models can be independent of the number of individual agents.

**Transfer hypothesis:** density fields or coarse formation guidance may reduce expensive per-particle global calculations at high counts.

**Does not establish:** that a mean-field controller is faster or visually better in ArtFlow. Profile against the current typed-array per-particle spring model.

## Cross-study synthesis

These research areas operate at different levels and should not be collapsed into one algorithm:

- Wave optics / number theory: candidate spatial and spectral patterns.
- Graph waves / coupled oscillators: local coordination and collective state propagation.
- UAV formation planning: assignment and trajectory constraints during morphing.
- Mean-field models: coarse density guidance at scale.
- ArtFlow particle runtime: deterministic per-particle state, target convergence, pulse, and touch response.

A future hybrid may use coarse density guidance, local graph interaction, and direct particle trajectories, but each layer must justify its cost through controlled comparisons.

## Initial experiment matrix

| Question | Candidate | Baselines | Primary measurements |
|---|---|---|---|
| Do prime-derived layouts help? | Prime/modular point sets | Grid, Poisson-disk, random | Density, structure factor, legibility, hit error |
| Does graph coupling help? | Local Laplacian/oscillator coupling | Independent phase, direct spring | Coherence, stability, settling, frame time |
| Does assignment help morphing? | Dynamic particle-target assignment | Stable index mapping | Path crossings, RMS error, compute time |
| Does mean-field guidance scale? | Coarse density field | Direct particle updates | Frame time, memory, density error |
| Does touch preserve transitions? | Local damped displacement | No touch, direct target perturbation | Peak displacement, recovery, target convergence |

## Required experiment record

Every experiment should record source commit and runtime version; device, OS, browser, viewport, refresh rate; particle count and formation pair; algorithm parameters and random seed; warm-up and measurement duration; raw frame-time samples or summary statistics; target error, settling, recovery, and interaction accuracy; negative results and known confounders.

No performance or quality claim should be published without this record.
