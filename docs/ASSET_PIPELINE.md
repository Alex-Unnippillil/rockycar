# Asset production

Keep the supplied .blend files intact. Use a separate working copy for regeneration. The Canadian variant of the original sign generator reuses the same die, materials, post and fastening routines, then emits Highway1.blend and src/sign-kits-ca.js. Run the following from the project root, in the Canadian environment.

```sh
blender -b --factory-startup --threads 1 --python-exit-code 1 --python art/canada-signs.py
node tools/crinale.mjs
node tools/riva.mjs
node tools/relief.mjs
node tools/crinale.mjs --check
node tools/riva.mjs --check
```

The three survey outputs have the suffix -ca. Relief needs FFmpeg with WebP encoding. Keep VITE_STRADA_WORLD unset during generation. Terrain changes require all three commands. Tree placement and sign clearances also affect Riva. The supplied vehicle and cockpit kits are retained. Only run tools/cockpit-layout.mjs and art/cockpit.py when intentionally revising the original vehicle survey in a disposable copy. No cockpit regeneration is needed for new route names.

## English lettering

Run `npm run generate:labels` with FFmpeg and Playwright Chromium available. Set CHROME to select an installed executable. The tool uses the local sign lettering routines and keeps the original artwork. It checks 39 replacements across the bridge, tunnel and village atlases, including 11 bridge names, 10 tunnel names, two safety labels and 16 shop signs. The editable sign kit and material atlases serve separate purposes.

## Photographs and comparisons

Field captures come from actual rendered game frames. The loading sequence uses nine of them. The baseline photographs in this archive came from the untouched import. To create another matched set from the reference build and Canada, use the following shell commands in order. Save existing photographs before replacing them. Run each browser process separately on machines with limited GPU memory.

```sh
VITE_STRADA_WORLD=reference npm run build -- --outDir temp/original
DIST=temp/original node tools/capture-rockies.mjs --reference
npm run build
node tools/capture-rockies.mjs --field
node tools/load-plates.mjs
npm run portable
npm run verify:portable
OUTPUT=docs/screens node tools/check-rockies.mjs --laps
node tools/comparison.mjs --check
```

The optional lake-west take is for review. The gallery uses eight reference frames, eight matching Canadian frames and 16 other Canadian scenes. The script produces docs/COMPARISON.html with relative paths and temp/Canadian-Rocky-Racer-Comparison.html with embedded WebP data. Keep docs/screens beside the first file. The second opens by itself.

## Canadian Rocky Racer distribution

Keep the art sources and their generated runtime files in the repository. The distributed Viaducts.blend uses stronger Zstandard compression for the same Blender 5.2 data. A byte comparison of the decompressed scenes matched. Both opened in Blender 5.2.6 with 79 meshes, 266,573 vertices and 176,759 polygons.

The loader uses the vector lockup in brand/rocky-racer.svg. Menus reuse the loader markup, and tests/branding.test.js checks the two stay in sync. The embedded WOFF2 fonts live in src/fonts beside their OFL notices. The title, photo export and portable build use Canadian Rocky Racer. Storage keys and peer protocol names remain stable.

The hosted build runs in solo mode. After building with Vite, set SITE_DIR to the prepared static hosting checkout with its hosting manifest. Run the following from the game repository to package models and verify the deployed bytes.

```sh
node tools/site-static.mjs https://canadian-rocky-racer.knowingclematis8192.chatgpt.site/
node tools/check-site.mjs "$SITE_DIR/dist"
node tools/check-site.mjs https://canadian-rocky-racer.knowingclematis8192.chatgpt.site/
```
