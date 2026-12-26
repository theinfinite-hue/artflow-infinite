# Living Particle System — Morphology, Color, Rendering, and Swarm Specification

**Status:** Engineering foundation / Phase 1 specification  
**Schema version:** 1  
**Scope:** ArtFlow Infinite Living Core  
**Evidence discipline:** Documented research is separated from proposed ArtFlow behavior. This specification does not claim that particles are conscious or that simulated coordination proves agency.

## 1. The design decision

A particle is not a single shape preset. It is a configurable visual-and-behavioral unit whose identity, body grammar, renderer, material, capabilities, and swarm relationships are independent dimensions.

The architecture separates:

1. **Morphology family** — the particle's body grammar.
2. **Geometry parameters** — dimensions and shape-specific controls.
3. **Scale profile** — size range, proportions, and level-of-detail policy.
4. **Rendering mode** — how the body is represented.
5. **Body zones** — addressable regions within the body.
6. **Palette profile** — colors, gradients, semantic roles, and transition rules.
7. **Capabilities** — operations the particle can perform.
8. **Ports and roles** — how it can connect and what it contributes to a collective.
9. **Dynamic state** — position, velocity, orientation, phase, budget, and current effect parameters.
10. **Lineage and stable identity** — durable identity remains owned by the Living Core, not by a renderer or swarm role.

This avoids a scaling failure: creating a new particle type every time a new visual effect is needed. One family can support thousands of parameterized templates. A particle can change roles or palette without changing its family identity.

**Foundational answer:** 10 built-in morphology families, 6 renderer modes, 7 standard body zones, 20 initial capability flags, 8 coordination roles, and 5 explicit connection contracts. The morphology registry is extensible: plugins can register additional data-only family descriptors and templates can provide stable custom feature addresses. There is no fixed ceiling of ten families. The built-ins are a useful starting vocabulary, not a claim that these are the only shapes or effects mathematically possible.

## 2. Ten morphology families

| Family | Base geometry grammar | Shape controls | Typical visual / collective uses |
|---|---|---|---|
| nucleus | compact sphere | radius, core ratio, shell count, pulse envelope | central identity, anchor, energy source, focal point |
| triangle | three-vertex planar polygon | per-tip position, edge length, corner radius, face fill, extrusion, orientation | independently colored corners, geometric markers, crystal-like planar nodes |
| orb | smooth sphere / shell | radius, shell thickness, roughness, deformation, internal layers | soft organism body, plasma, glass, fluid bead |
| facet | polyhedron | base solid, subdivision, face scale, bevel, edge width, vertex emphasis | crystal, prismatic body, sharp highlights, structural node |
| filament | curved capsule / spline / ribbon | path, tube radius, taper, curvature, twist, segment count | strand, bridge, tendril, trail, communication path |
| line | straight line segment / segment bundle | endpoint positions, thickness, segment count, strand count, spacing, layout pattern | parallel bundles, radial rays, fans, woven grids, lattice and signal paths |
| membrane | plane / disc / parametric sheet | width, height, thickness, bend, folds, perforation, UV distortion | veil, wing, skin, sheet, flowing surface |
| vortex | torus / ring | major radius, tube radius, twist, angular velocity, open arc | orbit, ring, resonator, circulating energy |
| droplet | asymmetric volume | taper, length, bulge, orientation, surface tension profile | directional bead, fluid motion, traveling impulse |
| glyph | vector path / contour / extruded outline | path points, stroke, fill, extrusion, corner profile, contour animation | symbolic marks, runes, language-bearing particles, collective lettering |

The built-in family registry is immutable, but plugins may register additional family IDs with a primitive descriptor and description through registerParticleFamily(). A template may also declare up to 256 stable geometry.featureAddresses such as petal:0, wing:edge, or axis:core. The registration does not execute geometry code or automatically create a renderer: a matching geometry adapter must supply the actual mesh/path/shape implementation. This keeps extension data explicit and prevents a template from smuggling executable code into the renderer.

The family is a **procedural grammar**, not a single mesh. One facet family can express a tetrahedral seed, a long crystal shard, or a many-faced prism through geometry parameters. One filament family can be a hair-thin signal path, a thick connective strand, or a flowing ribbon.

Family-specific geometry implementations may expose more parameters over time. Those parameters must be versioned and validated; they must not silently change the meaning of saved templates.

### 2.1 Explicit feature addressing for triangle, sphere, and line bodies

A triangular particle has three stable vertex addresses (`vertex:0`, `vertex:1`, `vertex:2`), three edge addresses, and a face address. Its default template assigns a separate semantic palette role to each tip and each edge. The three tips can therefore hold three different colors at once, cycle through a palette with phase offsets, pulse independently, or synchronize as one coordinated sequence. The face remains separately addressable so a face gradient can move beneath the corner colors.

