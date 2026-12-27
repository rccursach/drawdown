import type { Water } from './entities'

export const createEmptyWater = (): Water => ({ name: '', ppm: null, notes: '' })

/** Water with nothing filled in is stored as no water. */
export const waterOrNull = ({ name, ppm, notes }: Water): Water | null => {
  const water = { name: name.trim(), ppm, notes: notes.trim() }
  return water.name === '' && ppm === null && water.notes === '' ? null : water
}
