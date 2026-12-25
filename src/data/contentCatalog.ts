import catalogData from './generated/content-catalog.json'
export interface ContentCatalogEntry {
  id: string
  title: string
  category?: string
  excerpt: string
}

export const prayerCatalog = catalogData.prayers as readonly ContentCatalogEntry[]
export const songCatalog = catalogData.songs as readonly ContentCatalogEntry[]