A spherical particle (`orb`, and sphere-derived `nucleus`/`droplet`) can be addressed by whole surface, volume, north/south pole, latitude bands, and longitude bands. A renderer can map these addresses into a UV or spherical coordinate field; it should use normalized local coordinates rather than relying on accidental mesh vertex indices. That permits a color to travel around the equator, from pole to pole, across a shell, or through a volumetric density field.

A line particle has per-strand and per-segment addresses, including each segment's start and end. The `createLineBundle()` reference generator produces local-space segment buffers for parallel, radial, fan, and woven arrangements. A line bundle is a composite body made from many repeated line units, not a new unrelated morphology family. Each strand can share a body palette or receive a stable strand-specific color phase.

Feature colors are data channels. A triangle tip can have its own gradient, hue cycle, emission, alpha, and pulse envelope; a sphere can use several overlapping spatial masks; a line can use axial gradients or per-segment colors. These are combined through the body's region selectors and shader/vertex attributes, not by creating a new particle family for every effect.

### 2.2 Shape is separate from rendering

The same morphology may be rendered in more than one way:

- A small orb may use a point sprite with a procedural soft-disc shader.
- A hero orb may use an instanced sphere or custom mesh.
- A filament may use a ribbon trail or tube mesh.
- A glyph may use a billboard texture or world-space contour mesh.
- A membrane may use a mesh or procedural surface representation.

The v1 rendering vocabulary is:

| Renderer mode | Appropriate use | Main trade-off |
|---|---|---|
| point-sprite | very high counts, tiny luminous bodies | limited true 3D silhouette |
| billboard | camera-facing textured or procedural particles | depth and orientation constraints |
| instanced-mesh | repeated 3D shape with per-instance transforms/attributes | geometry/material variation must be batched carefully |
| ribbon-trail | motion paths, tendrils, flowing lines | geometry updates and segment budgets |
| volume-splat | soft density, fog, plasma-like fields | fill-rate, overdraw, and blending cost |
| implicit-surface | connected masses, metaball-like unions, smooth envelopes | substantially more computation; use selectively |

The vocabulary is present in the specification module. A renderer backend is not yet implemented for every mode. A registered mode is not proof that its renderer exists.

## 3. What one particle is made of

A particle template describes stable structure. A live particle instance combines that template with changing state.

### 3.1 Template structure

| Part | Required data | Meaning |
|---|---|---|
| Identity | schema version, template ID, family ID | durable reference and migration boundary |
| Geometry | primitive grammar and family parameters | body shape and internal proportions |
| Scale | world-unit base/min/max and XYZ aspect | size and permitted scaling envelope |
| Renderer | render-mode ID and backend options | representation and render policy |
| Body zones | zone ID, spatial selector, palette role, blend mode | independently addressable body sections |
| Palette | palette profile ID and variation budget | color relationships and controlled individual differences |
| Capabilities | feature identifiers | supported operations |
| Roles | current or eligible swarm roles | collective responsibilities |
| Ports | explicit connection interfaces | permitted relationships with other particles |

The v1 template validator is strict about registered families, render modes, capabilities, roles, ports, geometry-family pairing, scale bounds, and unique zone IDs. It permits up to 16 body zones in one template; seven are supplied as the standard starting layout. It does not enumerate every geometry parameter for every future family yet.

### 3.2 Live particle state

A live instance needs at least:

- stable particle ID and template ID;
- position and velocity;
- orientation and angular velocity;
- current scale and target scale;
- current morphology parameters and target morphology parameters;
- normalized animation phase(s);
- field-response state;
- active palette/profile ID and palette phase;
- per-zone modulation values;
- role and group membership;
- active connection IDs;
- energy/performance budget;
- visibility/LOD state.

Keep immutable template data separate from high-frequency simulation state. Use typed arrays or packed instance attributes for hot fields. Do not allocate a new object per particle per frame.

### 3.3 Size and scale policy

There is no single correct physical size for every particle. The renderer should work in ArtFlow world units and derive screen-space detail from projected size.

Recommended authoring convention:

- base is the normal authored radius/size for a template;
- min and max bound allowed morphing or animation;
- aspect [x,y,z] controls relative proportions;
- non-uniform scaling is permitted only when the family and material support it;
- LOD is selected from projected pixel size, not family name alone;
- tiny particles can collapse to point sprites; important or nearby particles can promote to more detailed geometry.

The current default base 0.12, min 0.025, max 0.8 are **starter world-unit values**, not a universal physical standard. Tune them against the Living Core camera, existing organism scale, and target-device measurements.

## 4. Seven standard body-color regions

A particle should not have just one color property. It should have semantic zones whose spatial selectors are interpreted by the family geometry.

