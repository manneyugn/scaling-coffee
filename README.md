# Scaling Coffee

Pour-over recipes for every brewer you own, hot and iced. Scale one from any amount, brew it with the timer, or change it to suit you.

## Run it

With Docker only, no Node needed:

```
docker compose up --build                  # then open http://localhost:5173
docker compose run --rm app npm test       # check the brewing maths
docker compose run --rm app npm run build  # make the site in dist/
```

After changing `package.json`, run `docker compose up --build -V` so the packages are refreshed.

Without Docker, needs Node 20.19+ or 22.12+:

```
npm install
npm run dev      # work on it locally
npm test         # check the brewing maths
npm run build    # make the site in dist/
```

`dist/` works on any static host. Opening the source `index.html` directly does not work, because it needs the build.

## Bluetooth scale

The brewing screen connects to CaffePeso and WeighMyBru, two open-source scales you build yourself. Tap the scale icon to connect, or to try the practice scale. Tare from the same screen, and the timer starts by itself when water lands. Small wander is ignored, so the number holds still; `src/lib/steady.js` has the limits. `docs/build-a-scale.md` explains how to build one for pour-over.

Bluetooth needs Chrome or Edge on Android or a computer (Bluefy on iPhone), and a page on `https` or `localhost`.

## Where things are

- `src/data/recipes.js`: the starter recipes, with a link to where each came from
- `src/data/collection.js`: the larger collection of published recipes
- `src/data/methods.js`: the pouring methods on the Methods screen
- `src/lib/brew.js`: scaling, ratios and hot/iced conversion
- `src/lib/library.js`: what is saved in the browser
- `src/lib/scale.js`: the Bluetooth scale and the practice scale
- `src/lib/steady.js`: holds the reading still and spots the first pour
- `src/components/`: the screens

Your own recipes and edits are kept in the browser's local storage, on that device only.
