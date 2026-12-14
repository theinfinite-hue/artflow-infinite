# Intelligence & Orchestration Architecture

## Purpose
Define how the companion understands intent and coordinates intelligence providers, agents and capabilities without becoming a generic chatbot wrapper or falsely claiming autonomy.

## Provider-neutral boundaries
Keep the core runtime independent of any one model vendor. Providers are adapters with explicit capability, version, latency, cost, privacy and availability metadata. Secrets remain in trusted server-side or managed integrations—not client bundles.

## Intent and planning
Represent user goals as typed intent with context, constraints, expected outcomes and uncertainty. Clarify material ambiguity before consequential actions. Plans should expose steps, dependencies, risks and expected side effects. The user should be able to revise or cancel.

## Orchestration
Use a registry of declared capabilities. Select tools based on fit, permissions, evidence and availability. Support sequential and parallel work where safe. Capture provenance for generated outputs and external facts. A failed tool call must remain a failure; never fabricate success.

## Memory and context
Keep project memory distinct from organism lexicons and transient conversation context. Persist only under explicit policy and user control. External data should retain source and timestamp. Support review, correction, export and deletion workflows.

## Agency and approvals
Classify actions by risk. Reading public information may be low risk; writing to repositories, sending messages, accessing sensitive data, purchases, destructive changes and releases require explicit authorization appropriate to the action. Approval must be enforced by the connected service, not merely a client-side flag.

## Truthful presence
The companion may express plans, questions, uncertainty and results through its geometry, language, sound and interface. Do not imply a provider, remote agent, tool, memory store or automation is connected unless it has been verified in the current environment.

## Extensibility
New providers and capabilities should be added through documented adapters and contracts, with tests, least-privilege permissions, cost controls and rollback paths.
