import AdminMenu from '../features/admin/AdminMenu.jsx'
import AdminOrders from '../features/admin/AdminOrders.jsx'
import StaffSupport from '../features/support/StaffSupport.jsx'

export default function Admin() {
  return (
    <section className="site-container content-page" aria-labelledby="staff-title">
      <h1 className="page-title" id="staff-title">Staff</h1>
      <div className="grid items-start gap-8 min-[900px]:grid-cols-2">
        <AdminOrders />
        <AdminMenu />
      </div>
      <div className="mt-10"><StaffSupport /></div>
    </section>
  )
}