| Zone | Spatial intent | Palette role | Common effects |
|---|---|---|---|
| core | center / nucleus | core | bright center, inner pulse, identity color |
| inner | inner body | inner | internal gradient, depth, energy flow |
| body | primary body surface | base | main family color, color morph |
| facet | selected faces / surface sectors | accent | prismatic changes, directional highlights |
| rim | boundary / silhouette | edge | contour light, edge pulse, separation |
| aura | outside-body halo | emissive | bloom source, soft energy envelope |
| trail | time/history region | trail | motion streak, echo, fade |

These are semantic slots, not seven fixed rings. Triangle templates specialize the default regions into three tip zones, three edge zones, and a face. Line and filament templates specialize them into segment start/body/end and strand/trail zones. Each family maps selectors differently:

- Sphere-like bodies use radial or shell-distance masks, with latitude/longitude or spherical coordinate fields for spatial gradients.
- Lines and filaments use per-segment start/end IDs, strand IDs, axial position, and cross-section masks.
- Membranes use UV, edge-distance, and fold masks.
- Vortices use radial and angular masks.
- Triangles use explicit vertex IDs, edge IDs, and face IDs; general facets use face/material indices and edge-distance masks.
- Glyphs use stroke distance, fill, and contour position.
- Droplets use axial distance and local surface curvature.

A selector should return a normalized weight from 0 to 1. The renderer combines zone weights in a deterministic order. Overlapping masks are allowed and expected; priority and blend semantics must be explicit rather than accidental.

A template may add custom semantic zones up to the validation limit. A facet may add vertex, while a filament may add leading-edge and core-strand.

## 5. Palette coordination and color transitions

### 5.1 A palette is a coordinated system, not a bag of hex values

A palette profile contains semantic roles and optional per-zone gradients:

- core
- inner
- base
- accent
- edge
- emissive
- trail

Each role may contain multiple stops with normalized positions. A body-zone binding selects the role. A particle can vary its stop position or phase without abandoning the palette's overall harmony.

A swarm palette should support:
- a shared family-wide palette;
- per-family accent shifts;
- stable per-particle variation derived from a seed and stable ID;
- synchronized color waves or phase offsets;
- role-specific color emphasis (for example, anchors use a quieter body and a clearer edge);
- local overrides with a bounded variation budget;
- smooth transition between palette profiles.

Never randomize every body region independently on every frame. That produces flicker and destroys visual coherence. Generate variation deterministically from (swarmSeed, particleId, templateId, zoneId) and animate from stable starting parameters.

### 5.2 Interpolation policy

| Need | Interpolation / compositing space |
|---|---|
| smooth perceptual palette transition | Oklab or Oklch |
| preserve a vivid hue path | Oklch, with controlled hue direction |
| add emitted light / energy | linear-light RGB |
| fade translucent layered colors | premultiplied alpha |
| output to display | convert to the renderer's output color space |

Oklab separates perceived lightness and opponent color axes; Oklch expresses the same space as lightness, chroma, and hue. Oklch is useful for hue-led gradients. Linear-light RGB is appropriate for summing light intensity. The W3C CSS Color specification documents that the color space, hue path, and premultiplied-alpha rules change the result of interpolation. These distinctions are foundational, not stylistic preferences.

Premultiplied alpha is important for soft halos, glows, and fades. Interpolating transparent RGB values without premultiplication can allow invisible colors to contaminate partially transparent pixels and create dark or colored fringes.

The initial utility in src/visual/ParticleColor.js provides:
- sRGB hex parsing and linear-light conversion;
- Oklab conversion;
- Oklch, Oklab, and linear-light interpolation;
- premultiplied-alpha interpolation;
- ordered palette-stop sampling;
- zone-based palette sampling with controlled phase variation;
- closed cyclic palettes;
- independently phase-shifted colors for stable feature IDs, including three triangle tips or each line strand/segment.

It does **not** yet implement full gamut mapping. Oklch colors outside the sRGB display gamut are currently clipped at the conversion boundary. A later renderer should prefer chroma reduction or a wider-gamut output path where available, with visual tests across target screens.

### 5.3 How many color combinations exist?

With seven independent body zones and 24-bit sRGB per zone, the simple discrete upper bound is:

\[
(2^{24})^7 = 2^{168} \approx 3.74 \times 10^{50}
\]

That is already an impractical number of palettes to store or enumerate. Gradients, alpha, emission, animation phase, blend mode, masks, and per-particle variation make the design space much larger and include continuous values.

ArtFlow must **generate combinations from constraints and seeds**, not build a catalogue of every combination. The template stores the rules; the renderer computes the color for the zone and frame being displayed.

This count is a theoretical combination count, not a count of colors that are perceptually distinct, displayable, accessible, or visually harmonious.

### 5.4 Color quality and accessibility

- Do not rely on color alone to communicate particle role or state; also use geometry, motion, pattern, or spatial arrangement.
- Evaluate adjacent body-zone boundaries against the actual rendered background and device.
- For UI-like graphical boundaries, WCAG non-text contrast guidance is a useful baseline; it is not a universal artistic rule for every luminous effect.
- Keep a high-contrast/low-motion alternative for critical signals.
- Apply gamut and luminance limits before emission/bloom; unconstrained additive light can wash out all zone distinctions.

