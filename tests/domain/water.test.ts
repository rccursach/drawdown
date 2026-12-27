import { expect, it } from 'vitest'
import { createEmptyWater, waterOrNull } from '@/domain/water'

it('stores water only when something was filled in', () => {
  expect(waterOrNull(createEmptyWater())).toBeNull()
  expect(waterOrNull({ name: ' ', ppm: null, notes: '' })).toBeNull()
  expect(waterOrNull({ name: ' Volvic ', ppm: null, notes: '' })).toEqual({ name: 'Volvic', ppm: null, notes: '' })
  expect(waterOrNull({ name: '', ppm: 0, notes: '' })).toEqual({ name: '', ppm: 0, notes: '' })
  expect(waterOrNull({ name: '', ppm: null, notes: 'Tap' })).toEqual({ name: '', ppm: null, notes: 'Tap' })
})
