/**
 * Utility to convert arbitrary text (product names, blog titles, category names)
 * into clean, URL-safe SEO slugs.
 */
export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
