# Particle Capability Registry

Example:

    import { getParticleCapabilityRegistry } from '../src/visual/ParticleCapabilityRegistry.js';
    const registry = getParticleCapabilityRegistry();
    console.log(registry.families);

The registry is a machine-readable snapshot of the particle system's current
vocabulary and implementation coverage. It supports tooling, authoring
interfaces, capability discovery, diagnostics, and extension validation
without hard-coding family lists into UI code.

## What it reports

- Morphology family identity and primitive descriptor.
- Template ID, rendering-mode contract, S/M/L tiers, declared capabilities,
  roles, ports, body zones, and concrete feature-address vocabulary.
- Separate implementation states for template contracts, swarm coordination,
  feature-color sampling, Three.js geometry adapters, Three.js object adapters,
  and production-scene integration.

## Evidence and implementation boundaries

The built-in registry currently contains ten morphology families. All ten have
validated template presets and can participate in the generic swarm controller's
coordination model. Triangle, orb, and line have concrete feature-addressable
Three.js geometry and object adapters. The other seven families are currently
template/coordination contracts; their family-specific Three.js adapters remain
future work.

No family is reported as production-scene-integrated. The registry therefore
does not imply that a capability declaration guarantees a visible production
rendering. The states implemented, contract-only, and not-integrated are
intentionally distinct so future UI controls can avoid presenting unavailable
behavior as ready.

## Extension use

getParticleCapabilityRegistry({ templates }) accepts validated templates,
including custom registered families. Custom feature addresses are included in
the snapshot. A custom family is not treated as renderer-supported merely
because its template validates; a concrete geometry/object adapter must be
implemented and explicitly added to the adapter coverage policy.

getParticleFamilyCapabilities(family) returns one family record or null.
getParticleFamiliesByCapability(capability) finds families whose templates
declare that capability. Returned registry snapshots are deeply frozen.

## Validation

tests/ParticleCapabilityRegistry.test.js checks built-in family coverage,
feature addresses, declared capabilities, immutable query results, adapter
coverage, and custom-family honesty. Run npm test and npm run build.
