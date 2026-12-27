import { COLOR_MODES, LANGUAGES, preferredLanguage, type Preferences } from '@/domain/preferences'
import type { Repositories } from './ports'

export const createPreferenceUseCases = ({ preferences }: Repositories) => ({
  async loadPreferences(browserLanguages: readonly string[]): Promise<Preferences> {
    const saved = await preferences.get()
    return {
      colorMode: COLOR_MODES.find((mode) => mode === saved.colorMode) ?? 'dark',
      language: LANGUAGES.find((language) => language === saved.language) ?? preferredLanguage(browserLanguages),
      alwaysShowAdvanced: saved.alwaysShowAdvanced === true,
    }
  },
  savePreferences: (value: Preferences) => preferences.save(value),
})
