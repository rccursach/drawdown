import type { Bean, Brew } from '@/domain/entities'
import type { Language } from '@/domain/preferences'
import { addedGrams } from '@/domain/recipe'
import type { ShareChoices } from '@/domain/sharing'
import { cvaFacts, pourTechnique, recipeFacts, tdsFacts, waterFacts, type NameOf } from './brewFacts'
import { formatDateTime, formatDay, formatDuration, formatNumber } from './format'
import { i18n } from './i18n'

const { t, locale } = i18n.global

const line = (label: string, value: string | null | undefined) => (value ? `${label}: ${value}` : null)
const block = (label: string, text: string) => (text ? `${label}:\n${text}` : null)
const lines = (...items: (string | null)[]) => items.filter(Boolean).join('\n')

/** A brew as plain text, for people and AI assistants. Leaves out whatever is empty. Cannot be imported. */
export const brewText = (
  brew: Brew,
  bean: Bean,
  nameOf: NameOf,
  { includeBean, includeTasting }: ShareChoices,
): string => {
  const language = locale.value as Language
  const { recipe } = brew
  const added = addedGrams(recipe.pours)
  const water = waterFacts(recipe)
  const tds = tdsFacts(brew)
  const grams = (value: number) => formatNumber(value, language)

  return [
    lines(
      ...(includeBean
        ? [
            line(t('share.bean'), bean.name),
            line(t('beans.roaster'), nameOf(bean.roasterId)),
            line(t('beans.variety'), nameOf(bean.varietyId)),
            line(t('beans.process'), nameOf(bean.processId)),
            line(t('beans.roastDate'), bean.roastDate && formatDay(bean.roastDate, language)),
          ]
        : []),
      line(t('brews.date'), formatDateTime(brew.brewedAt, language)),
    ),
    lines(
      ...recipeFacts(recipe, nameOf).map(({ label, value }) => line(label, value)),
      line(t('recipe.water'), water?.text),
      line(t('water.notes'), water?.notes),
    ),
    lines(
      `${t('pours.title')}:`,
      ...recipe.pours.map(
        (pour, index) =>
          `${formatDuration(pour.startSeconds)} → ${grams(pour.targetGrams)} g (${t('pours.adds', { grams: grams(added[index] ?? 0) })}) · ${pourTechnique(pour)}`,
      ),
    ),
    block(t('recipe.instructions'), recipe.instructions),
    ...(includeTasting
      ? [
          lines(
            line(t('brews.score'), brew.score && `${t('score.of', { n: brew.score })}, ${t(`score.${brew.score}`)}`),
            block(t('brews.notes'), brew.notes),
          ),
          tds &&
            lines(
              line(t('tds.tds'), tds.percent),
              line(t('tds.yield'), tds.yield),
              line(t('tds.beverage'), tds.beverage),
            ),
          lines(
            ...cvaFacts(brew.cva).map(({ key, intensity, descriptors, notes }) => {
              const name = t(`cva.${key}`)
              // Says "intensity", so that nobody takes 11/15 for a grade.
              const label = intensity === null ? name : t('cva.intensityOf', { name })
              return line(label, [intensity, descriptors, notes].filter(Boolean).join(' · '))
            }),
          ),
        ]
      : []),
  ]
    .filter(Boolean)
    .join('\n\n')
    .replaceAll('\u00a0', ' ')
}
