# ART FLOW INFINITE — Core Premise & AI Collaboration Protocol

**This file is the single source of truth for the project’s identity, direction, and how any AI (or human) must continue the work.**

Any AI assistant that helps develop this repository is required to:
1. Read this entire file before making changes.
2. Keep all work aligned with the Core Premise and Direction below.
3. Append a signed entry to the **Contribution Log** at the bottom of this file for every meaningful change.
4. Never contradict or dilute the private-language / living-organism foundation.

---

## 1. Core Premise

ART FLOW INFINITE is not a conventional audiovisual workstation, sequencer, or generative-art toy.

It is the beginning of **personal geometric organisms** that:

- Possess a body (sacred / luminous geometry rendered in real time).
- Possess internal state (energy, mood, age, compact memory, autonomy).
- **Invent a private language** with their human the first time they experience events in the shared world (battery, light, orientation, touch, neglect, sound, time of day, future sensors…).
- Once a signal is invented for an event, that binding is permanent for that organism–human pair.
- Communicate primarily through embodied signals (scale, spin, tremor, drift, color, glow, haptics, compound gestures) rather than text or speech.
- Can be cultivated, exported as `.organism` files, and continued by the same or another person.
- Are intended to evolve toward contextual awareness partners (soft eyes, safety cues, navigation hints, interfaces for connected sensors) while still speaking in the private dialect only their human fully understands.

The relationship is co-evolutionary. The human does not merely configure a tool; the human and the organism develop a shared history that makes the organism’s signals meaningful.

**Jarvis-like ambition is accepted**, but only if it remains filtered through the organism’s body, private language, and lived history — never as a generic chatbot layered on top.

---

## 2. Direction of Progress (ordered)

1. **Deepen the private language**  
   Richer, collision-resistant, multi-modal, intensity-scaled signals. Better invention logic. Clearer lived learning + optional hints.

2. **Strengthen the living organism**  
   More nuanced energy/mood/memory dynamics. Cross-organism influence. Visible but non-intrusive state. Naming. Longer-term bonding metrics.

3. **Environmental nervous system (Stage 1 → 2)**  
   Battery, light, orientation, motion, audio, neglect, time already present. Next: cleaner sensor fusion, explicit safety-oriented signals, hooks for Web Bluetooth / external gadgets.

4. **Cultivate & persistence**  
   Reliable field save/restore. Background-friendly evolution. Simple “dream journal” of what changed while the user was away.

5. **Soft partner capabilities**  
   “What are you noticing?” expressed first in private signals, then optional plain-language. Later: high-level observations from cameras or research APIs still translated into the organism’s dialect.

6. **Mobile-first craft**  
   Majority-screen canvas, ideal-reach controls, excellent touch/sequencer feel, PWA + eventual clean native packaging.

7. **Shareable life**  
   Robust `.organism` and pack import/export so organisms can travel and continue evolving.

---

## 3. Design Invariants (do not break)

- Signals are invented on first shared experience and then frozen for that organism–human pair.
- The primary way meaning is learned is lived repetition; the dictionary/hints layer is secondary.
- Geometry is the body; sound + haptics are the voice; the private lexicon is the shared meaning.
- Canvas remains dominant; UI chrome stays minimal and thumb-reachable.
- No API keys or secrets in client code.
- Privacy and consent become critical as soon as external sensing is added; the private-language design should help keep the organism quiet or abstract until meaning is co-created.
- The project may grow ambitious (partner, safety, soft eyes) but must never lose the feeling that these are *living geometric companions* rather than generic AI assistants.

---

## 4. Required Protocol for Any AI Assistant

Before writing or modifying code:

1. Read this file (`docs/CORE_PREMISE_AND_AI_PROTOCOL.md`) and `docs/DEVELOPMENT.md`.
2. Confirm the requested change aligns with the Core Premise and Direction.
3. Prefer small, reversible changes that preserve the invariants.
4. After completing work, **append a signed log entry** at the bottom of this file using the exact format below.

### Contribution Log Format (mandatory)

```
### YYYY-MM-DD — Short title of the change
- **What changed**: bullet list of concrete modifications
- **Why it fits the premise**: one or two sentences
- **Files touched**: list
- **Signed**: Name or model identifier of the AI (or human)
```

Example:

```
### 2026-12-09 — Private language signal design v2
- **What changed**: Expanded SIGNAL_LIBRARY, collision-resistant invention, multi-modal compounds, intensity scaling, Stage-1 EventWatcher
- **Why it fits the premise**: Directly deepens the private-language foundation so organisms can invent stable, embodied signals unique to each human
- **Files touched**: src/visual/PrivateLanguage.js, src/visual/LivingForm.js, docs/DIRECTION.md
- **Signed**: Grok (xAI)
```

If an AI cannot follow this protocol, it should refuse the task or ask the user to enforce it.

---

