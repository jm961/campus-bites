import { isUuid } from '../../lib/ids.js'

const receiptPrefix = '/my-orders/'
const customerPaths = new Set(['/cart', '/order', '/checkout', '/account', '/notifications', '/group-orders', '/meal-plan', '/support'])

export function getAuthDestination(role, returnTo) {
  if (role === 'admin') return '/admin'
  if (customerPaths.has(returnTo)) return returnTo
  if (typeof returnTo !== 'string') return '/my-orders'
  if (/^\/group-orders\/[A-Za-z0-9_-]{22}$/.test(returnTo)) return returnTo
  if (returnTo.startsWith(receiptPrefix)) {
    const detail = returnTo.slice(receiptPrefix.length)
    const orderId = detail.endsWith('/pickup') ? detail.slice(0, -'/pickup'.length) : detail
    if (isUuid(orderId)) return returnTo
  }
  return '/my-orders'
}
