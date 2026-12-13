# Unified Living-System Architecture

## Architectural identity

ArtFlow Infinite is one living system with three inseparable dimensions:

- **A — Living Companion (foundation / soul):** identity, personality, lived memory, private language, continuity, relationship and evolving behavior.
- **B — Living Environment (embodiment):** geometric presence, spatial interface, expressive movement, environmental events, interaction and creative exploration.
- **C — Intelligence System (capabilities):** intent understanding, reasoning, agents, tools, projects, research, coding, creative generation and automation.

A, B and C are not application modes, separate products, or competing destinations. The companion is the stable subject; its environment is how it is present; its intelligence is how it understands and acts. They cooperate through shared contracts and must be experienced as one continuous system.

## Seven cooperating layers

| Layer | Responsibility | Foundation / boundary |
|---|---|---|
| Identity | Who the companion is; stable identity and organism relationships | Existing LivingForm identities and organism field |
| Memory | What the human and companion explicitly establish across projects and sessions | Versioned project memory, distinct from organism private lexicons |
| Intent | What the human wants to accomplish | Typed intent envelope; no fake AI parser |
| Reasoning | How intent is understood, clarified and planned | Optional provider-neutral planner adapter |
| Orchestration | Which tools and agents can be coordinated, and in what sequence | Capability registry with declared metadata and executable adapters |
| Embodiment | How identity, state and outcomes are expressed | LivingForms, frozen PrivateLanguage bindings, EventWatcher and shared environment |
| Agency | What may happen independently and what requires permission | Risk-classified capabilities; external/destructive actions require approval |

These are cooperating layers, not separate screens. A person should be able to express an intention in the companion's context, see a proposed plan, approve consequential steps, and experience the result through the same living presence.

## Runtime contract

The first shared runtime contract is in src/companion/CompanionKernel.js.

- CompanionKernel composes existing LivingForms, project memory, observed embodied events, a capability registry, and an optional reasoning adapter.
- CompanionMemoryStore stores explicitly recorded project notes, decisions, artifacts, milestones and conversation summaries under artflow-companion-memory-v1.
- Project memory never reads, rewrites or replaces artflow-lang-<organismId> lexicons.
- Environmental observations are delivered to subscribers but are not automatically written into project memory.
- CapabilityRegistry exposes provider-neutral metadata and executes only registered handlers.
- External and destructive capabilities return approval_required unless the caller supplies approval tied to that exact capability. This is an application-layer guard, not a cryptographic security boundary; connected services must also enforce authorization server-side.
- No model provider, remote tool, agent, or autonomous external action is claimed as connected.
- Local companion and organism behavior remains useful with no planner configured.

## Non-negotiable preservation rules

1. Preserve LivingForm identity/state, cultivation, serialization, restoration and export behavior.
2. Preserve PrivateLanguage first-experience invention and frozen organism/human bindings. Never merge project notes into the private lexicon.
3. Preserve EventWatcher's privacy boundaries; observations are not transcripts and are not automatically persisted.
4. Keep the living geometric presence central; do not create three competing top-level modes for A/B/C.
5. Keep providers and secrets out of client code; credentials belong behind trusted server-side integrations.
6. Show actual provider/capability availability; never simulate a live connection.
7. Ask before consequential, external, destructive or privacy-sensitive actions.
8. Creative workspaces, including audio, are contextual capabilities, not the companion's identity.

## Current implementation boundary

The first slice adds the provider-neutral kernel, project memory store, capability registry and tests, and connects environmental observations to the kernel while preserving existing LivingForm and PrivateLanguage behavior. It does not connect an AI model, external agent, cloud memory, autonomous task runner, or new chat UI. Those require separately reviewed adapters, permissions and user consent.

## Delivery sequence

1. Unify the runtime: kernel, project-memory boundary, capability contracts and event bridge.
2. Deepen continuity: reliable organism restoration and user-visible project context without merging private lexicons.
3. Add reasoning: connect a provider-neutral planner through a trusted backend with typed intent and plan schemas.
4. Add orchestration: specialized capabilities/agents, approval checkpoints, progress and result events.
5. Embodied interaction: express understanding, questions, plans and outcomes through the living environment and stable mobile UI.
6. Expand creation: visual, audio, writing, coding, research and automation workspaces as companion capabilities.
7. Validate: unit/integration tests, web build, Android APK, persistence, privacy/permission checks and real-device interaction.

## Acceptance criteria for this foundation

- A/B/C are implemented as one companion runtime, not three competing modes.
- Existing LivingForm and PrivateLanguage modules remain intact.
- Project memory uses its own versioned key and never overwrites organism lexicons.
- Environmental events can be observed without automatic persistence.
- Capability metadata can be listed without exposing executable handlers.
- External/destructive capability execution is approval-gated.
- Missing reasoning providers are reported honestly.
- Tests cover memory boundaries, capability registration/execution, approval gates and event delivery.
