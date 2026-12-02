import { Route, Routes, useLocation, useMatch } from 'react-router-dom'
import { AuthProvider } from './features/auth/AuthProvider.jsx'
import RequireAuth from './features/auth/RequireAuth.jsx'
import FavoriteButton from './features/favorites/FavoriteButton.jsx'
import { useFavorites } from './features/favorites/useFavorites.js'
import OrderingProvider from './features/ordering/OrderingProvider.jsx'
import SiteLayout from './layouts/SiteLayout.jsx'
import { isItemId } from './lib/cart.js'
import { isUuid } from './lib/ids.js'
import About from './pages/About.jsx'
import Admin from './pages/Admin.jsx'
import CartPage from './pages/CartPage.jsx'
import Contact from './pages/Contact.jsx'
import DishDetails from './pages/DishDetails.jsx'
import Faq from './pages/Faq.jsx'
import Favorites from './pages/Favorites.jsx'
import Features from './pages/Features.jsx'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import MyOrders from './pages/MyOrders.jsx'
import Order from './pages/Order.jsx'
import OrderDetails from './pages/OrderDetails.jsx'
import PageUnavailable from './pages/PageUnavailable.jsx'
import Signup from './pages/Signup.jsx'

const pageTitles = {
  '/': 'Campus Bites | Campus Café',
  '/about': 'About | Campus Bites',
  '/features': 'Features | Campus Bites',
  '/contact': 'Contact | Campus Bites',
  '/order': 'Order Lunch | Campus Bites',
  '/cart': 'Your Cart | Campus Bites',
  '/favorites': 'Favorites | Campus Bites',
  '/faq': 'Pickup FAQ | Campus Bites',
  '/login': 'Sign In | Campus Bites',
  '/signup': 'Create an Account | Campus Bites',
  '/my-orders': 'My Orders | Campus Bites',
  '/admin': 'Staff | Campus Bites',
}

export default function App() {
  const { pathname } = useLocation()
  const orderMatch = useMatch('/my-orders/:orderId')
  const dishMatch = useMatch('/order/:itemId')
  const favorites = useFavorites()
  const fallbackTitle = isUuid(orderMatch?.params.orderId) ? 'Order Details | Campus Bites'
    : isItemId(dishMatch?.params.itemId) ? 'Dish Details | Campus Bites' : 'Page Unavailable | Campus Bites'
  const title = pageTitles[pathname] ?? fallbackTitle

  return (
    <AuthProvider>
      <OrderingProvider>
        <Routes>
          <Route element={<SiteLayout pathname={pathname} title={title} />}>
            <Route index element={<Home />} />
            <Route path="about" element={<About />} />
            <Route path="features" element={<Features />} />
            <Route path="contact" element={<Contact />} />
            <Route path="order" element={<Order itemActions={(item) => <FavoriteButton item={item} favorites={favorites} />} />} />
            <Route path="order/:itemId" element={<DishDetails favorites={favorites} />} />
            <Route path="cart" element={<CartPage />} />
            <Route path="favorites" element={<Favorites favorites={favorites} />} />
            <Route path="faq" element={<Faq />} />
            <Route path="login" element={<Login />} />
            <Route path="signup" element={<Signup />} />
            <Route path="my-orders" element={<RequireAuth role="customer"><MyOrders /></RequireAuth>} />
            <Route path="my-orders/:orderId" element={<RequireAuth role="customer"><OrderDetails /></RequireAuth>} />
            <Route path="admin" element={<RequireAuth role="admin"><Admin /></RequireAuth>} />
            <Route path="*" element={<PageUnavailable />} />
          </Route>
        </Routes>
      </OrderingProvider>
    </AuthProvider>
  )
}
