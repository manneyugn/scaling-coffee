# Scaling Coffee

Pour-over recipes for every brewer you own, hot and iced. Scale one from any amount, brew it with the timer, or change it to suit you.

## Run it

Needs Node 20.19+ or 22.12+.

```
npm install
npm run dev      # work on it locally
npm test         # check the brewing maths
npm run build    # make the site in dist/
```

`dist/` works on any static host. Opening the source `index.html` directly does not work, because it needs the build.

## Where things are

- `src/data/recipes.js`: the starter recipes, with a link to where each came from
- `src/data/collection.js`: the larger collection of published recipes
- `src/data/methods.js`: the pouring methods on the Methods screen
- `src/lib/brew.js`: scaling, ratios and hot/iced conversion
- `src/lib/library.js`: what is saved in the browser
- `src/components/`: the screens

Your own recipes and edits are kept in the browser's local storage, on that device only.
