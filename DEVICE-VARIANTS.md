# OtoHari layout variants

## Native integration

Read catalog.json with schemaVersion 2. Preserve a single listing, owner, likes, bookmarks and download history per design ID. Pick one revision from designs[].versions[] and inspect its assets. Each revision is self-contained. A layout has one to five assets with role "layout" and unique target values. A pack also has one shared asset with role "theme". A standalone theme has no layout assets. A theme has no target. Determine compatibility from asset metadata, never from the title, tags, file name or preview.

| Target | Site preview | If absent |
| --- | --- | --- |
| phone-portrait | Pixel 9 or iPhone 16 Pro | Built-in portrait |
| phone-landscape | Rotated phone | Built-in wide |
| tablet-portrait | 3:4 or 10:16 | phone-portrait |
| tablet-landscape | 4:3 or 16:10 | phone-landscape |
| tv | 16:9 | phone-landscape |

Use the exact target first, then the listed phone fallback in that revision, then an appropriate native default. Never rotate a portrait grid into a landscape fallback. A missing or unsupported file must leave saved variants intact. Let listeners override automatic selection. Give Android TV and tvOS priority over window measurements. Elsewhere classify the available player area by usable size and orientation. Re-evaluate on resize, split screen, folding and rotation. Preserve existing portrait and wide saves as the two phone targets. A fallback is read-only until edited as a new variant.

Keep the 30 × 40 logical grid. Respect safe areas, square artwork, legible type and usable touch targets. On TV verify focus visibility, D-pad navigation and text at viewing distance. Verify byte size and SHA-256, then validate the JSON and grid before applying. Exercise both native importers with buttonColor, faderOpacity, artworkFinish and grouped controls. Report unsupported features and preserve the original data where possible.

## Visual browser for the native rewrite

Each layout asset in schema 2 can also carry a lowercase `style` for filtering before downloading. Theme assets omit it. Resolve the requested device first and then filter by the selected file’s style. For older catalogs without the field, keep entries visible under All until the style is known. For local saves derive it from the `player-artwork` section. Recompute the style when that section changes.

| Artwork style | Catalog style | Picker label |
| --- | --- | --- |
| Cover, omitted style or missing artwork | `standard` | Standard |
| `cassette` | `cassette` | Cassette |
| `turntable` or `record` | `record` | Record |
| `cd` | `cd` | CD |

- Open **On device** first. Bundle presets and render previews locally from the same grid and sample music used for saved and downloaded layouts. Keep local changes per listener and device. A cold launch in airplane mode must support browsing, previewing, editing and applying.
- Show **Layouts** and **Themes** separately. Use a responsive grid with a clear current selection, readable names and remote focus. Open a larger preview before Apply, protect the working draft and allow undo. For themes show a miniature library with real background, typography, accent and controls. Keep style filters specific to player layouts and packs.
- **Community** can fetch the public [catalog](https://phillip9933.github.io/OtoHari-Community/catalog.json) without a sign-in. Use design ID, version and target to identify an asset. Group matching screens under one listing. Preview with local rendering, label fallbacks and offer a durable download. Keep transient metadata and thumbnail caches separate from saved files. Verify before committing a download. Refresh failures and interrupted imports must leave the current design and local library usable. Offer updates without replacing a local edit.
- Check offline cold start, interrupted downloads, stale catalog entries, independent theme and layout changes, mixed-style variants, split-screen resizing and D-pad focus. The gallery’s saved bookmarks are local to that browser and independent of native downloads.

## Transport and fixtures

Each layout download is a regular droppedneedle-player-layout version 3 file, up to 64 KiB. QR uses the same compact JSON in OTOHARI1: format. Neither carries a target. Clients importing a standalone file should ask for the destination or use the selected editor target. Schema 1 catalog clients migrating older entries can infer phone-landscape for landscape orientation and phone-portrait otherwise.

Run `node scripts/build.mjs` here. Use `dist/catalog.json` and the relative URLs under `dist/files/` as fixtures. Classic v1 has the app’s two original arrangements. Its TV preview must select the landscape asset. Test a dedicated TV variant by adding a copy of a valid layout as layout-tv.json in a temporary fixture. The gallery link syntax is `#classic/v1/tv`. Download counts sum file downloads across targets and revisions.

The builder exports one JSON object with format `otohari-layout-variants`, version 1 and a `layouts` object keyed by the target IDs above. Each value is an independent v3 layout object. This file is for backup and submission only. The review tool validates it, merges changes by target and publishes individual player files. A pack’s theme is submitted separately. Omitted targets carry forward on revision. Sample artwork, editor preferences and device simulations are local only.

## Player appearance and community totals

Version 3 stores the whole-player finish in player-artwork.playerFinish (theme, frosted, graphite, silver, walnut), independent of artworkFinish. Honor each variant's value. A theme finish follows local theme and album backdrop settings. Builder preview theme, sample music and cover colors are local preferences. Preserve iconMode, iconSize, knobSize, grid, alignment, artwork, playback and color fields during edits.

Catalog likes count repeat taps across the entire design, including any legacy GitHub hearts. Use likes directly for offline display. Optional niceId is a public web counter ID. Do not add legacyLikes again. Cards without an ID may still be awaiting registration. Keep the native library offline-capable. Use the gallery link for voting unless a native integration is separately approved.

## Optional appearance settings

Gallery revisions in schema 2 and builder variant files in version 1 can contain an optional `appearance` map. Each key must match a supplied layout target. Use the resolved source target for fallback previews. Keep the settings with that revision and device when saving offline or duplicating a layout. For example, a cassette layout with rotary volume could include this map alongside `layouts` in a builder backup.

```json
{
  "appearance": {
    "phone-portrait": {
      "deckColor": "#228984",
      "tapeColor": "#b53d64",
      "knobOnly": true
    }
  }
}
```

- `deckColor` colors the cassette or CD housing and lid, preserving the background, window, disc and label. `tapeColor` colors only the cassette shell. Both use six-digit sRGB hex with a leading `#`. Keep the original material when absent.
- `knobOnly` can be `true` for rotary volume. Remove the plate, caption and percentage, center the dial with its markings, and retain the accessible volume value and hit area. Keep the standard presentation when absent.
- Omit empty entries and clear settings on incompatible element changes. The current standalone v3 JSON and QR importers reject extra fields. Keep the map separate from those files and verify the original bytes before applying any overrides.
