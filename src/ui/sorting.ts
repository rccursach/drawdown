export type SortValue = string | number | null
export type SortDirection = 'ascending' | 'descending'

/** Empty values come last in both directions. */
export const sortItems = <T>(
  items: readonly T[],
  valueOf: (item: T) => SortValue,
  direction: SortDirection,
  language: string,
): T[] => {
  const collator = new Intl.Collator(language, { numeric: true, sensitivity: 'base' })
  const sign = direction === 'ascending' ? 1 : -1
  return [...items].sort((a, b) => {
    const [left, right] = [valueOf(a), valueOf(b)]
    if (left === null || right === null) return Number(left === null) - Number(right === null)
    if (typeof left === 'number' && typeof right === 'number') return sign * (left - right)
    return sign * collator.compare(String(left), String(right))
  })
}
