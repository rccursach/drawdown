import { createI18n } from 'vue-i18n'
import en from './en'
import es from './es'

/** One instance, so that stores can translate too. */
export const i18n = createI18n({
  legacy: false,
  locale: 'en',
  fallbackLocale: 'en',
  messages: { en, es },
})
