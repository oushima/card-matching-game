import assert from 'node:assert/strict'
import { test } from 'node:test'
import { languages, preferredLanguage } from '../static/js/languages.js'
import { deal, decks } from '../static/js/game.js'

test('browser language preferences keep their order and use American English', () => {
  assert.equal(preferredLanguage(['de', 'nl-BE', 'en-US']), 'nl')
  assert.equal(preferredLanguage(['ja-JP', 'nl']), 'ja')
  assert.equal(preferredLanguage(['en-GB', 'nl']), 'en-US')
  assert.equal(preferredLanguage(['sv']), 'en-US')
})

test('each language covers the interface, every deck and every card', () => {
  const keys = Object.keys(languages.get('nl')).sort()
  for (const text of languages.values()) {
    assert.deepEqual(Object.keys(text).sort(), keys)
    for (const [key, deck] of decks) {
      assert.ok(text[key])
      for (const { rank, suit } of deal(deck)) {
        assert.ok(text.suits[suit])
        if (Number.isNaN(Number(rank))) assert.ok(text.ranks[rank])
      }
    }
  }
})

test('point labels handle zero and one', () => {
  for (const [locale, expected] of [
    ['nl', ['0 punten', '1 punt', '2 punten']],
    ['en-US', ['0 points', '1 point', '2 points']],
    ['ja', ['0点', '1点', '2点']],
  ]) {
    assert.deepEqual([0, 1, 2].map(languages.get(locale).points), expected)
  }
})
