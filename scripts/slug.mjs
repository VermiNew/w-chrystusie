// Readable address for an entry, made from its file name (its id). Same function as src/data/slug.ts;
// keep both in step.
export function toSlug(id) {
  return id
    .replace(/[łŁ]/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' i ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
