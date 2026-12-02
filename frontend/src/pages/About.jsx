import OrderLink from '../components/OrderLink.jsx'

export default function About() {
  return (
    <section className="site-container content-page grid grid-cols-[1fr_0.85fr] items-center gap-[clamp(1.5rem,5vw,4.5rem)] [@media(max-width:720px)]:grid-cols-1">
      <div>
        <p className="mb-[0.65rem] text-[0.75rem] font-bold tracking-[0.16em] text-brand">THE CAMPUS CAFÉ</p>
        <h1 className="page-title">About Campus Bites</h1>
        <p className="page-copy">Campus Bites is a pickup café concept for students who have a short break between classes and still want a proper lunch.</p>
        <p className="page-copy mt-[0.65rem]">See what’s on the menu, build your order, and check when it’s ready before you head to the counter.</p>
        <OrderLink className="mt-[1.65rem]" />
      </div>
      <img className="h-auto w-full rounded-[0.4rem]" src={`${import.meta.env.BASE_URL}images/falafel-bowl.webp`} width="640" height="480" alt="Falafel lunch bowl with greens, cucumber and pickled cabbage" />
    </section>
  )
}
