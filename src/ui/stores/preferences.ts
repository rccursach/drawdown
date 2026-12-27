import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { Preferences } from '@/domain/preferences'
import { i18n } from '../i18n'
import { useUseCases } from '../useCases'

export const usePreferencesStore = defineStore('preferences', () => {
  const { loadPreferences, savePreferences } = useUseCases()
  const preferences = ref<Preferences>({ colorMode: 'dark', language: 'en', alwaysShowAdvanced: false })

  const apply = ({ colorMode, language }: Preferences) => {
    document.documentElement.dataset.theme = colorMode
    document.documentElement.lang = language
    // The browser or phone draws its own bar around the app in this color.
    const background = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background)
    i18n.global.locale.value = language
  }

  const load = async (browserLanguages: readonly string[]) => {
    preferences.value = await loadPreferences(browserLanguages)
    apply(preferences.value)
    watch(preferences, (value) => {
      apply(value)
      void savePreferences({ ...value })
    }, { deep: true })
  }

  /** After an import. Changed in place, because components hold on to the object. */
  const refresh = async () => {
    Object.assign(preferences.value, await loadPreferences(navigator.languages))
  }

  return { preferences, load, refresh }
})
