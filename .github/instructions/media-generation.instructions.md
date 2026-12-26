---
applyTo: "src/audio/**"
---

# Media handling rules

These rules apply to the confirmed audio module. The repository currently contains audio sample import, recording, synthesis, and export; it does not contain a separate media-generation or provider-adapter module.

## Consent and ownership

- Do not use user-uploaded samples, recordings, prompts, or outputs for training or evaluation without separate explicit consent.
- Preserve source filename and provenance metadata for imported or generated audio where the current data model supports it.
- Do not log prompt text, audio content, or credentials to shared logs.

## Storage and deletion

- User-imported and recorded samples must remain covered by the field export and deletion flows.
- Deletion must remove the active sample and any associated metadata or cached copy.
- Do not expand persistence beyond the existing user-controlled field namespace without documenting the change.

## Failure handling

- Show import, decode, microphone, and recording failures as clear user-visible errors with a retry path.
- Do not present partial or failed audio as a valid sample.

## Verification

- State which audio paths were checked and which could not be exercised in the current environment.
