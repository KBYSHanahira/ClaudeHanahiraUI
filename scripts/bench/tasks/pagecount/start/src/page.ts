export const pageCount = (total: number, size: number) => {
  if (!(size > 0)) throw new Error('page size must be positive')
  return Math.floor(total / size)
}
