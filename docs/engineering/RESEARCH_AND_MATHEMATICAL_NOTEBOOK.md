# ArtFlow Infinite — Research, Architecture & Mathematical Notebook

**Status:** Consolidated engineering record; mixed evidence levels; not a declaration that every proposal is implemented.  
**Prepared:** 2026-12-16  
**Scope:** ArtFlow Infinite repository only.  
**Purpose:** Preserve the project's research progression, product decisions, architectural milestones, mathematical models, open questions, and implementation handoff in one durable repository document.

> **Evidence labels used throughout**
> - **Established** — explicit project premise, user-approved direction, or behavior verified in a repository artifact.
> - **Implemented / reported** — implementation recorded by a PR or repository document; verify current branch and CI before relying on it.
> - **Proposed** — a design or mathematical model for future implementation.
> - **Unverified** — needs measurement, source recovery, physical-device testing, or owner decision.
>
> Equations in this notebook are engineering models, not clinical, biological, or experimentally validated laws. Coefficients marked TBD must be calibrated from tests and user feedback; they are not silently assigned production values.

---

## 1. Product north star

ArtFlow Infinite is a **Living Companion**: a persistent ecosystem of personal geometric organisms, not a conventional audiovisual workstation, sequencer, generative-art toy, or generic chatbot.

The product has three inseparable dimensions:

1. **Living Core** — identity, state, memory, behavior, private language, relationships, continuity, and adaptation.
2. **Creative Surfaces** — cultivation, visual expression, audio generation, composition, performance, editing, interaction, and export.
3. **Capability Ecosystem** — learning, collaboration, integrations, organism exchange, installation, and future capabilities.

The companion/orchestration layer may coordinate creative capabilities, research, coding, and other tools, but it must remain embodied through the organism and its lived relationship. It must not become a generic chat interface pasted over the existing app.

### Non-negotiable invariants

- Geometry is the organism's body.
- Sound and haptics are part of its voice.
- The private lexicon is shared meaning.
- A signal invented on first shared experience remains stable for that organism–human pair.
- Meaning is learned primarily through lived repetition; hints/dictionaries are secondary.
- Organism identity and memory are distinct from user interface preference memory.
- Canvas/organism remains the visual center; controls remain minimal, discoverable, and thumb-reachable.
- Autonomy is inspectable, bounded, and reversible.
- No secrets or provider API keys in client code.
- External sensing and remote processing require explicit consent and privacy boundaries.
- The system must not claim consciousness or sentience. Describe implemented properties accurately: state, memory, adaptation, and computational continuity.

