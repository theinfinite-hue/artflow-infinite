# Mobile Companion Workspace — Product & Implementation Contract

## Decision
ArtFlow Infinite is a living-companion environment with AI orchestration as a capability of the companion. It is not an audio-engineering workstation and must not become a generic chatbot with a decorative geometric avatar.

The living geometric organism, its persistent internal state, and its co-created private language remain the product's identity. The companion is the user's primary relationship with the system. AI models, agents, tools, and creative engines are capabilities the companion can coordinate when relevant.

## Architectural identity

A, B and C are inseparable dimensions of one living system, not separate modes: the Living Companion is the foundation, the Living Environment is its embodiment, and the Intelligence System is its capability architecture. All user journeys remain anchored in the same companion and its lived context.

See UNIFIED_LIVING_SYSTEM_ARCHITECTURE.md for the governing layer contracts and preservation rules.

## Product hierarchy
1. Companion / Home — primary entry point; presence, continuity, context, and a clear invitation to continue or begin.
2. Projects — durable intentions, artifacts, conversations, decisions, and progress.
3. Orchestration — agent and tool coordination presented as understandable plans, stages, and outcomes.
4. Creation — visual, geometric, audio, video, writing, code, research, and other creative capabilities. Audio is one capability, not the organizing metaphor.
5. Living Space — embodied geometric environment, organism state, private language, cultivation, and environmental interaction.
6. Library / Memory — user-controlled access to saved artifacts and relevant continuity.

These are conceptual destinations, not a requirement to put six permanent tabs on a small phone screen. Mobile navigation must remain simple and prioritize the companion.

## Interaction principles
- Mobile-first at phone widths; adapt upward to tablet and desktop rather than shrinking a desktop control room.
- One primary task and one clear focal point per screen.
- Stable geometry: no layout jumps, wobble, unrequested panel movement, or auto-reflow while interacting.
- Large touch targets (aim for at least 44 CSS px), readable type, clear spacing, and reachable primary actions.
- The companion/visual presence receives the majority of available space.
- Advanced controls are contextual and progressively disclosed in focused sheets or dedicated workspaces.
- Audio controls, sequencer, recording, and sample management are secondary capabilities and must not dominate Home.
- Motion is intentional, low-amplitude, and non-essential; respect prefers-reduced-motion and provide stable states.
- Avoid hidden gestures as the only way to reach important functionality.
- Preserve safe-area insets, keyboard behavior, scroll boundaries, and touch-action semantics.
- Provide explicit close/back affordances for sheets and overlays.
- Never make a static mockup look like a functioning AI connection. Show honest capability status until backed by an implemented service.

## Companion behavior
The companion should retain relevant project context and explain what it is using; translate natural-language intentions into proposed plans; coordinate only capabilities that are actually connected; ask before consequential, external, destructive, or privacy-sensitive actions; show progress and outcomes in plain language; remain recognizably embodied through the living form and private-language system; and never pretend to have performed an action or accessed a service it did not.

AI orchestration must be provider/model-agnostic behind capability interfaces. No API keys or provider secrets belong in client code. Local-only functions must remain useful when no model provider is configured.

## Preserve existing foundations
Do not casually remove or rewrite LivingForm state, persistence, cultivation, PrivateLanguage's first-experience invention and frozen organism/user bindings, EventWatcher and privacy boundaries, visual geometry and its interaction model, existing audio creation functions, export formats, or saved user data.

Audio remains available under Creation / Sound or an equivalent contextual destination. It is not the default home screen.

## Current interface diagnosis
The current index.html and src/style.css expose an audio transport in the top bar, a large audio/control rack, shape and tool panels, and a sequencer as permanent structural regions. On narrow screens the toolbox buttons are reduced to 36 px and controls are compressed or overlaid. The interface therefore communicates studio-first and creates competing surfaces.

The first implementation slice should preserve existing DOM IDs and feature bindings while changing hierarchy, sizing, and mobile behavior. Avoid breaking src/main.js event wiring during the shell transition.

## Delivery phases
### Phase 1 — Stable mobile shell
- Reframe intro and app identity around the living companion.
- Make the visual/companion stage the primary area.
- Collapse secondary audio sequencing by default.
- Replace narrow-screen side racks with a full-width, bounded bottom sheet.
- Put primary form/tool actions in a stable, horizontally scrollable thumb-zone tray.
- Increase touch targets and respect safe areas.
- Add explicit, accessible visual zoom controls so scale is directly controllable.
- Reduce motion and keep the layout stable.
- Preserve existing IDs and functionality.

### Phase 2 — Companion home and project continuity
- Add a real companion home state, current organism identity/state, project continuation, and clear empty states.
- Introduce project persistence and user-visible history without conflating it with organism private language.
- Add contextual workspace navigation with a small number of destinations.

### Phase 3 — Orchestration capability layer
- Define typed capability contracts and provider status.
- Add plan/approval/progress/result presentation.
- Connect actual model/agent/tool providers through secure server-side or trusted integrations.
- Make capability availability explicit; never simulate a live connection.

### Phase 4 — Focused creative workspaces
- Move audio, visual, and other tools into focused, responsive workspaces.
- Preserve existing audio engine and sequencer as optional capabilities.
- Add cross-workspace handoff through the companion.

### Phase 5 — Validation and release
- Test phone portrait/landscape, tablet, keyboard/safe-area behavior, touch targets, reduced motion, persistence, offline behavior, and Android back navigation.
- Run unit tests, production web build, Capacitor sync, and Android debug APK build. Pull requests targeting main should run the existing APK artifact workflow so the debug APK is available for inspection before merge.
- Verify generated APK ZIP integrity, installability, and runtime behavior on a real Android device before release.

## Acceptance criteria for Phase 1
- Home/intro language identifies ArtFlow Infinite as a living companion, not an audio studio.
- At phone widths, the companion/visual stage remains the dominant surface.
- No permanent side control rack consumes the main canvas.
- The secondary rack opens as a bounded, usable sheet and can be closed.
- The sequencer is collapsed by default and remains accessible.
- Touch controls are at least 44 CSS px where practical.
- Visual zoom in/out/reset controls are visible, labeled, and functional.
- Safe-area insets are honored.
- prefers-reduced-motion disables nonessential motion.
- Existing shape, selection, color, audio, sample, export, save/load, and LivingForm bindings remain intact.
- No placeholder AI chat or fake agent status is presented as operational.
- Build and runtime checks are recorded as actual evidence, not inferred from source inspection.

## Product owner direction
The Product Owner asked for the best-fit direction and explicitly prioritized a companion-first, mobile-first experience; AI orchestration should support the companion rather than turn the app into an audio engineering product. This direction is approved for implementation. Specific model providers, external integrations, and consequential autonomous actions remain unapproved until separately configured and consented.
