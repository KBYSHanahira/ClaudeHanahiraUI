/** Order total in whole cents: unit price in cents times a quantity of one or more, less an optional percent. */
export const total = (cents: number, qty: number, percent = 0) => {
  if (!Number.isInteger(cents) || cents < 0) throw new Error('price must be whole cents, not negative')
  if (!Number.isInteger(qty) || qty < 1) throw new Error('quantity must be a whole number of one or more')
  if (!(percent >= 0 && percent <= 100)) throw new Error('percent must be 0 to 100')
  return Math.round((cents * qty * (100 - percent)) / 100)
}
