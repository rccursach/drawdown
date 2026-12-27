import type { SharedBrew } from '@/domain/sharing'
import { text, type Check } from '../checks'
import { fields } from './version1'
import { encodeVersion3, parseVersion3 } from './version3'

/**
 * Share format, version 4: the six values of version 3, then the instructions.
 * FROZEN once released, like the others. To change anything, add version5.ts.
 */
export const encodeVersion4 = (brew: SharedBrew): unknown => [...encodeVersion3(brew), brew.recipe.instructions]

export const parseVersion4: Check<SharedBrew> = (value) => {
  const values = fields(value, 7)
  const brew = parseVersion3(values.slice(0, 6))
  return { ...brew, recipe: { ...brew.recipe, instructions: text(values[6]) } }
}
