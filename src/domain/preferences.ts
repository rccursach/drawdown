export const LANGUAGES = ['en', 'es'] as const
export const COLOR_MODES = ['dark', 'light'] as const

export type Language = (typeof LANGUAGES)[number]
export type ColorMode = (typeof COLOR_MODES)[number]

export interface Preferences {
  colorMode: ColorMode
  language: Language
  alwaysShowAdvanced: boolean
}

/** The first supported language the browser asks for, or English. */
export const preferredLanguage = (browserLanguages: readonly string[]): Language =>
  browserLanguages
    .map((tag) => tag.split('-')[0]!.toLowerCase())
    .map((code) => LANGUAGES.find((language) => language === code))
    .find((language) => language !== undefined) ?? 'en'
