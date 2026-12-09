export const total = (cents: number, qty: number, percent = 0) => Math.round((cents * qty * (100 - percent)) / 100)
