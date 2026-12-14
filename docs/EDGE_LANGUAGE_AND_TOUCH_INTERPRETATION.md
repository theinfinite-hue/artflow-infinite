# Edge Language & Touch Interpretation Specification

**Status:** Proposed implementable interaction architecture  
**Purpose:** Turn the phone's edges and touch surface into a learnable, spatial communication language shared by the user and the Living Companion.

This document refines the owner's original concept: edge panels teach an initial vocabulary; frequent controls acquire personalized gesture sub-triggers; panels progressively recede as a shared vocabulary becomes reliable; edge position and inward depth carry meaning. The same event-and-interpretation principles extend to organism reactions and audio expression.

## 1. The concept: a spatial language, not a gesture shortcut collection

The screen is an expressive instrument. Its edges are the entry points and grammatical boundaries of a language. A touch is not interpreted solely by its shape; it is interpreted through:
- where it begins;
- where it travels;
- how far it travels inward;
- its direction, duration and rhythm;
- the current environment and visible control context;
- the user's established, confirmed vocabulary;
- the organism's current state and the action's consequences.

The system should learn a reliable mapping between a person's intentional touch patterns and useful actions. The companion should answer through visual, tactile and optional audio expression, so the interaction feels reciprocal rather than like operating an invisible settings menu.

Do not claim that a gesture reveals the user's emotion or hidden mental state. Interpret only the observable input, explicit context and confirmed preferences.

## 2. Touch event model

Normalize raw pointer/touch input into a platform-neutral event before interpreting it. Preserve raw timing and coordinates for the active gesture, but do not retain detailed touch traces indefinitely.

Suggested normalized event:

```ts
type SpatialInput = {
  pointerId: number;
  phase: "start" | "move" | "end" | "cancel";
  source: "touch" | "stylus" | "mouse" | "accessibility";
  edge: "left" | "right" | "top" | "bottom" | "surface" | "none";
  edgePosition: number;       // 0..1 along the selected edge
  inwardDistance: number;     // normalized 0..1 relative to usable display span
  deltaX: number;
  deltaY: number;
  path: Array<{ x: number; y: number; t: number }>;
  durationMs: number;
  velocity: number;
  direction: number;          // radians or a stable enum
  display: { width: number; height: number; orientation: "portrait" | "landscape" };
  contextId: string;
  timestamp: number;
};
```

This is a proposed contract, not an existing repository API. Use Pointer Events where possible and adapt native Android/Capacitor input behind a platform adapter. Handle pointer capture, pointer cancellation, app backgrounding, orientation changes, multi-touch, safe areas and system navigation regions.

**Important physical limitation:** ordinary capacitive touchscreens generally do not report a finger's true height above the glass. In this language, “depth” means the distance the finger travels inward across the display. Hover/air-depth may only be used on hardware and APIs that explicitly provide reliable data.

## 3. The spatial grammar

Treat a gesture as a small phrase with grammatical features, not a hard-coded magic swipe.

| Feature | Meaning in the language |
|---|---|
| Edge | Which interaction domain or contextual entry point is addressed |
| Position along edge | Which control family, organism region or parameter group |
| Inward depth | Scope or level of adjustment: reveal, common, detailed, advanced |
| Direction / trajectory | Select, adjust, move, confirm, reverse or dismiss |
| Duration / hold | Inspect, preview, sustain or request explanation |
| Speed / rhythm | Fine vs. coarse adjustment or a deliberate repeated command |
| Return path | Commit, cancel, close or restore, depending on the phrase |
| Current context | Which organism, workspace, parameter or task receives the command |

The mapping is personalized and context-aware. Do not hard-code “left always means navigation” or “right always means settings” as a universal truth. Provide an initial default vocabulary that can be reassigned and learned.

### Initial teachable grammar

1. **Edge approach:** a short inward movement reveals the panel or its hint.
2. **Along-edge movement:** moves through a labelled family of controls.
3. **Inward depth:** selects the level of control detail or adjustment range.
4. **Hold:** previews the selected action and explains its effect.
5. **Fine movement:** changes a value continuously with immediate preview.
6. **Release:** commits only when the action's confirmation policy allows it.
7. **Return/reverse:** cancels or closes; it must not unexpectedly undo committed work.
8. **Double tap / tap rhythm:** may become a user-defined phrase only after explicit learning and confirmation.

A single gesture must not be overloaded with several plausible meanings. When context or intent is ambiguous, reveal the panel and ask for a visible choice.

## 4. Interpreting individual touches

Every touch should pass through the same staged interpreter:

1. **Acquire:** determine whether the pointer began in an eligible edge zone, visible control, organism hit target or ordinary canvas area.
2. **Classify:** distinguish tap, drag, edge-reveal, hold, adjustment, multi-touch, cancellation and accidental contact.
3. **Resolve context:** identify the active environment, selected organism, focused control, current parameter range and any open panel.
4. **Match phrase:** compare the normalized gesture features with explicit defaults and the user's confirmed bindings.
5. **Estimate confidence:** combine match quality, context uniqueness, calibration, prior confirmed use and recent corrections.
6. **Preview:** show the predicted target/action and its likely effect when confidence or action risk requires it.
7. **Execute:** dispatch a semantic command, never directly mutate DOM/Three.js/audio internals from the recognizer.
8. **Respond:** provide immediate visual/haptic feedback and optional organism/audio expression.
9. **Learn:** update only from confirmed intentional outcomes, corrections or explicit user approval.

