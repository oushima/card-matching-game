import { animate, announce, celebrate, prepareDialog, pulse, show } from './motion.js'
import { closeMenu, showLanguage } from './language-menu.js'
import { languages, preferredLanguage } from './languages.js'
import { decks, Round } from './game.js'
import { chime, toggleSound } from './sound.js'

const gameTitle = document.title
const home = document.querySelector('#home')
const progress = document.querySelector('progress')
const stats = document.querySelector('.stats')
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

function updateScore(feedback = false) {
  const found = round.matched.size
  const total = round.deck.ranks.length
  document.querySelector('#points').textContent = text.points(round.score)
  document.querySelector('#sets').textContent = text.sets(found, total)
  document.querySelector('#percent').textContent = `${Math.round((100 * found) / total)}%`
  progress.value = found / total
  progress.parentElement.style.setProperty('--fraction', progress.value)
  if (feedback) pulse(stats, 1.05)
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
  document.title = `${title.textContent} | ${gameTitle}`
  demo.querySelector('span').textContent = savedRound ? text.stop : text.demo
  round.cards.forEach((_, index) => paint(index))
  announce(hint, instruction())
  updateScore()
}

function updateLanguage(choice) {
  const detected = preferredLanguage(navigator.languages)
  const locale = choice === 'auto' ? detected : choice
  const changed = text && document.documentElement.lang !== locale
  text = languages.get(locale)
  document.documentElement.lang = locale
  for (const element of document.querySelectorAll('[data-text]')) {
    element.textContent = text[element.dataset.text]
  }
  for (const element of document.querySelectorAll('[data-label]')) {
    element.ariaLabel = text[element.dataset.label]
  }
  for (const element of document.querySelectorAll('[data-count]')) {
    element.textContent = text.count(element.dataset.count)
  }
  showLanguage(choice, detected)
  sound.title = sound.ariaPressed === 'true' ? text.mute : text.enable
  if (!table.hidden) renderTable()
  if (!finish.hidden) renderResult()
  if (changed) {
    const heading = document.querySelector('main section:not([hidden]) h1')
    animate(
      heading,
      [
        { opacity: 0.5, transform: 'translateY(4px)' },
        { opacity: 1, transform: 'none' },
      ],
      210,
    )
  }
}

function start(game) {
  clearTimeout(timer)
  const sameDeal = round?.cards === game.cards
  round = game
  lastMove = undefined
  const playingDemo = Boolean(savedRound)
  table.classList.toggle('demo', playingDemo)
  demo.disabled = false
  restart.disabled = playingDemo
  if (!sameDeal) board.replaceChildren(...round.cards.map(createCard))
  renderTable()
  if (sameDeal) pulse(board, 0.984)
  else show(table)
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
  announce(hint, instruction())
}

function flip(index) {
  const oldScore = round.score
  const turn = round.open
  const result = round.flip(index)
  if (!result) return
  lastMove = result

  chime(round.complete ? 'finish' : result)
  if (result === 'match') {
    turn.forEach(paint)
    celebrate(turn.map((index) => board.children[index]))
    updateScore(true)
    announce(hint, instruction())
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
      announce(hint, text.miss)
      updateScore(round.score !== oldScore)
      timer = setTimeout(hideMiss, missDelay)
      return
    }
    announce(hint, instruction())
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
  closeMenu()
  rules.close()
  reset.close()
  const key = location.hash.slice(1)
  const deck = decks.get(key)
  if (deck) {
    document.querySelector('main').dataset.deck = key
    start(new Round(deck))
  } else {
    document.title = gameTitle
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

prepareDialog(rules)
prepareDialog(reset)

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
  animate(
    sound.querySelector('svg'),
    [
      { transform: 'scale(0.8) rotate(-10deg)' },
      { transform: 'scale(1.12) rotate(4deg)' },
      { transform: 'none' },
    ],
    270,
  )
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
document.documentElement.classList.add('ready')
window.addEventListener('hashchange', navigate)
navigate()
