import type { SharedBrew, SharedOption } from '@/domain/sharing'
import { damaged, list, type Check } from '../checks'
import { encodeOption, fields, option } from './version1'
import { encodeVersion2, parseVersion2 } from './version2'

/**
 * Share format, version 3: the five values of version 2, then the accessories.
 * FROZEN once released, like the others. To change anything, add version4.ts.
 */
export const encodeVersion3 = (brew: SharedBrew): unknown[] => [
  ...encodeVersion2(brew),
  brew.recipe.accessories.map(encodeOption),
]

const accessory: Check<SharedOption> = (value) => option('accessory')(value) ?? damaged()

export const parseVersion3: Check<SharedBrew> = (value) => {
  const values = fields(value, 6)
  const brew = parseVersion2(values.slice(0, 5))
  return { ...brew, recipe: { ...brew.recipe, accessories: list(accessory)(values[5]) } }
}
