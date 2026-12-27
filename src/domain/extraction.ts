import type { Recipe, Tds } from './entities'

/** Grams of water that each gram of coffee holds back. */
const RETENTION = 2

export const estimatedBeverageGrams = (coffeeGrams: number, waterGrams: number): number =>
  Math.max(0, waterGrams - RETENTION * coffeeGrams)

/** Extraction yield in percent, or null when there is no coffee to divide by. */
export const extractionYield = (
  recipe: Pick<Recipe, 'coffeeGrams' | 'waterGrams'>,
  tds: Tds,
): number | null => {
  const { coffeeGrams, waterGrams } = recipe
  if (coffeeGrams <= 0) return null
  const beverage = tds.beverageGrams ?? estimatedBeverageGrams(coffeeGrams, waterGrams)
  return (tds.percent * beverage) / coffeeGrams
}
