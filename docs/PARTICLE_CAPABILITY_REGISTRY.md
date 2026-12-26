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
validated template presets, concrete feature-addressable Three.js geometry and
object adapters, and can participate in the generic swarm controller's
coordination model. The live bridge refreshes compatible local-neighbor topology
and applies bounded steering at a configurable cadence. All ten are connected to the production scene through an
explicit opt-in API (window.__artflow.createParticleSwarm() and
window.__artflow.attachParticleSwarm(controller)). The toolbox also provides a
LIVING SWARM toggle that creates the ten-family default and disposes it on the
next tap. The swarm is not enabled by default and does not replace or mutate
LivingForm identity or persistence.

The opt-in state means a supported adapter can be attached deliberately; it
does not imply that the app automatically creates a swarm or that device-level
performance has been validated. Custom families remain contract-only until
their own geometry/object adapters are supplied. The states implemented,
contract-only, opt-in, and not-integrated are distinct so UI controls do not
present unavailable behavior as ready.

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
