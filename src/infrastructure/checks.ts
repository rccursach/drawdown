import { UnreadableError } from '@/application/errors'

// Small checks that turn untrusted values into typed ones, or throw.

export type Check<T> = (value: unknown) => T

export const damaged = (): never => {
  throw new UnreadableError('damaged')
}

export const text: Check<string> = (value) => (typeof value === 'string' ? value : damaged())
export const filledText: Check<string> = (value) => (text(value).trim() === '' ? damaged() : (value as string))
export const number: Check<number> = (value) =>
  typeof value === 'number' && Number.isFinite(value) ? value : damaged()
export const integer: Check<number> = (value) => (Number.isInteger(value) ? (value as number) : damaged())
export const flag: Check<boolean> = (value) => (typeof value === 'boolean' ? value : damaged())
export const instant: Check<string> = (value) =>
  Number.isNaN(Date.parse(text(value))) ? damaged() : (value as string)

export const nullable = <T>(check: Check<T>): Check<T | null> => (value) => (value === null ? null : check(value))
export const list = <T>(check: Check<T>): Check<T[]> => (value) =>
  Array.isArray(value) ? value.map((item) => check(item)) : damaged()
export const oneOf = <T extends string>(values: readonly T[]): Check<T> => (value) =>
  values.find((candidate) => candidate === value) ?? damaged()
export const record: Check<Record<string, unknown>> = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : damaged()

/** Runs a reader over untrusted input. Anything it trips over means the input is damaged. */
export const reading = <T>(read: () => T): T => {
  try {
    return read()
  } catch (error) {
    throw error instanceof UnreadableError ? error : new UnreadableError('damaged')
  }
}
