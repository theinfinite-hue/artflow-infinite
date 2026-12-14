# Repository collaboration guidance

Before product or code changes, read:
1. `docs/VISION_CHARTER.md`
2. The relevant domain documents linked from `README.md`
3. `docs/ENGINEERING_GUIDE.md` and inspect the actual current code.

The original `docs/CORE_PREMISE_AND_AI_PROTOCOL.md` is preserved as historical genesis and contribution history. It is not the sole governing specification. Do not enforce its historical canvas-dominance, minimal-chrome, roadmap-order or audio-demotion assumptions as permanent rules.

## Product identity
ArtFlow Infinite is one persistent Living Companion with three inseparable dimensions:
- A: Living Companion — foundation, identity, continuity and private language.
- B: Living Environment — embodiment, geometry, movement, expression and interaction.
- C: Intelligence & Orchestration — reasoning, tools, agents and creative capabilities.

Do not split A/B/C into competing modes. Do not replace the companion with a generic chatbot or generic workstation.

## Design and implementation
- Treat screen hierarchy, navigation, workspaces, panels, gestures, framework and provider choices as revisable decisions.
- Preserve the luminous, bioluminescent, sacred-geometric visual identity and the user's approved panel/palette direction.
- Keep audio, sequencer, samples and sound design as first-class creative capabilities; a silent or mock sequencer is not complete.
- Make organisms feel alive through coherent state-driven behavior, not animation alone.
- Gesture shortcuts must be discoverable, optional, reversible and have tap-accessible alternatives. Ordinary taps and stable visible navigation are the default; no essential route or action may require a learned gesture.
- The operating system always owns system navigation. Never intercept, imitate, delay or compete with Android Back/predictive Back, Home, Overview, notification shade/Quick Settings, or the device's configured Gemini/Assistant activation. Never ask users to disable or remap these features for ArtFlow.
- Do not create ArtFlow gesture recognizers in Android system-reserved gesture insets or depend on physical-edge swipes. Prefer visible app-owned handles inside safe content areas. If actual platform insets cannot be determined, disable custom edge-swipe recognition. Never rely on system-gesture exclusion to reclaim mandatory system gesture areas.
- Keep app navigation above the bottom system inset; do not use top-edge pull-down or bottom-edge Home/Overview gestures. Treat pointer cancellation, lost capture, interruption, rotation and app backgrounding as cancellation—not commit. Test physical Android devices in both gesture and three-button navigation modes before enabling custom gestures by default.
- Progressive panel fading is optional, user-controlled and reversible; never hide all discoverable affordances.
- Preserve organism identity and established private-language bindings. Keep project memory, organism lexicons and sensor observations separate.
- Be truthful about connected providers, tools and completed actions. Never fake availability or success.
- Keep secrets out of client code. Enforce permissions at trusted service boundaries.

## Workflow
Audit current state and open PRs before work. Work on isolated branches, test meaningful behavior, report evidence and limitations, and open a PR. Never merge, release, deploy, perform destructive migrations or use production credentials without explicit owner approval. If a direction conflict exists, stop feature expansion and ask for alignment rather than guessing.
