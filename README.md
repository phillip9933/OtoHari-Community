# OtoHari Community

[Browse the gallery](https://phillip9933.github.io/OtoHari-Community/) to find player layouts, app themes and matching packs for [OtoHari](https://github.com/phillip9933/OtoHari).

## Share a design

Open **Submit a design** in the gallery. Use the GitHub option to link your account for future revisions. GitHub submissions are public. Remove any personal details from your files before sharing them. Every submission gets a manual review. The starter designs use fictional tracks and original illustrations. Previews approximate the layout and may differ from your device.

To update a linked design, open its page, choose **Submit an edit or new version**, and use your original GitHub account. Describe the change and attach any replacement files. For edits to the name or description alone, enter “unchanged” in Files. Each approved revision keeps the original link, likes and download history.

Use the heart reaction on the linked GitHub post to like a design. Bookmarks stay in your browser. The download counter adds up file downloads across versions. Downloading both files in a pack counts twice. Previews use separate data. Counts refresh on publication and about every two hours.

## Import a design

- For a layout, open **Now Playing → More actions → Edit player layout → Share player layout**. Import the downloaded JSON, preview it and save.
- For a theme, copy the JSON text into **Settings → Appearance & layout → Themes → Edit or share theme** and choose **Apply theme**.
- A pack includes both files. Import either or both. Save your current setup first.

## Run locally

Use Node 24 or newer. No packages are required.

```sh
node --test
node scripts/build.mjs
python3 -m http.server --bind 127.0.0.1 -d dist 8842
```

Visit http://127.0.0.1:8842/. Local builds use local downloads and omit live reaction links. See [the maintainer guide](MAINTAINING.md) for review and publication.

The OtoHari logo uses outlined Adwaita Sans lettering. The [font license](site/adwaita-sans-OFL.txt) accompanies it.
