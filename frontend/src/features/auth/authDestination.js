export function getAuthDestination(role, returnTo) {
  if (role === 'admin') return '/admin'
  if (returnTo === '/order') return returnTo
  return '/my-orders'
}
