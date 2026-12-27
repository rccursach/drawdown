import { describe, expect, it } from 'vitest'
import { createEmptyCva, cvaOrNull } from '@/domain/cva'
import { extractionYield } from '@/domain/extraction'
import { addedGrams, createBaseRecipe, formatRatio, pourWarnings } from '@/domain/recipe'
import { brewProblems, recipeProblems } from '@/domain/validation'

describe('ratio', () => {
  it.each([
    [20, 300, '1:15'],
    [18, 280, '1:15.6'],
    [20, 310, '1:15.5'],
    [0, 300, null],
  ])('%s g of coffee and %s g of water is %s', (coffee, water, expected) => {
    expect(formatRatio(coffee, water)).toBe(expected)
  })
})

describe('base recipe', () => {
  it('has the agreed pours', () => {
    const { pours } = createBaseRecipe()
    expect(pours.map((pour) => pour.targetGrams)).toEqual([60, 140, 220, 300])
    expect(pours.map((pour) => pour.startSeconds)).toEqual([0, 45, 90, 135])
    expect(addedGrams(pours)).toEqual([60, 80, 80, 80])
  })

  it('is valid, has no warnings and is a fresh copy each time', () => {
    const recipe = createBaseRecipe()
    expect(recipeProblems(recipe)).toEqual([])
    expect(pourWarnings(recipe)).toEqual([])
    recipe.pours.pop()
    expect(createBaseRecipe().pours).toHaveLength(4)
  })
})

describe('pour warnings', () => {
  it('warns when the dose changes and the pours do not', () => {
    const recipe = { ...createBaseRecipe(), waterGrams: 360 }
    expect(pourWarnings(recipe)).toEqual([{ type: 'lastTargetDiffersFromWater' }])
    expect(recipe.pours.map((pour) => pour.targetGrams)).toEqual([60, 140, 220, 300])
  })

  it('points at the pour that is out of order or too late', () => {
    const recipe = createBaseRecipe()
    recipe.pours[1]!.targetGrams = 60
    recipe.pours[2]!.startSeconds = 45
    recipe.pours[3]!.startSeconds = 181
    expect(pourWarnings(recipe)).toEqual([
      { type: 'targetNotHigher', pourIndex: 1 },
      { type: 'startNotLater', pourIndex: 2 },
      { type: 'startAfterEnd', pourIndex: 3 },
    ])
  })
})

describe('extraction yield', () => {
  const recipe = { coffeeGrams: 20, waterGrams: 300 }

  it('estimates the beverage weight', () => {
    expect(extractionYield(recipe, { percent: 1.5, beverageGrams: null })).toBeCloseTo(19.5)
  })

  it('uses the measured weight when there is one', () => {
    expect(extractionYield(recipe, { percent: 1.5, beverageGrams: 250 })).toBeCloseTo(18.75)
  })

  it('has no value without coffee', () => {
    expect(extractionYield({ ...recipe, coffeeGrams: 0 }, { percent: 1.5, beverageGrams: null })).toBeNull()
  })
})

describe('validation', () => {
  it('accepts any water, and rejects a ppm that is not a number', () => {
    const withPpm = (ppm: number | null) => recipeProblems({ ...createBaseRecipe(), water: { name: '', ppm, notes: '' } })
    expect([null, 0, 82.5].flatMap(withPpm)).toEqual([])
    expect(withPpm(NaN)).toEqual(['mineralsInvalid'])
    expect(withPpm(-1)).toEqual(['mineralsInvalid'])
  })

  const brew = () => ({ recipe: createBaseRecipe(), brewedAt: '2026-12-27T10:00:00Z', score: null, tds: null, cva: null })
  const attribute = { intensity: null, notes: '' }
  const cva = {
    aroma: { ...attribute, descriptors: [] },
    flavor: { ...attribute, descriptors: [], mainTastes: [] },
    acidity: attribute,
    sweetness: attribute,
    mouthfeel: { ...attribute, descriptors: [] },
  }

  it('accepts a brew without tasting data, and untouched CVA sliders', () => {
    expect(brewProblems(brew())).toEqual([])
    expect(brewProblems({ ...brew(), cva })).toEqual([])
  })

  it('rejects an empty recipe', () => {
    const recipe = { ...createBaseRecipe(), coffeeGrams: 0, waterGrams: NaN, totalSeconds: 0, pours: [] }
    expect(recipeProblems(recipe)).toEqual(['coffeeInvalid', 'waterInvalid', 'totalTimeInvalid', 'pourRequired'])
  })

  it('checks temperature against its mode', () => {
    const recipe = createBaseRecipe()
    expect(recipeProblems({ ...recipe, temperature: { mode: 'cold', celsius: 90 } })).toEqual(['temperatureInvalid'])
    expect(recipeProblems({ ...recipe, temperature: { mode: 'cold', celsius: 25 } })).toEqual([])
  })

  it('enforces CVA limits', () => {
    const tooMany = { ...cva, flavor: { ...cva.flavor, mainTastes: ['sweet', 'sour', 'bitter'] as const } }
    expect(brewProblems({ ...brew(), cva: { ...tooMany, flavor: { ...tooMany.flavor, mainTastes: [...tooMany.flavor.mainTastes] } } })).toEqual(['cvaInvalid'])
    expect(brewProblems({ ...brew(), cva: { ...cva, acidity: { intensity: 16, notes: '' } } })).toEqual(['cvaInvalid'])
  })
})

describe('CVA assessment', () => {
  it('is stored as nothing when nothing was filled in', () => {
    expect(cvaOrNull(createEmptyCva())).toBeNull()
  })

  it('is kept for a single value, even an intensity of zero', () => {
    const zero = { ...createEmptyCva(), acidity: { intensity: 0, notes: '' } }
    expect(cvaOrNull(zero)).toBe(zero)
    const taste = createEmptyCva()
    taste.flavor.mainTastes.push('bitter')
    expect(cvaOrNull(taste)).toBe(taste)
  })
})
