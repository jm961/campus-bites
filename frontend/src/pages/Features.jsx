import { ReceiptText, ShoppingBag, Utensils } from 'lucide-react'
import OrderLink from '../components/OrderLink.jsx'

const orderSteps = [
  { icon: Utensils, title: 'Pick your lunch', detail: 'Explore mains, sides, drinks and desserts. Open any dish for details or save it to Favorites.' },
  { icon: ShoppingBag, title: 'Build your bag', detail: 'Adjust quantities in your cart and choose the next available pickup or a scheduled time.' },
  { icon: ReceiptText, title: 'Follow your order', detail: 'Open My orders to find your receipts and check when a pickup is ready.' },
]

export default function Features() {
  return (
    <section className="site-container content-page">
      <h1 className="page-title">How ordering works</h1>
      <div className="grid items-center gap-7 lg:grid-cols-2 lg:gap-12">
        <div>
          <ol className="list-none">
            {orderSteps.map(({ icon: Icon, title, detail }) => (
              <li key={title} className="flex items-start gap-[0.9rem] border-t border-rule py-[1.05rem] last:border-b">
                <span className="grid aspect-square w-[2.65rem] shrink-0 place-items-center rounded-full bg-[#eee5d2] text-brand">
                  <Icon className="w-[1.2rem]" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-heading text-[1.85rem] leading-[1.1] font-bold">{title}</h2>
                  <p className="page-copy">{detail}</p>
                </div>
              </li>
            ))}
          </ol>
          <OrderLink className="mt-[1.65rem]">Start an order</OrderLink>
        </div>
        <img className="aspect-[4/3] w-full rounded-lg object-cover" src={`${import.meta.env.BASE_URL}images/lunch-table.webp`} width="1080" height="720" alt="Chicken wrap, za’atar fries and mint lemonade beside a student’s notebook" />
      </div>
    </section>
  )
}
