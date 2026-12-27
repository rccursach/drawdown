import { DEFAULT_GRINDER_ID } from './catalog/builtInOptions'
import type { Pour, Recipe } from './entities'
import { TEMPERATURE } from './limits'

const BASE_POUR_COUNT = 4
const BLOOM_RATIO = 3
const GRAM_TOLERANCE = 0.05

/** Water per gram of coffee, or null when either dose is missing. */
export const ratio = (coffeeGrams: number, waterGrams: number): number | null =>
  coffeeGrams > 0 && waterGrams > 0 ? waterGrams / coffeeGrams : null

/** "1:15" or "1:15.5". */
export const formatRatio = (coffeeGrams: number, waterGrams: number): string | null => {
  const value = ratio(coffeeGrams, waterGrams)
  return value === null ? null : `1:${Math.round(value * 10) / 10}`
}

/** Bloom of three times the coffee, then the rest in equal pours at equal intervals. */
export const basePours = (coffeeGrams: number, waterGrams: number, totalSeconds: number): Pour[] => {
  const bloom = coffeeGrams * BLOOM_RATIO
  const step = (waterGrams - bloom) / (BASE_POUR_COUNT - 1)
  return Array.from({ length: BASE_POUR_COUNT }, (_, index) => ({
    targetGrams: Math.round(bloom + step * index),
    startSeconds: Math.round((totalSeconds / BASE_POUR_COUNT) * index),
    turbulence: 'medium',
    technique: { mode: 'simple', type: 'circular' },
  }))
}

/** The template that ships with the app. A new object each time, so callers may edit it. */
export const createBaseRecipe = (): Recipe => ({
  methodId: null,
  filterId: null,
  accessoryIds: [],
  temperature: { mode: 'hot', celsius: TEMPERATURE.hot.initial },
  grind: { grinderId: DEFAULT_GRINDER_ID, setting: '25', unit: 'clicks' },
  coffeeGrams: 20,
  waterGrams: 300,
  water: null,
  totalSeconds: 180,
  pours: basePours(20, 300, 180),
  instructions: '',
})

/** Grams each pour adds, from the cumulative targets. */
export const addedGrams = (pours: readonly Pour[]): number[] =>
  pours.map((pour, index) => pour.targetGrams - (pours[index - 1]?.targetGrams ?? 0))

const DEFAULT_ADDED_GRAMS = 50
const DEFAULT_INTERVAL_SECONDS = 45

/** A new last pour that continues the rhythm of the ones before it. */
export const nextPour = (pours: readonly Pour[]): Pour => {
  const last = pours.at(-1)
  if (!last) return basePours(20, 300, 180)[0]!
  const beforeLast = pours.at(-2)
  const added = beforeLast ? last.targetGrams - beforeLast.targetGrams : 0
  const interval = beforeLast ? last.startSeconds - beforeLast.startSeconds : 0
  return {
    ...last,
    technique: { ...last.technique },
    targetGrams: last.targetGrams + (added > 0 ? added : DEFAULT_ADDED_GRAMS),
    startSeconds: last.startSeconds + (interval > 0 ? interval : DEFAULT_INTERVAL_SECONDS),
  }
}

export type PourWarning =
  | { type: 'lastTargetDiffersFromWater' }
  | { type: 'targetNotHigher' | 'startNotLater' | 'startAfterEnd'; pourIndex: number }

/** Things worth pointing out in the form. They never block saving. */
export const pourWarnings = (
  recipe: Pick<Recipe, 'waterGrams' | 'totalSeconds' | 'pours'>,
): PourWarning[] => {
  const { pours, waterGrams, totalSeconds } = recipe
  const warnings: PourWarning[] = []
  pours.forEach((pour, pourIndex) => {
    const previous = pours[pourIndex - 1]
    if (previous && pour.targetGrams <= previous.targetGrams) warnings.push({ type: 'targetNotHigher', pourIndex })
    if (previous && pour.startSeconds <= previous.startSeconds) warnings.push({ type: 'startNotLater', pourIndex })
    if (pour.startSeconds > totalSeconds) warnings.push({ type: 'startAfterEnd', pourIndex })
  })
  const last = pours.at(-1)
  if (last && Math.abs(last.targetGrams - waterGrams) > GRAM_TOLERANCE) {
    warnings.push({ type: 'lastTargetDiffersFromWater' })
  }
  return warnings
}
