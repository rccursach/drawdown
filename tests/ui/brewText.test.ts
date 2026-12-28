import { afterEach, expect, it } from 'vitest'
import { createEmptyCva } from '@/domain/cva'
import type { Bean, Brew } from '@/domain/entities'
import { createBaseRecipe } from '@/domain/recipe'
import { brewText } from '@/ui/brewText'
import { formatDateTime } from '@/ui/format'
import { i18n } from '@/ui/i18n'

const at = '2026-12-27T10:05:00.000Z'
const stamps = { createdAt: at, updatedAt: at }
const bean: Bean = { ...stamps, id: 'bean', name: 'Las Flores', roasterId: 'SEY', varietyId: null, processId: 'Washed', roastDate: '2026-12-01' }
const cva = createEmptyCva()
cva.acidity = { intensity: 11, notes: 'sharp' }
cva.aroma.descriptors = ['floral']
const base = createBaseRecipe()
const brew: Brew = {
  ...stamps,
  id: 'brew',
  beanId: 'bean',
  brewedAt: at,
  recipe: {
    ...base,
    methodId: 'Orea O1',
    accessoryIds: ['Melodrip'],
    grind: { grinderId: 'Mill', setting: '4.5', unit: 'turns' },
    coffeeGrams: 18.5,
    water: { name: 'Volvic', ppm: 130, notes: '' },
    pours: [base.pours[0]!, { ...base.pours[1]!, technique: { mode: 'advanced', gramsPerSecond: 4.5, note: 'low kettle' } }],
    instructions: 'Stir 4 times.\nOpen at 2:00.',
  },
  notes: 'Sour, thin',
  score: 2,
  tds: { percent: 1.25, beverageGrams: null },
  cva,
}
const text = (includeBean = true, includeTasting = true) =>
  brewText(brew, bean, (id) => id, { includeBean, includeTasting })
afterEach(() => void (i18n.global.locale.value = 'en'))

it('writes a brew as text, without its empty values', () => {
  expect(text()).toBe(`Bean: Las Flores
Roaster: SEY
Process: Washed
Roast date: Dec 1, 2026
Date: ${formatDateTime(at, 'en')}

Method: Orea O1
Accessories: Melodrip
Grinder: Mill, 4.5 turns
Temperature: 90 °C
Dose: 18.5 g : 300 g
Ratio: 1:16.2
Total time: 3:00
Water: Volvic, 130 ppm

Pours:
0:00 → 60 g (adds 60 g) · Circular · Turbulence: medium
0:45 → 140 g (adds 80 g) · 4.5 g/s, low kettle · Turbulence: medium

Instructions:
Stir 4 times.
Open at 2:00.

Score: 2/5, Not good
Tasting notes:
Sour, thin

TDS: 1.25%
Extraction yield: 17.8%
Beverage weight: 263 g (estimate)

Aroma: Floral
Acidity intensity: 11/15 · sharp`)
})

it('leaves out the bean and the tasting when asked to', () => {
  const short = text(false, false)
  expect(short).toMatch(/^Date: [^]*Open at 2:00\.$/)
  expect(short).not.toMatch(/Las Flores|SEY|Sour|TDS|Acidity/)
})

it('is written in the language of the app', () => {
  i18n.global.locale.value = 'es'
  expect(text()).toContain('Molinillo: Mill, 4.5 vueltas')
  expect(text()).toContain('0:45 → 140 g (agrega 80 g) · 4,5 g/s, low kettle · Turbulencia: media')
})