Canonical premise: \`docs/CORE_PREMISE_AND_AI_PROTOCOL.md\`. Development guide: \`docs/DEVELOPMENT.md\`. Direction record: \`docs/DIRECTION.md\`.

## 2. Progression and milestone ledger

This ledger consolidates milestones recorded in project documents, issues, PR descriptions, and prior engineering handoffs. It is not a claim that every historical branch is merged into \`main\`.

| Milestone | Record | Status / significance |
|---|---|---|
| Project genesis | 2026-12-09 contribution log in canonical premise | Established LivingForms, private language, audio/visual expression, cultivation, mobile reach, and shareable organisms. |
| Canonical collaboration protocol | \`docs/CORE_PREMISE_AND_AI_PROTOCOL.md\` | Established the north star and requirement that meaningful AI contributions append a signed log entry. |
| Direction / private language v2 | \`docs/DIRECTION.md\` | Records sparse collision-resistant embodied signals, intensity scaling, multimodal compounds, frozen bindings, hints, and Stage-1 environmental events. |
| Architecture / mobile companion direction | PR #9 history and later design records | Product direction shifts away from workstation-like controls toward a mobile-first companion workspace. Verify current PR state before integration. |
| Architecture and particle-native embodiment | PR #16 | Architecture/vision proposal for particle-native organism embodiment; preserve as a distinct track and verify its current branch/PR state. |
| Particle Harmonic Node sampler | PR #20 | Renderer-neutral deterministic geometry sampler and tests. The PR description records nucleus disk, four cardinal rays (radius 0.16 to 1.08), and two mirrored open crescents from supplied parametric equations. It explicitly leaves proportion, taper/density, interior fill, calibrated luminance, color stops, and 3D behavior unresolved. |
| Three.js particle adapter | PR #21 | Follow-on adapter track; keep renderer adapter separate from geometry source and organism identity. Verify current branch/PR state and actual integration before claiming runtime use. |
| Transform ownership reconciliation | Issue #22 / PR #23 | PR #23 reports a renderer-neutral LivingForm tick, pure transform composition, one frame owner, bounded frame delta, one tick/frame, removal of animation monkey-patching and duplicate Cultivate tick clock, starter-shape registration, and deletion synchronization. |
| Open-source-first engineering charter | PR #24 | Documentation proposal for local-first/offline core, provider-neutral adapters, provenance, portability, supply-chain security, privacy, quality gates, and research-to-proof-of-concept adoption. Draft; not a license change or runtime change. |
| Spatial gesture language | Issue #14 and \`docs/engineering/BEHAVIOR_AND_SPATIAL_LANGUAGE_SPEC.md\` | Staged, accessible edge gesture concept with visible fallback, safe-area boundaries, cancellation, confidence and explicit confirmation for sensitive actions. |
| L.I.G.H.T. initiation | Issue #17 | Separate initiation experience proposal with charger trigger, particle phases and touch-shaped first form. Requirements contain unresolved timing/count and direction ambiguities; do not implement by guessing. |
| Local-first intelligence | Issue #18 | Requirements for zero-configuration local capability, optional verified model downloads, graceful offline behavior, no client keys, and deferred cloud until funded/approved. |
| Secure artifact workflow | Issue #13 | Security requirements for constrained archive extraction and PR/artifact output instead of direct-push workflows. |
| Behavior & Response Language | \`docs/engineering/BEHAVIOR_AND_SPATIAL_LANGUAGE_SPEC.md\` | Proposed shared event → interpretation → response → feedback model across organism, visual, audio, and interface domains. |

### PR #23 reported validation and limitations

The PR description records: 4 Node tests passed; Vite production build passed; GitHub Actions run \`49742396340\` passed. It also explicitly says no physical Android/browser interaction test was performed and the particle renderer was not wired in that PR. Treat those as PR-reported evidence, not evidence for unrelated branches or current \`main\`.

### Repository governance

- Work on isolated branches and draft PRs.
- Never merge, deploy, publish a release, or change production credentials without explicit owner approval.
- Do not overwrite other active PRs or conflate their scope.
- Meaningful changes must append a signed entry to the canonical premise contribution log.
- The current MIT license is permissive; do not change it without explicit approval and legal review. Check licenses/provenance for every third-party model, asset, dataset, and dependency independently.

---

## 3. Core organism state model

### 3.1 State vector

**Proposed normalized state** for organism \(i\):

\[
\mathbf{x}_i(t) =
\begin{bmatrix}
E_i(t) & M_i(t) & A_i(t) & R_i(t) & B_i(t)
\end{bmatrix}
\]

where:

- \(E_i \in [0,1]\): energy / available expressive capacity.
- \(M_i\): mood or affect-like internal state vector; use bounded, named dimensions rather than pretending it is a human emotion.
- \(A_i \ge 0\): age / accumulated active lifetime.
- \(R_i\): compact memory traces and relationship features.
- \(B_i\): behavior/expression state.

Identity, lineage, stable signal bindings, and schema version are **not** transient state variables; they belong to persistent identity records.

### 3.2 Bounded time integration

For every simulation update, use measured elapsed time and clamp pathological pauses:

\[
\Delta t_c = \min(\max(\Delta t,0),\Delta t_{max})
\]

\[
\mathbf{x}_{t+1}=\operatorname{Integrate}(\mathbf{x}_t,\mathbf{u}_t,\Delta t_c)
\]

**Established architectural principle:** one authoritative simulation/frame owner; no second hidden tick clock mutating the same state. PR #23 reports moving LivingForm ticking into the renderer frame loop and removing the separate 250 ms Cultivate state tick. A persistence timer may remain, but it must not become a second simulation clock.

\(\Delta t_{max}\) is a runtime constant to be chosen and tested against target devices; do not infer it from a conceptual example.

### 3.3 Energy dynamics

**Proposed model:**

\[
\frac{dE_i}{dt} =
r_i(1-E_i) - c_{idle,i} - c_{activity,i}(t)
\]

Discrete bounded update:

\[
E_i^{t+1} =
\operatorname{clamp}
\left(E_i^t + \Delta t_c
\left[r_i(1-E_i^t)-c_{idle,i}-c_{activity,i}^t\right],0,1\right)
\]

All coefficients are TBD. Inputs must be normalized and bounded. Low battery or thermal constraints should reduce optional work, not corrupt saved state or punish the user.

### 3.4 Mood / state smoothing

For a target state vector \(\mathbf{m}^*\), exponential smoothing avoids abrupt jumps:

\[
\alpha = 1-e^{-\Delta t_c/\tau_m}
\]

\[
\mathbf{m}_{t+1} = \mathbf{m}_t + \alpha(\mathbf{m}^*_t-\mathbf{m}_t)
\]

\(\tau_m\) is a tunable response time. Different channels may use different time constants. This is a computational expression model, not a psychological diagnosis.

### 3.5 Memory traces

For memory feature \(k\), a decaying trace with event reinforcement can be modeled as:

\[
R_k(t+\Delta t)=R_k(t)e^{-\Delta t/\tau_k}
+\eta_k\,w_k(e_t)
\]

where \(\tau_k\) controls decay, \(\eta_k\) is a bounded learning rate, and \(w_k(e_t)\) is a validated event contribution. Stable private-language bindings must **not** decay or be overwritten by this trace mechanism.

Memory should be compact, inspectable, versioned, exportable with explicit user control, and separated from sensitive raw sensor streams. Do not store raw audio, camera frames, or inferred personal/mental-health states as default organism memory.

---

## 4. Private Language and environmental event model

### 4.1 Event envelope

**Proposed contract** (adapt names to actual code before implementation):

\`\`\`js
{
  id: "event-instance-id",
  type: "environment.light.changed",
  source: "device-sensor-adapter",
  timestamp: 0,
  intensity: 0.0,
  confidence: 1.0,
  payload: {},
  consentScope: "local-session",
  schemaVersion: 1
}
\`\`\`

Required properties:
- Stable event type and validated payload schema.
- Source attribution and timestamp.
- Normalized intensity and confidence in \([0,1]\).
- Consent/provenance metadata for external inputs.
- Bounded queueing, rate limiting, deduplication, and cancellation.
- Unknown events fail safely.

### 4.2 First-experience binding invariant

For organism-human pair \(p=(o,h)\) and event type \(e\), define a binding registry:

\[
L_{p}(e)=
\begin{cases}
\operatorname{InventSignal}(o,h,e), & e\notin L_p \\
L_p(e), & e\in L_p
\end{cases}
\]

Once created, \(L_p(e)\) is immutable under normal learning. A user may explicitly reset/restart a relationship only through a transparent, versioned operation; ordinary adaptation must never silently remap the binding.

### 4.3 Signal selection and collision cost

**Proposed selection model** for candidate signal \(s\):

\[
J(s\mid e,o,h)=
w_c C_{collision}(s,L_p)
+w_r C_{redundancy}(s)
+w_m C_{modality}(s,e)
+w_u C_{unreadability}(s)
+w_q C_{safety}(s,e)
\]

Choose the lowest-cost eligible candidate, subject to hard constraints:
- Do not reuse a conflicting binding where the user could confuse meanings.
- Prefer under-used signal families for high-urgency events.
- Prefer multimodal expression only where the user has enabled it and it is safe.
- Preserve the chosen signal after first experience.

The weights and candidate scoring are **not calibrated** in this notebook. The existing \`PrivateLanguage.js\` implementation is authoritative until a tested replacement is approved.

### 4.4 Intensity scaling

A monotonic bounded response curve can map event intensity \(u\in[0,1]\) to expression amplitude:

\[
g(u)=g_{min}+(g_{max}-g_{min})u^\gamma
\]

\[
u_{effective}=\operatorname{clamp}(u\cdot q\cdot s_o,0,1)
\]

where \(q\) is input confidence and \(s_o\) is an organism-specific strength factor normalized to \([0,1]\). \(\gamma\), bounds, and strength semantics are TBD. Add hysteresis/cooldowns to prevent noisy sensors from producing flicker or event storms.

### 4.5 Environmental nervous system

Repository direction records Stage-1 events including battery/charging, ambient light, orientation, touch, neglect, audio spikes, dawn/night, and a future \`safetyConcern\` channel. These are event sources, not permission to infer private human states.

Stage-2 work should prioritize:
1. Sensor adapters and normalized event contracts.
2. Consent, permission, and source visibility.
3. Sensor fusion with confidence and stale-data handling.
4. Safe signal expression and user override.
5. Testable replay from synthetic fixtures.
6. Optional external-device adapters only after privacy and compatibility review.

Never equate sensor activity with a person's emotion, intent, diagnosis, parenting quality, sobriety, or safety status.

---

## 5. Behavior & Response Language (BRL)

The existing design specification proposes a shared pipeline:

\[
\text{Input} \rightarrow \text{Interpretation + Context}
\rightarrow \text{Semantic Response} \rightarrow \text{Domain Adapters}
\rightarrow \text{Feedback}
\]

Separate semantic meaning from execution:
- Registry: stable IDs, definitions, schema versions.
- Interpreter: event/context evaluation and mapping priority.
- Scheduler: ordering, concurrency, cancellation, interruption.
- Safety: bounds, rate limits, loop prevention, confirmation gates.
- Memory/history: provenance, user-approved learning, bounded retention.
- Adapters: organism, renderer, audio, and interface.

### 5.1 Behavior mapping record

A mapping should include trigger, validated payload, conditions, source provenance, priority, semantic result, intensity, duration, easing, concurrency policy, interruption/cancel behavior, deterministic seed if applicable, visual/audio/UI consequences, persistence impact, and inspect/edit/disable/reset actions.

### 5.2 Feedback-loop stability

For bidirectional organism/audio coupling, use source attribution, per-edge gain limits, deadbands, cooldowns, and a recursion/cycle guard. A simple bounded coupling proposal:

\[
y_{t+1}=\operatorname{clamp}(y_t+k(x_t-x_0),y_{min},y_{max})
\]

Apply a deadband:

\[
d(x)=
\begin{cases}
0,&|x-x_0|<\epsilon\\
x-x_0,&\text{otherwise}
\end{cases}
\]

Then use \(d(x)\) in the coupling expression. \(k\), \(\epsilon\), and limits require measured tuning. A response emitted by audio because of an organism event should carry the originating event/correlation ID so the same causal chain cannot recursively retrigger itself without an explicit bounded policy.

Audio scheduling should use the Web Audio clock for timing-critical events; UI timers are not a substitute. Ramp parameter changes to avoid clicks. Audio must remain optional: organism lifecycle and navigation continue if audio is unavailable.

---

## 6. Spatial Gesture Language (SGL) and adaptive interface

The user's design idea: edge panels begin visible and discoverable; repeated, deliberate, confidently recognized use can create a personal gesture vocabulary, making controls less visually prominent over time.

### 6.1 Gesture feature vector

**Proposed normalized representation:**

\[
\mathbf{g}=
[e,p,d,\theta,v,a,T,n]
\]

where:
- \(e\): edge/entry region.
- \(p\in[0,1]\): normalized position along edge.
- \(d\in[0,1]\): normalized inward displacement (screen-space depth proxy).
- \(\theta\): trajectory direction.
- \(v\): velocity.
- \(a\): acceleration.
- \(T\): duration.
- \(n\): tap/gesture sequence descriptor.

Ordinary touchscreens generally do not expose physical finger hover height. “Depth” therefore means measured inward travel across the screen unless a particular platform supplies verified hover data.

### 6.2 Confidence model

**Proposed confidence update** based only on intentional, completed, user-confirmed interactions:

\[
C_{t+1}=\operatorname{clamp}
\left((1-\lambda)C_t+\lambda r_t,0,1\right)
\]

where \(r_t\in[0,1]\) represents a verified outcome, not mere repetition. Cancelled, ambiguous, interrupted, or corrected gestures must not count as successful positive evidence.

Use confidence thresholds only after empirical validation:
- Low: visible panel and ordinary control.
- Medium: preview predicted action; user confirms.
- High: shortcut allowed only for safe, reversible, low-impact actions.
- Sensitive, destructive, privacy, permission, account, or irreversible actions always require explicit confirmation.

No numerical thresholds are established here.

### 6.3 Progressive visibility

Panel prominence can be a monotonic function of confidence, but access must never vanish:

\[
V(C)=V_{min}+(V_{max}-V_{min})(1-C)^\rho
\]

This is a candidate mapping only. \(V_{min}\) must preserve a discoverable/recoverable entry point; essential controls must retain visible, accessible alternatives. The UI must support inspect, edit, disable, reset, undo, and manual reveal.

### 6.4 Android and accessibility constraints

- Respect system-reserved navigation insets; never assume app gestures may override Android Back.
- Begin with a visible app-owned handle entirely inside safe content.
- Handle pointer down/move/up/cancel, pointer capture loss, multi-touch, orientation change, backgrounding, and interruption.
- Tap and accessible alternatives remain first-class; gesture must not be the only route.
- Verify physical Android devices in gesture-navigation and three-button modes.
- Support reduced motion, screen readers, large text, left/right-handed reach, adjustable sensitivity, and gesture disablement.
- If reliable safe insets are unavailable, disable custom edge capture and keep tap-only UI.

Spatial Memory is separate from organism memory and must not leak into organism exports.

---

## 7. Particle Harmonic Node and geometry research

PR #20 describes a deterministic, renderer-neutral geometry sampler and automated tests. The PR description records:
- Nucleus disk.
- Four cardinal rays with radial extent from 0.16 to 1.08.
- Two mirrored open crescents derived from supplied parametric equations.
- Cardinal rays remain independent rather than being clipped to the crescent envelope, exposing a containment conflict in the source design.
- The 1:1.15 proportion, taper/density functions, interior fill, calibrated luminance, color stops, and all-angle 3D behavior were left unresolved.

**Important:** This notebook does not reconstruct or invent the original crescent parametric equations because the exact source expressions are not present in the fetched canonical files used for this consolidation. Retrieve the original PR #20 specification/branch and preserve those equations verbatim before modifying them.

### 7.1 Deterministic geometry contract

A geometry sampler should be a pure function:

\[
G=F(\theta,\phi,\psi,\sigma)
\]

where inputs are validated design parameters and \(\sigma\) is an optional deterministic seed. For equal inputs and seed, output point order and coordinates must be identical.

Tests should cover:
- Determinism and stable ordering.
- Nucleus radius/intensity hierarchy.
- Four cardinal directions and radial bounds.
- Exact mirrored open-crescent source equations.
- Invalid, non-finite, and out-of-range inputs.
- Geometry independence from organism identity, memory, lineage, and private-language state.

### 7.2 Candidate particle density model (unvalidated)

For a curve parameter \(t\in[0,1]\), a candidate sampling density can be expressed as:

\[
\rho(t)=\rho_{min}+(\rho_{max}-\rho_{min})\,w(t)
\]

with normalized envelope \(w(t)\in[0,1]\). A deterministic sampler can distribute samples by the cumulative density:

\[
F(t)=\frac{\int_0^t\rho(u)du}{\int_0^1\rho(u)du}
\]

and choose \(t_j=F^{-1}((j+\xi)/N)\), where \(\xi\) is a deterministic seed offset. This is a proposal for future density design, not the original PR #20 equation or a calibrated visual result.

### 7.3 3D embodiment

Keep source geometry renderer-neutral. A renderer adapter may map canonical local coordinates into world coordinates, but must not own organism identity or private-language data. Verify readability from multiple camera orientations, silhouette continuity, depth distribution, occlusion, mobile GPU cost, and reduced-motion behavior before claiming true volumetric quality.

---

## 8. Transform ownership and simulation/render separation

PR #23 reports the following reconciliation:
- \`LivingForm.tick()\` updates domain state and returns a renderer-neutral expression.
- A pure transform composer combines base scale, audio response, organism expression, rotation, and position.
- \`VisualEngine.animate()\` owns ticking and applies each mesh transform once per frame using bounded elapsed time.
- The previous animation monkey-patch and duplicate Cultivate tick clock were removed.
- Starter shapes register when living integration attaches; deleting a shape removes the organism.
- Tests were added for the behavior.

The architectural rule is more important than any particular module name:

**One owner advances organism state; one composition boundary produces the renderer transform; the renderer applies it once.**

A transform composition function should be pure and testable:

\[
T_{frame}=\operatorname{Compose}(T_{base},T_{audio},T_{organism},T_{interaction},\Delta t_c)
\]

Do not assume a matrix multiplication order until the current implementation and Three.js conventions are inspected. Test each component independently and test composition order explicitly. Audio, behavior, and interaction contribute semantic inputs; they must not independently write the same mesh transform.

---

## 9. Mobile-first Living Companion workspace

Product requirements recorded across the project:
- Phone-first layout, not a desktop workstation squeezed onto a phone.
- Organism/canvas is large, stable, and visually dominant.
- Controls are readable, proportionate, thumb-reachable, and do not constantly rearrange.
- Navigation is clear; primary actions remain discoverable.
- Gesture fluency may reduce chrome, but never at the cost of recoverability or accessibility.
- Responsive sizing and safe-area behavior must be measured on real devices.
- PWA and eventual native packaging should share stable domain contracts.

Candidate layout constraints to measure (not fixed design constants):
- Canvas gets the largest contiguous region.
- Primary actions remain reachable without stretching grip.
- Secondary controls live in stable trays/panels.
- Avoid horizontal scrolling for essential actions unless the interaction is explicitly a carousel/tray with clear affordance.
- Verify portrait, landscape, large text, keyboard, screen-reader, and system navigation states.

No screen percentages are prescribed here because they should come from device measurements and usability tests, not arbitrary mathematical precision.

---

## 10. Local-first intelligence and capability orchestration

The companion should remain useful without an account, API key, provider configuration, or network connection for core experiences.

### Capability routing proposal

For a requested capability \(c\), choose the least externally dependent compatible executor:

\[
a^* = \arg\min_{a\in A_c}
\left(
w_p P(a)+w_l L(a)+w_r R(a)+w_c C(a)
\right)
\]

subject to hard constraints:
- capability compatibility,
- user consent,
- model/asset license clearance,
- device resource budget,
- privacy policy,
- availability and safety.

Here \(P\) is privacy exposure, \(L\) latency, \(R\) resource cost, \(C\) operational/financial cost. Weights are product decisions and must not override hard consent or license constraints.

Preferred order:
1. Deterministic local application behavior where sufficient.
2. On-device/local open models where compatible and license-cleared.
3. Optional app-managed remote service only after owner-approved hosting, funding, security, privacy, quota, and operational plan.
4. Never require users to paste provider keys into the client.

Model lifecycle on Android should include explicit consent, capability checks, checksum verification, resumable download, cancellation, storage controls, rollback, and thermal/battery/low-memory degradation. No silent large data transfers.

LivingForm and PrivateLanguage must function independently of whether an AI model is installed or available. Raw prompts and sensitive content must not become companion memory by default.

---

## 11. Safety, privacy, and trust requirements

- Local-first and offline-capable core.
- Explicit permission before external sensors, camera, microphone, Bluetooth, or remote processing.
- Data minimization; no default retention of raw sensor/media streams.
- No mental-health, emotion, sobriety, parenting, or vulnerability inference from passive sensor data.
- No hidden telemetry or secret remote reporting.
- Clear indicator for active sensors and external processing.
- User can pause, inspect, export, delete, and reset data.
- Organism memory, spatial preference memory, app settings, and external service records remain separate.
- Autonomy must be bounded, inspectable, interruptible, and reversible.
- Photosensitivity safeguards, brightness limits, reduced motion, and emergency freeze.
- No deceptive background activity or battery-draining loops.
- No claim that the app treats or cures a medical condition.

---

## 12. Verification strategy

Each new mechanism must have a testable contract and evidence.

| Domain | Minimum evidence |
|---|---|
| Organism state | Deterministic unit tests for bounded integration, pause/resume, invalid dt, energy bounds, and state restoration. |
| Private language | First-event creation, permanent pair binding, collision avoidance, intensity monotonicity, import/export compatibility. |
| Sensor events | Permission denied, stale data, missing sensor, noise, duplicate events, rate limits, consent revocation. |
| BRL | Schema validation, deterministic mapping, priority, cancellation, concurrency, cycle prevention, inspect/edit/reset. |
| Audio | No-audio fallback, bounded modulation, audio-clock scheduling, ramping, feedback-loop guard. |
| Gestures | Intentional vs accidental, pointer cancel/loss, multi-touch, orientation, system navigation, accessibility, confidence and confirmation. |
| Geometry | Exact source equations, deterministic sampler, bounds, mirrored symmetry, invalid inputs, multi-angle rendering. |
| Transform | Exactly one state tick/frame, pure composition, no competing mesh writers, bounded dt. |
| Persistence | Versioned schema, migration, corruption recovery, quota failure, export/import and identity continuity. |
| Mobile | Physical Android tests, gesture and three-button navigation, safe areas, performance, thermal/battery, accessibility. |
| Local AI | No-model baseline, model integrity, offline, cancellation/resume, low-memory/thermal fallback, license manifest, no secrets in bundles. |

A green build is not evidence of physical device behavior. Record exact commands, commit SHA, CI run, device/model/OS, and limitations.

---

## 13. Open decisions and unresolved research

1. Recover the exact PR #20 source equations and original owner-supplied geometry parameters; do not approximate them.
2. Reconcile PR #16/#20/#21 dependencies and determine which geometry/adapter work is integrated versus isolated.
3. Verify the current status and branch bases of PR #9, #16, #20, #21, #23, and #24 before integration.
4. Inspect current \`main\` source and map actual event flow, LivingForm lifecycle, persistence, audio graph, renderer, and mobile shell.
5. Establish measured mobile frame-time, memory, battery, and thermal budgets.
6. Calibrate state-model coefficients only from reproducible tests and desired interaction feel.
7. Define stable, versioned event and response schemas before adding generalized BRL infrastructure.
8. Prove one small vertical slice: one existing organism event → semantic behavior → renderer/audio adapters → deterministic tests.
9. Prototype only one safe, reversible gesture setting with visible tap fallback before any adaptive panel fading.
10. Resolve L.I.G.H.T. issue #17 ambiguities (Phase B count interpretation; four compass directions; unplug behavior; early shaping) explicitly before implementation.
11. Complete physical Android and accessibility validation.
12. Keep all AI/provider additions optional, license-cleared, local-first, and owner-approved.

---

## 14. Recommended next implementation sequence

1. **Reconnaissance:** inspect \`main\`, active PRs, current worktrees, \`AGENTS.md\` if present, canonical docs, source modules, persistence, and CI. Record actual branch/commit state.
2. **Integration map:** classify each milestone as merged, open PR, issue/spec only, superseded, or blocked. Do not merge or retarget automatically.
3. **State/event contracts:** document actual current LivingForm and PrivateLanguage APIs; add tests before changing behavior.
4. **Transform baseline:** verify PR #23's one-owner model on current target branch and ensure no competing writes.
5. **Geometry source recovery:** retrieve exact PR #20 equations and verify PR #21 adapter dependencies.
6. **BRL vertical slice:** map one existing event to a semantic response, then visual/audio adapters with loop protection.
7. **Mobile interaction vertical slice:** visible safe-area handle, tap-first behavior, one reversible control, cancellation tests, device validation.
8. **Local-first capability baseline:** keep deterministic capabilities working without models; add optional local model adapter only after license/resource review.
9. **Evidence-led expansion:** no broad rewrite; each phase requires tests, measured device results, and reviewable PR.

---

## 15. Source-of-truth files and records

- \`docs/CORE_PREMISE_AND_AI_PROTOCOL.md\` — canonical product identity and AI contribution protocol.
- \`docs/DEVELOPMENT.md\` — development architecture and workflow guide.
- \`docs/DIRECTION.md\` — product direction and private-language design record.
- \`docs/engineering/BEHAVIOR_AND_SPATIAL_LANGUAGE_SPEC.md\` — BRL and spatial gesture proposal.
- PR #16 — architecture/particle-native embodiment proposal.
- PR #20 — deterministic Particle Harmonic Node geometry sampler.
- PR #21 — Three.js particle adapter track.
- Issue #22 / PR #23 — transform ownership reconciliation and implementation.
- PR #24 — open-source-first engineering charter proposal.
- Issue #14 — safe-content touch-language prototype requirements.
- Issue #17 — L.I.G.H.T. initiation requirements and unresolved decisions.
- Issue #18 — local-first, zero-configuration intelligence requirements.
- Issue #13 — safe artifact extraction workflow requirements.

---

## 16. Contribution provenance

This notebook is a consolidation of repository artifacts and prior design discussions. It intentionally distinguishes verified repository facts from proposed equations and unverified hypotheses. It does not claim to be a verbatim transcript of every prior conversation, nor does it claim that every proposal is implemented.

**Prepared by:** GPT-6 (OpenAI)  
**Date:** 2026-12-16  
**Repository scope:** ArtFlow Infinite only  
**Implementation status:** Documentation handoff; no runtime code changes in this contribution.
