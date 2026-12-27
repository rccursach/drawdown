import type { CatalogOption, Id } from '../entities'

/** "Hario V60 Acrylic 02". Null when the option no longer exists. */
export const displayName = (id: Id | null, optionsById: ReadonlyMap<Id, CatalogOption>): string | null => {
  const option = id === null ? undefined : optionsById.get(id)
  if (!option) return null
  const brand = option.brandId === null ? undefined : optionsById.get(option.brandId)
  if (!brand || brand.name === option.name) return option.name
  return `${brand.name} ${option.name}`
}
