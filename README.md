# Campus Bites

Campus Bites is a pickup ordering application for a fictional campus café. Customers can customize lunch, choose a pickup time, and check in with an order pass. They can order with a group or redeem a demo meal swipe. Staff manage the menu, kitchen preparation, pickup capacity, and handoff.

[Live menu](https://jm961.github.io/campus-bites/#/order) · [API health](https://campus-bites-production.up.railway.app/api/health) · [Source repository](https://github.com/jm961/campus-bites) · [Phase 1 report](docs/CSCI426-Phase-1-Report.pdf) · [Phase 2 report](docs/CSCI426-Phase-2-Report.pdf)

To try the live app, add a dish to your cart and sign in or create a customer account at checkout. Choose **Demo payment** to place an order without a charge. You can cancel it from **Pickup pass** while its status is **Received**.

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

The original Phase 1 screenshots appear on page 4 of the [Phase 1 report](docs/CSCI426-Phase-1-Report.pdf).

| Customer checkout | Staff workspace | Mobile order details |
| --- | --- | --- |
| ![Customer checkout with pickup options and order note](docs/screenshots/phase2-checkout.png) | ![Staff menu availability and scheduled pickup queue](docs/screenshots/phase2-staff.png) | ![Mobile receipt with scheduled pickup, tracking, and reorder action](docs/screenshots/phase2-my-orders-mobile.png) |

| Mobile navigation | Mobile footer |
| --- | --- |
| ![Full-screen mobile drawer with storefront and account links](docs/screenshots/mobile-navigation.png) | ![Dark mobile footer with pickup details, page links, account links, and project sharing](docs/screenshots/mobile-footer.png) |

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
| Contact | `#/contact` | Public | Find the sample campus pickup location and hours |
| Order | `#/order` | Public | Search, sort, and filter the live menu |
| Dish details | `#/order/:itemId` | Public | Check the description, price, and availability |
| Customize dish | `#/order/:itemId/customize` | Public | Choose a configuration and see its price |
| Cart | `#/cart` | Public | Review dishes, quantities, and the current total |
| Checkout | `#/checkout` | Public | Choose a pickup time and submit while signed in |
| Meal builder | `#/meal-builder` | Public | Choose components for a lunch combo |
| Ingredients and nutrition | `#/nutrition` | Public | Browse sample ingredients and nutrition information |
| Favorites | `#/favorites` | Public | Browse dishes saved in this browser |
| Pickup FAQ | `#/faq` | Public | Find answers about ordering and pickup |
| Sign in | `#/login` | Account entry | Access an existing account |
| Create account | `#/signup` | Account entry | Register a customer account |
| My orders | `#/my-orders` | Customer | Browse and open your saved orders |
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
| Edit menu item | `#/admin/menu/:itemId` | Staff | Edit the dish and its customization options |
| Pickup settings | `#/admin/pickup-settings` | Staff | Set hours, slot capacity, lead time, and closures |
| Staff reports | `#/admin/reports` | Staff | Review order totals, fulfillment, and support requests |

## Responsive navigation

After sign-in, the profile icon beside **Cart** opens **My orders**, **Account**, and **Sign out**. Staff see **Staff** and **Sign out**. The dropdown overlays the page. Select an item, click outside, or press Escape to close it.

On narrow screens, the profile icon remains in the header. The full-screen menu drawer groups storefront links and shows **Sign in** for guests. **Order now** uses a solid black background. Opening the drawer preserves the page position. Escape closes it and returns focus to the menu button.

The dark footer lists Order alongside the other storefront links. It shows the café pickup location and account links for guests, customers, or staff. The WhatsApp and Facebook logos link to sharing options for the published Campus Bites project page. The burger outline animates when the footer comes into view and stays static with reduced motion.

## Campus dining workflows

- **Checkout and pickup.** Choose ASAP or a scheduled pickup. Default slots are every 15 minutes on weekdays from 11:00 through 14:45 Beirut time, with a 30-minute lead and eight orders per slot. Staff can change hours, closures, capacity, and lead time or pause ordering. The API checks availability when an order is submitted.
- **Handoff and updates.** Kitchen staff progress orders to Ready. Customers open a pickup pass and check in. Staff verify the code and record collection. Student account preferences control in-app order updates. Order Help records requests against the customer’s own orders.
- **Groups and meal swipes.** A group has up to four people and a 24-hour invite. Each member changes their own dishes, and the host submits one scheduled pickup. A demo meal plan starts with five swipes. An eligible order contains one base main, one side, and one drink. Cancelling a received swipe order restores the swipe and keeps its original redemption in the ledger.
- **Catalog and receipts.** Staff edit dishes and mark them sold out. Checkout validates current catalog prices and customizations. Stored receipts keep purchased names, prices, quantities, and modifier selections. The expanded workflows are stored through versioned migrations. [Workflow migration](backend/drizzle/0003_campus_dining_workflows.sql)

## How it works

- **React and React Router** render the frontend. Hash routes work under a static site subpath.
- **Node.js and Express** serve the catalog, account, and order endpoints. The API validates input, checks the origin of writes, and enforces staff permissions and customer ownership.
- **PostgreSQL and Drizzle ORM** store users, sessions, menu items, orders, and order lines. Checkout computes totals on the server and records line items in one transaction. A request ID makes retries safe, and saved names and prices keep receipts readable after menu changes.
- **Drizzle Kit** generates the versioned migration files from [`backend/src/db/schema.js`](backend/src/db/schema.js). Run `npm --prefix backend run db:generate -- --name=describe_change` after a schema update, review the SQL, then run `npm --prefix backend run db:migrate`.
- **HttpOnly cookies** carry expiring sessions. Browser storage retains the draft cart, favorites, and a checkout retry key. Saved receipts and pickup status come from the API.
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

The automated suite covers 70 cases across 23 frontend unit tests, 7 backend unit tests, 18 PostgreSQL HTTP API tests, and 22 Playwright browser cases. The API tests check the hosted cookie attributes on signup, sign-in, and sign-out. The browser tests use a local same-site API.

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
- The food photographs in [`frontend/public/images`](frontend/public/images) were generated for this project using OpenAI ImageGen and compressed to WebP. They depict sample menu items.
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

</details>
