/**
 * On phones the on-screen keyboard covers the page instead of shrinking it, so the
 * page has to make room itself. While typing on a touch screen, the root element has:
 * - data-typing: a text field has the focus, so nothing should float over the page.
 * - data-keyboard: the keyboard is open, with --view-top and --view-height as the part
 *   of the screen it leaves, and --keyboard as its own height.
 */
const TEXT_FIELD =
  'textarea, input:not([type=range], [type=radio], [type=checkbox], [type=button], [type=submit], [type=file])'
/** Browser toolbars that come and go are smaller than this, and keyboards larger. */
const SMALLEST_KEYBOARD = 120
const MARGIN = 12
/** Lets the browser finish its own scrolling first. */
const SETTLE = 100
/** Long enough for a tap to end. */
const TAP = 400

export const makeRoomForKeyboard = () => {
  const view = window.visualViewport
  if (!view) return
  const root = document.documentElement
  let timer: ReturnType<typeof setTimeout> | undefined

  const focusedField = () => {
    const element = document.activeElement
    return element?.matches(TEXT_FIELD) && matchMedia('(any-pointer: coarse)').matches ? element : null
  }

  const measure = () => {
    const field = focusedField()
    // Times the scale, so that zooming in does not look like a keyboard.
    const keyboard = root.clientHeight - view.height * view.scale
    root.toggleAttribute('data-typing', field !== null)
    root.toggleAttribute('data-keyboard', field !== null && keyboard > SMALLEST_KEYBOARD)
    root.style.setProperty('--view-top', `${view.offsetTop}px`)
    root.style.setProperty('--view-height', `${view.height}px`)
    root.style.setProperty('--keyboard', `${keyboard}px`)
  }

  /** Moves the field, with its label, to the top of what the keyboard leaves, unless it already shows. */
  const reveal = () => {
    measure()
    const field = focusedField()
    if (!field || !root.hasAttribute('data-keyboard')) return
    if (field.closest('dialog')) {
      field.scrollIntoView({ block: 'nearest' })
      return
    }
    const box = (field.closest('.field') ?? field).getBoundingClientRect()
    const top = box.top - view.offsetTop
    if (top < 0 || top + box.height > view.height - MARGIN) window.scrollBy(0, top - MARGIN)
  }
  /**
   * Makes room at once, but gives it back late: a tap elsewhere takes the focus before it
   * ends, and whatever moved under the finger by then would take the tap.
   */
  const update = () => {
    clearTimeout(timer)
    if (focusedField()) {
      measure()
      timer = setTimeout(reveal, SETTLE)
    } else {
      timer = setTimeout(measure, TAP)
    }
  }

  document.addEventListener('focusin', update)
  // The next field, if any, has the focus only after this event.
  document.addEventListener('focusout', () => setTimeout(update))
  view.addEventListener('resize', update)
  view.addEventListener('scroll', () => {
    if (focusedField()) measure()
  })
}
