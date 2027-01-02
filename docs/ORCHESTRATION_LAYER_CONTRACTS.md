# Orchestration Layer Contracts

## Status and intent

This document turns the existing Living Systems and Intelligence & Orchestration architecture into small implementation slices. It is a contract and execution plan, not a claim that the runtime already contains these layers.

The companion remains one continuous subject. Identity, environment, intelligence, visual expression, sound and interaction are coordinated dimensions—not separate assistants or independent applications.

## Design rules

1. **One owner per kind of state.** Organism identity and durable organism state belong to the LivingForm/domain layer. Renderer objects are projections. The orchestration coordinator owns work scheduling, not organism state.
2. **Communicate through typed messages.** A layer may call its own internal collaborators, but cross-layer communication uses versioned contracts rather than importing another layer's private implementation.
3. **Observed facts stay distinct from interpretations.** A touch event is an observation; "the companion was invited closer" is an interpretation with confidence and provenance.
4. **Deterministic core, replaceable adapters.** Core routing, policy and state transitions must be testable without a model provider, network, sensor or renderer.
5. **Bound every loop.** Work queues, retries, frame-time work and background tasks need limits, cancellation and back-pressure.
6. **Fail visibly and safely.** Failed, unavailable, denied and timed-out operations remain distinct outcomes. No layer may report success for a downstream operation it did not verify.
7. **Preserve the human approval boundary.** External writes, destructive operations, sensitive access and release actions require explicit authorization enforced at the capability boundary.
8. **Keep audio first-class.** Visual and audio expression are sibling outputs of shared expression intent; neither is a hidden side effect of the other.

## Layer map and ownership

| Layer | Owns | Accepts | Emits |
|---|---|---|---|
| 1. Identity & continuity | Stable companion/organism IDs, lifecycle references, versioned durable state | Restore/import requests, validated domain changes | Identity references, lifecycle events, snapshots |
| 2. Observation & context | Normalized observations and ephemeral context; source, time, confidence, consent | Touch, audio, device, time and environment observations | Context updates and interpreted signals with provenance |
| 3. Behavior & decision | Explicit behavior state machine, priorities, deterministic rules, uncertainty | Context updates, user intent, approved capability results | Behavior decisions and expression intents |
| 4. Expression & embodiment | Translation of expression intent into visual, audio, language and haptic adapter commands | Expression intents and current presentation constraints | Renderer/audio/interface commands and acknowledgements |
| 5. Capability & tool boundary | Capability registry, schemas, risk classes, permission and approval enforcement | Typed capability requests | Verified results, denials, failures and provenance |
| 6. Orchestration & recovery | Scheduling, dependency tracking, cancellation, bounded retries, checkpoints and resume | Typed work items and layer events | Work status, dispatches, checkpoints and recovery outcomes |

These are logical responsibilities, not necessarily six separate processes or packages. Start as small modules with explicit interfaces; split deployment or process boundaries only when evidence justifies it.

## Shared message envelope

Every cross-layer message should carry the minimum metadata needed to route, validate, cancel and audit it:

- `schemaVersion`: contract version.
- `messageId`: unique message identity.
- `correlationId`: groups a user intent and its resulting work.
- `causationId`: message that directly caused this message, when applicable.
- `source`: producing layer or adapter.
- `kind`: registered message type.
- `createdAt`: timestamp.
- `subjectId`: companion or organism ID when relevant; never infer one.
- `payload`: type-validated data for the registered kind.
- `sensitivity` and `consent`: explicit data-handling metadata where applicable.
- `expiresAt` or cancellation token: for transient work that must not execute stale.

Do not put secrets, raw credentials or unrestricted sensor histories in the envelope. Do not use unvalidated arbitrary JavaScript objects as cross-layer contracts. Unknown schema versions must be rejected or quarantined without destroying the source data.

## Standard outcome vocabulary

Cross-layer calls return a discriminated outcome, not a truthy value:

