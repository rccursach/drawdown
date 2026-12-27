import type { CvaAssessment, CvaAttribute } from './entities'

const emptyAttribute = (): CvaAttribute => ({ intensity: null, notes: '' })

export const createEmptyCva = (): CvaAssessment => ({
  aroma: { ...emptyAttribute(), descriptors: [] },
  flavor: { ...emptyAttribute(), descriptors: [], mainTastes: [] },
  acidity: emptyAttribute(),
  sweetness: emptyAttribute(),
  mouthfeel: { ...emptyAttribute(), descriptors: [] },
})

const isUntouched = ({ intensity, notes }: CvaAttribute) => intensity === null && notes.trim() === ''

/** An assessment with nothing filled in is stored as no assessment. */
export const cvaOrNull = (cva: CvaAssessment): CvaAssessment | null => {
  const { aroma, flavor, acidity, sweetness, mouthfeel } = cva
  const nothingChosen =
    aroma.descriptors.length + flavor.descriptors.length + flavor.mainTastes.length + mouthfeel.descriptors.length === 0
  return nothingChosen && [aroma, flavor, acidity, sweetness, mouthfeel].every(isUntouched) ? null : cva
}
