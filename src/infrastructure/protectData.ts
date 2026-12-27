/** Best effort: the browser may refuse, and export is the real backup. */
export const protectData = (): void => {
  // Missing in old browsers and outside secure pages.
  navigator.storage?.persist?.().catch(() => {})
}
