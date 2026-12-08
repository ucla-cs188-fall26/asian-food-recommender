import { expect, it } from 'vitest'
import { dropArticles, fixSentenceSpacing } from './steps'

it('adds the missing space between run-together sentences', () => {
  expect(fixSentenceSpacing('Season with salt.Coat pork (lightly).Fry it')).toBe(
    'Season with salt. Coat pork (lightly). Fry it',
  )
  expect(fixSentenceSpacing('Heat to 350 F. Add oil')).toBe('Heat to 350 F. Add oil')
})

it('drops articles and keeps sentences capitalised', () => {
  expect(dropArticles('The pesto: In a small pan add the garlic. An egg goes in.')).toBe(
    'Pesto: In small pan add garlic. Egg goes in.',
  )
  expect(dropArticles('Add theme and another anchovy')).toBe('Add theme and another anchovy')
})
