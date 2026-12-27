import type { Language } from '@/domain/preferences'

export const formatNumber = (value: number, language: Language, digits = 1) =>
  new Intl.NumberFormat(language, { maximumFractionDigits: digits, useGrouping: false }).format(value)

/** "20 g : 300 g", which never breaks across lines. */
export const formatDose = (coffeeGrams: number, waterGrams: number, language: Language) =>
  `${formatNumber(coffeeGrams, language)} g : ${formatNumber(waterGrams, language)} g`.replaceAll(' ', '\u00a0')

/** 135 is "2:15". */
export const formatDuration = (seconds: number) => {
  const whole = Math.round(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

export const formatDateTime = (iso: string, language: Language) =>
  new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))

/** A date without a time, such as "2026-12-01". Read as local, so the day never shifts. */
export const formatDay = (day: string, language: Language) =>
  new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(new Date(`${day}T00:00:00`))

/** For <input type="datetime-local">, which works in local time. */
export const toLocalInput = (iso: string) => {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

export const fromLocalInput = (value: string) => (value ? new Date(value).toISOString() : '')

/** How far along a slider its value is, for the lit part of the track. */
export const sliderFill = (value: number, { min, max }: { min: number; max: number }) => ({
  '--fill': `${((value - min) / (max - min)) * 100}%`,
})

/** Accepts a decimal comma. Text that is not a number is NaN, which validation rejects. */
export const parseNumber = (text: string) => (text.trim() === '' ? NaN : Number(text.trim().replace(',', '.')))
