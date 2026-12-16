# Particle Harmonic Node — Geometric Identity Specification

**Status:** Proposed canonical geometry specification; numeric conflicts below require owner resolution before implementation.
**Parent:** `docs/INFINI_LIGHT_LIVING_IDENTITY.md`
**Related:** `docs/CODEX_PARTICLE_ORGANISM_IMPLEMENTATION.md`
**Source:** Owner-supplied “Particle Harmonic Node — Geometric Exploration” description provided on 2026-12-15.

## 1. Role in ArtFlow Infinite

The Particle Harmonic Node is a proposed signature manifestation within INFINI-L.I.G.H.T., the shared visual and generative identity system of the one Living Companion. It connects the Companion's identity (A), its geometric embodiment (B), and real intelligence/orchestration state (C).

It is **not** a second organism, agent, application mode, or a requirement that every LivingForm use the same silhouette. The particle-native LivingForm system remains open-ended: individual organisms may develop distinct morphologies while preserving stable identity, anchors and private-language bindings. The Node is a recognizable identity grammar and a possible stable anchor configuration—not a universal mesh preset.

## 2. Proposed invariant element families

The supplied concept defines exactly three element families:

1. **Central nucleus** — a compact, high-intensity luminous anchor at the local origin.
2. **Four cardinal axes** — exactly four rays in the canonical 2D master plane, at \(\theta=k\pi/2\), for \(k\in\{0,1,2,3\}\).
3. **Opposing open crescents** — two mirrored open arcs forming a lens-like envelope; neither arc closes into a circle or infinity symbol.

These families define the identity's recognition grammar. Particle count, density and rendering detail may adapt to device capability, but simplification must preserve the nucleus and the four-ray cross before decorative interior particles.

## 3. Source geometry (preserved verbatim as the proposal)

### 3.1 Nucleus

- Center: \((0,0)\).
- Radial disk radius: approximately 0.035–0.155 normalized units.
- Approximate allocation: 10% of the particle budget.
- Brightness: the nucleus remains the brightest element under supported transformations and viewing conditions.

The 10% allocation and radius range are source-proposed parameters, not yet validated against a concrete particle budget or renderer.

### 3.2 Cardinal axes

For \(k\in\{0,1,2,3\}\):

\[
\theta_k=k\pi/2
\]

- Inner radius: approximately 0.16.
- Outer radius: approximately 1.08.
- Perpendicular spread: narrow and tapered.
- Count: exactly four rays in the canonical 2D master plane.

The cross plus nucleus is the primary small-size recognition structure. Density falloff, taper curve, ray width and particle allocation have not yet been numerically specified and must be defined in a renderer-independent model before coding.

### 3.3 Opposing open crescents

For each side \(s\in\{-1,+1\}\), with \(\theta\in(-\pi/2,+\pi/2)\):

\[
x=s\,(0.72-0.22\cos\theta),\qquad
y=1.12\sin\theta
\]

The endpoints are excluded, so each arc remains open. The pair is mirrored and must never be joined by a closing segment.

### 3.4 Color

The supplied static-master proposal specifies a vertical spectral gradient only:

**cyan → silver → magenta-violet**

The gradient should be defined in the Node's local coordinate system so object rotation does not unexpectedly reassign semantic color positions. The nucleus must remain brightest; contrast and legibility must survive monochrome, reduced-motion and small-size renderings. The precise color stops, color space and luminance values remain to be calibrated.

## 4. Mathematical reconciliation — do not silently resolve

The supplied description contains geometric constraints that do not all agree. These are explicit design questions, not permission for an implementation agent to invent replacement dimensions.

### 4.1 Overall proportion

The horizontal cardinal rays reach \(x=\pm1.08\), giving a width of 2.16. The crescents reach \(y=\pm1.12\), giving a height of 2.24. If those are the complete outer bounds, the resulting width:height ratio is approximately **1:1.037**, not 1:1.15.

The crescents alone span 1.44 units horizontally (\(x=\pm0.72\)) and 2.24 vertically, which is a different proportion again. The intended meaning of “roughly 1:1.15” must be confirmed: complete mark, crescent envelope, or a later art-directed viewport.

### 4.2 Axis containment versus lens envelope

At \(\theta=0\), the crescent arcs lie at \(x=\pm0.50\); their open endpoints approach \(x=\pm0.72\). The horizontal cardinal rays extend to \(x=\pm1.08\). Therefore, the horizontal rays extend beyond the crescent pair's horizontal bounds.

This conflicts with the statement that no particles may escape the lens in the static master mark, if that rule includes the cardinal rays. Do not clip the rays, enlarge the crescents, or redefine the envelope without an owner-approved geometry decision. A visual reference should establish whether the crescents are a boundary for interior particles only, or a strict boundary for the entire mark.

### 4.3 Three-dimensional viewing

A four-ray cross defined in one plane cannot remain equally visible from every possible 3D viewing angle: an edge-on projection necessarily compresses that plane. The 2D master geometry should remain the canonical identity reference.

A 3D embodiment may add depth through particle strata, volumetric shells or depth-distributed fields, but it must not claim all-angle readability unless a separately approved 3D axis construction proves it. Adding a third orthogonal axis would change the four-ray invariant and therefore requires explicit approval.

## 5. Particle-native construction

The Node should be represented as particle/relationship/void data, not as a fixed vector path with decorative particles layered on top.

- Nucleus particles form a stable anchor cluster.
- Axis particles form four separately identifiable, tapered directional populations.
- Crescent particles form two open, mirrored arc populations.
- Interior particles occupy the permitted region only after the envelope/axis containment question is resolved.
- Connections, density fields and negative spaces are first-class data; derived curves, facets or meshes are renderer projections only.

