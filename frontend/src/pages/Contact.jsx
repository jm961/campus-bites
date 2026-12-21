import { Clock3, MapPin } from 'lucide-react'
import OrderLink from '../components/OrderLink.jsx'
import { PICKUP_LOCATION } from '../data/cafe.js'
import PickupAvailability from '../features/ordering/PickupAvailability.jsx'
import { usePickupSlots } from '../features/ordering/usePickupSlots.js'
import { formatCafeHour, upcomingClosures, weekdays } from '../lib/pickup.js'

function CafeHours({ weeklyHours, closedDates, leadMinutes }) {
  const closures = upcomingClosures(closedDates)
  return (
    <div className="mt-2 grid gap-3 text-sm text-muted">
      <p>All times are in Beirut.</p>
      <dl className="divide-y divide-rule">
        {weekdays.map((weekday, day) => {
          const hours = weeklyHours.find((entry) => entry.day === day)
          return (
            <div key={weekday} className="flex flex-wrap justify-between gap-x-2 py-1.5">
              <dt className="font-bold text-ink">{weekday}</dt>
              <dd className="tabular-nums">{hours ? `${formatCafeHour(hours.opensAt)} – ${formatCafeHour(hours.closesAt)}` : 'Closed'}</dd>
            </div>
          )
        })}
      </dl>
      <p>{leadMinutes ? `Allow at least ${leadMinutes} ${leadMinutes === 1 ? 'minute' : 'minutes'} before pickup.` : 'No advance notice required.'}</p>
      {closures.length > 0 && (
        <div>
          <h3 className="font-bold text-ink">Upcoming closures</h3>
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {closures.map(({ date, label }) => <li key={date}><time dateTime={date}>{label}</time></li>)}
          </ul>
        </div>
      )}
    </div>
  )
}

export default function Contact() {
  const schedule = usePickupSlots()
  return (
    <section className="site-container content-page">
      <h1 className="page-title">Contact &amp; pickup</h1>
      <div className="grid gap-x-10 gap-y-6 md:grid-cols-[1.1fr_1fr]">
        <div className="min-w-0">
          <img className="mb-4 aspect-[1.7] w-full rounded-lg object-cover" src={`${import.meta.env.BASE_URL}images/pickup-counter.webp`} width="1080" height="720" alt="A café worker handing a paper lunch bag to a student at pickup" />
          <MapPin className="mb-2 inline align-baseline text-brand" aria-hidden="true" />
          <h2 className="font-heading text-[1.85rem] leading-[1.1] font-bold">Pickup counter</h2>
          <p className="page-copy">{PICKUP_LOCATION.building}<br />{PICKUP_LOCATION.floor}</p>
        </div>
        <div className="border-y border-rule py-4">
          <Clock3 className="mb-2 inline align-baseline text-brand" aria-hidden="true" />
          <h2 className="font-heading text-[1.85rem] leading-[1.1] font-bold">Café hours</h2>
          {schedule.status === 'ready' && schedule.weeklyHours && (
            <CafeHours weeklyHours={schedule.weeklyHours} closedDates={schedule.closedDates} leadMinutes={schedule.leadMinutes} />
          )}
          <PickupAvailability result={schedule} />
        </div>
      </div>
      <p className="page-copy mt-5">Campus Bites is a class project. The café location, hours, and orders are for demonstration.</p>
      <OrderLink className="mt-[1.65rem]" />
    </section>
  )
}
