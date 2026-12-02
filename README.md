# Campus Bites

Campus Bites is a React ordering demo for a fictional campus café. Browse the menu, build a pickup order, and see it move from received to preparing to ready. The cart and latest order are saved in the current browser.

[Open Campus Bites](https://jm961.github.io/campus-bites/) · [Phase 1 report](docs/CSCI426-Phase-1-Report.pdf)

## Run locally

Use Node.js 22.12 or later and npm.

```sh
npm ci
npm run dev
```

Open the address printed by Vite. To try the full workflow, open **Order now**, filter the menu, add a dish, adjust its quantity, and place a demo order. The tracker moves to **Preparing** after 20 seconds and **Ready** after 50 seconds. Refresh to see the same order and its current status.

## Screenshots

| Desktop home | Mobile order tracking |
| --- | --- |
| ![Campus Bites homepage on desktop](docs/screenshots/home.png) | ![Pickup order tracking and receipt on mobile](docs/screenshots/order-mobile.png) |

## Pages

| Page | What you can do |
| --- | --- |
| Home | Preview the café menu and find the ordering page |
| About | Read about the campus pickup concept |
| Features | See how to build, place, and track a demo order |
| Contact | Find the demo café pickup location and hours |
| Order | Filter dishes, change the cart, place a demo order, and view its status and receipt |

## How it works

- **React and React Router** render the five pages. Hash-based routes work under a static site subpath.
- **The menu catalog** defines prices in integer cents and supplies both the home preview and the order page.
- **Shared order rules** compute cart totals and save the placed order as a snapshot. Tracking derives its status from the placement time.
- **Browser storage** restores a validated cart and receipt. If storage is unavailable, ordering still works in memory while the Order page is open.
- **Tailwind CSS** provides the responsive layouts and visual styles. The shared café theme and reusable link and button styles live in [`src/styles.css`](src/styles.css).
- **Vite** builds static files for the demo. The café information and pickup timeline are simulated.

## Tests and build

```sh
npm test
npx playwright install chromium
npm run test:e2e
```

The unit tests cover cart arithmetic, quantity limits, snapshots, tracking boundaries, and storage recovery. The browser tests build the production app and check navigation and the ordering flow on desktop and mobile Chromium. To build without testing, run `npm run build`.

## GitHub Pages

Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. The [Pages workflow](.github/workflows/pages.yml) builds and tests the app, then deploys `dist/` from `main`.

## Credits

- Original UI and sample menu for CSCI426 Advanced Web Programming, Phase 1.
- The [Campus Bites logo](public/campus-bites-mark.png) and [favicon](public/campus-bites-icon.png) use a bitten burger mark created with OpenAI ImageGen.
- The food photographs in [`public/images`](public/images) were generated for this project using OpenAI ImageGen and compressed to WebP. They depict sample menu items.
- [Barlow Condensed](public/licenses/barlow-condensed.txt) and [DM Sans](public/licenses/dm-sans.txt) are distributed under the SIL Open Font License. [Lucide icons](public/licenses/lucide-react.txt) ship with their license notices.

<details>
<summary>Image generation prompts</summary>

**Logo** — Use case: logo-brand. Design a text-free app icon for Campus Bites, a modern campus café and pickup restaurant. One centered compact logo mark on transparent background: a perfectly solid tomato-red circular badge (#A83022) with a solid warm ivory (#F8F4EA) smash burger pictogram punched cleanly out of the middle. Burger has just a domed top bun, a bold wavy filling stroke, and a rounded lower bun. Two smoothly scalloped bites graze the TOP RIGHT of the ivory top bun, exposing red badge below and making the bitten burger unmistakable. Heavy shapes, minimal gaps, large interior symbol, optical balance and lots of breathing room to the edge of the red circle. Precise and flat like a professional hand-built brand pictogram, playful fast casual, drawn for legibility at 16 x 16 pixels. Circle fills about 84 percent of the square; fully transparent outside the circle. ONLY tomato red and warm ivory. Absolutely no typography, letters, text, words, numbers, seeds, outlines, gradients, shading, fine details, mockups, embossing, shadows, or other ornaments.

**Hero** — Wide horizontal website hero. A beautiful double smash cheeseburger with shiny toasted bun, rippling lettuce, double beef patties, dripping American cheese and pickles, a few golden fries falling out of a red-and-white checkered paper liner, on a dark olive near-black café table. Place ALL food in the rightmost 52% of frame, dominant juicy burger on right side with ample margin. Left 45% must remain very dark smooth charcoal olive tabletop, low detail to host large white headline. Rich late afternoon hard window light highlights shiny bun and fries, premium casual campus café food editorial, appetizing, warm, tactile, imperfect authentic styling. Wide landscape. One uninterrupted scene, no text, no letters, no logos, no bordering.

**Harissa Chicken Wrap** — Casual café dish photo, two grilled harissa chicken wrap halves with crisp char marks and vibrant greens, spiced chicken, reddish sauce and a little pickled cabbage, rustic cream ceramic plate on warm neutral tan tabletop, café window sunlight with shadows. 4:3 landscape, close centered at 45 degrees from above, complete dish comfortably in central crop, premium true-to-life restaurant menu editorial. No text or logos.

**Crispy Falafel Bowl** — Casual café dish photo, toasted golden crispy falafel balls with hummus, cucumber, tomatoes, red cabbage, greens and tahini in a wide neutral ceramic bowl on warm taupe café tabletop, sunlight with shadows. 4:3 landscape, close centered humble 45 degree overhead photographic framing, cohesive premium true-to-life restaurant menu editorial. No text or logos.

**Campus Smash Burger** — Casual café dish photo, beautiful double smash beef cheeseburger with toasted sesame brioche bun, rippling lettuce, cheese and pickles on red-and-white checked deli paper on a reddish brown cafe tray, warm café window sunlight with shadows. 4:3 landscape, close centered at low table angle, complete dish comfortably in central crop, premium true-to-life restaurant menu editorial. No fries, no text or logos.

**Za’atar Fries** — Casual café dish photo, golden crispy thick-cut za'atar dusted French fries in a red-and-white checkered paper-lined basket, tiny ramekin of garlic dip, warm olive brown café tabletop, café window sunlight with shadows. 4:3 landscape, close centered at 45 degrees from above, complete dish comfortably in central crop, premium true-to-life restaurant menu editorial. No text or logos.

**Mint Lemonade** — Casual café drink photo, clear glass of iced cloudy lemon lemonade with visible mint leaves, ice and a lemon wheel, on beige café table, warm afternoon café window sunlight with shadows. 4:3 landscape, centered at a low angled tabletop view, premium true-to-life restaurant menu editorial. No text or logos.

</details>
