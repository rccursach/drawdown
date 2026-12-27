import { UnreadableError } from '@/application/errors'
import { BUILT_IN_OPTIONS } from '@/domain/catalog/builtInOptions'
import type {
  CvaAttribute,
  Grind,
  MainTaste,
  MouthfeelDescriptor,
  OlfactoryDescriptor,
  OptionKind,
  Pour,
  PourType,
  Temperature,
  Turbulence,
} from '@/domain/entities'
import type { SharedBean, SharedBrew, SharedOption, SharedTasting } from '@/domain/sharing'
import { damaged, filledText, integer, list, nullable, number, text, type Check } from '../checks'

/**
 * Share format, version 1. FROZEN once released: links in the wild depend on
 * the order of every field and of every list below. To change anything, add
 * version2.ts and keep this file. That is also why these lists are written out
 * here and not taken from the domain, where their order is free to change.
 */
export const CODES = {
  temperature: ['hot', 'cold'] as const satisfies readonly Temperature['mode'][],
  unit: ['clicks', 'dial', 'turns'] as const satisfies readonly Grind['unit'][],
  turbulence: ['low', 'medium', 'high'] as const satisfies readonly Turbulence[],
  pourType: ['circular', 'center', 'zigzag'] as const satisfies readonly PourType[],
  olfactory: [
    'floral', 'fruity', 'berry', 'driedFruit', 'citrusFruit', 'sourFermented', 'sour', 'fermented',
    'greenVegetative', 'roasted', 'cereal', 'burnt', 'tobacco', 'nuttyCocoa', 'nutty', 'cocoa', 'spice',
    'sweet', 'vanilla', 'brownSugar', 'other', 'chemical', 'mustyEarthy', 'woody',
  ] as const satisfies readonly OlfactoryDescriptor[],
  mainTaste: ['salty', 'sour', 'sweet', 'bitter', 'umami'] as const satisfies readonly MainTaste[],
  mouthfeel: ['rough', 'oily', 'smooth', 'mouthDrying', 'metallic'] as const satisfies readonly MouthfeelDescriptor[],
}

const DAY = 86_400_000

export const encodeOption = (option: SharedOption | null): unknown => {
  if (option === null) return null
  if ('shareCode' in option) return option.shareCode
  return option.brand === null ? option.name : [option.name, encodeOption(option.brand)]
}

const encodeBean = ({ name, roaster, variety, process, roastDate }: SharedBean) => [
  name,
  encodeOption(roaster),
  encodeOption(variety),
  encodeOption(process),
  roastDate === null ? null : Date.parse(roastDate) / DAY,
]

/** Four values for a simple pour, five for an advanced one. */
const encodePour = ({ targetGrams, startSeconds, turbulence, technique }: Pour) => [
  targetGrams,
  startSeconds,
  CODES.turbulence.indexOf(turbulence),
  ...(technique.mode === 'simple'
    ? [CODES.pourType.indexOf(technique.type)]
    : [technique.gramsPerSecond, technique.note]),
]

const encodeTasting = ({ notes, score, tds, cva }: SharedTasting) => {
  const attribute = ({ intensity, notes }: CvaAttribute) => [intensity, notes]
  const olfactory = (chosen: OlfactoryDescriptor[]) => chosen.map((option) => CODES.olfactory.indexOf(option))
  return [
    notes,
    score,
    tds && [tds.percent, tds.beverageGrams],
    cva && [
      [...attribute(cva.aroma), olfactory(cva.aroma.descriptors)],
      [
        ...attribute(cva.flavor),
        olfactory(cva.flavor.descriptors),
        cva.flavor.mainTastes.map((option) => CODES.mainTaste.indexOf(option)),
      ],
      attribute(cva.acidity),
      attribute(cva.sweetness),
      [...attribute(cva.mouthfeel), cva.mouthfeel.descriptors.map((option) => CODES.mouthfeel.indexOf(option))],
    ],
  ]
}

export const encodeVersion1 = ({ brewedAt, recipe, bean, tasting }: SharedBrew): unknown[] => [
  Math.floor(Date.parse(brewedAt) / 1000),
  [
    encodeOption(recipe.method),
    encodeOption(recipe.filter),
    encodeOption(recipe.grind.grinder),
    recipe.grind.setting,
    CODES.unit.indexOf(recipe.grind.unit),
    CODES.temperature.indexOf(recipe.temperature.mode),
    recipe.temperature.celsius,
    recipe.coffeeGrams,
    recipe.waterGrams,
    recipe.totalSeconds,
    recipe.pours.map(encodePour),
  ],
  bean && encodeBean(bean),
  tasting && encodeTasting(tasting),
]

