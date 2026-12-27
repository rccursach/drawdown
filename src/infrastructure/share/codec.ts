import { decode, encode } from '@msgpack/msgpack'
import { UnreadableError } from '@/application/errors'
import type { ShareCodec } from '@/application/ports'
import type { SharedBrew } from '@/domain/sharing'
import { reading, type Check } from '../checks'
import { deflate, fromBase64Url, inflate, toBase64Url } from './bytes'
import { parseVersion1 } from './version1'
import { parseVersion2 } from './version2'
import { parseVersion3 } from './version3'
import { encodeVersion4, parseVersion4 } from './version4'

/** Every version ever released, first to last. Never remove one: old links must keep opening. */
const PARSERS: readonly Check<SharedBrew>[] = [parseVersion1, parseVersion2, parseVersion3, parseVersion4]

/** The first character: A and B are version 1 plain and compressed, C and D version 2, and so on. */
const PREFIXES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const prefix = (compressed: boolean) => PREFIXES[(PARSERS.length - 1) * 2 + Number(compressed)]!

export const shareCodec: ShareCodec = {
  async encode(brew) {
    const plain = encode(encodeVersion4(brew))
    const compressed = await deflate(plain)
    return compressed.length < plain.length
      ? prefix(true) + toBase64Url(compressed)
      : prefix(false) + toBase64Url(plain)
  },

  async decode(data) {
    const position = PREFIXES.indexOf(data.charAt(0) || '?')
    if (position < 0) throw new UnreadableError('damaged')
    const parse = PARSERS[Math.floor(position / 2)]
    if (!parse) throw new UnreadableError('newer')
    try {
      const bytes = fromBase64Url(data.slice(1))
      const content = decode(position % 2 === 1 ? await inflate(bytes) : bytes)
      return reading(() => parse(content))
    } catch (error) {
      throw error instanceof UnreadableError ? error : new UnreadableError('damaged')
    }
  },
}