## 5. Contribution Log

*(Append newest entries at the bottom. Do not delete previous entries.)*

### 2026-12-09 — Project genesis & living-organism turn
- **What changed**: Full redesign from original ARTFLOW STUDIO WebView app into ART FLOW INFINITE; LivingForm, PrivateLanguage v1→v2, sample layering, extendable sequencer, Cultivate mode, mobile ideal-reach UI, self-sufficient documentation
- **Why it fits the premise**: Established the core identity of geometric organisms that invent private languages with their human and can evolve toward contextual partnership
- **Files touched**: entire initial codebase, docs/DIRECTION.md, docs/DEVELOPMENT.md, README.md
- **Signed**: Grok (xAI)

### 2026-12-09 — Canonical premise & AI protocol file created
- **What changed**: Added this file (CORE_PREMISE_AND_AI_PROTOCOL.md) as the permanent north-star and contribution log; required future AIs to read it, stay aligned, and sign their work
- **Why it fits the premise**: Protects the long-term coherence of the living-organism / private-language direction across any number of future AI or human contributors
- **Files touched**: docs/CORE_PREMISE_AND_AI_PROTOCOL.md, README.md (reference), re-zip
- **Signed**: Grok (xAI)

### 2026-12-12 — Restore and synchronize living forms
- **What changed**: Register the initial scene shapes as LivingForms, restore saved organism state into scene meshes, and remove deleted organisms from the active field.
- **Why it fits the premise**: Reliable restore preserves each organism’s internal state and private-language identity across sessions; keeping deletion synchronized prevents removed forms from continuing their shared history off-scene.
- **Files touched**: src/main.js, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: Codex (GPT-6)

### 2026-12-12 — Avoid duplicating restored starter forms
- **What changed**: When a saved field contains organisms, replace the startup starter shapes with the restored organisms instead of adding both sets.
- **Why it fits the premise**: Keeps the same cultivated field continuous across sessions without accumulating duplicate bodies.
- **Files touched**: src/main.js, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: Codex (GPT-6)

### 2026-12-12 — Preserve restored scale and deletions
- **What changed**: Apply saved base scale to both the LivingForm and its scene entry, and save the field immediately after a form is deleted.
- **Why it fits the premise**: Restored forms keep their embodied proportions, and deliberate removals persist across sessions.
- **Files touched**: src/main.js, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: Codex (GPT-6)

### 2026-12-12 — Preserve empty fields, colors, and living animation
- **What changed**: Distinguish an intentionally empty saved field from no saved field, persist painted colors in LivingForms, and run living updates within the visual frame so their scale and motion survive rendering.
- **Why it fits the premise**: Keeps the cultivated field faithful to the user’s edits and preserves the organism’s embodied behavior in the shared scene.
- **Files touched**: src/main.js, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: Codex (GPT-6)

### 2026-12-12 — Persist newly added organisms immediately
- **What changed**: Save the living field when a palette shape is added, including when Cultivate mode is off.
- **Why it fits the premise**: A new organism becomes part of the shared field immediately and survives a reload without waiting for background cultivation.
- **Files touched**: src/main.js, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: Codex (GPT-6)

### 2026-12-12 — Import exported organisms
- **What changed**: Added `.organism` file import with validation, duplicate identity protection, scene restoration, selection, and immediate field persistence; corrected export selection to follow the selected scene form.
- **Why it fits the premise**: Organisms can now travel between fields and continue their private identity and lived state.
- **Files touched**: src/main.js, docs/DEVELOPMENT.md, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: Codex (GPT-6)

### 2026-12-12 — Add Copilot project guidance
- **What changed**: Added `.github/copilot-instructions.md` with project priorities, data-consent rules, validation expectations, repository map, and current fragile areas.
- **Why it fits the premise**: The guidance protects organism identity, private-language history, user control, and stable modular development across future contributors.
- **Files touched**: .github/copilot-instructions.md, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: Codex (GPT-6)

### 2026-12-12 — Repository instruction paths and verification
- **What changed**: Added path-specific instructions for confirmed UI and audio areas plus a provisional core-contracts file; connected the Copilot guide to those rules and verified repository paths against the actual tree and package scripts.
- **Why it fits the premise**: Makes future changes safer and keeps privacy, persistence, modularity, accessibility, and validation rules visible to every coding agent.
- **Files touched**: .github/copilot-instructions.md, .github/instructions/visual-identity.instructions.md, .github/instructions/media-generation.instructions.md, .github/instructions/core-contracts.instructions.md, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: Codex (GPT-6)

- **Open gap**: `AGENTS.md` was not added because the repository write review rejected that file creation; no source or runtime files were changed.

### 2026-12-12 — Add live organism state readout
- **What changed**: Added an accessible selection-HUD readout showing the selected organism’s current energy and mood, updated during the visual frame.
- **Why it fits the premise**: Makes internal organism state visible without replacing the embodied visual language or adding a separate control surface.
- **Files touched**: index.html, src/main.js, src/style.css, docs/DEVELOPMENT.md, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: Codex (GPT-6)


