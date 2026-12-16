# Petrichor

Run `npm ci` and `npm run dev` with Node 22.12+.
For a static server, run `npm run build` and serve the contents of `dist/` at the site root.
All artwork, fonts and sound run locally. The terrace, beach, islands, boats and sky are built in Three.js. A still of the opening frame appears while the scene loads and stays in place on devices without WebGL 2.

The camera follows the pointer slightly from a fixed spot on the terrace. The play/pause button controls the scene and dock animations independently of ocean sounds. It follows your device's reduced motion preference until you choose a setting. This browser remembers your choice and skips loading 3D when animations are off.

The scene pauses while the tab is hidden. Slow devices lower render resolution to keep the sky and water moving.

## Beach sounds

The speaker button plays a quiet stereo loop of waves and distant gulls. Sound starts off. Hover over the speaker, tap it or tab to it to reveal the volume slider. Dragging to zero mutes the waves. Click the speaker to restore the previous level. At 100% the loop plays at its original quiet level.

Mixed from three [CC0](https://creativecommons.org/publicdomain/zero/1.0/) field recordings on Freesound. [Sandy-Ogilvie](https://freesound.org/people/Sandy-Ogilvie/sounds/818828/) recorded the lapping water, [y3w_tree](https://freesound.org/people/y3w_tree/sounds/392223/) recorded the breakers and [nikitralala](https://freesound.org/people/nikitralala/sounds/317676/) recorded the gulls.

## Docker

Run these commands from the project root to serve Petrichor at <http://localhost:8080>.

```sh
docker build -t petrichor-frontpage .
docker run -d --name petrichor-frontpage -p 8080:8080 \
  -v "$PWD/public/apps.json:/usr/share/nginx/html/apps.json:ro" \
  petrichor-frontpage
```

The image includes the default app list. The optional read-only mount lets you edit `public/apps.json` on the host and refresh the page without rebuilding. If your editor replaces the file on save, restart the container to pick up the new file.

## Apps

Edit `public/apps.json` and refresh. The array order sets the dock order. Add, edit or remove entries here for everyone. The launcher ignores older browser overrides.

For a running static site, you can update the served `apps.json` directly. Keep the source copy up to date as rebuilding replaces the served file.

Each entry needs a name and an HTTP or HTTPS URL. Description and icon are optional.
Icons are Television, Tickets, Books, Controller and Folder. For example,

```json
{ "name": "Photos", "url": "https://photos.example.org", "description": "Albums", "icon": "Folder" }
```

Only put public link information here. Anyone who can open the page can read the shared list.

## Test

Run `npx playwright install chromium` once and `npm test` for the browser tests.
