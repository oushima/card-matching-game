import { languages, preferredLanguage } from './languages.js'
import { decks, Round } from './game.js'
import { chime, toggleSound } from './sound.js'

const home = document.querySelector('#home')
const table = document.querySelector('#table')
const finish = document.querySelector('#finish')
const title = document.querySelector('#title')
const board = document.querySelector('#board')
const template = document.querySelector('#card')
const hint = document.querySelector('#hint')
const reset = document.querySelector('#reset')
const restart = document.querySelector('#restart')
const demo = document.querySelector('#demo')
const sound = document.querySelector('#sound')
const rules = document.querySelector('#rules')

const language = document.querySelector('#language')
let text

const missDelay = 1000
const demoDelay = 480
let round
let savedRound
let timer
let lastMove

function show(screen) {
  for (const element of [home, table, finish]) element.hidden = element !== screen
  if (screen !== home) screen.querySelector('h1').focus({ preventScroll: true })
  window.scrollTo(0, 0)
}

function createCard({ rank, suit }, index) {
  const button = template.content.firstElementChild.cloneNode(true)
  button.dataset.index = index
  button.querySelector('.rank').textContent = rank
  button.querySelector('.suit').textContent = suit
  if (suit === '♥' || suit === '♦') button.querySelector('.face').classList.add('red')
  return button
}

function paint(index) {
  const button = board.children[index]
  const { rank, suit } = round.cards[index]
  const matched = round.matched.has(rank)
  const open = matched || round.open.includes(index)
  const label = open
    ? `${rank} ${suit}, ${text.describe(text.ranks[rank] ?? rank, text.suits[suit])}`
    : text.down
  button.classList.toggle('open', open)
  button.classList.toggle('matched', matched)
  button.ariaLabel = `${text.card} ${index + 1}, ${label}${matched ? ', ' + text.found : ''}`
  button.ariaDisabled = String(open || Boolean(savedRound))
  button.tabIndex = matched || savedRound ? -1 : 0
}

function updateScore() {
  const found = round.matched.size
  const total = round.deck.ranks.length
  document.querySelector('#points').textContent = text.points(round.score)
  document.querySelector('#sets').textContent = text.sets(found, total)
  document.querySelector('#percent').textContent = `${Math.round((100 * found) / total)}%`
  document.querySelector('progress').value = found / total
}

function instruction() {
  if (round.mismatch) return text.miss
  if (savedRound) return text.demoHint
  if (round.target) return text.more(round.deck.size - round.open.length, round.target)
  if (lastMove === 'match') return text.match
  return text.start(round.deck.size)
}

function renderTable() {
  title.textContent = text[location.hash.slice(1)]
  demo.querySelector('span').textContent = savedRound ? text.stop : text.demo
  round.cards.forEach((_, index) => paint(index))
  hint.textContent = instruction()
  updateScore()
}

function updateLanguage(choice) {
  const locale = choice === 'auto' ? preferredLanguage(navigator.languages) : choice
  text = languages.get(locale)
  language.value = choice
  document.documentElement.lang = locale
  document.title = table.hidden ? 'Kwartet' : `${text[location.hash.slice(1)]} | Kwartet`
  for (const element of document.querySelectorAll('[data-text]')) {
    element.textContent = text[element.dataset.text]
  }
  for (const element of document.querySelectorAll('[data-label]')) {
    element.ariaLabel = text[element.dataset.label]
  }
  for (const element of document.querySelectorAll('[data-count]')) {
    element.textContent = text.count(element.dataset.count)
  }
  sound.title = sound.ariaPressed === 'true' ? text.mute : text.enable
  if (!table.hidden) renderTable()
  if (!finish.hidden) renderResult()
}

function start(game) {
  clearTimeout(timer)
  round = game
  lastMove = undefined
  const playingDemo = Boolean(savedRound)
  table.classList.toggle('demo', playingDemo)
  demo.disabled = false
  restart.disabled = playingDemo
  board.replaceChildren(...round.cards.map(createCard))
  renderTable()
  show(table)
  if (playingDemo) {
    demo.focus({ preventScroll: true })
    scheduleDemo()
  }
}

function scheduleDemo() {
  timer = setTimeout(() => flip(round.nextForDemo()), demoDelay)
}

function finishRound() {
  if (savedRound) {
    stopDemo()
    return
  }
  renderResult()
  show(finish)
}

function renderResult() {
  document.querySelector('#total').textContent = text.result(
    round.matched.size,
    text.points(round.score),
  )
}

function hideMiss() {
  const indices = round.open
  round.closeMiss()
  indices.forEach(paint)
  hint.textContent = instruction()
}

function flip(index) {
  const turn = round.open
  const result = round.flip(index)
  if (!result) return
  lastMove = result

  chime(round.complete ? 'finish' : result)
  if (result === 'match') {
    turn.forEach(paint)
    updateScore()
    hint.textContent = instruction()
    if (round.complete) {
      restart.disabled = true
      demo.disabled = !savedRound
      timer = setTimeout(finishRound, 850)
      return
    }
    if (board.contains(document.activeElement)) {
      board.querySelector('.card:not(.open)').focus({ preventScroll: true })
    }
  } else {
    paint(index)
    if (result === 'miss') {
      hint.textContent = text.miss
      updateScore()
      timer = setTimeout(hideMiss, missDelay)
      return
    }
    hint.textContent = instruction()
  }
  if (savedRound) scheduleDemo()
}

function stopDemo() {
  const game = savedRound
  savedRound = undefined
  start(game)
}

function navigate() {
  clearTimeout(timer)
  savedRound = undefined
  rules.close()
  reset.close()
  const key = location.hash.slice(1)
  const deck = decks.get(key)
  document.title = deck ? `${text[key]} | Kwartet` : 'Kwartet'
  if (deck) {
    document.querySelector('main').dataset.deck = key
    start(new Round(deck))
  } else {
    show(home)
  }
}

board.addEventListener('click', (event) => {
  const button = event.target.closest('.card')
  if (button && !savedRound) flip(Number(button.dataset.index))
})

demo.addEventListener('click', () => {
  if (savedRound) {
    stopDemo()
  } else {
    round.closeMiss()
    savedRound = round
    start(new Round(round.deck, round.cards))
  }
})

restart.addEventListener('click', () => {
  reset.returnValue = 'cancel'
  reset.showModal()
})

reset.addEventListener('close', () => {
  // KEEP: reuse only the deal. An earlier open card must never count after a restart (restart test).
  if (reset.returnValue === 'restart' && !table.hidden)
    start(new Round(round.deck, round.cards))
})

document.querySelector('#again').addEventListener('click', () => start(new Round(round.deck)))
document.querySelector('#help').addEventListener('click', () => rules.showModal())
sound.addEventListener('click', () => {
  const enabled = toggleSound()
  sound.ariaPressed = String(enabled)
  sound.title = enabled ? text.mute : text.enable
})

language.addEventListener('change', () => {
  updateLanguage(language.value)
  try {
    if (language.value === 'auto') localStorage.removeItem('kwartet.language')
    else localStorage.setItem('kwartet.language', language.value)
  } catch {
    // The selection still works when storage is blocked.
  }
})

function initialLanguage() {
  try {
    const saved = localStorage.getItem('kwartet.language')
    if (languages.has(saved)) return saved
  } catch {
    // Use browser preferences when the site cannot read storage.
  }
  return 'auto'
}

window.addEventListener('languagechange', () => {
  if (language.value === 'auto') updateLanguage('auto')
})

updateLanguage(initialLanguage())
window.addEventListener('hashchange', navigate)
navigate()
