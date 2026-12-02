import { ArrowRight, Clock3, MapPin, ReceiptText, ShoppingBag, Utensils } from 'lucide-react'
import { Link } from 'react-router-dom'
import { MENU } from '../data/menu.js'
import { formatPrice } from '../lib/format.js'

const photos = `${import.meta.env.BASE_URL}images/`
const afternoon = ['smash-burger', 'chicken-wrap', 'falafel-bowl'].map((id) => MENU.find((dish) => dish.id === id))

const orderSteps = [
  { icon: Utensils, title: 'Pick your lunch', detail: 'Explore mains, sides, and drinks in the café menu.' },
  { icon: ShoppingBag, title: 'Build your bag', detail: 'Add dishes, adjust quantities, and check your total before placing a demo order.' },
  { icon: ReceiptText, title: 'Follow your order', detail: 'See when your order is received, being prepared, and ready for pickup.' },
]

function OrderLink({ children = 'Browse the menu' }) {
  return <Link className="button" to="/order">{children} <ArrowRight size={19} aria-hidden="true" /></Link>
}

export function Home() {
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
          {afternoon.map((dish) => (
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

export function About() {
  return (
    <section className="container content-page about-page">
      <div>
        <p className="eyebrow">THE CAMPUS CAFÉ</p>
        <h1>About Campus Bites</h1>
        <p>Campus Bites is a pickup café concept for students who have a short break between classes and still want a proper lunch.</p>
        <p>See what’s on the menu, build your order, and check when it’s ready before you head to the counter.</p>
        <OrderLink />
      </div>
      <img className="about-photo" src={`${photos}falafel-bowl.webp`} width="640" height="480" alt="Falafel lunch bowl with greens, cucumber and pickled cabbage" />
    </section>
  )
}

export function Features() {
  return (
    <section className="container content-page">
      <h1>How ordering works</h1>
      <ol className="ordering-steps">
        {orderSteps.map(({ icon: Icon, title, detail }) => (
          <li key={title}>
            <span className="step-icon"><Icon aria-hidden="true" /></span>
            <div><h2>{title}</h2><p>{detail}</p></div>
          </li>
        ))}
      </ol>
      <OrderLink>Start an order</OrderLink>
    </section>
  )
}

export function Contact() {
  return (
    <section className="container content-page">
      <h1>Contact &amp; pickup</h1>
      <div className="pickup-details">
        <div>
          <MapPin aria-hidden="true" />
          <h2>Pickup counter</h2>
          <p>Student Center<br />Ground floor</p>
        </div>
        <div>
          <Clock3 aria-hidden="true" />
          <h2>Café hours</h2>
          <p>Monday to Friday<br />11:00 AM–3:00 PM</p>
        </div>
      </div>
      <p className="demo-note">Campus Bites is a class project. The café location, hours, and orders are for demonstration.</p>
      <OrderLink />
    </section>
  )
}
