import OrderLink from '../components/OrderLink.jsx'

export default function About() {
  return (
    <section className="container content-page about-page">
      <div>
        <p className="eyebrow">THE CAMPUS CAFÉ</p>
        <h1>About Campus Bites</h1>
        <p>Campus Bites is a pickup café concept for students who have a short break between classes and still want a proper lunch.</p>
        <p>See what’s on the menu, build your order, and check when it’s ready before you head to the counter.</p>
        <OrderLink />
      </div>
      <img className="about-photo" src={`${import.meta.env.BASE_URL}images/falafel-bowl.webp`} width="640" height="480" alt="Falafel lunch bowl with greens, cucumber and pickled cabbage" />
    </section>
  )
}
