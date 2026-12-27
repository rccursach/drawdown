import { BUILT_IN_OPTIONS } from '@/domain/catalog/builtInOptions'
import type { CatalogOption, Id, OptionKind } from '@/domain/entities'
import { toggled } from '@/domain/favorites'
import { assertValid } from '@/domain/validation'
import { NotFoundError } from './errors'
import type { Environment, Repositories } from './ports'

export const createCatalogUseCases = ({ catalog }: Repositories, { newId }: Environment) => {
  const listOptions = async (): Promise<CatalogOption[]> => {
    const [custom, favorites] = await Promise.all([catalog.listCustom(), catalog.listFavorites()])
    return [...BUILT_IN_OPTIONS, ...custom].map((option) => ({
      ...option,
      favorite: favorites.get(option.id) ?? 'auto',
    }))
  }

  return {
    /** Built-in and added options of every kind, with their favorites. */
    listOptions,

    async addOption(kind: OptionKind, name: string, brandId: Id | null = null): Promise<CatalogOption> {
      const trimmed = name.trim()
      assertValid(trimmed === '' ? ['nameRequired'] : [])
      const option: CatalogOption = {
        id: newId(),
        kind,
        name: trimmed,
        brandId,
        builtIn: false,
        shareCode: null,
        favorite: 'auto',
      }
      await catalog.saveCustom(option)
      return option
    },

    async toggleFavorite(id: Id): Promise<void> {
      const option = (await listOptions()).find((candidate) => candidate.id === id)
      if (!option) throw new NotFoundError('option', id)
      await catalog.saveFavorites(new Map([[id, toggled(option.favorite)]]))
    },

    /** Only added options can be deleted. */
    deleteOption: (id: Id) => catalog.removeCustom(id),
  }
}
