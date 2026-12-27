import { encode } from '@msgpack/msgpack'
import { describe, expect, it } from 'vitest'
import { UnreadableError } from '@/application/errors'
import { MAIN_TASTES, MOUTHFEEL_DESCRIPTORS, OLFACTORY_GROUPS } from '@/domain/entities'
import { deflate, toBase64Url } from '@/infrastructure/share/bytes'
import { shareCodec } from '@/infrastructure/share/codec'
import { CODES, encodeVersion1 } from '@/infrastructure/share/version1'
import { encodeVersion2 } from '@/infrastructure/share/version2'
import { encodeVersion3 } from '@/infrastructure/share/version3'
import { encodeVersion4 } from '@/infrastructure/share/version4'
import { FULL, FULL_WITH_ACCESSORIES, FULL_WITH_INSTRUCTIONS, FULL_WITH_WATER, SMALL } from './samples'

/** Links as they exist in the wild. NEVER change these: if one fails, old links have stopped working. */
const VERSION_1_LINKS = {
  fullCompressed: 'Bm3Iu2-Dh0tlnmV9M2hiQWJBapPCoYc7hjY8a5ioYGDFOWuKbmZOzwiM_NzU3MSV1sYmeKROj5GkHfQYwOPPrzNLJU3QZmJimnvmly3DaQQoivjo4J79cobggsygxZ-qZX1GMBxZMXeeTWKzglpNflFqs8GjG1MXBrpFn-RecFe44G2gy5aa_TWZuukJxUbJthUJ-XmpRUX6RbWJOalGJhqGmHVdweWpqiY5CMRKlkJiXopCck5qYp6OQk5mdqpAIFc8vSsxLT2WZdNr-uzEYnLkydTLHcq_E4tzMvNRJDOJTDiyYyDKJkWUSwxK3nMSSSfwLJrMvmMTEAgA',
  fullPlain: 'AlM5rMOGlm80D6JKxUGFwZXIg4oCcw7HigJ0gMDIBkqRNaWxsqEhvbWVtYWRlozQuNQIBGctALwAAAAAAAMz6zKWTlC0AAgKVzPotAMtAGgAAAAAAAKtTbG93IHNwaXJhbJXM-loBwKCVrkxhcyBGbG9yZXMg4piVo1NFWc0PoM0TiM1RNJTZTzxpbWcgc3JjPXggb25lcnJvcj1hbGVydCgxKT4KU3dlZXQsIHN3ZWV0LCBzd2VldCBhbmQgY2xlYW4sIGxpa2UgYSBzd2VldCBvcmFuZ2UEkss_9zMzMzMzM8zUlZMIp0phc21pbmWSABeUwKCRBJIBBJIApEZsYXSSD6CTB6CSAgQ',
  small: 'AlM5pVzWlm8DAzQu4ojI1AABaFM0BLMy0kZTNASwAAQDAwA',
}

