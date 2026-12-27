import type { SharedBrew } from '@/domain/sharing'

/** Everything version 1 can hold, with built-in gear, added gear, and text that needs care. */
export const FULL: SharedBrew = {
  brewedAt: '2026-12-27T10:00:05.000Z',
  recipe: {
    method: { shareCode: 1000 },
    filter: { name: 'Paper “ñ” 02', brand: { shareCode: 1 } },
    accessories: [],
    grind: { grinder: { name: 'Mill', brand: { name: 'Homemade', brand: null } }, setting: '4.5', unit: 'turns' },
    temperature: { mode: 'cold', celsius: 25 },
    coffeeGrams: 15.5,
    waterGrams: 250,
    water: null,
    totalSeconds: 165,
    pours: [
      { targetGrams: 45, startSeconds: 0, turbulence: 'high', technique: { mode: 'simple', type: 'zigzag' } },
      {
        targetGrams: 250,
        startSeconds: 45,
        turbulence: 'low',
        technique: { mode: 'advanced', gramsPerSecond: 6.5, note: 'Slow spiral' },
      },
      { targetGrams: 250, startSeconds: 90, turbulence: 'medium', technique: { mode: 'advanced', gramsPerSecond: null, note: '' } },
    ],
    instructions: '',
  },
  bean: {
    name: 'Las Flores ☕',
    roaster: { name: 'SEY', brand: null },
    variety: { shareCode: 4000 },
    process: { shareCode: 5000 },
    roastDate: '2026-12-01',
  },
  tasting: {
    notes: '<img src=x onerror=alert(1)>\nSweet, sweet, sweet and clean, like a sweet orange',
    score: 4,
    tds: { percent: 1.45, beverageGrams: 212 },
    cva: {
      aroma: { intensity: 8, notes: 'Jasmine', descriptors: ['floral', 'woody'] },
      flavor: { intensity: null, notes: '', descriptors: ['citrusFruit'], mainTastes: ['sour', 'umami'] },
      acidity: { intensity: 0, notes: 'Flat' },
      sweetness: { intensity: 15, notes: '' },
      mouthfeel: { intensity: 7, notes: '', descriptors: ['smooth', 'metallic'] },
    },
  },
}

/** As little as possible: no bean, no tasting, one pour. */
export const SMALL: SharedBrew = {
  brewedAt: '2026-01-02T03:04:05.000Z',
  recipe: {
    method: null,
    filter: null,
    accessories: [],
    grind: { grinder: { shareCode: 3000 }, setting: '25', unit: 'clicks' },
    temperature: { mode: 'hot', celsius: 90 },
    coffeeGrams: 20,
    waterGrams: 300,
    water: null,
    totalSeconds: 180,
    pours: [{ targetGrams: 300, startSeconds: 0, turbulence: 'medium', technique: { mode: 'simple', type: 'circular' } }],
    instructions: '',
  },
  bean: null,
  tasting: null,
}

export const WATER = { name: 'Agua “dulce”', ppm: 82.5, notes: 'Half Vittel, half distilled' }
/** FULL with what version 2 added. */
export const FULL_WITH_WATER: SharedBrew = { ...FULL, recipe: { ...FULL.recipe, water: WATER } }

/** With what version 3 added. */
export const FULL_WITH_ACCESSORIES: SharedBrew = {
  ...FULL_WITH_WATER,
  recipe: {
    ...FULL_WITH_WATER.recipe,
    accessories: [{ shareCode: 6000 }, { name: 'Rain cap', brand: { shareCode: 3 } }, { name: 'Spoon', brand: null }],
  },
}

/** With what version 4 added. */
export const FULL_WITH_INSTRUCTIONS: SharedBrew = {
  ...FULL_WITH_ACCESSORIES,
  recipe: {
    ...FULL_WITH_ACCESSORIES.recipe,
    instructions: 'Stir the bloom 4 times with a chopstick.\nOpen the switch at 2:00 – “gently”.',
  },
}
