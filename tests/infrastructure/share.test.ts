import { encode } from '@msgpack/msgpack'
import { describe, expect, it } from 'vitest'
import { UnreadableError } from '@/application/errors'
import { MAIN_TASTES, MOUTHFEEL_DESCRIPTORS, OLFACTORY_GROUPS } from '@/domain/entities'
import { deflate, toBase64Url } from '@/infrastructure/share/bytes'
import { shareCodec } from '@/infrastructure/share/codec'
import { CODES, encodeVersion1 } from '@/infrastructure/share/version1'
import { FULL, SMALL } from './samples'

/** Links as they exist in the wild. NEVER change these: if one fails, old links have stopped working. */
const VERSION_1_LINKS = {
  fullCompressed: 'Bm3Iu2-Dh0tlnmV9M2hiQWJBapPCoYc7hjY8a5ioYGDFOWuKbmZOzwiM_NzU3MSV1sYmeKROj5GkHfQYwOPPrzNLJU3QZmJimnvmly3DaQQoivjo4J79cobggsygxZ-qZX1GMBxZMXeeTWKzglpNflFqs8GjG1MXBrpFn-RecFe44G2gy5aa_TWZuukJxUbJthUJ-XmpRUX6RbWJOalGJhqGmHVdweWpqiY5CMRKlkJiXopCck5qYp6OQk5mdqpAIFc8vSsxLT2WZdNr-uzEYnLkydTLHcq_E4tzMvNRJDOJTDiyYyDKJkWUSwxK3nMSSSfwLJrMvmMTEAgA',
  fullPlain: 'AlM5rMOGlm80D6JKxUGFwZXIg4oCcw7HigJ0gMDIBkqRNaWxsqEhvbWVtYWRlozQuNQIBGctALwAAAAAAAMz6zKWTlC0AAgKVzPotAMtAGgAAAAAAAKtTbG93IHNwaXJhbJXM-loBwKCVrkxhcyBGbG9yZXMg4piVo1NFWc0PoM0TiM1RNJTZTzxpbWcgc3JjPXggb25lcnJvcj1hbGVydCgxKT4KU3dlZXQsIHN3ZWV0LCBzd2VldCBhbmQgY2xlYW4sIGxpa2UgYSBzd2VldCBvcmFuZ2UEkss_9zMzMzMzM8zUlZMIp0phc21pbmWSABeUwKCRBJIBBJIApEZsYXSSD6CTB6CSAgQ',
  small: 'AlM5pVzWlm8DAzQu4ojI1AABaFM0BLMy0kZTNASwAAQDAwA',
}

const link = (content: unknown, prefix = 'A') => prefix + toBase64Url(encode(content))
/** The content of a valid link, with one value changed. */
const changed = (path: number[], value: unknown) => {
  const content = structuredClone(encodeVersion1(FULL)) as unknown[]
  const parent = path.slice(0, -1).reduce<unknown[]>((at, index) => at[index] as unknown[], content)
  parent[path.at(-1)!] = value
  return link(content)
}
const reasonFor = (data: string) =>
  shareCodec.decode(data).then(
    () => 'opened',
    (error) => (error instanceof UnreadableError ? error.reason : error),
  )

describe('share links, version 1', () => {
  it('open with exactly the expected values, compressed or not', async () => {
    expect(await shareCodec.decode(VERSION_1_LINKS.fullCompressed)).toEqual(FULL)
    expect(await shareCodec.decode(VERSION_1_LINKS.fullPlain)).toEqual(FULL)
    expect(await shareCodec.decode(VERSION_1_LINKS.small)).toEqual(SMALL)
  })

  it('are written in the same format, compressed only when that is shorter', async () => {
    expect(link(encodeVersion1(FULL))).toBe(VERSION_1_LINKS.fullPlain)
    const full = await shareCodec.encode(FULL)
    expect(full[0]).toBe('B')
    expect(full.length).toBeLessThan(VERSION_1_LINKS.fullPlain.length)
    expect(await shareCodec.encode(SMALL)).toBe(VERSION_1_LINKS.small)
  })

  it('have a code for every choice in the app', () => {
    expect([...CODES.olfactory].sort()).toEqual([...OLFACTORY_GROUPS.flat()].sort())
    expect([...CODES.mainTaste].sort()).toEqual([...MAIN_TASTES].sort())
    expect([...CODES.mouthfeel].sort()).toEqual([...MOUTHFEEL_DESCRIPTORS].sort())
  })
})

describe('bad share links', () => {
  it('are damaged when cut short anywhere', async () => {
    for (const whole of Object.values(VERSION_1_LINKS)) {
      for (let length = 0; length < whole.length; length++) {
        expect(await reasonFor(whole.slice(0, length)), `first ${length} characters`).toBe('damaged')
      }
    }
  })

  it('never fail in an unexpected way when a character changes', async () => {
    for (const whole of [VERSION_1_LINKS.fullCompressed, VERSION_1_LINKS.fullPlain]) {
      for (let index = 1; index < whole.length; index++) {
        const mangled = whole.slice(0, index) + (whole[index] === 'x' ? 'y' : 'x') + whole.slice(index + 1)
        expect(['opened', 'damaged', 'newer']).toContain(await reasonFor(mangled))
      }
    }
  })

  it.each([
    ['text for a number', [1, 7], '15'],
    ['a number for text', [1, 3], 25],
    ['a choice that does not exist', [1, 4], 3],
    ['a filter sent as the method', [1, 0], 2000],
    ['a pour with too few values', [1, 10, 0], [45, 0, 2]],
    ['an extra value', [2], ['Bean', null, null, null, null, 1]],
    ['an empty bean name', [2, 0], ' '],
    ['a date out of range', [0], 1e15],
    ['an object', [2], { name: 'Bean' }],
  ])('are damaged by %s', async (_name, path, value) => {
    expect(await reasonFor(changed(path, value))).toBe('damaged')
  })

  it('ask for an update when they come from a newer version', async () => {
    expect(await reasonFor(link(encodeVersion1(SMALL), 'C'))).toBe('newer')
    expect(await reasonFor(changed([1, 0], 1999))).toBe('newer')
  })

  it('cannot fill the memory with a small link', async () => {
    const bomb = await deflate(encode('a'.repeat(5_000_000)))
    expect(await reasonFor('B' + toBase64Url(bomb))).toBe('damaged')
  })
})
