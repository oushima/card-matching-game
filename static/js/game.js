export const decks = new Map([
  ['trio', { size: 3, ranks: ['A', 'K', 'Q'] }],
  ['kwartet', { size: 4, ranks: ['A', 'K', 'Q', 'J'] }],
  [
    'klassiek',
    {
      size: 4,
      ranks: ['A', 'K', 'Q', 'J', '10', '9', '8', '7', '6', '5', '4', '3', '2'],
    },
  ],
])

const suits = ['♠', '♥', '♣', '♦']

export function deal({ ranks, size }) {
  const cards = ranks.flatMap((rank) => suits.slice(0, size).map((suit) => ({ rank, suit })))

  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[cards[i], cards[j]] = [cards[j], cards[i]]
  }
  return cards
}

export class Round {
  score = 0
  matched = new Set()
  open = []
  mismatch = false

  constructor(deck, cards = deal(deck)) {
    this.deck = deck
    this.cards = cards
  }

  get complete() {
    return this.matched.size === this.deck.ranks.length
  }

  get target() {
    return this.cards[this.open[0]]?.rank
  }

  canFlip(index) {
    return (
      !this.mismatch && !this.open.includes(index) && !this.matched.has(this.cards[index].rank)
    )
  }

  flip(index) {
    if (!this.canFlip(index)) return

    const { rank } = this.cards[index]
    this.mismatch = this.open.length > 0 && rank !== this.target
    this.open.push(index)
    if (this.mismatch) {
      this.score = Math.max(0, this.score - 1)
      return 'miss'
    }
    if (this.open.length < this.deck.size) return 'open'

    this.matched.add(rank)
    this.score += 20
    this.open = []
    return 'match'
  }

  closeMiss() {
    if (!this.mismatch) return
    this.open = []
    this.mismatch = false
  }

  nextForDemo() {
    return this.cards.findIndex(
      ({ rank }, index) => this.canFlip(index) && (!this.target || rank === this.target),
    )
  }
}