The system should support both aesthetic profiles and legibility profiles. A vivid artistic profile may intentionally use subtle boundaries; a state-communication profile must preserve distinguishability.

## 6. Individual capabilities

Capabilities are composable features, not particle families. The initial v1 registry includes:

| Capability | Function |
|---|---|
| translate | move through the world or local coordinate frame |
| rotate | orient the body or its subregions |
| scale | change body dimensions within declared bounds |
| morph | change family-supported geometry parameters |
| color | change palette, zone color, or gradient position |
| alpha | fade or modulate opacity |
| emission | control light-emitting material intensity |
| pulse | drive periodic or event-triggered modulation |
| trail | emit or render a temporal path |
| field-sense | read local force, wave, audio, or environmental fields |
| signal | send or receive typed coordination events |
| connect | form an explicit typed relationship with another particle |
| phase-sync | synchronize one or more oscillatory properties |
| split | create child particles under a bounded rule |
| merge | combine compatible particles or representations |
| negative-space | contribute to a hole, gap, boundary, or exclusion region |

A capability flag is a declared contract. It does not prove that every behavior or GPU implementation already exists. The template registry includes these IDs so future implementations can be capability-gated rather than inferred from a family name.

### 6.1 Effect composition

ArtFlow should express visual effects as a graph of small operations rather than a separate particle type for every effect:

**input/field → behavior → transform/morph → body-zone material → blend/composite → optional post-process**

Examples:
- breathing orb = scale envelope + core/rim pulse + soft emission;
- crystal shimmer = facet orientation + face-index color mask + controlled specular/emission;
- living filament = curve deformation + taper + axial gradient + ribbon trail;
- vortex = orbital flow + angular phase + torus geometry + hue rotation;
- plasma cloud = point/volume representation + field coupling + density + emission;
- organism silhouette = boundary particles + implicit/volume representation + negative-space constraints.

Bloom, blur, chromatic aberration, distortion, and tone mapping are renderer/post-process operations. They should not be redundantly simulated inside every particle. Per-particle attributes feed shared render passes.


### 6.2 Declarative effect graphs

The executable reference in src/visual/ParticleEffectGraph.js lets a visual effect be expressed as a validated directed acyclic graph (DAG). A graph connects context sources, scalar operations, and named visual outputs. It is not a new particle family and it does not execute arbitrary JavaScript.

Context sources include time, particle index/count, feature index/count, stable phase offset, and local X/Y/Z position. The whitelisted operations include constants, arithmetic, min/max, interpolation, absolute value, sine/cosine, fractional wrapping, clamp, smoothstep, range mapping, periodic oscillators (sine, triangle, saw, square), and deterministic one-dimensional value noise.

The supported outputs are:
- scale multiplier;
- alpha / opacity;
- emission intensity;
- palette phase;
- X/Y/Z rotation;
- morphology interpolation amount;
- trail amount.

The graph validator requires valid node IDs, known operators, complete input references, valid ranges, unique output targets, and an acyclic dependency graph. It bounds graph size to 128 nodes and 16 output channels. Line/filament feature address expansion is checked before allocation; line-bundle generation has its own 65,536-segment buffer budget. Output values are clamped to channel-specific safe ranges. This makes imported effect recipes inspectable and rejects executable payloads or invalid graph structures.

The swarm controller accepts one graph at swarm scope, a group graph, or an individual particle graph. Precedence is individual graph → group graph → swarm graph. The same graph can be evaluated with a feature index and feature count so individual triangle tips, sphere zones, or line segments can receive different alpha, palette phase, emission, or other effect channels. These channels are returned with each feature color for a renderer to consume.

**Execution boundary:** this JavaScript evaluator is a correctness/reference implementation. Evaluating many graph nodes for every feature may be too expensive for a very dense swarm. After the graph vocabulary and visual behavior are validated, common graphs should be compiled into batched shader uniforms/attributes or GPU programs. Keep a CPU reference path for deterministic tests and unsupported devices.

An effect graph can create many variations by composing reusable operators; the graph is the visual behavior recipe, while the morphology template remains the reusable body recipe.

## Group and individual composition controls

The live composition panel also exposes the controller's existing hierarchical
layout and size operations. A group selector scopes a formation preset
(ring, sphere, helix, grid, line, or triangle) and S/M/L size tier to one
family group. Group sizing preserves individual size overrides. The individual
particle controls apply bounded XYZ position targets with a short transition,
or clear the target to return the particle to its current group/swarm formation.
The editor uses the controller's existing validation and transition methods;
it does not introduce a second transform store.

On narrow mobile viewports, the studio section and expanded editor remain
visible and scroll within a bounded panel. The coordinate controls use a
three-column layout so the primary transform operation stays usable one-handed.

