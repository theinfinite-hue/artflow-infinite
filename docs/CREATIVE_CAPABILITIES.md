# Creative Capabilities Architecture

## Principle
Creative capabilities belong to the Living Companion's expanding repertoire. They are not the product's identity, but neither are they secondary or disposable. The interface may foreground different capabilities according to context and user intent.

## Capability families
- **Sound:** synthesis, instruments, samples, sound design, sequencing, recording, playback and export.
- **Visual:** generative geometry, composition, palettes, animation, visual scenes and export.
- **Language:** private signals, expressive vocabularies, text/voice interfaces and creative writing.
- **Making:** coding, prototyping, project files, assets and workflows.
- **Research:** discovery, synthesis, evidence tracking and reference management.
- **Future modalities:** spatial, haptic, sensor-connected, collaborative and multimodal capabilities.

## Functional integrity
A capability is not complete because a panel or mockup exists. It must have a working execution path, visible state, meaningful feedback, error handling, persistence where expected and tests.

### Audio and sequencer acceptance baseline
- Audible output on supported devices, with a clear audio-unlock path where required by browser policy.
- Play, pause, stop and transport state.
- Tempo, pattern editing and step/voice controls.
- Instrument and sample selection, loading and assignment.
- Recording, playback and export/import paths where supported.
- Organism rhythm/state can influence sound only through explicit, understandable mappings.
- Mobile controls remain usable without horizontal overflow or microscopic targets.
- Tests cover scheduling, transport, sample loading and failure states where practical.

A silent sequencer or visual-only transport is not an accepted implementation.

## Capability contracts
Every capability should declare its identifier, description, inputs, outputs, availability, required permissions, risk class, provider/dependency, cost considerations and test strategy. The UI must report actual availability; never simulate a connected provider or claim an action occurred when it did not.

## Composition
Capabilities should be composable through the orchestration layer. For example, a user may ask the companion to research a sound concept, generate a visual identity, create an audio sketch and package the result. The experience should preserve one task context and companion relationship across these steps.
