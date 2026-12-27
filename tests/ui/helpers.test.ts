import { describe, expect, it } from 'vitest'
import { createBaseRecipe, nextPour } from '@/domain/recipe'
import { formatDay, formatDuration, fromLocalInput, parseNumber, toLocalInput } from '@/ui/format'
import { matches } from '@/ui/search'
import { sortItems } from '@/ui/sorting'

describe('sorting', () => {
  it('keeps empty values last in both directions', () => {
    const sort = (direction: 'ascending' | 'descending') => sortItems(['b', null, 'Á', 'c'], (x) => x, direction, 'es')
    expect(sort('ascending')).toEqual(['Á', 'b', 'c', null])
    expect(sort('descending')).toEqual(['c', 'b', 'Á', null])
  })

  it('sorts numbers by value', () => {
    expect(sortItems([10, 9, 100], (x) => x, 'ascending', 'en')).toEqual([9, 10, 100])
  })
})

describe('formats', () => {
  it('shows durations', () => {
    expect([0, 45, 135, 600].map(formatDuration)).toEqual(['0:00', '0:45', '2:15', '10:00'])
  })
  it('accepts a decimal comma and rejects text', () => {
    expect(parseNumber('18,5')).toBe(18.5)
    expect(parseNumber('')).toBeNaN()
    expect(parseNumber('abc')).toBeNaN()
  })
  it('keeps the day of a date and the minute of a time', () => {
    expect(formatDay('2026-12-01', 'en')).toBe('Dec 1, 2026')
    expect(fromLocalInput(toLocalInput('2026-12-27T10:05:00.000Z'))).toBe('2026-12-27T10:05:00.000Z')
  })
})

it('searches in any order, ignoring case and accents', () => {
  expect(matches('CAFEC TH-1 / T-92 Light Roast 02', 't-92 cafec')).toBe(true)
  expect(matches('Mahlkönig EK43', 'mahlkonig')).toBe(true)
  expect(matches('Hario V60 NEO 02', 'neo 01')).toBe(false)
})

it('continues the rhythm when adding a pour', () => {
  const { pours } = createBaseRecipe()
  expect(nextPour(pours)).toMatchObject({ targetGrams: 380, startSeconds: 180 })
  expect(nextPour(pours.slice(0, 1))).toMatchObject({ targetGrams: 110, startSeconds: 45 })
})
