import { Clock3, MapPin } from 'lucide-react'
import OrderLink from '../components/OrderLink.jsx'
import { PICKUP_LOCATION } from '../data/cafe.js'

export default function Contact() {
  return (
    <section className="site-container content-page">
      <h1 className="page-title">Contact &amp; pickup</h1>
      <div className="grid max-w-[38rem] grid-cols-2 gap-4">
        <div className="border-y border-rule py-4">
          <MapPin className="mb-2 inline align-baseline text-brand" aria-hidden="true" />
          <h2 className="font-heading text-[1.85rem] leading-[1.1] font-bold">Pickup counter</h2>
          <p className="page-copy">{PICKUP_LOCATION.building}<br />{PICKUP_LOCATION.floor}</p>
        </div>
        <div className="border-y border-rule py-4">
          <Clock3 className="mb-2 inline align-baseline text-brand" aria-hidden="true" />
          <h2 className="font-heading text-[1.85rem] leading-[1.1] font-bold">Café hours</h2>
          <p className="page-copy">Monday to Friday<br />11:00 AM–3:00 PM</p>
        </div>
      </div>
      <p className="page-copy mt-5">Campus Bites is a class project. The café location, hours, and orders are for demonstration.</p>
      <OrderLink className="mt-[1.65rem]" />
    </section>
  )
}
