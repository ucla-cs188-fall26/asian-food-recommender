# WOKSTAR 

<img src="https://i.imgur.com/y8yfdoF.png" alt="Wokstar logo" width="200" />

Explore recipes through a graph of small changes to your kitchen constraints.
Each edge adds exactly one ingredient or piece of equipment, or raises the
maximum difficulty by one level, showing which recipes that change opens up.
Select a scenario for ranked recipes, missing items, substitutions and steps.

## Run locally

You need **Node.js 22.12 or later** (it includes npm). Check with `node -v`;
if it is older or missing, install the LTS version from
[nodejs.org](https://nodejs.org).

1. Download the code and open its folder:

   ```sh
   git clone https://github.com/ucla-cs188-fall26/asian-food-recommender.git
   cd asian-food-recommender
   ```

2. Install dependencies (takes about a minute the first time):

   ```sh
   npm install
   ```

3. Start the app:

   ```sh
   npm run dev
   ```

4. Open **http://localhost:5173** in a browser (or the URL printed in the
   terminal, if that port is taken). Press `Ctrl+C` in the terminal to stop.

**No API key or account is needed.** Without one, the app uses 20
hand-written sample recipes across six cuisines, which is enough for the
walkthrough below. Choose cuisines, add the ingredients and equipment you
have, set a difficulty limit, and click **Find recipes**.

### Optional: live recipe data

To load real recipes from Spoonacular, get a free key from the
[Spoonacular API](https://spoonacular.com/food-api), copy `.env.example` to
`.env.local` (`cp .env.example .env.local` on macOS/Linux,
`copy .env.example .env.local` on Windows) and set:

```dotenv
VITE_SPOONACULAR_API_KEY=your_key_here
```

Restart `npm run dev` after changing the file. `.env.local` is ignored by
git; never commit it or log the key. With a key, **Find recipes** loads live
recipes; if that fails (for example, the daily quota is used up) the app falls
back to the samples and shows a notice.

A free key allows 50 points per day; each cuisine load costs about 3, so
start with one cuisine. Loaded cuisines are cached in memory until the page
is reloaded.

## Core scenario walkthrough

Run this with the sample recipes (no API key); live data gives different
results.

1. Under **Cuisines**, tick **Korean** only (untick the others).
2. Set ingredients to **tofu, egg, soy sauce, garlic** (type them separated by
   commas and press **Add**), equipment to **stove**, and maximum difficulty
   to **Easy**.
3. Click **Find recipes**. The start scenario is missing potato for the
   braised tofu recipe.
4. Follow **Add potato**. Its scenario shows **Dubu Jorim (Braised Tofu with
   Egg and Potato)** as **Now ready**, showing the effect of one constraint.
5. Click that card to read its ranking reasons, ingredient amounts and
   cooking steps below the graph. Open **Ingredients & cooking steps** and
   use the **Beginner | Concise** switch beside the steps.
6. Press **Show next changes →** on an unexplored card. Branches appear only when
   they reveal a newly cookable recipe or a new top-three recipe. An empty
   result is valid; the small Korean collection can stop at this point.
7. **Reset exploration** restores the original filters and first-level
   alternatives. Submitting different filters creates a fresh graph.

The graph supports pan, zoom and fit-to-view controls, with at most 12
scenarios and two changes below the start. A short "How to explore" guide
shows on first load, and opening a layer pans to the new branches. Cards with
a recipe ready to cook are green. Narrow screens use a vertical layout. The
selected scenario and readiness always have text labels as well as colour.

## Checks

Run all four before committing a task:

```sh
npm test
npx tsc -b
npm run lint
npm run build
```

Tests use hand-written fixtures and mocked network responses; they never
call the real API. The integration test forces sample mode even if a local
key is configured. See [verification notes](docs/VERIFICATION.md) for manual
browser checks still needed and the sample timing/heat review.

## Data and limitations

- Live Spoonacular recipes stay in memory only. Never save responses,
  ingredient lists or instructions to files, fixtures or browser storage.
- Recipes link only to their original website. A recipe with no usable
  original source has no link.
- Time is display-only, labelled **Listed time** inside recipe details.
  Spoonacular commonly supplies a placeholder of 45 minutes.
- Difficulty is derived from ingredient and step counts, rather than supplied
  by Spoonacular. Samples include 13 Easy and 7 Medium recipes; none is Hard.
- Some cuisine catalogues are small (23 Korean and 28 Japanese recipes when
  the team checked). Live ingredient names can be noisy.
- An empty equipment list means none was detected; equipment is not guessed.
  Live recipes have no substitutions or optional ingredients, and no
  hand-written short steps: **Concise** drops "a", "an" and "the" instead.
- Substitutions cover ingredient matching, but do not rewrite cooking steps.
  All samples were read for timing and heat; they have not been test-cooked.
  The review records specific follow-ups before the demo.
- The browser sends the API key. For public deployment, use samples without
  a key; keep keyed use local.
- API quota or outages can interrupt live loads; the sample fallback keeps
  exploration available. Dense graphs require panning/zooming on small screens.

## Project

React, TypeScript, Vite, Tailwind CSS, React Flow, dagre and Vitest.
Work happens on `main`; run the checks above before each commit.
