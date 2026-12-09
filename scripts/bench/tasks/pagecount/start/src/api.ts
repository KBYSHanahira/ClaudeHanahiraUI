import { pageCount } from './page'

export const lastPage = (total: number, size: number) => Math.max(pageCount(total, size) - 1, 0)