const builtInKinds = new Map(BUILT_IN_OPTIONS.map(({ shareCode, kind }) => [shareCode, kind]))

export const fields = (value: unknown, ...counts: number[]): unknown[] =>
  Array.isArray(value) && counts.includes(value.length) ? value : damaged()

const code = <T>(values: readonly T[]): Check<T> => (value) => values[integer(value)] ?? damaged()

export const option = (kind: OptionKind): Check<SharedOption | null> => (value) => {
  if (value === null) return null
  if (typeof value === 'number') {
    const known = builtInKinds.get(value)
    // A code this version of the app has never heard of comes from a newer one.
    if (known === undefined && Number.isInteger(value) && value > 0) throw new UnreadableError('newer')
    return known === kind ? { shareCode: value } : damaged()
  }
  if (typeof value === 'string') return { name: filledText(value), brand: null }
  const [name, brand] = fields(value, 2)
  if (Array.isArray(brand)) return damaged()
  return { name: filledText(name), brand: option('brand')(brand) }
}

const pour: Check<Pour> = (value) => {
  const values = fields(value, 4, 5)
  const [targetGrams, startSeconds, turbulence, how, note] = values
  return {
    targetGrams: number(targetGrams),
    startSeconds: number(startSeconds),
    turbulence: code(CODES.turbulence)(turbulence),
    technique:
      values.length === 4
        ? { mode: 'simple', type: code(CODES.pourType)(how) }
        : { mode: 'advanced', gramsPerSecond: nullable(number)(how), note: text(note) },
  }
}

const bean: Check<SharedBean> = (value) => {
  const [name, roaster, variety, process, roastDay] = fields(value, 5)
  return {
    name: filledText(name),
    roaster: option('roaster')(roaster),
    variety: option('variety')(variety),
    process: option('process')(process),
    roastDate: roastDay === null ? null : new Date(integer(roastDay) * DAY).toISOString().slice(0, 10),
  }
}

const tasting: Check<SharedTasting> = (value) => {
  const [notes, score, tds, cva] = fields(value, 4)
  const attribute = ([intensity, notes]: unknown[]) => ({
    intensity: nullable(integer)(intensity),
    notes: text(notes),
  })
  return {
    notes: text(notes),
    score: nullable(integer)(score),
    tds: nullable((value) => {
      const [percent, beverageGrams] = fields(value, 2)
      return { percent: number(percent), beverageGrams: nullable(number)(beverageGrams) }
    })(tds),
    cva: nullable((value) => {
      const attributes = fields(value, 5)
      const aroma = fields(attributes[0], 3)
      const flavor = fields(attributes[1], 4)
      const mouthfeel = fields(attributes[4], 3)
      return {
        aroma: { ...attribute(aroma), descriptors: list(code(CODES.olfactory))(aroma[2]) },
        flavor: {
          ...attribute(flavor),
          descriptors: list(code(CODES.olfactory))(flavor[2]),
          mainTastes: list(code(CODES.mainTaste))(flavor[3]),
        },
        acidity: attribute(fields(attributes[2], 2)),
        sweetness: attribute(fields(attributes[3], 2)),
        mouthfeel: { ...attribute(mouthfeel), descriptors: list(code(CODES.mouthfeel))(mouthfeel[2]) },
      }
    })(cva),
  }
}

export const parseVersion1: Check<SharedBrew> = (value) => {
  const [brewedAt, recipeValues, beanValues, tastingValues] = fields(value, 4)
  const [method, filter, grinder, setting, unit, mode, celsius, coffee, water, total, pours] = fields(recipeValues, 11)
  return {
    brewedAt: new Date(integer(brewedAt) * 1000).toISOString(),
    recipe: {
      method: option('method')(method),
      filter: option('filter')(filter),
      accessories: [], // Added in version 3.
      grind: { grinder: option('grinder')(grinder), setting: text(setting), unit: code(CODES.unit)(unit) },
      temperature: { mode: code(CODES.temperature)(mode), celsius: number(celsius) },
      coffeeGrams: number(coffee),
      waterGrams: number(water),
      water: null, // Added in version 2.
      totalSeconds: number(total),
      pours: list(pour)(pours),
      instructions: '', // Added in version 4.
    },
    bean: nullable(bean)(beanValues),
    tasting: nullable(tasting)(tastingValues),
  }
}
