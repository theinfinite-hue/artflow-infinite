# Living Systems Architecture

## Scope
Defines the organism and environmental systems that embody the Living Companion. Implementation details are provisional; identity and data-integrity boundaries are not.

## Organism identity and lifecycle
Each LivingForm should have a durable identity, creation lineage, evolving state and explicit lifecycle. State dimensions may include energy, mood, age, memory, autonomy, morphology, expression and relationships. Keep identity separate from transient rendering objects so organisms can be saved, restored, moved between environments and exported without losing continuity.

## Geometry as generative grammar
Sacred geometry supplies compositional relationships and transformation rules—not a fixed emblem pasted onto every organism. Morphology may grow, branch, thicken, thin, prune, merge, form membranes or simplify toward coherence. Distinct organisms should develop distinct structural signatures.

## Life is state-driven
An organism should feel alive through a continuous internal model and consequential behavior, not animation alone. Visual expression should be derived from state and context: movement, rhythm, orientation, structural change, light emission, opacity, color, sound and haptics. Avoid arbitrary motion that communicates no meaningful state.

## Private language
The private lexicon is an organism-human relationship artifact. First-experience invention and established signal bindings remain stable for that pair. Signals may become richer in modality, intensity and composition without silently changing established meanings. Hints and dictionaries explain; they do not replace lived learning.

## Memory boundaries
Distinguish:
- organism memory and private lexicon;
- user-approved companion/project memory;
- transient session context;
- environmental observations and sensor events;
- external provider or tool records.

Do not merge these stores or persist sensor observations as personal memory by default. Make retention, deletion, export and provenance understandable and controllable.

## Environmental nervous system
Environmental inputs can include touch, time, device state, orientation, light, sound and future connected sensors. Model observations with source, timestamp, confidence, sensitivity and consent status. Sensor access should be opt-in, purpose-limited and visibly represented. Avoid inferring sensitive traits or turning ambient sensing into hidden surveillance.

## Persistence and portability
Define versioned schemas, migrations, integrity checks and recovery paths. Preserve organism IDs and language bindings through restore/import/export. Migration must be reversible or backed up where feasible. Never silently discard unknown fields from newer organism files.

## Open questions
Document experiments around multi-organism relationships, shared environments, asynchronous cultivation, organism-to-organism influence and cross-device continuity in EVOLUTION_REGISTER.md before making them permanent.