## Live feature composition

The swarm controller exposes `setParticleFeaturePalette(particleId, featureId, stops)`
and matching clear methods. These edit one validated concrete body address on one
particle while retaining its inherited palette for all other addresses. Feature
palette precedence is particle feature override → particle palette feature map →
group palette feature map → inherited swarm palette. Palette stops are sampled
against the active color phase, so a two-stop constant palette produces a fixed
color while a multi-stop palette produces an animated feature cycle.

The opt-in LIVING SWARM toolbox panel exposes stable particle IDs, each selected
particle's actual family-specific feature addresses, a color picker, a luminous
cycle preset, and a restore-inherited action. The panel is only available while
the live swarm is attached; it does not alter LivingForm identity or persistence.

## 7. Swarm architecture: homogeneous and heterogeneous

A swarm may contain:
- many particles from one family;
- multiple templates from one family;
- multiple morphology families;
- particles with different palettes and capabilities;
- short-lived or dynamically assigned roles.

**Family identity does not decide whether two particles can cooperate. Connection compatibility does.**

### 7.1 Connection ports and five initial contracts

Each particle declares ports. A connection is created only when both endpoints expose compatible ports.

| Contract | Port pairs | Purpose |
|---|---|---|
| structural | bond↔bond, bond↔anchor, bond↔surface, filament↔anchor/surface | attachment, framework, mesh and strand construction |
| signal | signal↔signal, signal↔receiver | direct calls, state notifications, coordination |
| flow | flow↔flow, flow↔filament | aligned transport, wave and directional motion |
| field | field↔field, field↔surface | shared field sensing or boundary coupling |
| light | emitter↔receiver, emitter↔surface | routed illumination or energy-like visual influence |

The connection rules are explicit in src/visual/ParticleSystemSpec.js. Same-family and cross-family cases both use the same compatibility rules. A nearby particle does not automatically become connected.

An explicit contract allows a nucleus to anchor a filament, a facet to receive a filament, a glyph to receive a signal, and a membrane to respond to a field. The body family remains unchanged while the relationship is established.

### 7.2 Eight roles (not eight new particle species)

| Role | Contribution |
|---|---|
| member | ordinary participant |
| anchor | stable spatial or topological reference |
| scout | explores a region or samples a field |
| relay | passes signals or phase information |
| conductor | influences group phase, palette, or formation target |
| emitter | sends a field, signal, or visual influence |
| receiver | accepts and interprets a compatible influence |
| boundary | defines a surface, envelope, gap, or exclusion region |

Roles may be reassigned. Avoid a single irreplaceable leader as the only way a swarm can function. A conductor can be elected temporarily, shared across several particles, or absent; local rules should preserve a useful fallback.

### 7.3 Coordination mechanisms

Use more than one mechanism; they solve different problems:

1. **Local direct interaction:** neighbors exchange typed messages over explicit signal connections.
2. **Local steering:** separation, alignment, and cohesion produce coordinated movement.
3. **Shared-field interaction (stigmergy):** particles leave a decaying field/trace that nearby particles sense later.
4. **Phase coordination:** oscillators synchronize pulse, rotation, emission, or color transitions.
5. **Topology and formation:** explicit links define strands, rings, surfaces, glyph contours, and group boundaries.
6. **Distributed role/task assignment:** local need, capacity, and availability change roles without depending on one permanent controller.

Reynolds' 1987 boids model shows how separation, alignment, and cohesion based on local perception can create coordinated aggregate movement. Swarm-robotics literature distinguishes direct interaction, direct communication, and indirect environment-mediated coordination (stigmergy). These are computational patterns to adapt, not claims that particles reproduce biological cognition.

### 7.4 Collective effects enabled by this model

| Collective outcome | Required combination |
|---|---|
| living lattice / scaffold | anchor + structural bonds + facet/orb members |
| woven tendrils | filaments + structural ports + flow alignment |
| synchronized wave | field/flow links + phase sync + pulse capability |
| call-and-response | signal ports + emitter/receiver roles + typed events |
| rotating halo / vortex | vortex family + phase coordination + orbiting members |
| coherent multi-color swarm | shared palette profile + stable ID variation + palette phase |
| hollow organism / negative space | boundary roles + negative-space capability + mask/field representation |
| symbolic glyph assembly | glyph members + anchors + filaments + topology target |
| coordinated transition | distributed event + transition curve + phase/role policy |
| split-and-reform behavior | bounded split/merge policy + stable lineage + topology validation |

The swarm can form a temporary structure or coordinated effect while preserving the identity and individual attributes of its members.


### 7.4.1 Arbitrary target shapes and paths

A swarm is not restricted to the built-in ring/grid/helix arrangements. The controller accepts a point formation: one XYZ target per particle, supplied as objects or a packed Float32Array. This is the bridge from a visual target to particle placement.

