const normalize = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** Every word of the query must appear, in any order. Case and accents are ignored. */
export const matches = (text: string, query: string) => {
  const haystack = normalize(text)
  return normalize(query).split(/\s+/).every((word) => haystack.includes(word))
}

export const isSameName = (a: string, b: string) => normalize(a.trim()) === normalize(b.trim())
