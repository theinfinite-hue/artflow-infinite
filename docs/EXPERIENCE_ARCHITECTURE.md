# Experience & Interaction Architecture

**Status:** evolving product architecture. Screen layouts and navigation patterns are current decisions, not identity laws.

## Experience model
ArtFlow Infinite is one persistent companion experienced through a set of contextual environments. A destination is a change in focus or working context—not a separate mode, app, or competing identity.

Candidate environments to prototype:
- **Living Space:** companion presence, relationship, status, cultivation and ambient interaction.
- **Creation Space:** visual composition and generative exploration.
- **Sound Space:** instruments, samples, sequencing, recording and sound design.
- **Language Space:** lived signals, private lexicon, communication history and optional explanations.
- **Intelligence Space:** intent, plans, research, coding, tools and collaborative work.
- **Inner Environment:** organism state, memory controls, preferences, evolution and system settings.

These names and boundaries are hypotheses. Validate them with real user journeys before committing to navigation.

## Persistent companion presence
The companion should remain perceptibly continuous while the user changes context. Its scale and placement may adapt: prominent when being engaged, smaller or ambient while a workspace is in focus, and expressive when communicating. Never let a persistent visual consume the working area or obscure essential controls.

## Mobile-first interaction
- Design for phone portrait first, then adapt to landscape, tablet and desktop.
- Prefer stable spatial composition over constantly rearranging controls.
- Avoid turning the experience into a long scrolling website or a cramped desktop interface.
- Use clear, generous touch targets, readable type, safe-area awareness and one-hand reach.
- Keep primary actions visible in context; secondary tools can live in contextual sheets or edge panels.
- Use organic slide, fade and morph transitions to communicate continuity and spatial relationships.
- Preserve orientation, focus and task context when changing environments.

## Adaptive edge panels and learned gestures
Edge panels may begin as visible, labelled controls that slide in and out. Repeated use can reveal opportunities for personalized gesture shortcuts for individual settings, reactions or behaviors. Treat gesture learning as an opt-in, user-correctable hypothesis:
1. Start with explicit, discoverable controls.
2. Observe repeated intentional use locally and transparently.
3. Offer a suggested shortcut; never silently remap a control.
4. Let the user accept, edit, reset or disable it.
5. Keep a tap-accessible route and accessible alternative for every essential action.
6. Avoid conflicts with operating-system edge navigation and assistive technologies.

Gesture confidence is not permission to hide functionality. Gesture recognition must tolerate accidental touches and provide clear feedback.

## Motion and state
Transitions should express spatial continuity and organism response, not add decoration or delay. Respect reduced-motion preferences. Animation must not be the only carrier of status or meaning.

## Visual system
Use the visual identity in VISION_CHARTER.md as the source of principles. Define reusable panel families, spacing, typography, surfaces, glow levels, color roles, focus states, pressed/selected/disabled states, and light/dark/day/night variants. Luminous accents should communicate organism state or action—not make all controls glow equally.

## Acceptance questions
- Can a new user identify the companion, current environment and primary next action?
- Can the user move between contexts without losing companion continuity or work?
- Are audio and creative capabilities discoverable and usable?
- Can essential actions be completed without custom gestures?
- Does the interface remain legible at larger text sizes and on narrow devices?
- Do panels feel like one coherent visual language rather than unrelated cards?


## Detailed edge-language specification

See [Edge Language & Touch Interpretation](EDGE_LANGUAGE_AND_TOUCH_INTERPRETATION.md) for the proposed touch-event contract, spatial grammar, interpretation pipeline, confidence model, progressive panel visibility, organism response lifecycle, audio expression, memory boundaries, platform safeguards and incremental implementation slices.
