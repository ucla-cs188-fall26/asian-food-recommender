/**
 * Clean-ups for cooking-step text. Live recipes only carry full step text, so
 * concise mode shortens it by dropping articles; nothing else is cut, so no
 * instruction is lost.
 */

/** Adds the missing space in run-together sentences ("pepper.Coat"). */
export function fixSentenceSpacing(text: string): string {
  return text.replace(/([a-z)][.!?])(?=[A-Z])/g, '$1 ').trim()
}

/** Drops "a", "an" and "the", keeping each sentence capitalised. */
export function dropArticles(text: string): string {
  return text
    .replace(/\b(?:a|an|the)\s+/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/(^|[.!?]\s+)([a-z])/g, (_, start: string, letter: string) => start + letter.toUpperCase())
    .trim()
}
