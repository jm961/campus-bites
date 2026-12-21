import { ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PICKUP_LOCATION } from '../data/cafe.js';

const questions = [
  { question: 'Do I need an account to order?', answer: 'You can browse and build your cart as a guest. Sign in or create a customer account when you’re ready to check out.' },
  { question: 'Where do I pick up my lunch?', answer: <>The pickup counter is in the {PICKUP_LOCATION.building}. See <Link className="text-link p-0" to="/contact">Contact &amp; pickup</Link> for the location and café hours.</> },
  { question: 'Can I choose a pickup time?', answer: <>Yes. Choose Schedule pickup at checkout and select an available date and time. Times are shown in Beirut time. See <Link className="text-link p-0" to="/contact">Contact &amp; pickup</Link> for current hours, closures and advance notice.</> },
  { question: 'What happens if a dish sells out?', answer: 'The menu marks the dish as sold out. If it is already in your cart, remove it and review the remaining items before checking out.' },
  { question: 'How do I know when my order is ready?', answer: <>Open the receipt from <Link className="text-link p-0" to="/my-orders">My orders</Link>. It shows whether the café has received your order, is preparing it, or has it ready for pickup.</> },
  { question: 'Can I order the same meal again?', answer: 'Open a past receipt and add its available dishes to your cart. You can review today’s prices and adjust the quantities before placing the new order.' },
  { question: 'Where are my favorite dishes saved?', answer: 'Favorites are saved in the browser you used to select them. You can add a saved dish straight to your cart.' },
  { question: 'Does the app take payments?', answer: 'Campus Bites is a classroom demo. Checkout records a demo pickup order and does not collect a payment.' },
];

export default function Faq() {
  return (
    <section className="site-container content-page">
      <h1 className="page-title mb-3">Pickup FAQ</h1>
      <p className="page-copy">Answers about ordering, pickup, and saving your usual lunch.</p>
      <div className="mt-6 max-w-[46rem] divide-y divide-rule border-y border-rule">
        {questions.map(({ question, answer }) => (
          <details key={question} className="group py-2">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-heading text-2xl leading-tight font-bold [&::-webkit-details-marker]:hidden">
              <span>{question}</span>
              <ChevronDown className="shrink-0 text-brand group-open:rotate-180 motion-safe:transition-transform" size={20} aria-hidden="true" />
            </summary>
            <p className="page-copy pb-3">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
