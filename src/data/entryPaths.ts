import { toSlug } from './slug'

/** Addresses of single entries; the list pages are /modlitwy, /spiewnik and /ogloszenia. */
export const prayerPath = (id: string) => `/modlitwy/${toSlug(id)}`
export const songPath = (id: string) => `/spiewnik/${toSlug(id)}`
export const announcementPath = (id: string) => `/ogloszenia/${toSlug(id)}`

/**
 * Finds the entry an address points to: by its slug, or by its old address (the file name,
 * used before readable addresses), so old links and bookmarks keep working.
 */
export function findByRouteKey<T extends { id: string }>(entries: readonly T[], routeKey: string): T | undefined {
  return entries.find((entry) => toSlug(entry.id) === routeKey) ?? entries.find((entry) => entry.id === routeKey)
}
