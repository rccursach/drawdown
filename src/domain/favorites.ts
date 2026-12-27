import type { CatalogOption, Favorite } from './entities'

/** Using an option stars it, unless it was unstarred by hand. */
export const afterUse = (favorite: Favorite): Favorite => (favorite === 'auto' ? 'starred' : favorite)

export const toggled = (favorite: Favorite): Favorite => (favorite === 'starred' ? 'unstarred' : 'starred')

/** Starred options for the top of the dropdown, and the rest. Order is kept. */
export const splitByFavorite = (options: readonly CatalogOption[]) => ({
  starred: options.filter((option) => option.favorite === 'starred'),
  regular: options.filter((option) => option.favorite !== 'starred'),
})
