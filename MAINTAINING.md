# Gallery maintenance

## Intake and approval

Use the public GitHub issue form for creators who want linked revisions. For guest submissions, set the public Tally form ID in `settings.json` after publishing the form. A null ID keeps the embed off. Never commit credentials, private form responses or upload URLs. Load Tally only when a visitor opens Submit a design.

The guest form needs a design name, public creator alias, short description, layout or theme JSON files (one of each for packs), and explicit permission to publish the design for others to download and use. Remind creators to remove personal data and to use GitHub instead if they want to submit revisions. Keep the response list private. No sign-in, email or screenshot is needed.

Review the JSON as text, check permission and credit, and try the import before publishing. Verify the attached files match the submission. Do not put raw uploads in the project. Save only the reviewed files outside the checkout, then run one of these commands at the repository root.

```sh
# Linked submission or revision. Use an authenticated GitHub CLI.
node scripts/review.mjs --issue 42 --id sea-glass --layout /tmp/player.json --cover green --tags Artwork,Minimal

# Guest submission after checking consent in Tally
node scripts/review.mjs --id plum --author Aki --name Plum --description 'A plum and cream palette.' --theme /tmp/plum.json --cover bloom --consent
```

Use both file flags for a pack. For revisions, omit files that have not changed. The tool checks the original numeric GitHub user ID, reads the issue form and adds the next numbered folder. It does not commit, upload or close issues. A guest alias alone never establishes ownership. The supported sample covers are ember, blue, bloom, green, amber and night.

Inspect the changes, run the tests and local build, preview the design, then commit only that design directory. Review the diff before merging to main. Only trusted maintainers should change published records or workflows. Changes to existing download bytes will fail the publication check. Keep the original ID and add a version. To remove a design from the gallery, remove its directory after review. Previously published release files, reactions and Git history require separate handling.

## Publishing

Use GitHub Pages with GitHub Actions as the source. Main builds create one GitHub issue per design for reactions and add files to the gallery release. Keep the hidden marker in each issue. Scheduled builds refresh statistics from the GitHub API. If a run fails, inspect the Gallery workflow, fix the cause and rerun. Builds reuse matching files and posts. No service credentials belong in the client.

## Catalog

The public [catalog.json](https://phillip9933.github.io/OtoHari-Community/catalog.json) contains a schema version, a UTC refresh time and a list of designs. The stable page for a design is the gallery URL followed by a hash and the design ID. Entries are layout, theme or pack. Versions run oldest to newest. Each asset has a role, format version, byte size, SHA-256, download URL and file download count. The gallery accepts grid layout format 3 and theme format 1. The catalog version, design revision and file format are independent. Future clients should select compatible files, verify their size and digest and validate the content before import.