Suggested semantic command envelope:

```ts
type CompanionCommand = {
  id: string;
  intent: string;                 // e.g. "organism.adjust.energy"
  target: { kind: string; id: string };
  value?: number | string | boolean;
  source: "visible-control" | "learned-gesture" | "voice" | "automation";
  confidence: number;             // 0..1
  confirmation: "none" | "preview" | "explicit";
  contextId: string;
  mappingId?: string;
  createdAt: number;
};
```

The command is the boundary between input language and the companion's domain behavior. Domain systems validate it again before execution.

## 5. Confidence, risk and progressive disappearance

Panel transparency is a consequence of demonstrated reliability—not a reward for raw repetition.

Track evidence per binding, not one global confidence score. A user may be fluent with one control and unfamiliar with another.

A binding's evidence can include:
- number of deliberate successful activations;
- stability of gesture shape and context;
- explicit confirmations;
- corrections, cancellations and false activations;
- time since last successful use;
- whether the user repeatedly chooses the visible control instead.

Do not infer intent from frequency alone. Do not learn from interrupted, cancelled, accidental or ambiguous gestures.

Suggested staged policy (thresholds are configurable and must be calibrated with usability testing):

| Stage | Interaction behavior |
|---|---|
| 0 — Teaching | Panel visible with labels and a clear gesture demonstration |
| 1 — Familiar | Panel remains visible; likely shortcut is hinted |
| 2 — Preview | Gesture predicts the action; user confirms |
| 3 — Fluent | Safe reversible action can activate directly; panel is faint or contextual |
| 4 — Ambient | Panel is hidden by default but a visible edge cue, help route and recovery gesture remain |
| Reset | User can restore full panels and clear or edit learned bindings |

Never remove every discoverable affordance. Preserve a reliable reveal gesture, a settings route, an accessible control list and a reset action. The user must never become locked out because the interface learned incorrectly.

For high-impact actions—deletion, export overwrite, external communication, purchases, privacy, account, permissions, irreversible changes—gesture confidence never substitutes for explicit confirmation.

## 6. How the organism participates

The organism is not merely the target of a command. It is a participant that can express acknowledgement, uncertainty, invitation, resistance due to a constraint, completion or a request for clarification.

Use a semantic interaction lifecycle:
- **Notice:** the touch enters its interaction field; the organism may orient, brighten or attend.
- **Interpret:** the system resolves the likely intent and target.
- **Acknowledge:** the organism signals that it understood the target or is previewing the action.
- **Respond:** the requested state transition or behavior occurs.
- **Integrate:** the organism's state and relevant history update according to explicit rules.
- **Express outcome:** the organism communicates completion, partial completion, failure or uncertainty.

Illustrative mappings (personalities and mappings remain organism-specific):

| Touch phrase | Possible organism interpretation | Possible response |
|---|---|---|
| Gentle short contact | Attention / greeting | Orient toward touch, soft pulse |
| Slow inward approach | Invitation to engage | Gradual approach or opening morphology |
| Sustained contact | Maintain this interaction | Stable connection, sustained light or tone |
| Repeated confirmed phrase | Familiar shared signal | Recognizable learned response |
| Quick retreat | Cancel / give space | Release, settle or return to prior state |
| Circular movement | Explore / rotate / compose | Follow trajectory, transform orientation |
| Two-finger expansion | Enlarge / open / broaden | Expand form or reveal broader context |
| Two-finger contraction | Reduce / focus / contain | Contract or focus, if supported by context |

These are hypotheses to test, not universal emotional meanings. The same movement may mean different things in different contexts; the system must disambiguate visibly rather than invent certainty.

The organism's response must be state-driven and reproducible enough to inspect, save and test. Preserve its identity and established private-language bindings. Do not silently rewrite its lexicon because a gesture was used.

## 7. Audio as a parallel expressive language

Audio participates in the same semantic command and behavior events, but uses an audio-specific adapter and clock.

A gesture or organism event may map to:
- pitch or harmonic movement;
- timbre/filter/texture;
- rhythm, pulse, subdivision or tempo;
- dynamics and envelopes;
- spatial position and width;
- modulation depth and rate;
- sequencer pattern or voice parameters.

Examples:
- A gentle greeting may produce a soft, short signature motif.
- A continuous adjustment may smoothly modulate a bounded sound parameter.
- A completed action may resolve a motif or pulse.
- An uncertain interpretation may use a restrained preview sound only if the user enables it.
- Organism movement/state may influence a composition through explicit mappings.

Audio must never be required for basic interaction. Respect mute, volume, audio unlock and reduced-sensory preferences. Avoid surprise loudness, clipping, rapid modulation and feedback loops. Use AudioContext time for precise scheduling; UI timers are not an audio clock.

