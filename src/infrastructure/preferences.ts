import type { PreferencesRepository } from '@/application/ports'

const KEY = 'drawdown.preferences'

export const createPreferencesRepository = (
  storage: Pick<Storage, 'getItem' | 'setItem'>,
): PreferencesRepository => ({
  async get() {
    try {
      return JSON.parse(storage.getItem(KEY) ?? '{}') ?? {}
    } catch {
      return {}
    }
  },
  async save(preferences) {
    storage.setItem(KEY, JSON.stringify(preferences))
  },
})
