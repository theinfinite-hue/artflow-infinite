# Dependency and license inventory

The Android build-artifact workflow generates a CycloneDX JSON software bill of materials at:

`dist/artflow-dependencies.cdx.json`

The inventory is included in the `artflow-infinite-build` artifact alongside the production web build. It is generated from the resolved npm dependency tree after the lockfile-enforced `npm ci` installation, and includes runtime and development dependencies used by the project.

## Regenerate locally

Run from the repository root after `npm ci`:

```sh
npm sbom --sbom-format=cyclonedx --sbom-type=application > dist/artflow-dependencies.cdx.json
```

The output records package identities, resolved versions, dependency relationships, and license metadata where the package registry metadata provides it. A missing or ambiguous license declaration is not evidence that a dependency is permissively licensed; flag it for human review before redistribution.

The SBOM is an inventory, not a legal opinion, vulnerability assessment, or proof that every upstream license obligation has been satisfied. Review the package's upstream license text and notices before shipping.
