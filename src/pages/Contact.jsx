import { Clock3, MapPin } from 'lucide-react'
import OrderLink from '../components/OrderLink.jsx'

export default function Contact() {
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
