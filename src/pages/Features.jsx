import { ReceiptText, ShoppingBag, Utensils } from 'lucide-react'
import OrderLink from '../components/OrderLink.jsx'

const orderSteps = [
  { icon: Utensils, title: 'Pick your lunch', detail: 'Explore mains, sides, and drinks in the café menu.' },
  { icon: ShoppingBag, title: 'Build your bag', detail: 'Add dishes, adjust quantities, and check your total before placing a demo order.' },
  { icon: ReceiptText, title: 'Follow your order', detail: 'See when your order is received, being prepared, and ready for pickup.' },
]

export default function Features() {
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