Use stable IDs and deterministic seeded placement for the static master. A renderer-independent composition should expose normalized coordinates, role, layer, intensity, phase and connection metadata. Do not bind semantic meaning to transient particle indices.

## 6. Transformation and identity protection

Permitted transformation families proposed by the source include uniform breathing scale, subtle torsion and controlled recirculation. They must be bounded and reversible.

The following identity invariants remain protected:

- nucleus remains the brightest anchor;
- the four-ray cross remains the first simplification target and is not silently changed to another ray count;
- the crescents remain open and opposing;
- the spectral ordering remains cyan → silver → magenta-violet for the static master;
- organism IDs, lineage, memory and established private-language meanings are never changed by a visual transformation.

Any transformation that intentionally relaxes one of these rules is a distinct expressive variant, not the unchanged canonical master. Reduced-motion and static modes must preserve a legible non-animated mark.

## 7. Implementation and validation sequence

1. Resolve the three geometry questions in Section 4 with an owner-approved visual master.
2. Define explicit density, taper, particle-budget and luminance functions.
3. Implement a pure, deterministic geometry composer with no Three.js dependency.
4. Test exact ray count and angles, arc symmetry/openness, finite coordinates, bounds, deterministic output, density limits and nucleus brightness ordering.
5. Render the same data through the existing graphics adapter; do not make renderer geometry the source of truth.
6. Evaluate favicon/app-icon reduction, monochrome, high contrast, reduced motion, mobile performance and 3D projection.
7. Only then connect the Node to organism state or audio-reactive expression, using explicit semantic mappings and never altering private-language bindings.

The three “authorized transformation states” mentioned in the source discussion have not been defined in the supplied geometry message. They are intentionally left unspecified here rather than invented.

## 9. Exploratory composer implementation

A renderer-independent, deterministic sampler has been added at `src/geometry/particleHarmonicNode.js`. It emits the three supplied families as stable-ID particle records in the canonical XY plane:

- seeded radial nucleus samples, with the radius supplied explicitly by the caller;
- exactly four cardinal centerline rays, sampled from radius 0.16 through 1.08;
- two mirrored crescent sample sets using the supplied equations and excluding both open endpoints.

Sampling counts and nucleus radius are explicit inputs because the source does not define a validated particle budget or resolution. The initial intensity ordering (nucleus 1.0, axes 0.7, crescents 0.35) is a provisional normalized hierarchy for tests, not calibrated renderer luminance.

**This is an exploratory geometry composer, not yet the approved visual master and not wired into the app renderer.** It intentionally does not invent perpendicular axis spread/taper, interior particles, density falloff, spectral color stops, or 3D behavior. In particular, it does not clip the cardinal rays to the crescent pair; the source equations place the horizontal rays beyond the arcs' horizontal bounds. That conflict remains a design decision, not a hidden implementation choice.

The composer tests validate determinism, cardinal ray count and endpoints, mirrored open crescent equations, nucleus radial bounds and intensity hierarchy, and invalid-input rejection. CI runs these tests using Node's built-in test runner. Rendering, visual scaling, reduced-motion, 3D, mobile performance and physical-device behavior remain unverified.

## 10. Recommended design resolution (provisional)

To make progress without altering the owner's supplied coordinates, the implementation recommends the following interpretation for review:

1. **Coordinate equations take precedence over the approximate proportion.** Keep the exact axis and crescent equations. Treat 1:1.15 as a visual-composition target rather than a hard geometry invariant until a reference image establishes otherwise. The exact supplied bounds produce width 2.16 and height 2.24 (width:height ≈ 0.964:1, or 1:1.037).
2. **The crescents bound secondary interior particles, not the four primary axes.** The cardinal axes are separate structural invariants and intentionally extend beyond the crescent pair. This is the only interpretation that preserves both supplied axis endpoints and crescent equations without clipping or silently moving either. If “no particles outside the lens” is intended to include the axes, the source geometry itself must change.
3. **3D begins as depth distribution/extrusion of the canonical XY composition.** Keep the four rays in their source plane; do not add a third axis. Do not promise readability at edge-on views. Any camera/orientation limits or volumetric shell rules need a later renderer study.
4. **Do not invent taper, density falloff, interior-fill placement, spectral stops or transformation states.** Keep these explicit parameters or later experiments until a visual master and measured device constraints establish them.
5. **Keep the composer renderer-independent and disconnected from LivingForm state until the geometry is accepted.** It may later be projected into Three.js, but it must not alter organism identity, lineage, memory or private-language bindings.

These are engineering recommendations for the owner to accept or revise; they are not represented as a previously approved design decision.

## 11. Current validation record

GitHub Actions CI run [49712469494](https://github.com/theinfinite-hue/artflow-infinite/actions/runs/49712469494) completed successfully on the prototype branch. The workflow completed dependency installation with `npm ci`, the Node test suite with `npm test`, and the existing Vite production build. This validates the pure sampler and build integration only; it does not validate rendered appearance, 3D projection, mobile performance or physical-device behavior.

## 12. Decisions required before final master approval

- Is 1:1.15 a hard requirement, and which bounds does it describe?
- Do the cardinal rays intentionally cross outside the crescent envelope, or must the whole mark fit inside it?
- Is the 3D form a depth extrusion of the canonical plane, or is a different volumetric axis system intended?
- What exact density/taper functions, particle budget and spectral color stops define the master?
- What are the three authorized transformation states?

Until these are answered, this document is a traceable proposed specification, not a mathematically locked implementation contract.