- `ok`: operation completed and its result was verified.
- `accepted`: work was queued, not completed.
- `denied`: policy or approval prevented execution.
- `unavailable`: required capability or adapter is not connected.
- `invalid`: schema or precondition failed.
- `cancelled`: cancellation was honored.
- `timeout`: bounded execution expired.
- `failed`: operation failed; include a safe error code and retryability.

An accepted task must never be presented as completed. Retries require an idempotency key and must not repeat non-idempotent side effects automatically.

## Dependency direction

- Identity/domain state must not import renderer or provider SDKs.
- Observation adapters publish normalized observations; they do not directly mutate LivingForms or trigger external actions.
- Behavior consumes observations and emits decisions; it does not manipulate Three.js objects or invoke arbitrary tools.
- Expression adapters consume expression intents; they do not decide companion intent.
- Capability adapters are invoked only through the policy boundary.
- The coordinator schedules and records work; it does not become a second source of organism truth.
- Renderer frame loops remain bounded and independent of long-running orchestration tasks.

## Small implementation slices

### Slice 0 — Contract and event fixtures

Deliver typed message definitions, outcome vocabulary, schema validation and deterministic fixtures. No runtime behavior changes. Tests prove malformed, unknown-version and expired messages are rejected safely.

### Slice 1 — Local event intake

Normalize one low-risk source at a time, beginning with app-owned touch events. Attach source, timestamp, coordinate space, consent and correlation metadata. Publish observations only; do not infer emotion or persist raw touch streams as personal memory.

### Slice 2 — Deterministic behavior coordinator

Consume normalized observations and user intent through a small explicit state machine. Define priority, deduplication, cancellation and stale-event rules. No LLM/provider dependency. A replay of the same ordered inputs must produce the same decisions.

### Slice 3 — Expression intent bridge

Emit a renderer-neutral expression intent. First connect one visual response, then one audio response, with both derived from the same behavior decision. Preserve the existing single VisualEngine transform owner and audio-engine lifecycle. Adapters acknowledge actual application or return a typed failure.

### Slice 4 — Capability registry and policy gate

Register one harmless read-only capability first. Validate its input/output schema, availability, risk classification, timeout and provenance. Add write-capable or sensitive capabilities only after approval enforcement and denial tests exist.

### Slice 5 — Durable work and recovery

Add bounded work records, idempotency, checkpointing and resume for tasks that genuinely need to outlive a frame or session. Keep transient observations, organism memory, companion/project memory and external tool records in separate stores.

### Slice 6 — Provider adapters

Only after local deterministic coordination is reliable, add optional provider adapters behind the same contract. Declare model/version, cost, latency, privacy, availability and licensing. Core companion presence, visual behavior and sound must remain useful when every provider is absent.

Each slice is a separate reviewable change with focused tests, an explicit non-goal list, measured performance impact and a rollback path. A slice is not complete merely because its module exists.

## Minimum acceptance criteria for every slice

- Contract and ownership are documented.
- Tests cover success, invalid input, unavailable dependency, denial, cancellation and failure as applicable.
- No duplicate state owner or hidden cross-layer mutation is introduced.
- No credentials or sensitive raw observations are logged.
- Queue size, retry count and execution time are bounded.
- Existing persistence, private-language bindings, audio lifecycle and mobile interaction remain intact.
- Exact-head CI/build evidence is recorded; physical-device checks are listed separately.
- The PR states implemented, tested, partial, scaffolded, not designed and remaining work.

## First integration target

The first end-to-end milestone should be deliberately small:

**app-owned touch observation → normalized event → deterministic behavior decision → one renderer-neutral expression intent → acknowledged visual response.**

Then add an audio response to the same intent. This proves the layers cooperate without requiring a remote model, a new agent framework, a broad UI rewrite or autonomous external actions.

## Explicit non-goals

- No new model provider, cloud service, credentials or paid dependency.
- No autonomous repository writes, messages, purchases, releases or deployments.
- No inference of emotion or sensitive traits from touch or ambient signals.
- No replacement of LivingForm identity, PrivateLanguage, persistence or the current renderer in this documentation slice.
- No claim that a queue, registry or coordinator is a functioning background worker until its runtime, supervision and recovery are actually implemented and tested.
