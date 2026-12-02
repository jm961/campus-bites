import { matchPath, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from './features/auth/AuthProvider.jsx'
import RequireAuth from './features/auth/RequireAuth.jsx'
import FavoriteButton from './features/favorites/FavoriteButton.jsx'
import { useFavorites } from './features/favorites/useFavorites.js'
import OrderingProvider from './features/ordering/OrderingProvider.jsx'
import SiteLayout from './layouts/SiteLayout.jsx'
import StaffLayout from './layouts/StaffLayout.jsx'
import { isItemId } from './lib/cart.js'
import { isUuid } from './lib/ids.js'
import About from './pages/About.jsx'
import Admin from './pages/Admin.jsx'
import CartPage from './pages/CartPage.jsx'
import Checkout from './pages/Checkout.jsx'
import Contact from './pages/Contact.jsx'
import CustomizeDish from './pages/CustomizeDish.jsx'
import DishDetails from './pages/DishDetails.jsx'
import Faq from './pages/Faq.jsx'
import Favorites from './pages/Favorites.jsx'
import Features from './pages/Features.jsx'
import GroupCart from './pages/GroupCart.jsx'
import GroupOrders from './pages/GroupOrders.jsx'
import Home from './pages/Home.jsx'
import KitchenBoard from './pages/KitchenBoard.jsx'
import Login from './pages/Login.jsx'
import MealBuilder from './pages/MealBuilder.jsx'
import MealPlan from './pages/MealPlan.jsx'
import MyOrders from './pages/MyOrders.jsx'
import Notifications from './pages/Notifications.jsx'
import Nutrition from './pages/Nutrition.jsx'
import Order from './pages/Order.jsx'
import OrderDetails from './pages/OrderDetails.jsx'
import OrderHelp from './pages/OrderHelp.jsx'
import PageUnavailable from './pages/PageUnavailable.jsx'
import PickupDesk from './pages/PickupDesk.jsx'
import PickupPass from './pages/PickupPass.jsx'
import PickupSettings from './pages/PickupSettings.jsx'
import Signup from './pages/Signup.jsx'
import StaffMenuEditor from './pages/StaffMenuEditor.jsx'
import StaffReports from './pages/StaffReports.jsx'
import StudentAccount from './pages/StudentAccount.jsx'

const pageTitles = {
  '/': 'Campus Bites | Campus Café',
  '/about': 'About | Campus Bites',
  '/features': 'Features | Campus Bites',
  '/contact': 'Contact | Campus Bites',
  '/order': 'Order Lunch | Campus Bites',
  '/cart': 'Your Cart | Campus Bites',
  '/checkout': 'Checkout | Campus Bites',
  '/meal-builder': 'Build a Lunch | Campus Bites',
  '/nutrition': 'Ingredients and Nutrition | Campus Bites',
  '/favorites': 'Favorites | Campus Bites',
  '/faq': 'Pickup FAQ | Campus Bites',
  '/login': 'Sign In | Campus Bites',
  '/signup': 'Create an Account | Campus Bites',
  '/my-orders': 'My Orders | Campus Bites',
  '/account': 'Student Account | Campus Bites',
  '/notifications': 'Notifications | Campus Bites',
  '/group-orders': 'Group Lunch | Campus Bites',
  '/meal-plan': 'Meal Plan | Campus Bites',
  '/support': 'Order Help | Campus Bites',
  '/admin': 'Staff | Campus Bites',
  '/admin/kitchen': 'Kitchen Board | Campus Bites',
  '/admin/pickups': 'Pickup Desk | Campus Bites',
  '/admin/pickup-settings': 'Pickup Settings | Campus Bites',
  '/admin/reports': 'Staff Reports | Campus Bites',
}

const parameterizedTitles = [
  { path: '/order/:itemId', title: 'Dish Details', parameter: 'itemId', isValid: isItemId },
  { path: '/order/:itemId/customize', title: 'Customize Dish', parameter: 'itemId', isValid: isItemId },
  { path: '/my-orders/:orderId', title: 'Order Details', parameter: 'orderId', isValid: isUuid },
  { path: '/my-orders/:orderId/pickup', title: 'Pickup Pass', parameter: 'orderId', isValid: isUuid },
  { path: '/group-orders/:inviteCode', title: 'Group Cart', parameter: 'inviteCode', isValid: (code) => /^[A-Za-z0-9_-]{22}$/.test(code ?? '') },
  { path: '/admin/menu/:itemId', title: 'Edit Menu Item', parameter: 'itemId', isValid: isItemId },
]

function getTitle(pathname) {
  if (pageTitles[pathname]) return pageTitles[pathname]
  const page = parameterizedTitles.find(({ path, parameter, isValid }) => isValid(matchPath(path, pathname)?.params[parameter]))
  return `${page?.title ?? 'Page Unavailable'} | Campus Bites`
}

export default function App() {
  const { pathname } = useLocation()
  const favorites = useFavorites()

  return (
    <AuthProvider>
      <OrderingProvider>
        <Routes>
          <Route element={<SiteLayout pathname={pathname} title={getTitle(pathname)} />}>
            <Route index element={<Home />} />
            <Route path="about" element={<About />} />
            <Route path="features" element={<Features />} />
            <Route path="contact" element={<Contact />} />
            <Route path="order" element={<Order itemActions={(item) => <FavoriteButton item={item} favorites={favorites} />} />} />
            <Route path="order/:itemId" element={<DishDetails favorites={favorites} />} />
            <Route path="order/:itemId/customize" element={<CustomizeDish />} />
            <Route path="cart" element={<CartPage />} />
            <Route path="checkout" element={<Checkout />} />
            <Route path="meal-builder" element={<MealBuilder />} />
            <Route path="nutrition" element={<Nutrition />} />
            <Route path="favorites" element={<Favorites favorites={favorites} />} />
            <Route path="faq" element={<Faq />} />
            <Route path="login" element={<Login />} />
            <Route path="signup" element={<Signup />} />
            <Route element={<RequireAuth role="customer"><Outlet /></RequireAuth>}>
              <Route path="my-orders" element={<MyOrders />} />
              <Route path="my-orders/:orderId" element={<OrderDetails />} />
              <Route path="my-orders/:orderId/pickup" element={<PickupPass />} />
              <Route path="account" element={<StudentAccount />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="group-orders" element={<GroupOrders />} />
              <Route path="group-orders/:inviteCode" element={<GroupCart />} />
              <Route path="meal-plan" element={<MealPlan />} />
              <Route path="support" element={<OrderHelp />} />
            </Route>
            <Route path="admin" element={<RequireAuth role="admin"><StaffLayout /></RequireAuth>}>
              <Route index element={<Admin />} />
              <Route path="kitchen" element={<KitchenBoard />} />
              <Route path="pickups" element={<PickupDesk />} />
              <Route path="menu/:itemId" element={<StaffMenuEditor />} />
              <Route path="pickup-settings" element={<PickupSettings />} />
              <Route path="reports" element={<StaffReports />} />
            </Route>
            <Route path="*" element={<PageUnavailable />} />
          </Route>
        </Routes>
      </OrderingProvider>
    </AuthProvider>
  )
}
