import { isUuid } from '../../lib/ids.js'

const receiptPrefix = '/my-orders/'

export function getAuthDestination(role, returnTo) {
  if (role === 'admin') return '/admin'
  if (returnTo === '/cart' || returnTo === '/order') return returnTo
  if (typeof returnTo === 'string' && returnTo.startsWith(receiptPrefix) && isUuid(returnTo.slice(receiptPrefix.length))) return returnTo
  return '/my-orders'
}
