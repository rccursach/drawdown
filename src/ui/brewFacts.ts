import type { Brew, CvaAssessment, Id, Pour, Recipe } from '@/domain/entities'
import { estimatedBeverageGrams, extractionYield } from '@/domain/extraction'
import { CVA_INTENSITY } from '@/domain/limits'
import type { Language } from '@/domain/preferences'
import { formatRatio } from '@/domain/recipe'
import { CVA_ATTRIBUTES } from './components/cvaAttributes'
import { formatDose, formatDuration, formatNumber } from './format'
import { i18n } from './i18n'

/** What a brew says, in the language of the app. For the brew page and for "Copy as text". */
const { t, locale } = i18n.global
const number = (value: number, digits = 1) => formatNumber(value, locale.value as Language, digits)

export type NameOf = (id: Id | null) => string | null

export const recipeFacts = (recipe: Recipe, nameOf: NameOf) => {
  const { grind, temperature } = recipe
  const accessories = recipe.accessoryIds.map(nameOf).filter(Boolean).join(', ')
  const setting = grind.setting && `${grind.setting} ${t(`recipe.${grind.unit}`)}`
  return [
    { label: t('brews.method'), value: nameOf(recipe.methodId) },
    { label: t('brews.filter'), value: nameOf(recipe.filterId) },
    ...(accessories ? [{ label: t('brews.accessories'), value: accessories }] : []),
    { label: t('recipe.grinder'), value: [nameOf(grind.grinderId), setting].filter(Boolean).join(', ') },
    { label: t('recipe.temperature'), value: `${temperature.celsius} °C` },
    { label: t('brews.dose'), value: formatDose(recipe.coffeeGrams, recipe.waterGrams, locale.value as Language) },
    { label: t('brews.ratio'), value: formatRatio(recipe.coffeeGrams, recipe.waterGrams) },
    { label: t('brews.totalTime'), value: formatDuration(recipe.totalSeconds) },
  ]
}

/** "Circular · Turbulence: medium", or the flow rate and note of an advanced pour. */
export const pourTechnique = ({ technique, turbulence }: Pour) => {
  const how =
    technique.mode === 'simple'
      ? t(`pours.${technique.type}`)
      : [technique.gramsPerSecond && `${number(technique.gramsPerSecond)} g/s`, technique.note]
          .filter(Boolean)
          .join(', ') || t('common.none')
  return `${how} · ${t('pours.turbulence')}: ${t(`pours.${turbulence}`).toLowerCase()}`
}

export const waterFacts = ({ water }: Recipe) => {
  if (!water) return null
  const minerals = water.ppm === null ? '' : `${number(water.ppm)} ppm`
  return { notes: water.notes, text: [water.name, minerals].filter(Boolean).join(', ') }
}

export const tdsFacts = ({ recipe, tds }: Pick<Brew, 'recipe' | 'tds'>) => {
  if (!tds) return null
  const result = extractionYield(recipe, tds)
  const weight = tds.beverageGrams ?? estimatedBeverageGrams(recipe.coffeeGrams, recipe.waterGrams)
  return {
    percent: `${number(tds.percent, 2)}%`,
    yield: result === null ? t('common.none') : `${number(result)}%`,
    beverage: `${number(weight)} g${tds.beverageGrams === null ? ` (${t('tds.estimate')})` : ''}`,
  }
}

/** Only the attributes that say something. */
export const cvaFacts = (cva: CvaAssessment | null) => {
  if (!cva) return []
  const descriptors = {
    aroma: cva.aroma.descriptors.map((option) => t(`olfactory.${option}`)),
    flavor: [
      ...cva.flavor.descriptors.map((option) => t(`olfactory.${option}`)),
      ...cva.flavor.mainTastes.map((option) => t(`mainTastes.${option}`)),
    ],
    acidity: [],
    sweetness: [],
    mouthfeel: cva.mouthfeel.descriptors.map((option) => t(`mouthfeel.${option}`)),
  }
  return CVA_ATTRIBUTES.map((key) => ({
    key,
    notes: cva[key].notes,
    intensity: cva[key].intensity === null ? null : `${cva[key].intensity}/${CVA_INTENSITY.max}`,
    descriptors: descriptors[key].join(', '),
  })).filter(({ intensity, notes, descriptors }) => intensity !== null || notes || descriptors)
}