src/visual/ParticleFormationSampler.js provides two deterministic samplers:
- sampleMeshSurfacePoints() samples non-degenerate BufferGeometry triangles in proportion to surface area, using uniform barycentric sampling inside each selected triangle. It accepts a Matrix4 for world-space sampling and an optional surface-normal offset.
- sampleCurvePoints() samples a Three.js Curve-like path by normalized arc length, with closed-loop and phase-offset options.

The resulting packed XYZ Float32Array can be passed directly to setFormationFromPoints() or setGroupFormationFromPoints(). Point formations support the same timed transitions as built-in formations, and can be combined with per-particle position overrides.

**Scope boundary:** mesh surface sampling distributes particles over a surface, not through the interior volume. Volume filling requires a separate method (for example, tetrahedral sampling, signed-distance rejection, or a volumetric field) and is not claimed by this implementation. Curve sampling creates path targets; it does not itself construct a tube/ribbon mesh.

### 7.5 Swarm controller and customization hierarchy

The orchestration API lives in src/visual/ParticleSwarmController.js. It treats the swarm as a coordinated assembly of template groups, where each group may contain a different family, template, and S/M/L tier.

A control may be applied at three scopes:

| Scope | Example controls | Intended effect |
|---|---|---|
| Swarm | formation, base palette, color mode, breathing, connection radius | coordinate the full composition |
| Group / family batch | group palette, group color mode, group formation, group size tier | coordinate one subset without changing other groups |
| Individual particle | body palette/features, color phase, size tier, position | create deliberate local exceptions |

The precedence rule is **individual override → group override → swarm default**. An override should never rewrite the underlying template. Clearing an individual override should reveal the active group or swarm setting again.

Swarm formation presets in the CPU reference controller include line, ring, sphere, helix, triangular packing, and grid. A group may inherit the complete swarm layout (so mixed families interleave in one formation) or declare its own formation. Time-based transitions use a smoothstep interpolation over reusable position buffers.

Palette modes include:
- shared — a single common palette phase across all features;
- individual — stable per-particle phase offsets;
- feature-cycle — independent addressable feature offsets, e.g. three triangle tips;
- spatial-wave — phase derived partly from particle position, producing a color wave across the swarm.

A group may override its palette and color mode; an individual may supply a complete palette with per-feature overrides. This supports a shared organism palette with a different core/rim treatment for one particle or independently cycling triangle vertices within one coordinated color wave.

S/M/L and continuous world-unit scale remain per template. Group-level size tier changes can coordinate a whole family batch; an individual can be deliberately larger/smaller without becoming a new family.

Signals use typed channel names and JSON-serializable payloads with a bounded queue. Direct neighbor delivery requires a compatible signal connection. Group-scope delivery reaches signal-capable/receiver-capable group members. This is a local reference call mechanism, not a network protocol or a claim of emergent cognition.

The controller returns typed arrays for positions, target positions, and scales. Renderers consume these buffers; they do not own swarm logic. The controller does not replace the existing LivingForm transform or persistence owner.

## 8. Initial executable coordination model

src/visual/ParticleSwarm.js implements a deterministic CPU reference coordinator:

- uniform spatial hashing with neighboring-cell lookup instead of comparing every particle against every other particle;
- compatible-port filtering across families;
- deterministic candidate sorting and nearest-link selection;
- configurable maximum graph degree;
- undirected neighbor graph output;
- weighted separation, alignment, and cohesion steering vectors;
- validation of IDs, positions, velocities, radius, and neighbor limits.

The initial implementation is a reference model, not a production GPU swarm runtime. Its graph and steering results can be tested independently of rendering. The reference controller caps a swarm at 100,000 particles, caps each particle's resolved feature address list at 4,096 entries, and caps a particle's neighbor degree at 128. These are safety/test budgets, not promised mobile-device capacities; actual device limits must be benchmarked.

Not implemented in this phase:
- signal queue, acknowledgements, or multi-hop relay;
- stigmergic field deposition and decay;
- distributed role election/task allocation;
- phase-consensus algorithms;
- dynamic topology repair after split/merge;
- GPU compute backend;
- family-specific mesh generators and the full shader material stack.

These items are explicit follow-on work, not implied by a registered capability or port.


### 8.1 Initial GPU-facing body geometry adapters

src/visual/ParticleBodyGeometry.js provides isolated BufferGeometry factories for all ten built-in morphology families:

- Triangle: separate indexed face geometry and edge LineSegments geometry. The body has three tip color attributes blended with the face channel; the three edges have separate per-endpoint color channels.
- Sphere/orb and sphere-derived nucleus/droplet: UV sphere geometry with color, alpha, emission, and feature-index attributes evaluated from surface, latitude, longitude, pole, and outer-shell channels.
- Facet: non-indexed polyhedron faces with independent face channels and a separate LineSegments buffer with stable per-face edge addresses.
- Filament: curved TubeGeometry with strand/segment start-to-end color interpolation.
- Membrane: subdivided, foldable PlaneGeometry with separately addressable surface and edge regions.
- Vortex: TorusGeometry with angular segment and rim channels.
- Glyph: procedural ShapeGeometry with independently addressable fill channels.
- Line bundle: a LineSegments-compatible buffer built from the parallel/radial/fan/woven segment generator. Every segment endpoint receives its own color, alpha, emission, and feature-index attribute.

