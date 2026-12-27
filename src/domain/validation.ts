import type { Bean, Brew, CvaAssessment, CvaAttribute, Recipe } from './entities'
import { CVA_INTENSITY, CVA_MAX_SELECTED, TEMPERATURE } from './limits'

export type Problem =
  | 'nameRequired'
  | 'roastDateInvalid'
  | 'coffeeInvalid'
  | 'waterInvalid'
  | 'mineralsInvalid'
  | 'totalTimeInvalid'
  | 'temperatureInvalid'
  | 'pourRequired'
  | 'pourInvalid'
  | 'dateInvalid'
  | 'scoreInvalid'
  | 'tdsInvalid'
  | 'cvaInvalid'

/** Codes rather than text, so the interface can translate them. */
export class ValidationError extends Error {
  constructor(readonly problems: Problem[]) {
    super(`Invalid data: ${problems.join(', ')}`)
    this.name = 'ValidationError'
  }
}

const isPositive = (value: number) => Number.isFinite(value) && value > 0
const isNotNegative = (value: number) => Number.isFinite(value) && value >= 0
const isWithin = (value: number, { min, max }: { min: number; max: number }) => value >= min && value <= max

export const recipeProblems = (recipe: Recipe): Problem[] => {
  const problems: Problem[] = []
  if (!isPositive(recipe.coffeeGrams)) problems.push('coffeeInvalid')
  if (!isPositive(recipe.waterGrams)) problems.push('waterInvalid')
  const ppm = recipe.water?.ppm ?? null
  if (ppm !== null && !isNotNegative(ppm)) problems.push('mineralsInvalid')
  if (!isPositive(recipe.totalSeconds)) problems.push('totalTimeInvalid')
  if (!isWithin(recipe.temperature.celsius, TEMPERATURE[recipe.temperature.mode])) problems.push('temperatureInvalid')
  if (recipe.pours.length === 0) problems.push('pourRequired')
  const poursAreValid = recipe.pours.every(
    ({ targetGrams, startSeconds, technique }) =>
      isPositive(targetGrams) &&
      isNotNegative(startSeconds) &&
      (technique.mode === 'simple' || technique.gramsPerSecond === null || isPositive(technique.gramsPerSecond)),
  )
  if (!poursAreValid) problems.push('pourInvalid')
  return problems
}

const isCvaValid = (cva: CvaAssessment): boolean => {
  const attributes: CvaAttribute[] = [cva.aroma, cva.flavor, cva.acidity, cva.sweetness, cva.mouthfeel]
  return (
    attributes.every(({ intensity }) => intensity === null || isWithin(intensity, CVA_INTENSITY)) &&
    cva.aroma.descriptors.length <= CVA_MAX_SELECTED.olfactory &&
    cva.flavor.descriptors.length <= CVA_MAX_SELECTED.olfactory &&
    cva.flavor.mainTastes.length <= CVA_MAX_SELECTED.mainTastes &&
    cva.mouthfeel.descriptors.length <= CVA_MAX_SELECTED.mouthfeel
  )
}

export const brewProblems = (brew: Pick<Brew, 'recipe' | 'brewedAt' | 'score' | 'tds' | 'cva'>): Problem[] => {
  const problems = recipeProblems(brew.recipe)
  if (Number.isNaN(Date.parse(brew.brewedAt))) problems.push('dateInvalid')
  if (brew.score !== null && ![1, 2, 3, 4, 5].includes(brew.score)) problems.push('scoreInvalid')
  if (brew.tds) {
    const { percent, beverageGrams } = brew.tds
    if (!isPositive(percent) || (beverageGrams !== null && !isPositive(beverageGrams))) problems.push('tdsInvalid')
  }
  if (brew.cva && !isCvaValid(brew.cva)) problems.push('cvaInvalid')
  return problems
}

export const beanProblems = ({ name, roastDate }: Pick<Bean, 'name' | 'roastDate'>): Problem[] => {
  const problems: Problem[] = []
  if (name.trim() === '') problems.push('nameRequired')
  const isDay = roastDate === null || (/^\d{4}-\d\d-\d\d$/.test(roastDate) && !Number.isNaN(Date.parse(roastDate)))
  if (!isDay) problems.push('roastDateInvalid')
  return problems
}

export const assertValid = (problems: Problem[]): void => {
  if (problems.length > 0) throw new ValidationError(problems)
}