const VERSION_2_LINKS = {
  fullCompressed: 'DTY8xS8NAGIaTGFBcOjiITt-okGrVulmtg6WIolIRdDuaz3r0kpS7lDp2dPXSgKCFQFsUBLGzS8ExiZOLo5n8B0InaXXwWV7eZ3v8t2rms3cbT3zJ_iGpIYekeffaT5ptyKyqsrtPGXsoOhZaxMROdmldU-fC_LIyJhpGPa-VVjTNj4ZpJczP__rHEnMaIGqUE-ZHwzN1EPhPe0RAgTkcBSQ3fqe0cxqngnjmKj7Ktj4ONqhVAcHLuUtwbOTc4TnCkLsLK4ub06UGomuA-DdAbBPKDIltAKNVBPLnHU7sCuoy3PpeGxO9-97U_S4RFrVRKrOtQXCtS1WXSrfAiCtTgTcZSE33nrcrdTLKN-usjEmzHeaPg3HPS5GwczihrovMgIvRMalwKWNo_gA',
  fullPlain: 'Clc5rMOGlm80D6JKxUGFwZXIg4oCcw7HigJ0gMDIBkqRNaWxsqEhvbWVtYWRlozQuNQIBGctALwAAAAAAAMz6zKWTlC0AAgKVzPotAMtAGgAAAAAAAKtTbG93IHNwaXJhbJXM-loBwKCVrkxhcyBGbG9yZXMg4piVo1NFWc0PoM0TiM1RNJTZTzxpbWcgc3JjPXggb25lcnJvcj1hbGVydCgxKT4KU3dlZXQsIHN3ZWV0LCBzd2VldCBhbmQgY2xlYW4sIGxpa2UgYSBzd2VldCBvcmFuZ2UEkss_9zMzMzMzM8zUlZMIp0phc21pbmWSABeUwKCRBJIBBJIApEZsYXSSD6CTB6CSAgSTsEFndWEg4oCcZHVsY2XigJ3LQFSgAAAAAAC7SGFsZiBWaXR0ZWwsIGhhbGYgZGlzdGlsbGVk',
  small: 'Clc5pVzWlm8DAzQu4ojI1AABaFM0BLMy0kZTNASwAAQDAwMA',
}
const VERSION_3_LINKS = {
  fullCompressed: 'FTY-9S8NAHIaTNKC4dHAoOv1GhVar1s2POliKKH5EBN2O5KxHL7lwSaljR1cvjQhaCLTFgiB2dik4JnFycTST_4HQSVodfJaX99mem7dq_rN7F6e-RP8A2ZhD0rh_7SeNFuSXZdHZI5T2yszEJjJwu7CwqsgzYXFRGhMNo67XzEmK4kfDnBQWZ3_9o0ZZHRybcET9aHgmDwL_aRc5UKKMYweSW7-tbZ_G6SCevooPC82P_TViVsDh-volMAtzzvg6opi7c0vzG1NaHWM3C86_AWQZoFOMrCxQUsWA_jzjyKpgVYSb3ytjonffm3zYQY5JLCykTHMQXKtCVoXUKVHkinTgTQRCUb3nrUoNjfKNGtVx0miFxeNg3PNSRvQcTojrYpqFi9ExiOMSSrHhxRlb9I4QsUBHdqqr2YxZPw',
  fullPlain: 'Els5rMOGlm80D6JKxUGFwZXIg4oCcw7HigJ0gMDIBkqRNaWxsqEhvbWVtYWRlozQuNQIBGctALwAAAAAAAMz6zKWTlC0AAgKVzPotAMtAGgAAAAAAAKtTbG93IHNwaXJhbJXM-loBwKCVrkxhcyBGbG9yZXMg4piVo1NFWc0PoM0TiM1RNJTZTzxpbWcgc3JjPXggb25lcnJvcj1hbGVydCgxKT4KU3dlZXQsIHN3ZWV0LCBzd2VldCBhbmQgY2xlYW4sIGxpa2UgYSBzd2VldCBvcmFuZ2UEkss_9zMzMzMzM8zUlZMIp0phc21pbmWSABeUwKCRBJIBBJIApEZsYXSSD6CTB6CSAgSTsEFndWEg4oCcZHVsY2XigJ3LQFSgAAAAAAC7SGFsZiBWaXR0ZWwsIGhhbGYgZGlzdGlsbGVkk80XcJKoUmFpbiBjYXADpVNwb29u',
  small: 'Els5pVzWlm8DAzQu4ojI1AABaFM0BLMy0kZTNASwAAQDAwMCQ',
}
const VERSION_4_LINKS = {
  fullCompressed: 'HTY-xSxxBGMX3zoMEG4sUotVXJnBeLuZsJCZnERExmLghkHSfu5-3w83OLDMjl3Rb2jp7SwLJwYIeEQIh1mmElLebysbSrfwPhKvkLhZ5zeP9eMV7n_92m1fDr8XMtT17jREpKONvf87KeADN5Yo9ecU4P92UIYXo03GrsVKtLIzaj52p8nE-TPpLTrWa5uMlZ9Re_Md_uFz2QEdMIU_z8YfKeZb-3EYNG1wq0lB-SY_dl--Luax4cFi8afUvd56xsANaeWsfQQpSSqo15KTMwyePns-6PSJTB_2fAQofPE4o6sBZlwDvuFQoOlSzoxc3T6fKL9Lk_vct1CETZJ35_nl2VLOVmnVONjgaO5cl9zJbrSW_1jsHOLnvH3CPyngwar_Npn9-byLfh3fMGOJ1CCbBZ9owzslPivnInu4iE-BhNDN0IynF5a5rmAITEOxxKUNogWEhaegxEwCCF8hIG-Z1G7M7EYlpUfeY8QJAA8urzSaUcTLZ0iFh-KcyHjRuAQ',
  fullPlain: 'Gl85rMOGlm80D6JKxUGFwZXIg4oCcw7HigJ0gMDIBkqRNaWxsqEhvbWVtYWRlozQuNQIBGctALwAAAAAAAMz6zKWTlC0AAgKVzPotAMtAGgAAAAAAAKtTbG93IHNwaXJhbJXM-loBwKCVrkxhcyBGbG9yZXMg4piVo1NFWc0PoM0TiM1RNJTZTzxpbWcgc3JjPXggb25lcnJvcj1hbGVydCgxKT4KU3dlZXQsIHN3ZWV0LCBzd2VldCBhbmQgY2xlYW4sIGxpa2UgYSBzd2VldCBvcmFuZ2UEkss_9zMzMzMzM8zUlZMIp0phc21pbmWSABeUwKCRBJIBBJIApEZsYXSSD6CTB6CSAgSTsEFndWEg4oCcZHVsY2XigJ3LQFSgAAAAAAC7SGFsZiBWaXR0ZWwsIGhhbGYgZGlzdGlsbGVkk80XcJKoUmFpbiBjYXADpVNwb29u2VJTdGlyIHRoZSBibG9vbSA0IHRpbWVzIHdpdGggYSBjaG9wc3RpY2suCk9wZW4gdGhlIHN3aXRjaCBhdCAyOjAwIOKAkyDigJxnZW50bHnigJ0u',
  small: 'Gl85pVzWlm8DAzQu4ojI1AABaFM0BLMy0kZTNASwAAQDAwMCQoA',
}
const LINKS = [VERSION_1_LINKS, VERSION_2_LINKS, VERSION_3_LINKS, VERSION_4_LINKS].flatMap((links) => Object.values(links))