## 8. Learning architecture and memory boundaries

Separate these stores:
- **Gesture vocabulary:** explicit defaults and user-approved phrase definitions.
- **Spatial preference memory:** confirmed bindings, panel visibility, sensitivity and corrections.
- **Organism memory:** organism-specific lived state and experiences.
- **Private language:** established organism-human signal bindings.
- **Behavior definitions:** versioned event-to-response rules.
- **Session state:** temporary focus, open panels and active gesture.

Spatial learning must not alter organism personality or private-language bindings. A gesture preference must not be exported inside an organism file unless the user explicitly chooses to export it.

Provide controls to inspect, rename, edit, disable, reset and delete learned bindings. Keep raw touch trajectories ephemeral by default; persist compact derived features and explicit mapping choices only when needed.

## 9. Useful user-facing controls

Create a lightweight **Gesture & Response Observatory** (working name), not a complex node editor at first. It should show:
- available edges and their current meanings;
- learned gesture phrases and assigned actions;
- confidence/evidence stage and last correction;
- which organism or parameter a phrase affects;
- visual/audio/organism consequences;
- preview, edit, disable, reset and forget actions;
- a practice mode where the user can rehearse without changing live settings.

Also provide a **Practice / Teach mode**: the user chooses a control, performs a gesture, sees the recognized path and predicted meaning, confirms it, and tests it safely. This is more reliable than silently learning every touch.

## 10. Platform, accessibility and collision handling

- Begin with left/right edges only; top/bottom edges are later experiments.
- Respect Android system Back and OS gesture navigation zones. Do not assume a web app can override system gestures.
- Allow users to choose an alternate edge or use an inset gesture zone.
- Use visible affordances and tap-accessible equivalents for all essential controls.
- Support keyboard, switch and screen-reader access where applicable.
- Respect reduced-motion and reduced-transparency settings.
- Support left-handed/right-handed placement and adjustable sensitivity.
- Cancel safely on pointercancel, lost capture, orientation change, app backgrounding or competing system navigation.
- Distinguish a touch on an organism from a touch intended to reveal an edge panel.
- Avoid accidental activation from palm contact, screen bezel grip and multi-touch.
- Keep a global escape/cancel action available.

## 11. First implementation slices

Do not build the full adaptive system in one pass. Validate the language in small vertical slices:

### Slice 1 — Instrumentation and visible edge panels
- Map current touch controls and OS conflicts.
- Add left/right edge zones and panels with labels.
- Normalize pointer input and visualize the recognized path in a developer-only overlay.
- Add tests for tap, drag, cancel, orientation and safe-area cases.
- No learning or hidden controls yet.

### Slice 2 — One real parameter phrase
- Choose one safe, reversible, frequently used control.
- Support reveal → select → preview → adjust → release.
- Dispatch a typed semantic command.
- Verify visible control and gesture produce the same result.
- Add undo/cancel and deterministic tests.

### Slice 3 — User-confirmed personal binding
- Let user record and name a gesture phrase for that control.
- Confirm in practice mode.
- Persist the binding in a versioned Spatial Preference store.
- Test restore, edit, reset and deletion.

### Slice 4 — Adaptive visibility
- Add evidence tracking and confidence stages.
- Reduce panel prominence only after usability criteria are met.
- Preserve recovery and accessibility paths.
- Measure false activations and task completion, not just speed.

### Slice 5 — Organism response
- Map one existing organism interaction to a semantic event.
- Have the organism acknowledge, respond and express completion.
- Ensure its behavior is inspectable and state-driven.

### Slice 6 — Audio expression
- Map one safe semantic event to a bounded audio expression.
- Verify actual audible output and mute/unavailable behavior.
- Add bidirectional mapping only after cycle prevention and timing tests.

### Slice 7 — Expand vocabulary
- Add additional controls and organism behaviors based on observed usefulness.
- Evaluate top/bottom edges only after left/right use is reliable.
- Consider gesture combinations and contextual personalization after the basic language is proven.

## 12. Definition of useful success

The method is successful when:
1. A new user can learn it without guessing.
2. Frequent actions become faster without becoming invisible or inaccessible.
3. The same gesture phrase remains predictable in the same context.
4. Context changes are clearly communicated and ambiguous gestures do not execute.
5. The user can teach, correct, inspect and forget phrases.
6. The organism visibly acknowledges and responds to meaningful interaction.
7. Organism reactions preserve individual identity and private-language continuity.
8. Audio expression is optional, bounded and genuinely functional.
9. Android system navigation and touch cancellation do not cause accidental actions.
10. The interface remains usable with gestures disabled.
11. The user experiences the edge as a personal spatial vocabulary—not a collection of hidden tricks.

## 13. Implementation guardrails

This specification defines a target architecture, not proof of implementation. Inspect the real repository and current runtime before choosing file names or APIs. Preserve working code and saved data. Do not perform a wholesale rewrite. Keep the recognizer separate from command validation and domain execution. Use tests and an isolated branch. Do not merge or release without owner approval.
