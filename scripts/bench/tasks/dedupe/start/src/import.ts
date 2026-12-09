export type User = { email: string; name: string }

const isEmail = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)

export const normalizeEmail = (e: string) => {
  if (!isEmail(e.trim())) throw new Error(`bad email: ${e}`)
  return e.trim().toLowerCase()
}

export const importUsers = (rows: User[]) => rows.map(r => ({ ...r, email: normalizeEmail(r.email) }))
