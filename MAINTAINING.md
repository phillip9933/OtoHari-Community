# Gallery maintenance

## Intake and approval

All community submissions use the public GitHub issue form. Review the issue, check permission and credit, and try the import before publishing. Save the reviewed attachments outside the checkout. Use the issue number and a permanent gallery ID with the authenticated GitHub CLI.

```sh
node scripts/review.mjs --issue 42 --id sea-glass --layout /tmp/player.json --cover green --tags Artwork,Minimal
node scripts/review.mjs --issue 43 --id plum --theme /tmp/plum.json --cover bloom
```

Use both file flags for a pack. For revisions, omit files that have not changed. The tool checks the original numeric GitHub user ID, reads the issue form and adds the next numbered folder. It does not commit, upload or close issues. Close each submission issue once you have confirmed the design is live so creators can distinguish it from pending work. The supported sample covers are ember, blue, bloom, green, amber and night.

Inspect the changes, run the tests and local build, preview the design, then commit only that design directory. Review the diff before merging to main. Only trusted maintainers should change published records or workflows. Changes to existing download bytes will fail the publication check. Keep the original ID and add a version. To remove a design from the gallery, remove its directory after review. Previously published release files, reactions and Git history require separate handling.

## App presets

The first set comes from OtoHari 1.8.0 at commit `a0e536e113cc53733c545d980a9ebf15d172da0d`. For each ID in `mobile/src/lib/player/mediaPresets.ts`, use `exportPlayerStyle(playerPreset(id, 'player'))` and check it with `importPlayerStyle`. This collection targets portrait phones. Use `presets` and `asTheme({ mode })` for dark, light and midnight from `mobile/src/lib/appearance/theme.ts`, with the palettes compiled by the mobile Vite config. System resolves to light or dark. Verify each theme with `readTheme`.

Keep published files immutable. For app changes, add a version to the existing design. Keep the picker order in `scripts/catalog.mjs` in sync. The original samples in `archive/` retain their download files, reactions, bookmarks and links through `archive.json`. Their IDs remain reserved.

## Publishing

Use GitHub Pages with GitHub Actions as the source. Main builds create one GitHub issue per design for reactions and add files to the gallery release. Keep the hidden marker in each issue. Scheduled builds refresh statistics from the GitHub API. If a run fails, inspect the Gallery workflow, fix the cause and rerun. Builds reuse matching files and posts. No service credentials belong in the client.

## Catalog

The public [catalog.json](https://phillip9933.github.io/OtoHari-Community/catalog.json) contains a schema version, a UTC refresh time and a list of designs. The stable page for a design is the gallery URL followed by a hash and the design ID. Entries are layout, theme or pack. Versions run oldest to newest. Each asset has a role, format version, byte size, SHA-256, download URL and file download count. The gallery accepts grid layout format 3 and theme format 1. The catalog version, design revision and file format are independent. Future clients should select compatible files, verify their size and digest and validate the content before import.
