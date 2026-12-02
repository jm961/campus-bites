import { ArrowRight, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import OrderLink from '../components/OrderLink.jsx'
import { MENU } from '../data/menu.js'
import { formatPrice } from '../lib/format.js'

const photos = `${import.meta.env.BASE_URL}images/`
const featuredMenu = MENU
  .filter(({ featuredOrder }) => Number.isInteger(featuredOrder))
  .sort((first, second) => first.featuredOrder - second.featuredOrder)

export default function Home() {
  return (
    <>
      <section className="home-hero" aria-labelledby="home-title">
        <img className="hero-photo" src={`${photos}hero.webp`} width="1600" height="819" alt="" fetchPriority="high" />
        <div className="container hero-content">
          <div className="hero-copy">
            <p className="eyebrow">THE CAMPUS CAFÉ</p>
            <h1 id="home-title">Campus<br />Bites<span>.</span></h1>
            <p className="hero-description">Good lunch between classes. Order ahead and pick up at the café.</p>
            <OrderLink />
          </div>
        </div>
      </section>
      <section className="container lunch-section" aria-labelledby="lunch-title">
        <div className="section-heading">
          <h2 id="lunch-title">The lunch lineup</h2>
          <Link className="text-link" to="/order">View full menu <ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
        <div className="lunch-grid">
          {featuredMenu.map((dish) => (
            <article className="lunch-item" key={dish.id}>
              <Link className="lunch-link" to="/order">
                <div className="lunch-img"><img src={`${photos}${dish.id}.webp`} width="640" height="480" alt="" loading="lazy" decoding="async" /></div>
                <div className="lunch-item-label">
                  <h3>{dish.name}</h3>
                  <span>{formatPrice(dish.priceCents)}</span>
                </div>
              </Link>
              <p>{dish.description}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="pickup-strip">
        <div className="container pickup-strip-inner">
          <MapPin aria-hidden="true" />
          <div><h2>Pick up at the café</h2><p>Student Center · Ground floor</p></div>
          <Link className="text-link" to="/contact">Pickup details <ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
      </section>
    </>
  )
}
