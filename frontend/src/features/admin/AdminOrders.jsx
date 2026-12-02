import { useEffect, useState } from 'react'
import { apiRequest } from '../../lib/api.js'
import { formatPrice, orderReference } from '../../lib/format.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import PickupTime from '../ordering/PickupTime.jsx'
import { orderStatusLabels } from '../ordering/orderStatus.js'
import AdminError from './AdminError.jsx'

const orderStatuses = {
  received: { next: 'preparing', action: 'Mark as preparing' },
  preparing: { next: 'ready', action: 'Mark as ready' },
}
const orderDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' })
const filterLabels = { all: 'All', active: 'Active', ready: 'Ready' }

export default function AdminOrders() {
  const { retrySession } = useAuth()
  const [queue, setQueue] = useState({ orders: [], loading: true, error: null })
  const [revision, setRevision] = useState(0)
  const [pendingOrderId, setPendingOrderId] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [filter, setFilter] = useState('all')
  const busy = queue.loading || pendingOrderId !== null
  const activeOrders = queue.orders.filter(({ status }) => status in orderStatuses)
  const readyOrders = queue.orders.filter(({ status }) => status === 'ready')
  const ordersByFilter = { all: queue.orders, active: activeOrders, ready: readyOrders }
  const visibleOrders = ordersByFilter[filter]

  useEffect(() => {
    const controller = new AbortController()
    apiRequest('/api/admin/orders', { signal: controller.signal }).then(({ orders }) => {
      if (!controller.signal.aborted) setQueue({ orders, loading: false, error: null })
    }).catch((error) => {
      if (controller.signal.aborted) return
      if (error.status === 401) void retrySession()
      setQueue((current) => ({ ...current, loading: false, error }))
    })
    return () => controller.abort()
  }, [revision, retrySession])

  function refreshOrders() {
    setActionError(null)
    setQueue((current) => ({ ...current, loading: true, error: null }))
    setRevision((current) => current + 1)
  }

  async function advanceOrder(id, status) {
    setActionError(null)
    setPendingOrderId(id)
    try {
      const { order } = await apiRequest(`/api/admin/orders/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        body: { status },
      })
      setQueue((current) => ({
        ...current,
        orders: current.orders.map((entry) => entry.id === id
          ? { ...entry, status: order.status, updatedAt: order.updatedAt }
          : entry),
      }))
    } catch (error) {
      if (error.status === 401) void retrySession()
      setActionError({ orderId: id, error })
    } finally {
      setPendingOrderId(null)
    }
  }

  return (
    <section className="grid min-w-0 content-start gap-4" aria-labelledby="staff-orders-title">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-3">
        <h2 id="staff-orders-title" className="font-heading text-3xl font-bold">Pickup orders</h2>
        <button className="button" type="button" disabled={busy} onClick={refreshOrders}>Refresh orders</button>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter pickup orders">
        {Object.entries(filterLabels).map(([key, label]) => (
          <button
            key={key}
            className="min-h-11 cursor-pointer rounded-full border border-rule px-3 text-sm font-bold text-muted hover:border-brand aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper"
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
          >{label} ({ordersByFilter[key].length})</button>
        ))}
      </div>
      {queue.loading && <p className="text-muted" role="status">Loading orders…</p>}
      <AdminError error={queue.error} />
      {!queue.loading && !queue.error && !visibleOrders.length && (
        <p className="text-muted">{filter === 'all' ? 'No orders yet.' : filter === 'active' ? 'No active orders.' : 'No orders ready for pickup.'}</p>
      )}
      {visibleOrders.length > 0 && (
        <ul className="list-none divide-y divide-rule rounded-xl border border-rule bg-[#fffdf7]" role="list">
          {visibleOrders.map((order) => {
            const stage = orderStatuses[order.status]
            return (
              <li key={order.id}>
                <article className="grid gap-2 p-3 sm:p-4" aria-labelledby={`staff-order-${order.id}`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <h3 className="font-heading text-xl font-bold" id={`staff-order-${order.id}`}>Order {orderReference(order.id)}</h3>
                    <span className="font-bold tabular-nums">{formatPrice(order.totalCents)}</span>
                  </div>
                  <p className="text-sm text-muted">
                    {order.customerName} · {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
                  </p>
                  <time className="text-sm text-muted" dateTime={order.createdAt}>{orderDate.format(new Date(order.createdAt))}</time>
                  <p className="rounded-lg bg-paper px-3 py-2 text-sm leading-normal text-muted"><PickupTime pickupAt={order.pickupAt} /></p>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="rounded-full bg-gold px-3 py-1 text-sm font-bold" role="status">{orderStatusLabels[order.status]}</span>
                    {stage && (
                      <button
                        className="button"
                        type="button"
                        disabled={busy || Boolean(queue.error)}
                        onClick={() => void advanceOrder(order.id, stage.next)}
                      >{pendingOrderId === order.id ? 'Updating…' : stage.action}</button>
                    )}
                  </div>
                  {actionError?.orderId === order.id && <AdminError error={actionError.error} />}
                </article>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
