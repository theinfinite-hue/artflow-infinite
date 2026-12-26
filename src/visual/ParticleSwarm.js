/**
 * Deterministic local-neighborhood swarm topology and steering reference.
 *
 * This is a CPU reference model. It creates sparse links using a uniform
 * spatial hash; it does not make rendering decisions or mutate particles.
 */
import { negotiateParticleConnection } from './ParticleSystemSpec.js';

const ZERO = Object.freeze({ x: 0, y: 0, z: 0 });
const MAX_SWARM_PARTICLES = 100000;
const MAX_NEIGHBORS_PER_PARTICLE = 128;
const compareId = (a, b) => String(a.id).localeCompare(String(b.id));

function validateParticle(particle) {
  if (!particle || (typeof particle.id !== 'string' && !Number.isSafeInteger(particle.id))) {
    throw new TypeError('Every swarm particle needs a string or safe-integer id');
  }
  if (!particle.position || ['x', 'y', 'z'].some((key) => !Number.isFinite(particle.position[key]))) {
    throw new TypeError(`Particle ${particle.id} needs finite x, y, and z coordinates`);
  }
  const velocity = particle.velocity ?? ZERO;
  if (['x', 'y', 'z'].some((key) => !Number.isFinite(velocity[key] ?? 0))) {
    throw new TypeError(`Particle ${particle.id} has invalid velocity`);
  }
  if (!Array.isArray(particle.ports) || particle.ports.length === 0) {
    throw new TypeError(`Particle ${particle.id} needs at least one declared connection port`);
  }
  return { ...particle, velocity: { x: velocity.x ?? 0, y: velocity.y ?? 0, z: velocity.z ?? 0 } };
}

function cellKey(x, y, z) {
  return `${x},${y},${z}`;
}

export class ParticleSwarmCoordinator {
  constructor({
    neighborRadius = 1,
    maxNeighbors = 12,
    separationWeight = 1,
    alignmentWeight = 0.8,
    cohesionWeight = 0.35
  } = {}) {
    if (!Number.isFinite(neighborRadius) || neighborRadius <= 0) {
      throw new RangeError('neighborRadius must be finite and positive');
    }
    if (!Number.isInteger(maxNeighbors) || maxNeighbors < 1 || maxNeighbors > MAX_NEIGHBORS_PER_PARTICLE) {
      throw new RangeError('maxNeighbors must be an integer from 1 to ' + MAX_NEIGHBORS_PER_PARTICLE);
    }
    for (const [name, value] of Object.entries({
      separationWeight, alignmentWeight, cohesionWeight
    })) {
      if (!Number.isFinite(value) || value < 0) throw new RangeError(`${name} must be finite and non-negative`);
    }
    this.neighborRadius = neighborRadius;
    this.maxNeighbors = maxNeighbors;
    this.weights = { separationWeight, alignmentWeight, cohesionWeight };
  }

