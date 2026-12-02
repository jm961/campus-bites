import { Route, Routes, useLocation } from 'react-router-dom'
import SiteLayout from './layouts/SiteLayout.jsx'
import About from './pages/About.jsx'
import Contact from './pages/Contact.jsx'
import Features from './pages/Features.jsx'
import Home from './pages/Home.jsx'
import Order from './pages/Order.jsx'
import PageUnavailable from './pages/PageUnavailable.jsx'

const pageTitles = {
  '/': 'Campus Bites | Campus Café',
  '/about': 'About | Campus Bites',
  '/features': 'Features | Campus Bites',
  '/contact': 'Contact | Campus Bites',
  '/order': 'Order Lunch | Campus Bites',
}

export default function App() {
  const { pathname } = useLocation()
  const title = pageTitles[pathname] ?? 'Page Unavailable | Campus Bites'

  return (
    <Routes>
      <Route element={<SiteLayout pathname={pathname} title={title} />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="features" element={<Features />} />
        <Route path="contact" element={<Contact />} />
        <Route path="order" element={<Order />} />
        <Route path="*" element={<PageUnavailable />} />
      </Route>
    </Routes>
  )
}
