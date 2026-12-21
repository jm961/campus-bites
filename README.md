# Campus Bites

Campus Bites is a pickup ordering application for a fictional campus café. Customers can customize lunch, choose a pickup time, and check in with an order pass. They can order with a group or redeem a demo meal swipe. Staff manage the menu, kitchen preparation, pickup capacity, and handoff.

[Live menu](https://jm961.github.io/campus-bites/#/order) · [API health](https://campus-bites-production.up.railway.app/api/health) · [Source repository](https://github.com/jm961/campus-bites) · [Phase 1 report](docs/CSCI426-Phase-1-Report.pdf) · [Phase 2 report](docs/CSCI426-Phase-2-Report.pdf)

To try the live app, add a dish to your cart and sign in or create a customer account at checkout. Choose **Demo payment** to place an order without a charge. You can cancel it from **Pickup pass** while its status is **Received**.

## Explore the menu

The sample café has **17 dishes**. Choose a photo on Home to jump to a category, or search and sort the whole menu on Order. Each category uses a photo from an available dish. Dish photos also appear in the cart, order summary, group menu, meal builder, nutrition guide and staff tools.

| Category | Dishes | Examples |
| --- | ---: | --- |
| [Mains](https://jm961.github.io/campus-bites/#/order?category=Mains) | 7 | Shish Tawook Plate, Grilled Halloumi Sandwich, Beef Shawarma Wrap |
| [Sides](https://jm961.github.io/campus-bites/#/order?category=Sides) | 3 | Fattoush, Hummus & Pita, Za’atar Fries |
| [Drinks](https://jm961.github.io/campus-bites/#/order?category=Drinks) | 4 | Berry Smoothie, Peach Iced Tea, Iced Spanish Latte |
| [Desserts](https://jm961.github.io/campus-bites/#/order?category=Desserts) | 3 | Pistachio Knefeh, Double Chocolate Brownie, Chocolate Chip Cookie |

One swipe covers a main, a side and a drink without extras. Choose **Demo payment** for desserts or customized orders. Try adding an extra espresso shot to an iced latte. The 12 new recipes list their ingredients while nutritional values, allergens and dietary tags await staff review.

## Run locally

Use Node.js 22.12 or later, npm, and PostgreSQL 18. The frontend and backend each have a package and lockfile. Run the setup commands from the repository root.

```sh
docker run -d --name campus-bites-db \
  -p 127.0.0.1:5432:5432 \
  -e POSTGRES_USER=campus_bites -e POSTGRES_PASSWORD=campus_bites_local \
  -e POSTGRES_DB=campus_bites \
  -v campus-bites-postgres:/var/lib/postgresql \
  postgres:18-alpine
npm --prefix frontend ci
npm --prefix backend ci
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
npm --prefix backend run db:migrate
npm --prefix backend run dev
```

Start Vite in another terminal at the repository root.

```sh
npm --prefix frontend run dev
```

Open `http://localhost:5173`. The frontend reads `VITE_API_URL` from `frontend/.env`. The frontend and API should both use `localhost` during development so the browser treats the cookie requests as same-site. If PostgreSQL already uses port 5432, choose another local port and update `DATABASE_URL` in `backend/.env`.

For a staff account, set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in the ignored `backend/.env` file and run `npm --prefix backend run admin:create`. Use a unique password of at least 12 characters and remove these three setup variables once the account exists. Customer accounts use **Create an account** in the app.

To demonstrate the workflow, add a dish to **Cart** and choose a pickup time in **Checkout**. In a separate staff session, use **Kitchen board** to move the order to Preparing and Ready. The customer opens **Pickup pass** from the receipt and checks in. Staff verify the code and record collection at **Pickup desk**.

## Screenshots

| Browse by category | Staff photo library |
| --- | --- |
| ![Four photo links and the staff’s featured dishes](docs/screenshots/phase2-categories.png) | ![Photo selection, preview and search in the menu editor](docs/screenshots/phase2-library.png) |

The original Phase 1 screenshots appear on page 4 of the [Phase 1 report](docs/CSCI426-Phase-1-Report.pdf).

| Customer checkout | Staff workspace | Mobile order details |
| --- | --- | --- |
| ![Customer checkout with the next pickup estimate and order note](docs/screenshots/phase2-checkout.png) | ![Staff menu search, dish thumbnails and a received order](docs/screenshots/phase2-staff.png) | ![Mobile receipt showing the updated pickup time after a kitchen delay](docs/screenshots/phase2-my-orders-mobile.png) |

| Café hours | Ingredients and nutrition | Cart choice on sign-in |
| --- | --- | --- |
| ![Weekly Beirut hours and lead time from pickup settings](docs/screenshots/phase2-contact.png) | ![Customer nutrition cards and dietary filters](docs/screenshots/phase2-nutrition.png) | ![Choose the guest cart or the previously saved cart](docs/screenshots/phase2-cart-choice.png) |

| Mobile menu | Mobile navigation | Mobile footer |
| --- | --- | --- |
| ![Mobile dish cards with price and ordering actions below each photo and description](docs/screenshots/phase2-mobile-menu.png) | ![Full-screen mobile drawer with storefront and account links](docs/screenshots/mobile-navigation.png) | ![Dark mobile footer with pickup details, page links, account links, and project sharing](docs/screenshots/mobile-footer.png) |

| Favorites | Pickup FAQ |
| --- | --- |
| ![Saved dishes with an add-to-cart action](docs/screenshots/phase2-favorites.png) | ![Pickup FAQ with ordering and account questions](docs/screenshots/phase2-faq.png) |

| Menu search and sort | Dish details |
| --- | --- |
| ![Live menu with search, sorting, and availability controls](docs/screenshots/phase2-menu-search.png) | ![Dish detail page with description, price, and availability](docs/screenshots/phase2-dish-details.png) |

| Group cart | Meal plan | Pickup desk |
| --- | --- | --- |
| ![Members manage their own dishes. The host submits one scheduled pickup.](docs/screenshots/phase2-group-cart.png) | ![The plan displays demo swipes, eligible dishes, and redemption history.](docs/screenshots/phase2-meal-plan.png) | ![Staff verify the code and record collection.](docs/screenshots/phase2-pickup-desk.png) |

| Staff reports | Customize dish | Kitchen board |
| --- | --- | --- |
| ![Staff review stored order totals, collection metrics, and popular dishes.](docs/screenshots/phase2-staff-reports.png) | ![Required choices and updated price](docs/screenshots/phase2-customize.png) | ![Orders moving through kitchen preparation](docs/screenshots/phase2-kitchen.png) |

| Pickup pass | Meal builder |
| --- | --- |
| ![Customer pickup code and check-in](docs/screenshots/phase2-pickup-pass.png) | ![Combo selection by category](docs/screenshots/phase2-meal-builder.png) |

## Pages

Phase 1 met the five-page minimum with Home, About, Features, Contact, and the dynamic Order page. Its pickup status was simulated in the browser. Phase 2 adds persistent accounts, ordering, and staff fulfillment.

The current app registers 30 route templates. Thirteen are public pages, two provide account entry, nine are customer-only, and six are staff-only. Checkout is a public entry point. Submitting an order requires a customer session.

| Page | Route | Access | What you can do |
| --- | --- | --- | --- |
| Home | `#/` | Public | Preview the café menu and find the ordering page |
| About | `#/about` | Public | Read about the campus pickup concept |
| Features | `#/features` | Public | See how to build, place, and track a pickup order |
| Contact | `#/contact` | Public | Check the pickup location, current hours, advance notice and closures |
| Order | `#/order` | Public | Search, sort, and filter the live menu |
| Dish details | `#/order/:itemId` | Public | Check the description, price, and availability |
| Customize dish | `#/order/:itemId/customize` | Public | Choose a configuration and see its price |
| Cart | `#/cart` | Public | Review dishes, quantities, and the current total |
| Checkout | `#/checkout` | Public | Review the next available pickup or schedule a time, then submit while signed in |
| Meal builder | `#/meal-builder` | Public | Choose components for a lunch combo |
| Ingredients and nutrition | `#/nutrition` | Public | Search ingredients, filter by reviewed dietary tags and see recipes awaiting review |
| Favorites | `#/favorites` | Public | Browse dishes saved in this browser |
| Pickup FAQ | `#/faq` | Public | Find answers about ordering and pickup |
| Sign in | `#/login` | Account entry | Access an existing account |
| Create account | `#/signup` | Account entry | Register a customer account |
| My orders | `#/my-orders` | Customer | Check current pickup estimates and open saved receipts |
| Order details | `#/my-orders/:orderId` | Customer | Review pickup status, receipt, and reorder options |
| Pickup pass | `#/my-orders/:orderId/pickup` | Customer | Check in and view your pickup confirmation code |
| Student account | `#/account` | Customer | Update your name and in-app order update preference |
| Notifications | `#/notifications` | Customer | Read and manage your in-app order updates |
| Group orders | `#/group-orders` | Customer | Create, join, or reopen a shared order |
| Group cart | `#/group-orders/:inviteCode` | Customer | Contribute dishes and place one scheduled pickup as host |
| Meal plan | `#/meal-plan` | Customer | View demo swipes, eligible dishes, and swipe history |
| Order help | `#/support` | Customer | Submit or review a request about one of your orders |
| Staff | `#/admin` | Staff | Open the staff menu and review pickup orders |
| Kitchen board | `#/admin/kitchen` | Staff | Work the order queue and advance preparation |
| Pickup desk | `#/admin/pickups` | Staff | Confirm the pickup code and record collection |
| Edit menu item | `#/admin/menu/:itemId` | Staff | Edit a dish, manage options and review recipe information |
| Pickup settings | `#/admin/pickup-settings` | Staff | Set hours, slot capacity, lead time, and closures |
| Staff reports | `#/admin/reports` | Staff | Review order totals, fulfillment, and support requests |

## Responsive navigation

After sign-in, the profile icon beside **Cart** opens **My orders**, **Account**, and **Sign out**. Staff see **Staff** and **Sign out**. The dropdown overlays the page. Select an item, click outside, or press Escape to close it.

On narrow screens, the profile icon remains in the header. The full-screen menu drawer groups storefront links and shows **Sign in** for guests. **Order now** uses a solid black background. Opening the drawer preserves the page position. Escape closes it and returns focus to the menu button.

The dark footer lists Order alongside the other storefront links. It shows the café pickup location and account links for guests, customers, or staff. The WhatsApp and Facebook logos link to sharing options for the published Campus Bites project page. The burger outline animates when the footer comes into view and stays static with reduced motion.

## Campus dining workflows

- **Carts on shared devices.** Guests and customers have separate drafts. When you sign in with items in both carts, choose which cart and pickup details to keep. An unresolved checkout takes priority so you can recover it without submitting a second order. Signing out removes the customer’s cart and note from view in other open tabs.
- **Checkout and pickup.** ASAP shows the next available date and time, including the next opening day when the café is closed. The default weekday schedule offers 15-minute slots from 11:00 through 14:45 Beirut time, with 30 minutes of advance notice and eight orders per slot. Contact and Checkout use the same `GET /api/pickup-slots` response for hours, closures, pause status and availability.
- **Schedule changes.** Pickup times refresh when you open checkout, return to the tab, press **Refresh pickup times** or receive a booking rejection. While paused, full or unable to load availability, checkout blocks new orders and explains why. The server rechecks the slot during checkout. Kitchen delays update the estimate on the receipt, in My orders and on the pickup pass.
- **Recipe review.** Changing ingredients clears previous serving, nutrition, allergen and dietary claims. Staff can save ingredients for later review or select **Publish reviewed nutrition** and enter updated information. The API clears unreviewed claims. Nutrition reloads the menu on each visit and hides previous results if the refresh fails.
- **Handoff and updates.** Kitchen staff progress orders to Ready. Customers open a pickup pass and check in. Staff verify the code and record collection. Student account preferences control in-app order updates. Order Help records requests against the customer’s own orders.
- **Groups and meal swipes.** A group has up to four people and a 24-hour invite. Each member changes their own dishes, and the host submits one scheduled pickup. A demo meal plan starts with five swipes. An eligible order contains one base main, one side, and one drink. Cancelling a received swipe order restores the swipe and keeps its original redemption in the ledger.
- **Catalog and receipts.** Staff edit dishes and mark them sold out. Checkout validates current catalog prices and customizations. Stored receipts keep purchased names, prices, quantities, and modifier selections. The expanded workflows are stored through versioned migrations. [Workflow migration](backend/drizzle/0003_campus_dining_workflows.sql)

### Managing dish photos

Under **Staff → Menu management**, search for a dish, then choose **Edit** or **Add menu item**. Search the photo library, check the preview and save. The selected photo stays selected when a search hides it. **No photo** clears the choice. Removing a dish keeps its photo available to other dishes.

The [catalog](backend/src/menu/catalog.js) supplies categories and labeled photo keys to request validation and `GET /api/menu`. Each dish uses one 640 × 480 WebP under 100 KB. The menu loads the first row eagerly and defers the remaining images. An unavailable image falls back to a utensil icon without disabling ordering.

The [menu migration](backend/drizzle/0004_expand_cafe_menu.sql) adds 12 items with new IDs and leaves existing rows untouched. For future additions to the library, publish the WebP under `frontend/public/images/` before deploying its new catalog key and database migration. Staff can assign an existing photo without a deployment.

## How it works

- **React and React Router** render the frontend. Hash routes work under a static site subpath.
- **Node.js and Express** serve the catalog, account, and order endpoints. The API validates input, checks the origin of writes, and enforces staff permissions and customer ownership.
- **PostgreSQL and Drizzle ORM** store users, sessions, menu items, orders, and order lines. Checkout computes totals on the server and records line items in one transaction. A request ID makes retries safe, and saved names and prices keep receipts readable after menu changes.
- **Drizzle Kit** generates the versioned migration files from [`backend/src/db/schema.js`](backend/src/db/schema.js). Run `npm --prefix backend run db:generate -- --name=describe_change` after a schema update, review the SQL, then run `npm --prefix backend run db:migrate`.
- **HttpOnly cookies** carry expiring sessions. Drafts and checkout retries are scoped to the customer, with a separate guest cart. Favorites remain browser-wide. Older drafts without an identifiable owner are ignored. A pending retry can be restored by its matching account. Receipts and pickup status come from the API.
- **Tailwind CSS** provides the responsive layouts and visual styles. The shared café theme and reusable link and button styles live in [`frontend/src/styles.css`](frontend/src/styles.css).

## Tests and build

```sh
npm --prefix frontend test
export TEST_DATABASE_URL=postgresql://campus_bites:campus_bites_local@localhost:5432/campus_bites
npm --prefix backend test
npm --prefix frontend exec -- playwright install chromium
npm --prefix frontend run test:e2e
```

Use a local PostgreSQL test connection whose role can create databases. The API and browser runners create and clean up their own temporary databases. The browser runner starts an isolated backend fixture on port 3001 and the frontend preview on port 4175. Stop local servers on those ports before running it. Frontend unit tests cover the cart, menu search and sorting, browser storage, and reorder logic. Backend unit tests check Beirut pickup slots and booking boundaries. API tests cover authentication, roles, catalog changes, checkout retries, pickup capacity and handoff, groups, swipe redemptions, and receipts. Desktop and mobile browser tests exercise the real API and database.

Navigation tests check header alignment at eight widths from 320 to 1512 px. They cover the profile dropdown, keyboard focus, outside clicks, sign-out retries, and the full-screen drawer. They also check public links, the black **Order now** button, and the footer.

`npm --prefix frontend run build` writes the static build to `frontend/dist/`.

The automated suite has **105 tests**. The browser suite uses an isolated API and database. Tests simulate unavailable responses in the browser so changing global settings cannot pause another worker’s orders. API tests exercise actual database changes, including pause, slot capacity and cancellation.

| Suite | Cases | Examples |
| --- | ---: | --- |
| Frontend unit | 31 | Category photos, search, cart ownership, checkout retries, recipe review and Beirut hours |
| Backend unit | 7 | Modifier rules and pickup scheduling |
| PostgreSQL API | 22 | Menu metadata, photo validation, customizations, dessert checkout, swipe eligibility and rollback |
| PostgreSQL migration | 1 | Preserve staff changes, deleted dishes and existing IDs when upgrading the five-dish menu |
| Playwright | 44 | 22 scenarios at desktop and mobile sizes, including every menu photo, image failure recovery, dessert ordering and staff photo changes |

### Hosted verification on 21 December 2026

The [menu release](https://github.com/jm961/campus-bites/actions/runs/50877232085) preserved all five original dish records. We checked the four categories and all 17 photos in WebKit at widths from 320 to 1440 pixels. The staff editor previewed a different dessert photo and restored the original when we cancelled the edit.

On mobile, a guest added a Double Chocolate Brownie and an Iced Spanish Latte with an extra espresso shot. The cart survived registration and a checkout reload. The receipt showed **$9.15**. We cancelled the demo order from the pickup pass and verified that the meal plan still had all five swipes.

The [deployment workflow](https://github.com/jm961/campus-bites/actions/runs/50869841707) passed. We used WebKit against the deployed GitHub Pages site and Railway API. The checks covered 27 pages at five widths, plus the order details, pickup pass and group cart through their respective workflows.

- Switching customers on the same browser kept carts and notes separate. Both cart choices persisted after reload.
- Staff edited ingredients, republished recipe details and changed a dish’s price and availability while checkout was open. The customer saw the new ingredients on returning to Nutrition. Checkout blocked the old price and a sold-out item.
- On an idle queue, staff briefly paused ordering and shortened Tuesday hours. Contact reflected the change and checkout disabled both pickup options. We restored and verified the original settings.
- A demo order for $7.75 moved from an 11:00 to an 11:10 pickup estimate. Staff prepared it and confirmed collection using the customer’s code. The receipt retained the dressing and price after the temporary dish was deleted. We also verified staff reports, an order help reply and notifications.
- A customer redeemed a meal swipe and received it back on cancellation. Two customers placed a shared $13.00 order and the host cancelled it. The demo orders remain in history.

On the live site in Safari 27.2 for macOS, we created a customer account, signed out, and added a drink as a guest. Signing in at checkout returned us to the same cart. After a full reload, we placed the demo order, reopened its receipt, canceled it from the pickup pass, and signed out.

## Deploy to GitHub Pages and Railway

GitHub Pages serves the React frontend. Railway runs Express and PostgreSQL. The two sites use their default HTTPS domains. In production, the API sets and clears a host-only session cookie with `HttpOnly`, `Secure`, `SameSite=None`, and `Partitioned`. This lets the browser keep the API session scoped to the site where the customer signed in. For Safari, use [26.2 or later with partitioned cookie support](https://webkit.org/blog/17640/webkit-features-for-safari-26-2/). Local HTTP development keeps `SameSite=Strict`.

1. In the Railway dashboard, create a PostgreSQL 18 service and an API service. Set the API service **Root Directory** to `/backend` so it builds with the backend Dockerfile. Set `DATABASE_URL` to the private Postgres service reference, such as `${{Postgres.DATABASE_URL}}`. Railway supplies `PORT`. Set the pre-deploy command to `npm run db:migrate` and the healthcheck path to `/api/health` with a 120-second timeout. Set the watch pattern to `/backend/**`.
2. Generate a public HTTPS domain for the Railway API. Set `APP_ORIGINS=https://jm961.github.io` to match the frontend origin without the repository path. Set `TRUST_PROXY=1` for the single Railway proxy hop.
3. In GitHub, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. Add the repository Actions variable `VITE_API_URL=https://campus-bites-production.up.railway.app`. The [Pages workflow](.github/workflows/pages.yml) tests against PostgreSQL, builds the frontend with the public API URL, and deploys `frontend/dist/`.
4. Run `npm run admin:create` in the API service with temporary `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` environment variables. Verify API health, signup, an order, and the staff pickup flow from the hosted frontend.

An API service already configured to read `/backend/railway.toml` can still use that file until Railway ends TOML config support on January 1, 2027. New services use the dashboard setup above. [Railway configuration reference](https://docs.railway.com/config-as-code)

## Credits

- Original UI and sample menu for CSCI426 Advanced Web Programming, Phases 1 and 2.
- The [Campus Bites logo](frontend/public/campus-bites-mark.png) and [favicon](frontend/public/campus-bites-icon.png) use a bitten burger mark created with OpenAI ImageGen.
- The food and café images in [`frontend/public/images`](frontend/public/images) were generated for this project using OpenAI ImageGen and compressed to WebP. They depict sample menu items.
- [Barlow Condensed](frontend/public/licenses/barlow-condensed.txt) and [DM Sans](frontend/public/licenses/dm-sans.txt) are distributed under the SIL Open Font License. [Lucide icons](frontend/public/licenses/lucide-react.txt) ship with their license notices.

<details>
<summary>Image generation prompts</summary>

**Logo** — Use case: logo-brand. Design a text-free app icon for Campus Bites, a modern campus café and pickup restaurant. One centered compact logo mark on transparent background: a perfectly solid tomato-red circular badge (#A83022) with a solid warm ivory (#F8F4EA) smash burger pictogram punched cleanly out of the middle. Burger has just a domed top bun, a bold wavy filling stroke, and a rounded lower bun. Two smoothly scalloped bites graze the TOP RIGHT of the ivory top bun, exposing red badge below and making the bitten burger unmistakable. Heavy shapes, minimal gaps, large interior symbol, optical balance and lots of breathing room to the edge of the red circle. Precise and flat like a professional hand-built brand pictogram, playful fast casual, drawn for legibility at 16 x 16 pixels. Circle fills about 84 percent of the square; fully transparent outside the circle. ONLY tomato red and warm ivory. Absolutely no typography, letters, text, words, numbers, seeds, outlines, gradients, shading, fine details, mockups, embossing, shadows, or other ornaments.

**Hero** — Wide horizontal website hero. A beautiful double smash cheeseburger with shiny toasted bun, rippling lettuce, double beef patties, dripping American cheese and pickles, a few golden fries falling out of a red-and-white checkered paper liner, on a dark olive near-black café table. Place ALL food in the rightmost 52% of frame, dominant juicy burger on right side with ample margin. Left 45% must remain very dark smooth charcoal olive tabletop, low detail to host large white headline. Rich late afternoon hard window light highlights shiny bun and fries, premium casual campus café food editorial, appetizing, warm, tactile, imperfect authentic styling. Wide landscape. One uninterrupted scene, no text, no letters, no logos, no bordering.

**Harissa Chicken Wrap** — Casual café dish photo, two grilled harissa chicken wrap halves with crisp char marks and vibrant greens, spiced chicken, reddish sauce and a little pickled cabbage, rustic cream ceramic plate on warm neutral tan tabletop, café window sunlight with shadows. 4:3 landscape, close centered at 45 degrees from above, complete dish comfortably in central crop, premium true-to-life restaurant menu editorial. No text or logos.

**Crispy Falafel Bowl** — Casual café dish photo, toasted golden crispy falafel balls with hummus, cucumber, tomatoes, red cabbage, greens and tahini in a wide neutral ceramic bowl on warm taupe café tabletop, sunlight with shadows. 4:3 landscape, close centered humble 45 degree overhead photographic framing, cohesive premium true-to-life restaurant menu editorial. No text or logos.

**Campus Smash Burger** — Casual café dish photo, beautiful double smash beef cheeseburger with toasted sesame brioche bun, rippling lettuce, cheese and pickles on red-and-white checked deli paper on a reddish brown cafe tray, warm café window sunlight with shadows. 4:3 landscape, close centered at low table angle, complete dish comfortably in central crop, premium true-to-life restaurant menu editorial. No fries, no text or logos.

**Za’atar Fries** — Casual café dish photo, golden crispy thick-cut za'atar dusted French fries in a red-and-white checkered paper-lined basket, tiny ramekin of garlic dip, warm olive brown café tabletop, café window sunlight with shadows. 4:3 landscape, close centered at 45 degrees from above, complete dish comfortably in central crop, premium true-to-life restaurant menu editorial. No text or logos.

**Mint Lemonade** — Casual café drink photo, clear glass of iced cloudy lemon lemonade with visible mint leaves, ice and a lemon wheel, on beige café table, warm afternoon café window sunlight with shadows. 4:3 landscape, centered at a low angled tabletop view, premium true-to-life restaurant menu editorial. No text or logos.

**New dish images**

Each image uses the following direction followed by its subject below.

> Create one photorealistic restaurant menu photograph, horizontal 4:3 frame, a single serving. Natural warm side light through a café window with dappled soft leaf shadows on a pale warm beige limestone counter. Rich, authentic textures and vibrant natural colors, appetizing, casual contemporary Lebanese student café editorial, shot from a slight angle above at 40 degrees with a 50mm lens. Center the food, tight composition for a square or portrait crop, give the serving breathing room, clear focus on the subject. No typography, logos, packaging labels, people, other dishes, graphics, extra borders or watermarks. Subject:

- [shish-tawook.webp](frontend/public/images/shish-tawook.webp) — Shish Tawook Plate. Two skewers of succulent flame-charred cubes of orange-red marinated chicken on Lebanese vermicelli rice, grilled tomato, a small well of white toum and pickles on a cream plate.
- [halloumi-sandwich.webp](frontend/public/images/halloumi-sandwich.webp) — Grilled Halloumi Sandwich. A toasted sesame ciabatta sandwich cut into two halves, grill-striped white halloumi slabs, sliced tomato, fresh mint and olive tapenade peeking out, resting together on crinkled brown parchment.
- [pesto-pasta.webp](frontend/public/images/pesto-pasta.webp) — Chicken Pesto Pasta. A low cream bowl of spiral fusilli glistening with green basil pesto, sliced grilled chicken, halved red cherry tomatoes and parmesan shavings, one fresh basil sprig.
- [beef-shawarma.webp](frontend/public/images/beef-shawarma.webp) — Beef Shawarma Wrap. Thin Lebanese pita rolled around browned, spiced shaved beef, tahini, pink pickled turnips, tomatoes, parsley and onions, cut into two halves with ends facing camera, partly wrapped in plain kraft paper.
- [fattoush.webp](frontend/public/images/fattoush.webp) — Fattoush. A heaped small bowl of crisp romaine, cucumber, red tomatoes, radish discs, mint and toasted golden pita shards dusted with sumac, glistening lemon dressing.
- [hummus-pita.webp](frontend/public/images/hummus-pita.webp) — Hummus & Pita. A low terracotta dish of smooth hummus swirled in a spiral with a pool of golden olive oil, a few whole chickpeas, paprika and parsley, three warm triangular flatbread wedges nestled behind.
- [iced-latte.webp](frontend/public/images/iced-latte.webp) — Iced Spanish Latte. One short, wide clear tumbler fully in frame, cloudy caramel espresso swirls through cold milk, condensed milk at base, glossy ice cubes, condensation, no lid or straw.
- [berry-smoothie.webp](frontend/public/images/berry-smoothie.webp) — Berry Smoothie. One squat rounded clear glass filled with a rich thick pink-purple berry yogurt smoothie, tiny berry flecks, a strawberry slice and blueberries on top. Whole glass fully visible.
- [peach-tea.webp](frontend/public/images/peach-tea.webp) — Peach Iced Tea. A single low clear tumbler filled with amber iced tea and clear ice cubes, crescent fresh peach slices inside the glass, sprig of mint, condensation. Whole glass fully visible.
- [pistachio-knefeh.webp](frontend/public/images/pistachio-knefeh.webp) — Pistachio Knefeh. One thick rectangular slice of Lebanese cheese knefeh with a fine golden orange semolina crust, melted white cheese layer and syrup shine, crowned with chopped vivid green pistachios, on a cream plate.
- [chocolate-brownie.webp](frontend/public/images/chocolate-brownie.webp) — Double Chocolate Brownie. A thick square of dark fudgy brownie with cracked top and dark chocolate chunks, a few crumbs on a small stoneware saucer.
- [chocolate-cookie.webp](frontend/public/images/chocolate-cookie.webp) — Chocolate Chip Cookie. One thick golden bakery cookie broken into two overlapping halves, soft crumb and rich semi-molten chocolate chips, on parchment.

**Café scenes**

> One authentic editorial photograph for a Lebanese campus café website. Horizontal landscape 3:2 frame, warm window light, natural rich color, tactile materials and soft leaf shadows, subtle film grain. Avoid any legible writing, lettering, signs, labels, logos, or watermarks.

- [cafe-counter.webp](frontend/public/images/cafe-counter.webp) — A medium-wide, eye-level view inside a welcoming small university café in Beirut. Sun filtered through trees in the left windows, creamy plaster, warm oak, a forest green tile front counter, espresso machine, neatly stacked cups, red pendant lamps, potted greenery, wooden stools, dark olive frames, two adult students in soft focus at a back table, the café counter is the main subject, warm lively space.
- [pickup-counter.webp](frontend/public/images/pickup-counter.webp) — A tightly framed candid shot of a café worker in a dark olive apron passing a small unbranded kraft takeaway bag folded at the top across an oak café counter to an adult student dressed in a rust-colored sweater. The worker holds the bag from the side, the customer reaches for the bottom, two natural hands only. Warm red pendant lamp and olive tiles softly out of focus in background. Center the bag, keep faces outside frame.
- [lunch-table.webp](frontend/public/images/lunch-table.webp) — Overhead café editorial photograph of an unwrapped lunch between lectures on a pale oak table. A neatly halved Lebanese chicken wrap filled with greens in brown paper, crispy zaatar fries with a small dipping cup, and a glass of iced mint lemonade form one generous lunchtime combo. On the edge of frame there is a corner of a closed dark green notebook with a pen and a canvas backpack. Arrange lunch in the center, no people.

</details>
