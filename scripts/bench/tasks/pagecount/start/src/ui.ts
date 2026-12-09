import { pageCount } from './page'

export const pageLabel = (n: number, total: number, size: number) => `Page ${n} of ${pageCount(total, size)}`
