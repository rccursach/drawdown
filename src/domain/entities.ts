export type Id = string

/** Gear has a brand, can be starred, and comes with built-in options. */
export const GEAR_KINDS = ['method', 'filter', 'grinder', 'accessory'] as const
export type GearKind = (typeof GEAR_KINDS)[number]
export type OptionKind = 'roaster' | 'variety' | 'process' | 'brand' | GearKind

/** `auto` has never been used or starred. `unstarred` was removed by hand and stays that way. */
export type Favorite = 'auto' | 'starred' | 'unstarred'

export interface CatalogOption {
  id: Id
  kind: OptionKind
  name: string
  /** Gear only. */
  brandId: Id | null
  builtIn: boolean
  /** Built-in options only. Permanent: used in share links. */
  shareCode: number | null
  favorite: Favorite
}

export interface Timestamps {
  createdAt: string
  updatedAt: string
}

export interface Bean extends Timestamps {
  id: Id
  name: string
  roasterId: Id | null
  varietyId: Id | null
  processId: Id | null
  roastDate: string | null
}

export type Turbulence = 'low' | 'medium' | 'high'
export type PourType = 'circular' | 'center' | 'zigzag'

export type PourTechnique =
  | { mode: 'simple'; type: PourType }
  | { mode: 'advanced'; gramsPerSecond: number | null; note: string }

export interface Pour {
  /** Cumulative: what the scale reads when this pour ends. */
  targetGrams: number
  startSeconds: number
  turbulence: Turbulence
  technique: PourTechnique
}

export interface Temperature {
  mode: 'hot' | 'cold'
  celsius: number
}

export interface Grind {
  grinderId: Id | null
  /** Text, because grinders differ: "25", "4.5", "3.6". */
  setting: string
  unit: 'clicks' | 'dial' | 'turns'
}

/** What is in the water, not how much of it there is. Every value is optional. */
export interface Water {
  name: string
  /** Dissolved minerals. */
  ppm: number | null
  notes: string
}

export interface Recipe {
  methodId: Id | null
  filterId: Id | null
  accessoryIds: Id[]
  temperature: Temperature
  grind: Grind
  coffeeGrams: number
  waterGrams: number
  /** Null when nothing about it was filled in. */
  water: Water | null
  totalSeconds: number
  pours: Pour[]
  /** What the pours cannot say: "Stir the bloom 4 times, open the switch at 2:00". May be empty. */
  instructions: string
}

export type Score = 1 | 2 | 3 | 4 | 5

export interface Tds {
  percent: number
  /** Measured weight in the cup. Null means it is estimated. */
  beverageGrams: number | null
}

export interface Brew extends Timestamps {
  id: Id
  beanId: Id
  brewedAt: string
  recipe: Recipe
  notes: string
  score: Score | null
  tds: Tds | null
  cva: CvaAssessment | null
}

export interface CvaAttribute {
  /** 0 to 15. Null means the slider was never touched. */
  intensity: number | null
  notes: string
}

export interface CvaAssessment {
  aroma: CvaAttribute & { descriptors: OlfactoryDescriptor[] }
  flavor: CvaAttribute & { descriptors: OlfactoryDescriptor[]; mainTastes: MainTaste[] }
  acidity: CvaAttribute
  sweetness: CvaAttribute
  mouthfeel: CvaAttribute & { descriptors: MouthfeelDescriptor[] }
}

export type OlfactoryDescriptor = (typeof OLFACTORY_GROUPS)[number][number]
export type MainTaste = (typeof MAIN_TASTES)[number]
export type MouthfeelDescriptor = (typeof MOUTHFEEL_DESCRIPTORS)[number]

/** From the SCA CVA descriptive form, version 2. The first entry of each group is its parent. */
export const OLFACTORY_GROUPS = [
  ['floral'],
  ['fruity', 'berry', 'driedFruit', 'citrusFruit'],
  ['sourFermented', 'sour', 'fermented'],
  ['greenVegetative'],
  ['roasted', 'cereal', 'burnt', 'tobacco'],
  ['nuttyCocoa', 'nutty', 'cocoa'],
  ['spice'],
  ['sweet', 'vanilla', 'brownSugar'],
  ['other', 'chemical', 'mustyEarthy', 'woody'],
] as const

export const MAIN_TASTES = ['salty', 'sour', 'sweet', 'bitter', 'umami'] as const
export const MOUTHFEEL_DESCRIPTORS = ['rough', 'oily', 'smooth', 'mouthDrying', 'metallic'] as const
