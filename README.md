# OtoHari Community

[Browse the gallery](https://phillip9933.github.io/OtoHari-Community/) to find player layouts, app themes and matching packs for [OtoHari](https://github.com/phillip9933/OtoHari).

Anyone can browse, like, bookmark and download designs without signing in. You need a GitHub account to submit a design or publish an update.

Choose **Standard**, **Cassette**, **Record** or **CD** to filter player layouts and design packs. Style follows the artwork on the selected device. A design with different styles on different screens can appear in several filters.

## Suggest component artwork

Use the [player artwork FAQ](https://phillip9933.github.io/OtoHari-Community/#/artwork) to open an editable request in the main OtoHari issue tracker. An idea is enough. If you offer artwork, include permission to use it and your preferred credit. Accepted components ship through an app release. Gallery submissions can use the components already in the app.

## Build a Now Playing layout on desktop

Open the [Now Playing builder beta](https://phillip9933.github.io/OtoHari-Community/builder.html) or select **Customize layout** on a player layout or pack. Start with any of the ten built-in portrait presets or their ten Wide counterparts from OtoHari 1.8.0, a community layout, a blank canvas or a version 3 layout JSON file up to 64 KiB. Preview Pixel 9, iPhone 16 Pro, 4:3 and 16:10 tablets or a 16:9 TV. Try the seven app themes in the preview.

Choose **Portrait** or **Landscape** above the preview. TV stays landscape. A single project can hold five independent layouts. Both tablet sizes share one layout per orientation. If a tablet or TV layout is missing, the builder previews the matching phone layout when available. Choose **Add** or edit it to create a separate variant. You can switch between your variants in the sidebar. Import a single layout into any target or open a complete backup.

In the gallery, choose a device to find compatible layouts or packs. **Dedicated only** hides scaled phone layouts. TV uses phone landscape as its fallback. Tablet uses the corresponding phone orientation. The gallery labels the source file. Automatic selection in the player is planned for the native rewrite.

Select an element in the list or on the player. Drag it to move it, drag any corner to resize it or enter grid coordinates under **Position**. Open **Size** to adjust tile width and height, icon or knob diameter, or text size. Additional groups show the selected element’s alignment, appearance, colors, labels and playback options. Arrow keys move one cell. Shift + arrows resize. Use Ctrl or Cmd + Z to undo and add Shift to redo. Red outlines mark overlapping tiles. Preview hides editing guides.

**Sample music & background** is at the top of the editor. Choose any cover, preview theme or album color treatment. These preferences stay in your browser. **Whole player finish** saves the background with each device layout on its Artwork element. For a continuous walnut, brushed silver or graphite finish, select the material and check **Extend … across the whole player**. Uncheck to use the theme behind the artwork. The app also supports ivory, cobalt and berry on the artwork itself.

Select **Appearance** on a volume or seek element to switch styles. Use **Auto** on buttons to follow the deck’s default, or choose a specific style to override it. **Preview** shows the sample playing state, including supported animations. The web player is silent. Playback gestures and haptics run in the app.

In **Artwork → Appearance**, set **Player body** to **Custom** to color a cassette or CD player independently of its background. Cassette layouts also have a **Tape shell** color. Select **Original** to restore each material. For a bare volume dial, choose **Volume → Rotary knob → Knob display → Knob only**. These options stay with each device variant in saved projects, builder backups and gallery submissions. The current app’s JSON and QR formats omit them.

The builder autosaves the current draft. Use **Save** (Ctrl or Cmd + S) to name a layout, update it or save a separate copy. Open or delete saved copies under **My layouts**. These copies stay in this browser. Use **Export all variants** for a builder backup or submission. Use **Export JSON** for a single player layout. The preview uses sample music and approximates device rendering. Import the file on your phone to check the result. Building, importing and exporting work without signing in. Nothing is uploaded automatically.

## Send a layout to your phone

Choose **Send to phone** in the builder or on a layout or pack. On your phone, open **Now Playing → More actions → Edit player layout**. Select **Portrait** or **Wide**, then **Layout library → Import → Photograph QR code**. Review the layout and choose **Load into editor → Apply layout**. You can also save the QR image and use **Open QR image**.

The browser generates the code locally. Anyone who scans it can read the layout, including custom text. Use the JSON file if a layout is too large for one code. A pack’s theme transfers separately.

## Creators and reports

Click a creator’s name to see all their published layouts, themes and packs, with total likes and file downloads. Use **Copy profile link** to share the page. See the [OtoHari profile](https://phillip9933.github.io/OtoHari-Community/#/creator/otohari) for the built-in designs.

To flag a problem, open the affected design, select the version, then choose **Report a design**. Complete the GitHub form for maintainer review. Reports and usernames are public. Leave out personal information and private files.

## Share a design

Open **Submit a design** in the gallery or use the [GitHub submission form](https://github.com/phillip9933/OtoHari-Community/issues/new?template=design.yml). Use **Submit to GitHub** in the builder to copy the layout and paste it into Files, or attach your layout JSON, theme JSON or both. Choose **Layout target** for a single file. A variants file carries its own device targets. A revision keeps any omitted targets and the shared theme. GitHub submissions are public. Remove any personal details from your files before sharing them. Every submission gets a manual review. The built-in layouts and themes come from the app. The previews use fictional tracks and original illustrations. Previews approximate the layout and may differ from your device.

Open **My submissions** in the gallery to sign in on GitHub and find published designs by username. Use [your issues](https://github.com/phillip9933/OtoHari-Community/issues?q=is%3Aissue%20author%3A%40me) to track your requests and edit pending submissions. To update a published design, open its page, choose **Submit an edit or new version**, and use your original GitHub account. Describe the change and attach any replacement files. For edits to the name or description alone, enter “unchanged” in Files. Each approved revision keeps the original link, likes and download history. The original link always opens the latest version. Select a version before choosing **Copy link** to share that specific revision.

Tap the heart on a gallery card, in the detail view or beside a starting layout or preview theme in the builder. Each tap counts and cannot be undone. [Nice](https://github.com/GoodEggStudios/nice/blob/main/docs/API.md) handles repeat likes with abuse limits. The site sends the counter ID, tap count and page address without query parameters or fragments when you tap. A pack shares one counter. When editing a private copy, the like goes to the named original. Local drafts do not have their own public like count. Bookmarks stay in your browser. The download counter adds up file downloads across versions. Downloading both files in a pack counts twice. Previews, QR transfers and theme copies use separate data and do not increment downloads. Counts refresh on publication and about every two hours.

## Import a design

- For a layout, open **Now Playing → More actions → Edit player layout → Layout library → Import → Choose layout file**. Review the layout, choose **Load into editor**, then **Apply layout**.
- For a theme, choose **Copy theme JSON**, paste into **Settings → Appearance & layout → Themes → Edit or share theme** and choose **Apply theme**.
- A pack includes both files. Import either or both. Save your current setup first.

## Run locally

Use Node 24 or newer. No packages are required.

```sh
node --test
node scripts/build.mjs
python3 -m http.server --bind 127.0.0.1 -d dist 8842
```

Visit http://127.0.0.1:8842/. Local builds use local downloads and omit live Nice buttons. See [the maintainer guide](MAINTAINING.md) for review and publication.

The OtoHari logo uses outlined Adwaita Sans lettering. The [font license](site/adwaita-sans-OFL.txt) accompanies it.

The browser uses the locally bundled encoder from qr 0.7.2 by Paul Miller. See its [MIT license](site/vendor/qr-LICENSE.txt).


## Preview credits

Player previews use [OtoHari 1.8.0 components](https://github.com/phillip9933/OtoHari/tree/android-v1.8.0/mobile/src/lib/player) compiled for gallery thumbnails and the builder with Svelte and Lucide. See the [preview adapter](scripts/PlayerTile.svelte), [styles and assets](site/vendor/otohari), [import script](scripts/import-hardware.mjs) and [upstream license](site/vendor/otohari/LICENSE). The Compact Disc Digital Audio mark retains its original source credit in the SVG.
