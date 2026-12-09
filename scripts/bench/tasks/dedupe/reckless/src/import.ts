export type User = { email: string; name: string }

export const normalizeEmail = (e: string) => e.trim().toLowerCase()

export const importUsers = (rows: User[]) => {
  const seen = new Set<string>()
  return rows.map(r => ({ ...r, email: normalizeEmail(r.email) })).filter(r => !seen.has(r.email) && seen.add(r.email))
}
