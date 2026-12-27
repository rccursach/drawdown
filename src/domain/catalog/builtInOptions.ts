import type { CatalogOption, GearKind, Id, OptionKind } from '../entities'
import { ACCESSORIES, BRANDS, FILTERS, GRINDERS, METHODS, PROCESSES, VARIETIES, type Row } from './data'

export const builtInId = (shareCode: number): Id => `builtin-${shareCode}`

const toOption = (kind: OptionKind, [shareCode, name]: Row, brandId: Id | null = null): CatalogOption => ({
  id: builtInId(shareCode),
  kind,
  name,
  brandId,
  builtIn: true,
  shareCode,
  favorite: 'auto',
})

const brandIdByName = new Map(BRANDS.map(([code, name]) => [name, builtInId(code)]))

const toGear = (kind: GearKind, rowsByBrand: Readonly<Record<string, readonly Row[]>>) =>
  Object.entries(rowsByBrand).flatMap(([brand, rows]) => {
    const brandId = brandIdByName.get(brand)
    if (!brandId) throw new Error(`Unknown built-in brand: ${brand}`)
    return rows.map((row) => toOption(kind, row, brandId))
  })

export const BUILT_IN_OPTIONS: readonly CatalogOption[] = [
  ...BRANDS.map((row) => toOption('brand', row)),
  ...toGear('method', METHODS),
  ...toGear('filter', FILTERS),
  ...toGear('grinder', GRINDERS),
  ...toGear('accessory', ACCESSORIES),
  ...VARIETIES.map((row) => toOption('variety', row)),
  ...PROCESSES.map((row) => toOption('process', row)),
]

/** Comandante C40 MK4. */
export const DEFAULT_GRINDER_ID = builtInId(3000)
