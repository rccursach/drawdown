import { UnreadableError } from '@/application/errors'
import type { Backup, BackupFormat } from '@/application/ports'
import {
  GEAR_KINDS,
  MAIN_TASTES,
  MOUTHFEEL_DESCRIPTORS,
  OLFACTORY_GROUPS,
  type Bean,
  type Brew,
  type CatalogOption,
  type CvaAssessment,
  type Favorite,
  type OlfactoryDescriptor,
  type OptionKind,
  type Pour,
  type Recipe,
  type Water,
} from '@/domain/entities'
import { COLOR_MODES, LANGUAGES, type Preferences } from '@/domain/preferences'
import { damaged, filledText, flag, instant, integer, list, nullable, number, oneOf, reading, record, text, type Check } from './checks'

const APP = 'drawdown'
/** Recipes gained water in version 2, accessories in 3 and instructions in 4. Older files still open. */
const VERSION = 4

const KINDS: readonly OptionKind[] = ['roaster', 'variety', 'process', 'brand', ...GEAR_KINDS]
const FAVORITES: readonly Favorite[] = ['auto', 'starred', 'unstarred']
const OLFACTORY: readonly OlfactoryDescriptor[] = OLFACTORY_GROUPS.flat()

const id = nullable(filledText)

const pour: Check<Pour> = (value) => {
  const { targetGrams, startSeconds, turbulence, technique } = record(value)
  const how = record(technique)
  return {
    targetGrams: number(targetGrams),
    startSeconds: number(startSeconds),
    turbulence: oneOf(['low', 'medium', 'high'])(turbulence),
    technique:
      oneOf(['simple', 'advanced'])(how.mode) === 'simple'
        ? { mode: 'simple', type: oneOf(['circular', 'center', 'zigzag'])(how.type) }
        : { mode: 'advanced', gramsPerSecond: nullable(number)(how.gramsPerSecond), note: text(how.note) },
  }
}

const water: Check<Water> = (value) => {
  const { name, ppm, notes } = record(value)
  return { name: text(name), ppm: nullable(number)(ppm), notes: text(notes) }
}

const recipe: Check<Recipe> = (value) => {
  const fields = record(value)
  const temperature = record(fields.temperature)
  const grind = record(fields.grind)
  return {
    methodId: id(fields.methodId),
    filterId: id(fields.filterId),
    accessoryIds: list(filledText)(fields.accessoryIds ?? []),
    temperature: { mode: oneOf(['hot', 'cold'])(temperature.mode), celsius: number(temperature.celsius) },
    grind: {
      grinderId: id(grind.grinderId),
      setting: text(grind.setting),
      unit: oneOf(['clicks', 'dial', 'turns'])(grind.unit),
    },
    coffeeGrams: number(fields.coffeeGrams),
    waterGrams: number(fields.waterGrams),
    water: nullable(water)(fields.water ?? null),
    totalSeconds: number(fields.totalSeconds),
    pours: list(pour)(fields.pours),
    instructions: text(fields.instructions ?? ''),
  }
}

const cva: Check<CvaAssessment> = (value) => {
  const fields = record(value)
  const attribute = (key: string) => {
    const { intensity, notes } = record(fields[key])
    return { intensity: nullable(integer)(intensity), notes: text(notes) }
  }
  const chosen = <T extends string>(key: string, field: string, values: readonly T[]) =>
    list(oneOf(values))(record(fields[key])[field])
  return {
    aroma: { ...attribute('aroma'), descriptors: chosen('aroma', 'descriptors', OLFACTORY) },
    flavor: {
      ...attribute('flavor'),
      descriptors: chosen('flavor', 'descriptors', OLFACTORY),
      mainTastes: chosen('flavor', 'mainTastes', MAIN_TASTES),
    },
    acidity: attribute('acidity'),
    sweetness: attribute('sweetness'),
    mouthfeel: { ...attribute('mouthfeel'), descriptors: chosen('mouthfeel', 'descriptors', MOUTHFEEL_DESCRIPTORS) },
  }
}

const timestamps = ({ createdAt, updatedAt }: Record<string, unknown>) => ({
  createdAt: instant(createdAt),
  updatedAt: instant(updatedAt),
})

const bean: Check<Bean> = (value) => {
  const fields = record(value)
  return {
    id: filledText(fields.id),
    name: text(fields.name),
    roasterId: id(fields.roasterId),
    varietyId: id(fields.varietyId),
    processId: id(fields.processId),
    roastDate: nullable(text)(fields.roastDate),
    ...timestamps(fields),
  }
}

const brew: Check<Brew> = (value) => {
  const fields = record(value)
  return {
    id: filledText(fields.id),
    beanId: filledText(fields.beanId),
    brewedAt: text(fields.brewedAt),
    recipe: recipe(fields.recipe),
    notes: text(fields.notes),
    // The range is checked with the other brew rules.
    score: nullable(integer)(fields.score) as Brew['score'],
    tds: nullable((tds) => {
      const { percent, beverageGrams } = record(tds)
      return { percent: number(percent), beverageGrams: nullable(number)(beverageGrams) }
    })(fields.tds),
    cva: nullable(cva)(fields.cva),
    ...timestamps(fields),
  }
}

const option: Check<CatalogOption> = (value) => {
  const fields = record(value)
  const optionId = filledText(fields.id)
  if (optionId.startsWith('builtin-')) damaged()
  return {
    id: optionId,
    kind: oneOf(KINDS)(fields.kind),
    name: filledText(fields.name),
    brandId: id(fields.brandId),
    builtIn: false,
    shareCode: null,
    favorite: 'auto',
  }
}

const preferences: Check<Preferences> = (value) => {
  const fields = record(value)
  return {
    colorMode: oneOf(COLOR_MODES)(fields.colorMode),
    language: oneOf(LANGUAGES)(fields.language),
    alwaysShowAdvanced: flag(fields.alwaysShowAdvanced),
  }
}

/** Readable JSON, so that a backup can be opened or repaired by hand. */
export const jsonBackupFormat: BackupFormat = {
  encode: ({ exportedAt, preferences, beans, brews, customOptions, favorites, template }) =>
    JSON.stringify(
      {
        app: APP,
        formatVersion: VERSION,
        exportedAt,
        settings: preferences,
        beans,
        brews,
        catalog: {
          added: customOptions.map(({ id, kind, name, brandId }) => ({ id, kind, name, brandId })),
          favorites: Object.fromEntries(favorites),
        },
        template,
      },
      null,
      2,
    ),

  decode: (source) =>
    reading((): Backup => {
      const file = record(JSON.parse(source))
      if (file.app !== APP) damaged()
      if (integer(file.formatVersion) > VERSION) throw new UnreadableError('newer')
      if (integer(file.formatVersion) < 1) damaged()
      const catalog = record(file.catalog)
      return {
        exportedAt: instant(file.exportedAt),
        preferences: preferences(file.settings),
        beans: list(bean)(file.beans),
        brews: list(brew)(file.brews),
        customOptions: list(option)(catalog.added),
        favorites: new Map(
          Object.entries(record(catalog.favorites)).map(([key, value]) => [key, oneOf(FAVORITES)(value)]),
        ),
        template: nullable(recipe)(file.template),
      }
    }),
}
