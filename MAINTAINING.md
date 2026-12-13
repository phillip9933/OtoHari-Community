# Gallery maintenance

## Intake and approval

All community submissions use the public GitHub issue form. Review the issue, check permission and credit, and try the import before publishing. Save the reviewed attachments outside the checkout. Use the issue number and a permanent gallery ID with the authenticated GitHub CLI.

```sh
node scripts/review.mjs --issue 42 --id sea-glass --layout /tmp/player.json --cover green --tags Artwork,Minimal
node scripts/review.mjs --issue 43 --id plum --theme /tmp/plum.json --cover bloom
```

When the entire Files field contains one pasted JSON object, the review tool reads it directly and validates it. For an attachment, use the corresponding local file flag. Check both files when reviewing a pack. To update only the listing, the creator must write `unchanged` in Files. For revisions, omit files that have not changed. The tool checks the original numeric GitHub user ID, reads the issue form and adds the next numbered folder. It does not commit, upload or close issues. Close each submission issue once you have confirmed the design is live so creators can distinguish it from pending work. The supported sample covers are ember, blue, bloom, green, amber and night.

Inspect the changes, run the tests and local build, preview the design, then commit only that design directory. Review the diff before merging to main. Only trusted maintainers should change published records or workflows. Changes to existing download bytes will fail the publication check. Keep the original ID and add a version. To remove a design from the gallery, remove its directory after review. Previously published release files, reactions and Git history require separate handling.

## App presets

The first set comes from OtoHari 1.8.0 at commit `a0e536e113cc53733c545d980a9ebf15d172da0d`. For each ID in `mobile/src/lib/player/mediaPresets.ts`, use `exportPlayerStyle(playerPreset(id, 'player'))` and check it with `importPlayerStyle`. For landscape presets use the same export with target `player-wide`, placing `layout-phone-landscape.json` beside `layout.json` in the same design revision. Both orientations use the same 30 × 40 grid. Keep orientation outside the app JSON. Use `presets` and `asTheme({ mode })` for dark, light and midnight from `mobile/src/lib/appearance/theme.ts`, with the palettes compiled by the mobile Vite config. System resolves to light or dark. Verify each theme with `readTheme`.

The gallery and builder share the released player graphics. Run `node scripts/import-hardware.mjs /path/to/OtoHari android-v1.8.0` with the app's locked mobile dependencies installed. The script reads the release tag and compiles its Svelte components, Lucide icons, button defaults and CSS into `site/vendor/otohari`. Normal Pages builds and local tests need no app checkout.

Review `scripts/PlayerTile.svelte` against the fixed grid branch of `PlayerView.svelte` when updating. It supplies sample track data, groups the fields and replaces live actions with inert controls. The compiler uses the app's demo peaks for waveform previews and omits audio, device and account services. Compare the built-in screens, seek styles, volume, text and button styles against the release in portrait and wide views. Keep the license files with the generated bundle.

Keep published files immutable. For app changes, add a version to the existing design. Keep the picker order in `scripts/catalog.mjs` in sync. The original samples in `archive/` retain their download files, reactions, bookmarks and links through `archive.json`. Their IDs remain reserved.

## Player styles and artwork requests

The build derives `assets[].style` per layout from the actual artwork section using `site/styles.js`. The same rules group builder presets, including community packs. There is no style field to fill in on the submission form. New component art goes through the main app’s issue tracker via `#/artwork`. The link fills in the issue title and body. No artwork is embedded in layout files.

Archived design reaction posts may be closed. Keep them in the repository so historical likes and links still work. The sync reads both open and closed issues by design ID.

## Profiles, reports and device variants

Creator links use `#/creator/<ownerId>` and group active designs by numeric GitHub account ID. The built-in collection uses `#/creator/otohari`. Private saves and archived samples never appear on profiles. Username changes appear when a listing is updated.

Reports use the separate `report.yml` form with the selected revision link. Review reports manually in GitHub Issues. Check the design and revision, reproduce any import problem, and close the report after review. A report never changes the catalog automatically. Do not process a report as a submission.

The review tool reads **Layout target** for individual files. For older forms use `--target tablet-landscape` or another [target ID](DEVICE-VARIANTS.md) to override the default. A pasted variants file or `--variants /tmp/screens.json` supplies its own targets. Add `--theme /tmp/theme.json` for a pack. Omitted targets and the previous theme carry forward to a new revision. Check that the submitted screens match the creator’s intent before publication. Removing a published target requires deliberate removal from the new revision only.

The review tool stores [custom player colors and knob display](DEVICE-VARIANTS.md#optional-appearance-settings) in the revision’s `appearance` map. Use the submitted variant file to retain these settings, even for one device. Replacing a target with plain app JSON resets its overrides. Check the preview and the unmodified v3 download separately.

QR codes follow OtoHari’s `OTOHARI1:` format. Use compact v3 JSON, raw DEFLATE, then unpadded base64url, with a limit of 1,200 characters including the prefix. The bundled `site/vendor/qr.js` is the unmodified encoder from qr 0.7.2 with its MIT license. No external service receives drafts.

## Publishing

Use GitHub Pages with GitHub Actions as the source. Main builds add files to the gallery release. Existing GitHub reaction counts still contribute to totals. New designs use Nice directly. Scheduled builds refresh GitHub downloads, legacy hearts and Nice counts. Keep the hidden marker in historical issues. If a run fails, inspect the Gallery workflow, fix the cause and rerun. Builds reuse matching files and counters. No service credentials belong in the client.

## Catalog

The public [catalog.json](https://phillip9933.github.io/OtoHari-Community/catalog.json) uses [schema version 2](DEVICE-VARIANTS.md) and contains a UTC refresh time and a list of designs. The stable page for a design is the gallery URL followed by a hash and the design ID. Append `/v1` to the hash for a fixed revision, for example `#classic/v1`. Entries are layout, theme or pack. Versions run oldest to newest. Each asset has a role, format version, byte size, SHA-256, download URL and file download count. The gallery accepts grid layout format 3 and theme format 1. The catalog version, design revision and file format are independent. Future clients should select compatible files, verify their size and digest and validate the content before import.

## Nice counters

The main branch workflow provisions one domain-restricted multi-nice counter per active design, shared across revisions and targets. Limits are ten new counters per hour and fifty per day. Pending designs remain browsable. Later scheduled builds finish provisioning. A failed vote is never automatically retried. The public catalog includes the public ID and the cached total. On temporary read failures the build uses the previous Pages catalog when available.

Keep the **Nice counters** draft release intact. Its asset names map stable design IDs to public IDs. The encrypted files contain the one-time owner IDs, encrypted using RSA-OAEP with SHA-256 and the public key in scripts/nice-public.pem. Store the matching private key securely outside the checkout and keep a separate backup. For owner access, decrypt the corresponding asset locally with that key. Never commit private keys, plaintext owner IDs or admin URLs. Local and PR builds perform no registrations or voting.
