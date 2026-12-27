import { useRouter, type RouteLocationRaw, type Router } from 'vue-router'

/**
 * Going up a level (a back link, Cancel, or the return after saving) must not
 * add to the browser history. If it did, the phone's back button would walk
 * through beans, bean and brew over and over, and never leave the app.
 *
 * So each history entry remembers the addresses that led to it, by position.
 * They are kept in the entry itself, which survives a reload.
 */
type Trail = (string | undefined)[]

const trail = (): Trail => history.state?.trail ?? []

/** Going back takes a moment. A second tap meanwhile must not go back twice. */
let goingBack = false

export const recordTrail = (router: Router) => {
  let latest: Trail = []
  router.afterEach((to, _from, failure) => {
    goingBack = false
    if (failure) return
    // A new entry has no trail of its own yet, and continues the one before it.
    const position: number = history.state.position
    latest = [...(history.state.trail ?? latest)].slice(0, position)
    latest[position] = to.fullPath
    history.replaceState({ ...history.state, trail: latest }, '')
  })
}

export const useGoUp = () => {
  const router = useRouter()

  /** Goes back to the nearest visit of this address, if there was one. */
  const goBackTo = (to: RouteLocationRaw): boolean => {
    if (goingBack) return true
    const position: number = history.state.position
    const target = trail().slice(0, position).lastIndexOf(router.resolve(to).fullPath)
    if (target < 0) return false
    goingBack = true
    router.go(target - position)
    return true
  }

  return {
    /** For links. */
    goUp: async (to: RouteLocationRaw) => {
      if (router.resolve(to).fullPath !== router.currentRoute.value.fullPath && !goBackTo(to)) await router.push(to)
    },
    /** For a page that is finished, such as a saved form. It never stays in the history. */
    leaveFor: async (to: RouteLocationRaw) => {
      if (!goBackTo(to)) await router.replace(to)
    },
  }
}