  /**
   * Build a deterministic, bounded-degree graph of compatible nearby particles.
   * A particle can connect to another family; compatible ports are required.
   */
  update(inputParticles) {
    if (!Array.isArray(inputParticles)) throw new TypeError('particles must be an array');
    if (inputParticles.length > MAX_SWARM_PARTICLES) {
      throw new RangeError('Swarm exceeds the 100000-particle reference budget');
    }
    const particles = inputParticles.map(validateParticle).sort(compareId);
    const ids = new Set();
    for (const particle of particles) {
      const key = String(particle.id);
      if (ids.has(key)) throw new TypeError(`Duplicate swarm particle id: ${key}`);
      ids.add(key);
    }

    const radius = this.neighborRadius;
    const radiusSquared = radius * radius;
    const buckets = new Map();
    const cellOf = (position) => ({
      x: Math.floor(position.x / radius),
      y: Math.floor(position.y / radius),
      z: Math.floor(position.z / radius)
    });

    for (const particle of particles) {
      const cell = cellOf(particle.position);
      const key = cellKey(cell.x, cell.y, cell.z);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(particle);
    }

    // Keep only the nearest maxNeighbors candidates per particle. A dense
    // neighborhood can still require comparisons, but candidate memory stays
    // O(N * maxNeighbors) instead of retaining every possible local edge.
    const nearestById = new Map(particles.map((particle) => [String(particle.id), []]));
    const candidateCompare = (left, right) => (
      left.distanceSquared - right.distanceSquared
      || compareId(left.a, right.a)
      || compareId(left.b, right.b)
    );
    const retainNearest = (list, candidate) => {
      if (list.length < this.maxNeighbors) {
        list.push(candidate);
        return;
      }
      let worstIndex = 0;
      for (let i = 1; i < list.length; i += 1) {
        if (candidateCompare(list[i], list[worstIndex]) > 0) worstIndex = i;
      }
      if (candidateCompare(candidate, list[worstIndex]) < 0) list[worstIndex] = candidate;
    };

    for (const particle of particles) {
      const cell = cellOf(particle.position);
      const nearest = nearestById.get(String(particle.id));
      for (let dx = -1; dx <= 1; dx += 1) {
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dz = -1; dz <= 1; dz += 1) {
            const bucket = buckets.get(cellKey(cell.x + dx, cell.y + dy, cell.z + dz));
            if (!bucket) continue;
            for (const other of bucket) {
              if (compareId(particle, other) >= 0) continue;
              const x = particle.position.x - other.position.x;
              const y = particle.position.y - other.position.y;
              const z = particle.position.z - other.position.z;
              const distanceSquared = x * x + y * y + z * z;
              if (distanceSquared <= 1e-12 || distanceSquared > radiusSquared) continue;
              const connection = negotiateParticleConnection(particle, other);
              if (!connection) continue;
              const candidate = { a: particle, b: other, distanceSquared, connection };
              retainNearest(nearest, candidate);
              retainNearest(nearestById.get(String(other.id)), candidate);
            }
          }
        }
      }
      nearest.sort(candidateCompare);
    }

    const uniqueCandidates = new Map();
    for (const nearest of nearestById.values()) {
      for (const candidate of nearest) {
        const key = String(candidate.a.id) + "\u0000" + String(candidate.b.id);
        if (!uniqueCandidates.has(key)) uniqueCandidates.set(key, candidate);
      }
    }
    const candidates = [...uniqueCandidates.values()].sort(candidateCompare);

    const degree = new Map(particles.map((particle) => [String(particle.id), 0]));
    const neighbors = new Map(particles.map((particle) => [String(particle.id), []]));
    const edges = [];
    for (const candidate of candidates) {
      const aId = String(candidate.a.id);
      const bId = String(candidate.b.id);
      if (degree.get(aId) >= this.maxNeighbors || degree.get(bId) >= this.maxNeighbors) continue;
      degree.set(aId, degree.get(aId) + 1);
      degree.set(bId, degree.get(bId) + 1);
      neighbors.get(aId).push(bId);
      neighbors.get(bId).push(aId);
      edges.push({
        a: aId,
        b: bId,
        distance: Math.sqrt(candidate.distanceSquared),
        connection: candidate.connection
      });
    }

    const byId = new Map(particles.map((particle) => [String(particle.id), particle]));
    const steering = new Map();
    for (const particle of particles) {
      const particleId = String(particle.id);
      const linked = neighbors.get(particleId).map((id) => byId.get(id));
      if (linked.length === 0) {
        steering.set(particleId, { ...ZERO });
        continue;
      }

      let separationX = 0; let separationY = 0; let separationZ = 0;
      let alignmentX = 0; let alignmentY = 0; let alignmentZ = 0;
      let centerX = 0; let centerY = 0; let centerZ = 0;
      for (const other of linked) {
        const dx = particle.position.x - other.position.x;
        const dy = particle.position.y - other.position.y;
        const dz = particle.position.z - other.position.z;
        const distanceSquared = Math.max(1e-8, dx * dx + dy * dy + dz * dz);
        separationX += dx / distanceSquared;
        separationY += dy / distanceSquared;
        separationZ += dz / distanceSquared;
        alignmentX += other.velocity.x;
        alignmentY += other.velocity.y;
        alignmentZ += other.velocity.z;
        centerX += other.position.x;
        centerY += other.position.y;
        centerZ += other.position.z;
      }
      const count = linked.length;
      steering.set(particleId, {
        x: (separationX / count) * this.weights.separationWeight
          + (alignmentX / count - particle.velocity.x) * this.weights.alignmentWeight
          + (centerX / count - particle.position.x) * this.weights.cohesionWeight,
        y: (separationY / count) * this.weights.separationWeight
          + (alignmentY / count - particle.velocity.y) * this.weights.alignmentWeight
          + (centerY / count - particle.position.y) * this.weights.cohesionWeight,
        z: (separationZ / count) * this.weights.separationWeight
          + (alignmentZ / count - particle.velocity.z) * this.weights.alignmentWeight
          + (centerZ / count - particle.position.z) * this.weights.cohesionWeight
      });
    }

    return {
      edges,
      neighbors,
      steering,
      stats: {
        particleCount: particles.length,
        candidateCount: candidates.length,
        acceptedEdges: edges.length,
        maxObservedDegree: [...degree.values()].reduce((maximum, value) => Math.max(maximum, value), 0)
      }
    };
  }
}
