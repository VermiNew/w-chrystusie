/**
 * Readable address for an entry, made from its file name (its id):
 * "Litania do bł. Jerzego Popiełuszki" → "litania-do-bl-jerzego-popieluszki".
 * The id stays the key for favorites and history; only addresses use the slug.
 * scripts/slug.mjs is the same function for the build scripts; keep both in step.
 */
const POLISH_LETTERS: Record<string, string> = { ł: 'l', Ł: 'l' }

export function toSlug(id: string): string {
  return id
    .replace(/[łŁ]/g, (letter) => POLISH_LETTERS[letter] ?? letter)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' i ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
