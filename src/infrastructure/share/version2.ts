import type { Water } from '@/domain/entities'
import type { SharedBrew } from '@/domain/sharing'
import { nullable, number, text, type Check } from '../checks'
import { encodeVersion1, fields, parseVersion1 } from './version1'

/**
 * Share format, version 2: the four values of version 1, then the water.
 * FROZEN once released, like version 1. To change anything, add version3.ts.
 */
export const encodeVersion2 = (brew: SharedBrew): unknown[] => {
  const { water } = brew.recipe
  return [...encodeVersion1(brew), water && [water.name, water.ppm, water.notes]]
}

const water: Check<Water> = (value) => {
  const [name, ppm, notes] = fields(value, 3)
  return { name: text(name), ppm: nullable(number)(ppm), notes: text(notes) }
}

export const parseVersion2: Check<SharedBrew> = (value) => {
  const values = fields(value, 5)
  const brew = parseVersion1(values.slice(0, 4))
  return { ...brew, recipe: { ...brew.recipe, water: nullable(water)(values[4]) } }
}
