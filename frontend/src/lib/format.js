const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export function formatPrice(cents) {
  return currency.format(cents / 100)
}

export function orderReference(id) {
  return `CB-${id.slice(-8).toUpperCase()}`
}
