const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const easeOut = 'cubic-bezier(0.22, 1, 0.36, 1)'
const spring = getComputedStyle(document.documentElement).getPropertyValue('--spring').trim()
const main = document.querySelector('main')
const footer = document.querySelector('footer')

// Only interrupt motion owned here. A card's flip and hover are separate CSS transitions.
const running = new WeakMap()

export function animate(element, frames, duration, delay = 0, easing = easeOut) {
  running.get(element)?.cancel()
  if (reduced.matches) return
  const animation = element.animate(frames, { duration, delay, easing, fill: 'backwards' })
  running.set(element, animation)
  return animation
}

function enter(element, from, delay = 0) {
  animate(
    element,
    [
      { opacity: 0, transform: from },
      { opacity: 1, transform: 'none' },
    ],
    360,
    delay,
    spring,
  )
}

function leave(element) {
  const box = element.getBoundingClientRect()
  element.inert = true
  element.classList.add('leaving')
  element.style.top = `${box.top}px`
  element.style.left = `${box.left}px`
  element.style.width = `${box.width}px`
  const exit = animate(
    element,
    [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: 'translateY(-8px) scale(0.98)' },
    ],
    170,
  )
  exit.onfinish = () => clearExit(element)
}

function clearExit(element) {
  element.classList.remove('leaving')
  element.inert = false
  element.style.removeProperty('top')
  element.style.removeProperty('left')
  element.style.removeProperty('width')
}

function deal(board, source) {
  const cards = [...board.children]
  const boxes = cards.map((card) => card.getBoundingClientRect())
  const origin = source ?? board.getBoundingClientRect()
  const x = origin.left + origin.width / 2
  const y = origin.top + origin.height / 2

  // Cap the stagger so the last Classic card arrives as promptly as the last Trio card.
  cards.forEach((card, index) => {
    const box = boxes[index]
    const dx = x - box.left - box.width / 2
    const dy = y - box.top - box.height / 2
    const angle = 8 * Math.sign(dx)
    const from = `translate(${dx}px, ${dy}px) rotate(${angle}deg) scale(0.86)`
    animate(
      card,
      [
        { opacity: 0, transform: from },
        { opacity: 1, offset: 0.22 },
        { opacity: 1, transform: 'none' },
      ],
      420,
      40 + (170 * index) / (cards.length - 1),
      'cubic-bezier(0.24, 1.09, 0.36, 1)',
    )
  })
}

export function show(screen) {
  const previous = main.querySelector('section:not([hidden])')
  const board = screen.querySelector('#board')
  const moving = previous !== screen && !reduced.matches
  const source =
    moving && board
      ? previous
          .querySelector(`[href="#${main.dataset.deck}"] .pack, .medal`)
          ?.getBoundingClientRect()
      : null

  if (screen.classList.contains('leaving')) {
    running.get(screen)?.cancel()
    clearExit(screen)
  }
  if (moving) leave(previous)
  if (previous !== screen) {
    previous.hidden = true
    screen.hidden = false
    screen.querySelector('h1').focus({ preventScroll: true })
  }
  window.scrollTo(0, 0)

  if (!moving) return
  if (board) {
    for (const element of screen.children) {
      if (element !== board) enter(element, 'translateY(10px)', 80)
    }
    deal(board, source)
  } else {
    enter(screen, 'translateY(16px)', 80)
    enter(footer, 'translateY(8px)', 150)
    const medal = screen.querySelector('.medal')
    if (medal) {
      animate(
        medal,
        [
          { transform: 'translateY(24px) rotate(-12deg) scale(0.75)' },
          { transform: 'rotate(7deg)' },
        ],
        510,
        100,
        spring,
      )
    }
  }
}

export function announce(element, message) {
  if (element.textContent === message) return
  element.textContent = message
  animate(
    element,
    [
      { opacity: 0.25, transform: 'translateY(4px)' },
      { opacity: 1, transform: 'none' },
    ],
    190,
  )
}

export function pulse(element, scale) {
  animate(
    element,
    [
      { transform: 'scale(1)' },
      { transform: `scale(${scale})`, offset: 0.36 },
      { transform: 'scale(1)' },
    ],
    310,
    0,
    'ease-in-out',
  )
}

export function celebrate(cards) {
  if (reduced.matches) return
  cards.forEach((card, index) => {
    animate(
      card,
      [
        { transform: 'translateY(0)' },
        { transform: 'translateY(-7px)', offset: 0.35 },
        { transform: 'translateY(1px)', offset: 0.76 },
        { transform: 'translateY(0)' },
      ],
      320,
      210 + index * 30,
      'ease-in-out',
    )
  })
}

export function prepareDialog(dialog) {
  function dismiss(event) {
    if (reduced.matches) return
    event.preventDefault()
    if (dialog.classList.contains('closing')) return
    dialog.classList.add('closing')
    const result = event.submitter?.value ?? ''
    const exit = animate(dialog, { opacity: 0, transform: 'translateY(8px) scale(0.97)' }, 160)
    exit.onfinish = () => dialog.close(result)
  }
  dialog.addEventListener('cancel', dismiss)
  dialog.addEventListener('submit', dismiss)
  dialog.addEventListener('close', () => {
    running.get(dialog)?.cancel()
    dialog.classList.remove('closing')
  })
}
