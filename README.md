# THE BOYS: SUPE-R DESTRUCTION

---

The Boys: Supe-r Destruction is an RPG-style game with classic Final-Fantasy turn-based combat straight out of the '90s —— based on the hit comic book series and television show: The Boys. Follow a team of 8bit-ish rag-tag vigilantes as they combat super-powered individuals who abuse their powers. Battle to the top of Vought Tower and expose the truth about Vought, The Seven, and Compound-V!

**Play it:** https://theboys-supe-r-destruction.tylercsamuelson.workers.dev

### Game summary:

Billy Butcher, Marvin "Mothers" Milk, Hughie Campbell, and Frenchie (the titular characters) each have their own reasons for wanting to take down Supes — it all ends the same. Battle to the top of Vought Tower, fighting new enemies on every floor until you reach Homelander at the top and put an end to Vought, Compound-V, and The Seven once and for all!

---

You control The Boys — each character has three core actions and unique core stats:

- M.M. : A father, juvenile boys counselor, and former USMC medic, M.M. has _range_. Use this versatile character to deal out damage, patch up your allies, and maybe even save a life while you're at it…
- Butcher : Use Butcher’s cunning, strength, and sadistic nature to take down Supes. Butcher packs a powerful, varied arsenal: manage his stamina, and he can bring down almost any Supe.
- Hughie : Though not much of a fighter, Hughie's skill and cunning in combat may surprise you… Use his intelligence and healing abilities to support your team in battle.
- Frenchie : Equally adept with a blade as he is with a beaker, Frenchie likes playing mad-scientist, often improvising his own weapons — you never know what he’ll come up with next.

Fight your enemies, using The Boys strategically to deal damage, target weaknesses, and keep one another alive. As long as they stay alive, each member of The Boys will get to choose an action before their opponent responds. Use the three action buttons to choose from each of the characters' three character-specific actions. Each character gets a single action, and then it becomes the next character's turn. After all members of The Boys have acted, their opponent will respond. Try not to get melted by eye-beams or something. If you make it through your battle, you'll have the opportunity to proceed further up Vought Tower. Defeat enough Supes, and maybe you'll even get to face off against Homelander himself...

### Running it locally

The game uses ES modules, so it needs to be served over HTTP. Double-clicking `index.html` (file://) won't work.

```sh
npm install
npm run dev          # Cloudflare dev server (same asset handling as production)
npm start            # or any static server: npx serve . / python3 -m http.server
npm test             # battle-engine + run tests (node --test)
npm run simulate     # balance check: win rates per floor and for full runs
```

### Deployment

Hosted on Cloudflare as an assets-only Worker (`cloudflare.config.ts` + `wrangler.config.ts`).
Pushes to `master` deploy automatically via Workers Builds. To deploy by hand: `npm run deploy`.
Anything that shouldn't be public (tests, tooling, docs) is listed in `.assetsignore`.

Dev shortcuts (these never touch your saved run): `level-one.html?floor=5` starts a fresh run on that floor (Starlight joins from floor 5), `?debug=win` starts the Supe at 1 HP, and `?debug=lose` starts The Boys at 1 HP. Combine them: `?floor=7&debug=win`.

### Project layout

- `js/data/`: characters, moves, Supes and balance numbers (pure data, so this is where to tune or add floors)
- `js/engine/battle.js`: the turn-based battle engine (no DOM, fully tested)
- `js/ui/`: dialog box, HUD, audio and keyboard controls
- `js/main.js`: wires the engine to the battle screen

### Technologies used:

- HTML
- CSS: Flexbox, modals, animations, and gradients
- JavaScript (ES modules, no build step): a data-driven battle engine that emits an event stream, async/await playback for animations and a queued dialog box, event listeners, DOM manipulation
- Node's built-in test runner for the engine

---

## Roadmap:

### Adress ongoing bugs and issues:

- Current Bugs: none reported...
- Current Issues: ...

### What's Next...

- Choose your team of 4 from a larger pool of heroes...
- More unique stats + moves for each character (specifically the Supes!)
- Multiple difficulty levels? (ie, Easy = 3 enemies/floors/battles, Medium = 5 enemies/floors/battles, Hard = all 7 enemies/floors/battles)
- Ability for characters to utilize a shared item pool..?
- Continue to revisit ~all of the characters to refine their stats + methods!
- Additional animations!
