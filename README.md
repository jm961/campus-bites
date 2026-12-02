# Campus Bites

Campus Bites is a pickup ordering application for a fictional campus café. Customers can sign up, browse the live menu, place an order, and view their own receipts. Staff can manage menu items and advance pickup orders from received to preparing to ready.

[Source repository](https://github.com/jm961/campus-bites) · [Phase 1 report](docs/CSCI426-Phase-1-Report.pdf) · [Phase 2 report](docs/CSCI426-Phase-2-Report.pdf)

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

To demonstrate the workflow, place a pickup order as a customer, then open **Staff** from a separate browser session. Update the order to **Preparing** and then **Ready**. The customer can see those changes in **My orders** and open the same receipt after a reload.

## Screenshots

| Customer checkout | Staff workspace | Mobile receipt |
| --- | --- | --- |
| ![Signed-in customer checkout](docs/screenshots/phase2-checkout.png) | ![Staff menu and pickup queue](docs/screenshots/phase2-staff.png) | ![Mobile order tracking and itemized receipt](docs/screenshots/phase2-my-orders-mobile.png) |

## Pages

| Page | What you can do |
| --- | --- |
| Home | Preview the café menu and find the ordering page |
| About | Read about the campus pickup concept |
| Features | See how to build, place, and track a pickup order |
| Contact | Find the sample café pickup location and hours |
| Order | Filter dishes, change the cart, and place a pickup order |
| Sign in and signup | Access an account or create a customer account |
| My orders | View recent orders, track pickups, and open receipts |
| Staff | Create, edit, and delete menu items and update pickup statuses |

## How it works

- **React and React Router** render the frontend. Hash routes work under a static site subpath.
- **Node.js and Express** serve the catalog, account, and order endpoints. The API validates input, checks the origin of writes, and enforces staff permissions and customer ownership.
- **PostgreSQL and Drizzle ORM** store users, sessions, menu items, orders, and order lines. Checkout computes totals on the server and records line items in one transaction. A request ID makes retries safe, and saved names and prices keep receipts readable after menu changes.
- **Drizzle Kit** generates the versioned migration files from [`backend/src/db/schema.js`](backend/src/db/schema.js). Run `npm --prefix backend run db:generate -- --name=describe_change` after a schema update, review the SQL, then run `npm --prefix backend run db:migrate`.
- **HttpOnly cookies** carry expiring sessions. Browser storage retains the draft cart and a checkout retry key. Saved receipts and pickup status come from the API.
- **Tailwind CSS** provides the responsive layouts and visual styles. The shared café theme and reusable link and button styles live in [`frontend/src/styles.css`](frontend/src/styles.css).

## Tests and build

```sh
npm --prefix frontend test
export TEST_DATABASE_URL=postgresql://campus_bites:campus_bites_local@localhost:5432/campus_bites
npm --prefix backend test
npm --prefix frontend exec -- playwright install chromium
npm --prefix frontend run test:e2e
```

Use a local PostgreSQL test connection whose role can create databases. The API and browser runners create and clean up their own temporary databases. The browser runner starts an isolated backend fixture on port 3001 and the frontend preview on port 4175. Stop local servers on those ports before running it. Unit tests cover the cart and storage. API tests cover authentication, permissions, CRUD, price conflicts, transaction rollback, retries, and receipts. Desktop and mobile browser tests exercise the real API and database.

`npm --prefix frontend run build` writes the static build to `frontend/dist/`.

## Deploy to GitHub Pages and Railway

1. In Railway, create a PostgreSQL 18 service and an API service. Set the API service **Root Directory** to `/backend` so it builds with the backend Dockerfile. Set `DATABASE_URL` to the private Postgres service reference, such as `${{Postgres.DATABASE_URL}}`. Railway supplies `PORT`. Set the pre-deploy command to `npm run db:migrate` and the healthcheck path to `/api/health` with a 120-second timeout. Set the watch pattern to `/backend/**`.
2. Use two HTTPS hostnames under a domain you control, for example `campus-bites.example.com` for GitHub Pages and `api.campus-bites.example.com` for Railway. Add the DNS records provided by both hosts. Set `APP_ORIGINS` on the API to the exact frontend origin, such as `https://campus-bites.example.com`, and `TRUST_PROXY=1` for the single Railway proxy hop.
3. Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions** and configure the frontend custom domain. Add the repository Actions variable `VITE_API_URL` with the HTTPS API origin. The [Pages workflow](.github/workflows/pages.yml) tests against PostgreSQL, builds the frontend with the public API URL, and deploys `frontend/dist/`.
4. Run `npm run admin:create` in the API service with temporary `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` environment variables. Verify API health, signup, an order, and the staff pickup flow from the hosted frontend.

Legacy Railway services can read these settings from the repository-absolute config path `/backend/railway.toml`. Railway ends legacy config-file support on January 1, 2027. [Railway configuration reference](https://docs.railway.com/config-as-code/reference)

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
