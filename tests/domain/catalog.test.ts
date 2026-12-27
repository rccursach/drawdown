import { describe, expect, it } from 'vitest'
import { BUILT_IN_OPTIONS, DEFAULT_GRINDER_ID } from '@/domain/catalog/builtInOptions'
import { displayName } from '@/domain/catalog/displayName'
import { GEAR_KINDS } from '@/domain/entities'
import { afterUse, splitByFavorite, toggled } from '@/domain/favorites'

const byId = new Map(BUILT_IN_OPTIONS.map((option) => [option.id, option]))
const names = BUILT_IN_OPTIONS.map((option) => displayName(option.id, byId))

describe('built-in catalog', () => {
  it('gives every option its own share code', () => {
    expect(new Set(BUILT_IN_OPTIONS.map((option) => option.shareCode)).size).toBe(BUILT_IN_OPTIONS.length)
  })

  it('lists no option twice within a kind', () => {
    const keys = BUILT_IN_OPTIONS.map((option) => `${option.kind} ${displayName(option.id, byId)}`)
    expect(keys.filter((key, index) => keys.indexOf(key) !== index)).toEqual([])
  })

  it('has an "Other" model for every brand of gear, and an "Other" brand', () => {
    for (const kind of GEAR_KINDS) {
      const gear = BUILT_IN_OPTIONS.filter((option) => option.kind === kind)
      const withOther = new Set(gear.filter((option) => option.name === 'Other').map((option) => option.brandId))
      expect(withOther).toEqual(new Set(gear.map((option) => option.brandId)))
      expect([...withOther].map((id) => byId.get(id!)?.name)).toContain('Other')
    }
  })

  it('shows gear with its brand', () => {
    expect(displayName(DEFAULT_GRINDER_ID, byId)).toBe('Comandante C40 MK4')
    expect(names).toEqual(expect.arrayContaining([
      'Hario V60 Acrylic 02',
      'Hario V60 NEO 02 Switch',
      'Hello World UFO V3',
      'CAFEC TH-1 / T-92 Light Roast 02',
      'CAFEC Tsubame Mill (TM-18)',
      'Orea V4 Fast Bottom',
      'Melodrip',
    ]))
    expect(displayName('gone', byId)).toBeNull()
  })

  // Released share links depend on these codes. If this fails, only a corrected
  // name or a brand new code is acceptable.
  it('keeps its share codes', () => {
    expect(BUILT_IN_OPTIONS.map((option) => `${option.shareCode} ${option.kind} ${displayName(option.id, byId)}`)).toMatchSnapshot()
  })
})

describe('favorites', () => {
  it('stars an option when used, unless it was unstarred by hand', () => {
    expect(afterUse('auto')).toBe('starred')
    expect(afterUse(toggled('starred'))).toBe('unstarred')
    expect(toggled('unstarred')).toBe('starred')
  })

  it('puts starred options first', () => {
    const [first, second] = BUILT_IN_OPTIONS
    const { starred, regular } = splitByFavorite([first!, { ...second!, favorite: 'starred' }])
    expect(starred.map((option) => option.id)).toEqual([second!.id])
    expect(regular.map((option) => option.id)).toEqual([first!.id])
  })
})