All factories return BufferGeometry only. Triangle exposes separate face and edge buffers; orb and sphere-derived nucleus/droplet use spherical UV channels; facet assigns per-face channels; filament maps strand segments along a tube; line bundles expose per-endpoint channels; membrane maps surface and edge regions; vortex maps its toroidal surface; glyph maps its fill and custom contour vocabulary. The color attribute can be consumed by a vertex-color material; particleAlpha, particleEmission, and particleFeatureIndex are custom attributes intended for a matching ShaderMaterial. Factories do not own a scene parent or connect themselves to LivingForm.

src/visual/ParticleBodyRenderer.js provides the matching Three.js object adapter for all ten built-in families. It creates a ShaderMaterial that consumes the geometry's color, particleAlpha, particleEmission, and particleFeatureIndex attributes. Triangle and facet results become Groups containing a Mesh body plus a separate LineSegments edge object; line bundles become LineSegments; the remaining built-ins become Mesh objects. The returned handle has idempotent cleanup and only disposes resources it created.

The reference shader uses emission as per-feature color intensity. It does not illuminate other objects or create bloom by itself; those are renderer/post-processing responsibilities. A later production material stack may route emission into a bloom pass while preserving the un-bloomed surface color.

The geometry attributes are the point where per-feature customization becomes actual body data. Three.js BufferGeometry/BufferAttribute are designed to carry positions, colors, UVs, and custom attributes in GPU-facing buffers. LineSegments represents each line as vertex pairs. InstancedMesh remains the preferred path for many repeated copies of a body that share geometry/material, subject to device benchmarks.

All ten built-in morphology families now have concrete geometry generators and matching Three.js object adapters. Custom registered families still require plugin-provided adapters. The current Three.js Points renderer remains the separate reference projection for the simulated lattice.

## 9. Rendering and performance strategy

Keep one renderer-independent simulation and select a rendering backend based on device support and workload.

Recommended progression:

1. **CPU reference + current WebGL renderer:** deterministic baseline and broad compatibility.
2. **WebGL instancing and shader attributes:** batch repeated geometry and per-particle material data.
3. **GPU simulation prototype:** move hot particle state to GPU buffers only after the CPU reference is correct and benchmarked.
4. **Optional WebGPU path:** use compute/storage buffers for larger workloads when supported, while preserving the tested fallback.

Three.js InstancedMesh is designed to draw many objects sharing geometry/material with fewer draw calls. Three.js WebGPURenderer can fall back to a WebGL 2 backend, but the official guide documents migration differences for custom shader materials and post-processing, and describes the renderer as experimental. Do not make the current ArtFlow runtime dependent on WebGPU or port existing shaders without parity tests.

Performance must be measured by workload and hardware. Record particle count, renderer, DPR, viewport, frame-time distribution, memory, thermal state, battery conditions, and interaction. Displayed FPS alone is not a power or thermal measurement.

### 9.1 Rendering budget policy

Avoid hard-coding a universal maximum particle count. Use a quality budget that reacts to:
- measured frame time;
- device memory and GPU capability signals where available;
- projected size and screen coverage;
- material complexity and transparent overdraw;
- active simulation cost;
- battery saver / reduced-motion policy;
- thermal slowdown where the platform exposes it.

Drop visual detail before dropping semantic behavior: lower LOD, reduce trail samples, simplify material, or reduce secondary particles while retaining the organism's main topology and identity.

## 10. Research grounding and evidence classification

| Evidence | Classification | What it supports | What it does not prove |
|---|---|---|---|
| Reynolds (1987), Flocks, Herds, and Schools | Documented primary research | Local separation/alignment/cohesion as a distributed steering model | Biological equivalence or an optimal ArtFlow parameter set |
| W3C CSS Color Module 4 | Normative technical specification | Color-space-dependent interpolation, hue handling, premultiplied alpha, linear-light vs perceptual interpolation | That one palette is aesthetically best |
| Ottosson, Oklab derivation | Published technical derivation | Oklab/Oklch as useful perceptual coordinates for color manipulation | Perfect uniformity or in-gamut output for every color |
| Three.js InstancedMesh documentation | Official API documentation | Shared-geometry instancing to reduce draw calls | Performance on a particular Android device |
| Three.js WebGPURenderer manual | Official project documentation | WebGPU path, WebGL2 fallback, and current migration caveats | Universal WebGPU availability or guaranteed speedup |
| Salman et al. (2024), stigmergy-based swarm behaviours | Peer-reviewed open-access research | Indirect coordination through environment traces can support spatial organization, memory, and communication | A direct drop-in algorithm for visual particles |
| WCAG WAI guidance on use of color and non-text contrast | Accessibility guidance | Color should not be the sole state cue; adjacent meaningful graphical regions need adequate distinguishability | A mandatory palette for purely decorative art |

