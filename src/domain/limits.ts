export const TEMPERATURE = {
  hot: { min: 80, max: 100, initial: 90 },
  cold: { min: 0, max: 50, initial: 25 },
} as const

export const CVA_INTENSITY = { min: 0, max: 15 } as const
export const CVA_MAX_SELECTED = { olfactory: 5, mainTastes: 2, mouthfeel: 2 } as const
export const DEFAULT_TDS_PERCENT = 1.5
