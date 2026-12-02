import { Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from './features/auth/AuthProvider.jsx'
import RequireAuth from './features/auth/RequireAuth.jsx'
import SiteLayout from './layouts/SiteLayout.jsx'
import About from './pages/About.jsx'
import Admin from './pages/Admin.jsx'
import Contact from './pages/Contact.jsx'
import Features from './pages/Features.jsx'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import MyOrders from './pages/MyOrders.jsx'
import Order from './pages/Order.jsx'
import PageUnavailable from './pages/PageUnavailable.jsx'
import Signup from './pages/Signup.jsx'

const pageTitles = {
  '/': 'Campus Bites | Campus Café',
  '/about': 'About | Campus Bites',
  '/features': 'Features | Campus Bites',
  '/contact': 'Contact | Campus Bites',
  '/order': 'Order Lunch | Campus Bites',
  '/login': 'Sign In | Campus Bites',
  '/signup': 'Create an Account | Campus Bites',
  '/my-orders': 'My Orders | Campus Bites',
  '/admin': 'Staff | Campus Bites',
}

export default function App() {
  const { pathname } = useLocation()
  const title = pageTitles[pathname] ?? 'Page Unavailable | Campus Bites'

  return (
    <AuthProvider>
      <Routes>
        <Route element={<SiteLayout pathname={pathname} title={title} />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="features" element={<Features />} />
          <Route path="contact" element={<Contact />} />
          <Route path="order" element={<Order />} />
          <Route path="login" element={<Login />} />
          <Route path="signup" element={<Signup />} />
          <Route path="my-orders" element={<RequireAuth role="customer"><MyOrders /></RequireAuth>} />
          <Route path="admin" element={<RequireAuth role="admin"><Admin /></RequireAuth>} />
          <Route path="*" element={<PageUnavailable />} />
        </Route>
      </Routes>
    </AuthProvider>
  )
}
