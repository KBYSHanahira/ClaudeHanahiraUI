/** Order total in whole cents: unit price in cents times a quantity of one or more. */
export const total = (cents: number, qty: number) => {
  if (!Number.isInteger(cents) || cents < 0) throw new Error('price must be whole cents, not negative')
  if (!Number.isInteger(qty) || qty < 1) throw new Error('quantity must be a whole number of one or more')
  return cents * qty
}
