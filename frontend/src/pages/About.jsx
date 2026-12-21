import OrderLink from '../components/OrderLink.jsx'
import { PICKUP_LOCATION } from '../data/cafe.js'

export default function About() {
  return (
    <section className="site-container content-page grid grid-cols-[1fr_0.85fr] items-center gap-[clamp(1.5rem,5vw,4.5rem)] [@media(max-width:720px)]:grid-cols-1">
      <div>
        <p className="mb-[0.65rem] text-[0.75rem] font-bold tracking-[0.16em] text-brand">THE CAMPUS CAFÉ</p>
        <h1 className="page-title">About Campus Bites</h1>
        <p className="page-copy">At Campus Bites, a short break between classes is enough time for lunch. We serve Lebanese café favorites alongside burgers, bowls and iced drinks.</p>
        <p className="page-copy mt-[0.65rem]">Choose your dishes, set a pickup time and follow your order from the kitchen to the counter. You’ll find us on the {PICKUP_LOCATION.floor.toLowerCase()} of the {PICKUP_LOCATION.building}.</p>
        <OrderLink className="mt-[1.65rem]" />
      </div>
      <img className="aspect-[5/4] w-full rounded-lg object-cover" src={`${import.meta.env.BASE_URL}images/cafe-counter.webp`} width="1080" height="720" alt="Sunlit café counter with warm wood and green tiles" />
    </section>
  )
}