### Primary references

1. Reynolds, C. W. (1987). [Flocks, Herds, and Schools: A Distributed Behavioral Model](https://red3d.com/cwr/papers/1987/boids.html).
2. W3C. [CSS Color Module Level 4 — Color Interpolation](https://www.w3.org/TR/css-color-4/#interpolating-colors).
3. Björn Ottosson. [A perceptual color space for image processing (Oklab)](https://bottosson.github.io/posts/oklab/).
4. Three.js. [BufferGeometry API](https://threejs.org/docs/pages/BufferGeometry.html) and [BufferAttribute API](https://threejs.org/docs/pages/BufferAttribute.html) for vertex positions, colors, UVs, indices, and custom per-vertex attributes.
5. Three.js. [LineSegments API](https://threejs.org/docs/pages/LineSegments.html) for independent start/end line pairs, and [Material.vertexColors](https://threejs.org/docs/pages/Material.html) for vertex color rendering.
6. Three.js. [InstancedMesh API](https://threejs.org/docs/pages/InstancedMesh.html) for repeated geometry with instance transforms and colors.
7. Three.js. [WebGPURenderer manual](https://threejs.org/manual/pages/webgpurenderer).
8. Salman, M., Garzón Ramos, D., and Birattari, M. (2024). [Automatic design of stigmergy-based behaviours for robot swarms](https://www.nature.com/articles/s44172-024-00175-7).
9. W3C WAI. [Understanding Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color) and [Technique G209: contrast at adjacent color boundaries](https://www.w3.org/WAI/WCAG21/Techniques/general/G209).

## 11. Validation and acceptance gates

### Unit and contract checks
- all ten family IDs and six render modes are stable;
- triangle tips, edges, and face receive independent feature colors;
- sphere spatial addresses and line segment/strand addresses remain stable;
- S/M/L size tiers are ordered, bounded, and deterministic;
- cyclic feature-color sequencing is deterministic across animation phases;
- line bundles remain within geometry and segment budgets;
- unknown family, render mode, capability, role, and port values are rejected;
- geometry primitive agrees with family;
- scale ranges are finite, positive, and ordered;
- zone IDs are unique and selectors valid;
- palette interpolation is deterministic and finite;
- alpha interpolation handles fully transparent endpoints;
- same-family and cross-family links require compatible declared ports;
- graph degree is bounded;
- input ordering does not change deterministic graph output;
- invalid positions and duplicate IDs are rejected.

### Visual checks
- inspect every family with one-color, two-zone, and multi-zone palettes;
- inspect both low-emission and high-emission states;
- test Oklch hue paths and linear-light emission separately;
- inspect transparent edges against dark, bright, and textured backgrounds;
- test palette variation across a swarm for coherence and uniqueness;
- verify shape and motion still communicate role when colors are removed or remapped.

### Device checks
- run repeated Android workload comparisons at controlled DPR and particle counts;
- measure frame-time distribution, not just a single FPS reading;
- inspect heat, battery behavior, memory, and recovery after background/resume;
- compare point-sprite, instanced, and higher-cost representations;
- verify reduced-motion and low-power settings.

### Done means

A specification, a passing Node test, a successful production build, a visual browser inspection, and a physical-device benchmark are different evidence states. Report each separately. Do not enable live production particle integration until renderer parity, transform ownership, save/restore behavior, and target-device budgets have been measured.

## 12. Current branch implementation status

Implemented in this phase:
- src/visual/ParticleSystemSpec.js — ten built-in families, six render modes, standard zones, capability/role/port vocabularies, template creation/validation, and explicit connection negotiation.
- src/visual/ParticleColor.js — sRGB/linear conversion, Oklab/Oklch interpolation, premultiplied alpha, palette sampling, and zone lookup.
- src/visual/ParticleSwarm.js — deterministic spatial-hash neighbor graph and local steering reference.
- tests/ParticleSystemSpec.test.js, tests/ParticleColor.test.js, and tests/ParticleSwarm.test.js — focused contract and behavior tests.

Existing ParticleField simulation and ParticleFieldRenderer projection remain separate. The swarm coordinator is not yet wired to the production LivingForm or production render loop. It does not own organism identity, persistence, private language, or parent transforms.

**Decision:** keep the eight morphology families as the v1 foundational grammar; grow the system through templates, zone masks, capabilities, effect graphs, and connection contracts rather than multiplying base families for every new effect. The opt-in production bridge and first composition controls are now implemented on the feature branch; browser visual parity and physical-device performance gates remain open.
