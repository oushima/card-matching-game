const trigger = document.querySelector('#language')
const menu = document.querySelector('#language-menu')
const options = [...menu.querySelectorAll('[data-language]')]
const picker = trigger.parentElement
const check = menu.querySelector('.check')

export function showLanguage(choice, detected) {
  for (const option of options) {
    option.setAttribute('aria-checked', String(option.dataset.language === choice))
  }
  trigger.value = choice
  const current = selected()
  current.append(check)
  const label = current.querySelector('[data-text]') ?? current.firstElementChild
  document.querySelector('#language-current').textContent = label.textContent
  const hint = document.querySelector('#detected')
  hint.textContent = options.find(
    (option) => option.dataset.language === detected,
  ).firstElementChild.textContent
  hint.lang = detected
}

function selected() {
  return menu.querySelector('[aria-checked="true"]')
}

function openMenu() {
  menu.inert = false
  trigger.setAttribute('aria-expanded', 'true')
  selected().focus({ preventScroll: true })
}

export function closeMenu() {
  if (menu.inert) return
  trigger.setAttribute('aria-expanded', 'false')
  if (menu.contains(document.activeElement)) trigger.focus({ preventScroll: true })
  menu.inert = true
}

trigger.addEventListener('click', () => (menu.inert ? openMenu() : closeMenu()))
trigger.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    openMenu()
  }
})

menu.addEventListener('click', (event) => {
  const option = event.target.closest('[data-language]')
  if (!option) return
  closeMenu()
  trigger.value = option.dataset.language
  trigger.dispatchEvent(new Event('change'))
})

menu.addEventListener('keydown', (event) => {
  const index = options.indexOf(event.target)
  switch (event.key) {
    case 'Escape':
      event.preventDefault()
      closeMenu()
      return
    case 'Tab':
      closeMenu()
      return
    case 'ArrowDown':
      options[(index + 1) % options.length].focus()
      break
    case 'ArrowUp':
      options.at(index - 1).focus()
      break
    case 'Home':
      options[0].focus()
      break
    case 'End':
      options.at(-1).focus()
      break
    default:
      if (event.key.length !== 1 || event.key === ' ' || event.metaKey || event.ctrlKey) return
      options
        .find((option) =>
          option.textContent.trim().toLowerCase().startsWith(event.key.toLowerCase()),
        )
        ?.focus()
  }
  event.preventDefault()
})

function dismissOutside(event) {
  if (!menu.inert && !picker.contains(event.target)) closeMenu()
}

document.addEventListener('pointerdown', dismissOutside)
document.addEventListener('focusin', dismissOutside)