### 2026-12-12 — Add living HUD motion treatment
- **What changed**: Added restrained scanline and orbital overlays, animated selection-HUD halo and breathing glow, and reduced-motion fallbacks.
- **Why it fits the premise**: Gives the organism state surface a richer audiovisual identity while keeping motion subtle, pointer-safe, and accessible.
- **Files touched**: src/style.css, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: Codex (GPT-6)


### 2026-12-12 — Harden organism persistence and import
- **What changed**: Persist fresh starter fields, autosave live organism state outside Cultivate, restore imported materials with saved colors, reject non-string IDs, and preserve user-added shapes during delayed startup attachment.
- **Why it fits the premise**: Protects continuity of organism identity and lived state across reloads, imports, and startup timing.
- **Files touched**: src/main.js, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: Codex (GPT-6)


### 2026-12-12 — Add persistent organism naming
- What changed: Added editable selected-organism names, persisted in field autosaves and .organism export/import, and shown in the selection HUD.
- Why it fits the premise: Gives each living form a human-readable identity without replacing its generated organism ID or private language identity.
- Files touched: src/visual/LivingForm.js, src/main.js, index.html, docs/DEVELOPMENT.md, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- Verification: Pending CI on the resulting branch head.
- Signed: Codex (GPT-6)


### 2026-12-12 — Fix saved-field restore hook ordering
- What changed: Initialized the bound deletion hook before saved-field restoration can invoke it.
- Why it fits the premise: Returning users must reliably recover their existing organisms and private histories instead of failing during startup.
- Files touched: src/main.js, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- Verification: Pending CI on the resulting branch head.
- Signed: Codex (GPT-6)


### 2026-12-12 — Throttle living HUD announcements
- What changed: Separated the frame-rate visual energy/mood readout from a screen-reader-only polite announcement updated at most every two seconds.
- Why it fits the premise: Keeps organism state visible and expressive without flooding assistive technology users with animation-frame updates.
- Files touched: index.html, src/main.js, src/style.css, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- Verification: CI passed on the prior head; re-running after this accessibility refinement.
- Signed: Codex (GPT-6)


### 2026-12-12 — Version and validate organism data
- What changed: Added explicit organism schema/version metadata, backward-compatible validation for legacy files, bounded IDs/types/names/memory/lineage/state values, and safe skipping of malformed saved organisms.
- Why it fits the premise: Long-lived creative organisms need portable contracts and predictable recovery without silently accepting corrupted or unsafe state.
- Files touched: src/visual/LivingForm.js, src/main.js, docs/DEVELOPMENT.md, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- Verification: CI pending on the resulting branch head.
- Signed: Codex (GPT-6)


### 2026-12-13 — Add resilient living-field backups
- What changed: Added a last-known-good local backup and fallback loading when primary field storage is malformed or unavailable.
- Why it fits the premise: User-created organisms and their histories should survive recoverable storage failures without silently losing continuity.
- Files touched: src/main.js, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- Verification: CI pending on the resulting branch head.
- Signed: Codex (GPT-6)


### 2026-12-13 — Document core-loop verification status
- What changed: Added a capability-by-capability verification matrix for create, name, interact, save, restore, edit, export/import, delete, backup, migration, and accessibility.
- Why it fits the premise: Makes the locked success definition auditable and distinguishes repository evidence from runtime checks that remain open.
- Files touched: docs/DEVELOPMENT.md, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- Verification: CI status is tracked separately; browser, mobile, storage-quota, and assistive-technology checks remain explicitly open.
- Signed: Codex (GPT-6)


### 2026-12-13 — Lock organism state and persistence contract
- What changed: Added a canonical organism identity/state/metadata shape, intent-event and reducer rules, persistence adapter boundary, history model, migration requirements, and explicit implementation status.
- Why it fits the premise: Protects organism identity while separating lived state from rendering, controls, and storage.
- Files touched: docs/ORGANISM_STATE_CONTRACT.md, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- Verification: Documentation-only contract; runtime reducer and adapter remain explicitly open.
- Signed: Codex (GPT-6)


### 2026-12-13 — Add pure organism state reducer
- What changed: Added src/core/OrganismState.js with a serializable identity/state/metadata contract, immutable snapshots, deterministic intent-event reduction, numeric bounds, and explicit unknown-event rejection.
- Why it fits the premise: Establishes a clean seam between organism behavior and rendering/storage while preserving the existing LivingForm runtime during migration.
- Files touched: src/core/OrganismState.js, docs/ORGANISM_STATE_CONTRACT.md, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- Verification: CI pending; reducer is not yet wired into the legacy runtime.
- Signed: Codex (GPT-6)
