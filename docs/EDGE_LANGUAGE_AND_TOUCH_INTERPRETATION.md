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


## 14. Operating-system interaction priority (mandatory)

**The operating system owns system navigation. ArtFlow must never compete with, imitate, delay or attempt to replace it.** This is a product-level invariant, not a user preference.

### 14.1 Protected system regions

On Android, do not register ArtFlow gesture recognizers in, or depend on gestures originating from, system-reserved interaction regions:

- **Left and right display edges:** Android predictive/system Back gestures may begin here. Do not treat a swipe from the physical edge as an ArtFlow command. Do not rely on gesture-exclusion APIs to reclaim these areas. Any native exclusion request is optional, narrowly scoped and must never be required for core usability.
- **Bottom display edge / navigation area:** Home, app switching and navigation-mode controls belong to Android. Never assign ArtFlow commands to a swipe or long-press beginning at the bottom system-navigation edge. Do not place app controls underneath the gesture handle or three-button navigation bar.
- **Top display edge:** Notifications, Quick Settings and status-bar interactions belong to Android. Do not assign ArtFlow commands to a downward swipe beginning at the top system edge.
- **Assistant activation:** Never intercept, imitate or depend on the system's configured Gemini/Assistant activation gesture or hardware-button behavior. Do not instruct users to disable or remap their phone's assistant to use ArtFlow.

The exact system regions vary with Android version, device manufacturer, display cutouts, navigation mode, accessibility settings and user configuration. Detect and respect actual window insets and native platform behavior; do not hard-code one device's dimensions.

### 14.2 Safe ArtFlow interaction zones

- Begin with **visible, app-owned controls** placed inside the content area, away from system gesture insets.
- A side panel may be revealed by tapping a visible in-app edge affordance or by dragging a handle that begins clearly inside the safe content area. The handle must be visible, labelled or otherwise discoverable; never require a blind bezel-originating swipe.
- Keep the panel's close/collapse control inside the panel itself. Android Back should continue to perform the expected platform behavior; if a panel is open, the app may participate in the standard Back stack only through supported platform navigation handling and must not consume system edge gestures.
- Put app navigation in an app-owned region above the bottom system inset. It must not overlap the Home gesture area or three-button navigation controls.
- Do not use top-edge pull-down gestures for ArtFlow. Put notifications/settings-like app functions behind visible in-app controls.
- If a device/browser/embedded WebView cannot reliably expose or distinguish safe gesture insets, disable edge-swipe recognition and retain tap controls.
- Provide a simple preference to turn all custom gesture recognition off. The complete app must remain usable with it disabled.

### 14.3 Web/PWA and native Android capability boundaries

The current web/PWA runtime cannot assume it can observe, override or reserve Android system gestures. Browser Pointer Events report only interactions delivered to the web content; a system gesture may take precedence and the page may receive cancellation or no event. Treat `pointercancel`, lost pointer capture, app backgrounding and window focus loss as cancellation, never as a commit.

If a future Capacitor/native shell exposes window insets or platform gesture metadata, use a small platform adapter to provide safe-area information to the web interaction layer. Do not add a native plugin solely to seize system edges. Any native gesture-exclusion request must be reviewed against Android's current platform rules and remain unnecessary for core operation.

### 14.4 Device and navigation-mode test matrix

Before enabling any custom gesture by default, test on physical Android devices and record results for:

| Configuration / action | Required ArtFlow behavior |
|---|---|
| Gesture navigation: swipe inward from either side | Android Back wins; no ArtFlow action fires |
| Gesture navigation: swipe up from bottom | Android Home wins; no ArtFlow action fires |
| Gesture navigation: swipe up and hold | Android overview/app switcher wins |
| Pull down from top | Android notification shade / Quick Settings wins |
| System Assistant/Gemini activation | System activation remains unchanged |
| Three-button navigation | Back, Home and Overview buttons remain unobstructed and functional |
| Accessibility navigation / screen reader | Every essential ArtFlow action remains available without custom gestures |
| Pointer cancellation / interrupted drag | No setting or organism state is accidentally committed |
| Rotation, resize, split-screen, app resume | Gesture zones are recalculated or custom recognition safely disabled |

Test at minimum the supported Android navigation modes, current target Android versions, at least one narrow and one large display, and the actual Capacitor build—not only desktop browser emulation.

## 15. Usability constraints: the language must simplify, never burden

The spatial language is an **optional acceleration and expression layer**, not a prerequisite for navigation or basic operation.

1. Keep the primary navigation visible, stable and understandable. Do not hide destinations behind learned gestures.
2. Do not make users memorize a gesture dictionary. Every learned phrase has a visible equivalent and an optional hint.
3. Do not make panels disappear merely because a gesture has been repeated. Offer the user an explicit choice to reduce visual prominence; retain a discoverable handle and restore option.
4. Do not add more than one new gesture concept at a time. Start with one safe, reversible action and validate that users can discover and complete it.
5. Do not use gestures for frequent actions if a tap is faster, clearer or more reliable.
6. Do not overload a gesture by context in ways that make the same movement produce surprising results. Show the active target and meaning before execution when ambiguity exists.
7. Avoid gesture-only onboarding, hidden swipe zones, mandatory tutorials, elaborate gesture combinations and gesture-triggered navigation.
8. Respect one-handed reach, left/right-handed preferences, motor accessibility, touch target size, reduced motion and user-adjustable sensitivity.
9. Progressive panel fading is opt-in and reversible. Default to a calm, lightly visible affordance rather than a fully hidden interface.
10. Measure task success, error/false-trigger rate, discoverability, time-to-completion and user preference. A gesture is not successful merely because it is technically recognized.

### Revised product principle

ArtFlow's spatial language should feel like a familiar, optional way of interacting with the companion—not a second operating system layered over Android. The phone remains in charge of phone navigation. ArtFlow remains easy to understand with ordinary taps. Gestures earn a place only when they make a real task simpler, more expressive or more accessible.
