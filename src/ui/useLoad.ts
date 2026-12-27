import { ref, shallowRef } from 'vue'
import { NotFoundError, UnreadableError } from '@/application/errors'

export type LoadFailure = 'notFound' | 'loadFailed' | UnreadableError['reason']

const failureOf = (error: unknown): LoadFailure => {
  if (error instanceof NotFoundError) return 'notFound'
  return error instanceof UnreadableError ? error.reason : 'loadFailed'
}

/** Loads what a page needs. The page shows <LoadStatus> until `data` is there. */
export const useLoad = <T>(load: () => Promise<T>) => {
  const data = shallowRef<T>()
  const failure = ref<LoadFailure>()

  const reload = async () => {
    try {
      data.value = await load()
      failure.value = undefined
    } catch (error) {
      failure.value = failureOf(error)
      if (failure.value === 'loadFailed') console.error(error)
    }
  }
  void reload()
  return { data, failure, reload }
}