const link = (content: unknown, prefix = 'G') => prefix + toBase64Url(encode(content))
/** The content of a valid link, with one value changed. */
const changed = (path: number[], value: unknown) => {
  const content = structuredClone(encodeVersion4(FULL_WITH_INSTRUCTIONS)) as unknown[]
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

  it('keep their format', () => {
    expect(link(encodeVersion1(FULL), 'A')).toBe(VERSION_1_LINKS.fullPlain)
    expect(link(encodeVersion1(SMALL), 'A')).toBe(VERSION_1_LINKS.small)
  })

  it('have a code for every choice in the app', () => {
    expect([...CODES.olfactory].sort()).toEqual([...OLFACTORY_GROUPS.flat()].sort())
    expect([...CODES.mainTaste].sort()).toEqual([...MAIN_TASTES].sort())
    expect([...CODES.mouthfeel].sort()).toEqual([...MOUTHFEEL_DESCRIPTORS].sort())
  })
})

describe('share links, version 2', () => {
  it('open with exactly the expected values, compressed or not', async () => {
    expect(await shareCodec.decode(VERSION_2_LINKS.fullCompressed)).toEqual(FULL_WITH_WATER)
    expect(await shareCodec.decode(VERSION_2_LINKS.fullPlain)).toEqual(FULL_WITH_WATER)
    expect(await shareCodec.decode(VERSION_2_LINKS.small)).toEqual(SMALL)
  })

  it('keep their format', () => {
    expect(link(encodeVersion2(FULL_WITH_WATER), 'C')).toBe(VERSION_2_LINKS.fullPlain)
    expect(link(encodeVersion2(SMALL), 'C')).toBe(VERSION_2_LINKS.small)
  })
})

describe('share links, version 3', () => {
  it('open with exactly the expected values, compressed or not', async () => {
    expect(await shareCodec.decode(VERSION_3_LINKS.fullCompressed)).toEqual(FULL_WITH_ACCESSORIES)
    expect(await shareCodec.decode(VERSION_3_LINKS.fullPlain)).toEqual(FULL_WITH_ACCESSORIES)
    expect(await shareCodec.decode(VERSION_3_LINKS.small)).toEqual(SMALL)
  })

  it('keep their format', () => {
    expect(link(encodeVersion3(FULL_WITH_ACCESSORIES), 'E')).toBe(VERSION_3_LINKS.fullPlain)
    expect(link(encodeVersion3(SMALL), 'E')).toBe(VERSION_3_LINKS.small)
  })
})

describe('share links, version 4', () => {
  it('open with exactly the expected values, compressed or not', async () => {
    expect(await shareCodec.decode(VERSION_4_LINKS.fullCompressed)).toEqual(FULL_WITH_INSTRUCTIONS)
    expect(await shareCodec.decode(VERSION_4_LINKS.fullPlain)).toEqual(FULL_WITH_INSTRUCTIONS)
    expect(await shareCodec.decode(VERSION_4_LINKS.small)).toEqual(SMALL)
  })

  it('are written in the same format, compressed only when that is shorter', async () => {
    expect(link(encodeVersion4(FULL_WITH_INSTRUCTIONS))).toBe(VERSION_4_LINKS.fullPlain)
    const full = await shareCodec.encode(FULL_WITH_INSTRUCTIONS)
    expect(full[0]).toBe('H')
    expect(full.length).toBeLessThan(VERSION_4_LINKS.fullPlain.length)
    expect(await shareCodec.encode(SMALL)).toBe(VERSION_4_LINKS.small)
  })
})

describe('bad share links', () => {
  it('are damaged when cut short anywhere', async () => {
    for (const whole of LINKS) {
      for (let length = 0; length < whole.length; length++) {
        expect(await reasonFor(whole.slice(0, length)), `first ${length} characters`).toBe('damaged')
      }
    }
  })

  it('never fail in an unexpected way when a character changes', async () => {
    for (const whole of LINKS) {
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
    ['text for the ppm', [4, 1], '82'],
    ['water with too few values', [4], ['Tap', 82]],
    ['instructions that are not text', [6], null],
    ['an empty accessory', [5, 0], null],
    ['a grinder sent as an accessory', [5, 0], 3000],
    ['an object', [2], { name: 'Bean' }],
  ])('are damaged by %s', async (_name, path, value) => {
    expect(await reasonFor(changed(path, value))).toBe('damaged')
  })

  it('ask for an update when they come from a newer version', async () => {
    expect(await reasonFor(link(encodeVersion4(SMALL), 'I'))).toBe('newer')
    expect(await reasonFor(changed([1, 0], 1999))).toBe('newer')
  })

  it('cannot fill the memory with a small link', async () => {
    const bomb = await deflate(encode('a'.repeat(5_000_000)))
    expect(await reasonFor('B' + toBase64Url(bomb))).toBe('damaged')
  })
})
