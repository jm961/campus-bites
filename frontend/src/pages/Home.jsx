import { ArrowRight, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import OrderLink from '../components/OrderLink.jsx'
import { PICKUP_LOCATION } from '../data/cafe.js'
import MenuImage from '../features/ordering/MenuImage.jsx'
import { useOrderingFlow } from '../features/ordering/OrderingProvider.jsx'
import { formatPrice } from '../lib/format.js'
import { categoryCover, dishPath, isAvailableDish } from '../lib/menu.js'

const photos = `${import.meta.env.BASE_URL}images/`

function CategoryLinks({ items, categories }) {
  const populated = categories.filter((category) => items.some((item) => item.category === category))
  if (!populated.length) return null

  return (
    <nav className="site-container mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]" aria-label="Browse by category">
      {populated.map((category) => (
        <Link
          key={category} to={`/order?category=${encodeURIComponent(category)}`}
          className="group relative isolate flex aspect-[1.55] items-end justify-between overflow-hidden rounded-lg bg-ink p-3 text-paper sm:aspect-[1.8] sm:p-4
            after:absolute after:inset-0 after:-z-10 after:bg-linear-to-t after:from-black/85 after:via-black/20 after:to-transparent"
        >
          <MenuImage item={categoryCover(items, category)} className="absolute inset-0 -z-20 size-full object-cover motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-105" />
          <span className="font-heading text-[clamp(1.55rem,3vw,2.4rem)] leading-none font-bold">{category}</span>
          <ArrowRight aria-hidden="true" className="mb-0.5 size-5 text-gold motion-safe:transition-transform group-hover:translate-x-1 sm:size-6" />
        </Link>
      ))}
    </nav>
  )
}

export default function Home() {
  const { menu: { items, categories, status, error, refresh } } = useOrderingFlow()
  const featuredMenu = items.filter((item) => Number.isInteger(item.featuredOrder) && isAvailableDish(item))
    .sort((first, second) => first.featuredOrder - second.featuredOrder)

  return (
    <>
      <section
        className="relative isolate grid min-h-[clamp(32rem,49vw,41rem)] items-center overflow-hidden bg-[#242921] text-paper
          after:absolute after:inset-0 after:z-[-1] after:bg-[linear-gradient(90deg,rgb(17_20_15_/_88%),rgb(17_20_15_/_53%)_38%,transparent_68%)]
          [@media(max-width:720px)]:min-h-[clamp(31rem,112vw,39rem)] [@media(max-width:720px)]:items-end
          [@media(max-width:720px)]:after:bg-[linear-gradient(0deg,rgb(17_20_15_/_96%),rgb(17_20_15_/_66%)_35%,rgb(17_20_15_/_25%)_72%,transparent)]"
        aria-labelledby="home-title"
      >
        <img
          className="absolute inset-0 z-[-2] size-full object-cover object-[center_57%] [@media(max-width:720px)]:object-[68%_50%]"
          src={`${photos}hero.webp`} width="1600" height="819" alt="" fetchPriority="high"
        />
        <div className="site-container py-[clamp(2.75rem,7vw,5rem)] [@media(max-width:720px)]:py-[1.65rem]">
          <div className="max-w-[31rem] motion-safe:animate-hero-enter">
            <p className="ml-[0.15rem] text-[0.75rem] font-bold tracking-[0.16em] text-gold">THE CAMPUS CAFÉ</p>
            <h1
              id="home-title"
              className="mt-[0.55rem] mb-[1.15rem] font-heading text-[clamp(6rem,10.5vw,10.8rem)] leading-[0.76] font-extrabold tracking-[-0.025em] uppercase
                [@media(max-width:720px)]:text-[clamp(4.55rem,14.6vw,7rem)]"
            >
              Campus<br />Bites<span className="text-gold">.</span>
            </h1>
            <p className="mt-[1.7rem] mb-[1.2rem] max-w-[19rem] text-[clamp(1rem,1.5vw,1.15rem)] leading-normal
              [@media(max-width:720px)]:mt-[1.05rem] [@media(max-width:720px)]:mb-[0.9rem]">
              Good lunch between classes. Order ahead and pick up at the café.
            </p>
            <OrderLink className="bg-gold text-[#242411] hover:bg-[#ffda79] focus-visible:outline-gold" />
          </div>
        </div>
      </section>
      <CategoryLinks items={items} categories={categories} />
      <section className="site-container py-[clamp(2.35rem,6vw,4.6rem)]" aria-labelledby="lunch-title">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-[0.65rem]">
          <h2 id="lunch-title" className="font-heading text-[clamp(2.6rem,5.5vw,4.8rem)] leading-[0.95] font-extrabold tracking-[-0.016em]">
            The lunch lineup
          </h2>
          <Link className="text-link" to="/order">View full menu <ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
        {status === 'loading' && !items.length && <p className="mt-4 text-muted" role="status">Loading featured dishes…</p>}
        {error && <div className="mt-4 flex flex-wrap items-center gap-3" role="alert">
          <p>{error}</p><button className="text-link" type="button" onClick={refresh}>Retry menu</button>
        </div>}
        {status === 'ready' && !featuredMenu.length && <p className="mt-4 text-muted">See the full menu for today’s dishes.</p>}
        <div className="mt-[1.45rem] grid grid-cols-3 gap-x-[clamp(0.9rem,3vw,1.6rem)] gap-y-7 [@media(max-width:520px)]:grid-cols-1">
          {featuredMenu.map((dish) => (
            <article key={dish.id}>
              <Link className="group block no-underline" to={dishPath(dish.id)}>
                <div className="overflow-hidden rounded-[0.35rem] bg-[#e7dcc5]">
                  <MenuImage
                    item={dish}
                    className="aspect-[4/3] h-auto w-full object-cover motion-safe:transition-transform motion-safe:duration-[240ms] group-hover:scale-[1.035] [@media(max-width:520px)]:aspect-[5/3]"
                  />
                </div>
                <div className="mt-[0.65rem] flex items-baseline justify-between gap-2">
                  <h3 className="font-heading text-[clamp(1.4rem,2.5vw,2rem)] leading-none font-bold group-hover:underline group-hover:underline-offset-[0.15em]">
                    {dish.name}
                  </h3>
                  <span className="font-bold text-brand">{formatPrice(dish.priceCents)}</span>
                </div>
              </Link>
              <p className="mt-[0.35rem] text-[0.92rem] leading-normal text-muted">{dish.description}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="bg-[#e9dfc8]">
        <div className="site-container flex items-center gap-[0.9rem] py-[1.35rem] [@media(max-width:520px)]:flex-wrap">
          <MapPin className="shrink-0 text-brand" aria-hidden="true" />
          <div>
            <h2 className="font-heading text-[1.8rem] leading-none font-bold">Pick up at the café</h2>
            <p className="mt-[0.2rem] text-muted">{PICKUP_LOCATION.building} · {PICKUP_LOCATION.floor}</p>
          </div>
          <Link className="text-link ml-auto [@media(max-width:520px)]:ml-[2.4rem]" to="/contact">
            Pickup details <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  )
}
