import { ref } from 'vue'
import { UnreadableError } from '@/application/errors'
import { ValidationError } from '@/domain/validation'

/** Runs a save and collects translation keys for whatever went wrong. */
export const useSave = () => {
  const errors = ref<string[]>([])
  const saving = ref(false)

  const run = async (save: () => Promise<void>) => {
    if (saving.value) return
    saving.value = true
    errors.value = []
    try {
      await save()
    } catch (error) {
      if (error instanceof ValidationError) {
        errors.value = error.problems.map((problem) => `problems.${problem}`)
      } else if (error instanceof UnreadableError) {
        errors.value = [`common.${error.reason}`]
      } else {
        console.error(error)
        errors.value = ['common.failed']
      }
    } finally {
      saving.value = false
    }
  }
  return { errors, saving, run }
}
