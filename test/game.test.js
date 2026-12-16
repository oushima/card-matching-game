import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decks, Round } from '../static/js/game.js'

function indices(game, rank) {
  return game.cards.flatMap((card, i) => (card.rank === rank ? [i] : []))
}

for (const [key, count, size] of [
  ['trio', 9, 3],
  ['kwartet', 16, 4],
  ['klassiek', 52, 4],
]) {
  test(`${key}: every card is unique and the demo finishes in ${count} moves`, () => {
    const game = new Round(decks.get(key))
    assert.equal(game.cards.length, count)
    assert.equal(new Set(game.cards.map((c) => c.rank + c.suit)).size, count)
    for (let i = 1; i <= count; i++) {
      const result = game.flip(game.nextForDemo())
      assert.equal(result, i % size === 0 ? 'match' : 'open')
      assert.equal(game.score, Math.floor(i / size) * 20)
      assert.equal(game.complete, i === count)
    }
    assert.equal(game.nextForDemo(), -1)
  })
}

test('repeating an open or matched card never scores twice', () => {
  const game = new Round(decks.get('klassiek'))
  const tens = indices(game, '10')
  assert.equal(tens.length, 4)
  for (const index of tens) {
    game.flip(index)
    assert.equal(game.flip(index), undefined)
  }
  assert.equal(game.score, 20)
  assert.deepEqual([...game.matched], ['10'])
})

test('a late miss locks the turn, costs one point and leaves completed sets alone', () => {
  const game = new Round(decks.get('kwartet'))
  const aces = indices(game, 'A')
  const kings = indices(game, 'K')
  const [queen] = indices(game, 'Q')
  game.flip(kings[0])
  game.flip(queen)
  assert.equal(game.score, 0)
  game.closeMiss()
  for (const i of aces) game.flip(i)
  for (const i of kings.slice(0, 3)) game.flip(i)
  assert.equal(game.flip(queen), 'miss')
  assert.equal(game.flip(kings[3]), undefined)
  assert.equal(game.score, 19)
  game.closeMiss()
  assert.deepEqual(game.open, [])
  assert.equal(game.canFlip(aces[0]), false)
  assert.equal(game.canFlip(kings[0]), true)
})

test('restart keeps the positions and forgets the first ace', () => {
  const old = new Round(decks.get('klassiek'))
  const aces = indices(old, 'A')
  old.flip(aces[0])
  const game = new Round(old.deck, old.cards)
  assert.deepEqual(game.cards, old.cards)
  for (const i of aces.slice(0, 3)) game.flip(i)
  assert.equal(game.score, 0)
  assert.equal(game.flip(aces[3]), 'match')
  assert.equal(game.score, 20)
})
