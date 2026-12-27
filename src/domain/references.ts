import type { Bean, CatalogOption, Id, Recipe } from './entities'

// Deleting a catalog option empties every reference to it.
const without = (reference: Id | null, removed: Id) => (reference === removed ? null : reference)

export const beanWithout = (bean: Bean, removed: Id): Bean => ({
  ...bean,
  roasterId: without(bean.roasterId, removed),
  varietyId: without(bean.varietyId, removed),
  processId: without(bean.processId, removed),
})

export const recipeWithout = (recipe: Recipe, removed: Id): Recipe => ({
  ...recipe,
  methodId: without(recipe.methodId, removed),
  filterId: without(recipe.filterId, removed),
  accessoryIds: recipe.accessoryIds.filter((id) => id !== removed),
  grind: { ...recipe.grind, grinderId: without(recipe.grind.grinderId, removed) },
})

export const optionWithout = (option: CatalogOption, removed: Id): CatalogOption => ({
  ...option,
  brandId: without(option.brandId, removed),
})
