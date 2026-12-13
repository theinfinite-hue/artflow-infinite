# Organism State and Persistence Contract

This document locks the canonical contract for the persistent-organism migration. The current runtime remains JavaScript; the examples use JSDoc-compatible shapes rather than requiring a TypeScript migration.

## Canonical state

An organism has immutable identity metadata and one serializable mutable state object:

```js
{
  identity: {
    organismId: "org_...",
    createdAt: "2026-12-13T00:00:00.000Z",
    name: ""
  },
  state: {
    type: "icosahedron",
    born: 0,
    age: 0,
    energy: 0.5,
    mood: 0,
    memory: [],
    lineage: [],
    color1: "#37e5ef",
    color2: "#f04a9a",
    baseScale: 1,
    autonomy: 0.35,
    position: { x: 0, y: 0, z: 0 }
  },
  metadata: {
    schema: "artflow-organism",
    version: 2,
    lastSavedAt: null
  }
}
```

Rules:

- `identity.organismId` is generated once and never changed by rename, import, migration, or rendering.
- `identity.name` is user-editable and is not used as an identifier.
- `state` contains all mutable organism behavior and appearance data.
- `metadata.version` selects migration logic; old versions are never edited in place.
- Rendering receives a snapshot and must not mutate the canonical object.
- Controls emit intent events; they do not write directly into organism state.
- Persistence serializes the complete contract, not a partial visual entry.

## Event contract

Events are plain data:

```js
{ type: "organism/rename", name: "Nova" }
{ type: "organism/interact", intensity: 0.5, source: "touch" }
{ type: "organism/set-color", color1: "#37e5ef", color2: "#f04a9a" }
{ type: "organism/set-position", position: { x: 0, y: 0, z: 0 } }
{ type: "organism/tick", dt: 0.016, bands: { bass: 0, mid: 0, high: 0 } }
{ type: "organism/reset-memory" }
```

The reducer must be deterministic for the same state, event, and supplied random seed. Runtime randomness must eventually move behind an injectable source.

## Reducer contract

```js
next = reduce(previous, event, context)
```

The reducer:

- returns a new state value
- does not mutate `previous`
- rejects unknown or malformed events
- clamps numeric values to documented bounds
- preserves identity unless an explicit migration creates it
- records reversible events for undo/redo
- does not access DOM, WebGL, localStorage, or audio APIs

## Persistence adapter contract

The first adapter may use localStorage, but its boundary must be replaceable:

```js
{
  save(field): Promise<void>,
  load(fieldId): Promise<Field | null>,
  exportOrganism(organismId): Promise<Blob>,
  importOrganism(input, mode): Promise<Organism>,
  deleteOrganism(organismId): Promise<void>,
  restoreBackup(fieldId): Promise<Field | null>
}
```

Writes must use a temporary serialized value or backup-first strategy so an interrupted write cannot destroy the last valid field.

## History

History is separate from organism identity:

```js
{
  past: Event[],
  present: OrganismSnapshot,
  future: Event[]
}
```

Undo and redo must never create a new organism ID. A user-visible “start fresh” action creates a new organism explicitly.

## Migration

Migration is a pure pipeline:

```js
migrate(input) -> currentVersionContract
```

A migration must:

- preserve organism ID when present
- preserve all supported user data
- report fields it could not preserve
- reject unsupported versions clearly
- never silently downgrade data

## Current implementation status

- Contract documented: implemented.
- Existing LivingForm serialization: partially aligned.
- Pure reducer: implemented in `src/core/OrganismState.js`; not yet wired to the legacy runtime.
- Renderer read-only snapshots: open.
- Persistence adapter abstraction: open.
- Full event history: open.
- Desktop/mobile/browser verification: open.

This contract is intentionally additive. Until the reducer migration is complete, existing runtime behavior remains the compatibility path.
