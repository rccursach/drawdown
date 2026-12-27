import type { Brew, Id, Recipe, Timestamps } from '@/domain/entities'
import { afterUse } from '@/domain/favorites'
import { createBaseRecipe } from '@/domain/recipe'
import { assertValid, brewProblems } from '@/domain/validation'
import { NotFoundError } from './errors'
import type { Environment, Repositories } from './ports'

export type BrewInput = Omit<Brew, 'id' | keyof Timestamps>

export const createBrewUseCases = (
  { beans, brews, catalog, template }: Repositories,
  { now, newId }: Environment,
) => {
  const getBrew = async (id: Id): Promise<Brew> => {
    const brew = await brews.get(id)
    if (!brew) throw new NotFoundError('brew', id)
    return brew
  }

  const starUsedGear = async ({ methodId, filterId, accessoryIds, grind }: Recipe) => {
    const favorites = await catalog.listFavorites()
    const used = [methodId, filterId, grind.grinderId, ...accessoryIds].filter((id) => id !== null)
    await catalog.saveFavorites(new Map(used.map((id) => [id, afterUse(favorites.get(id) ?? 'auto')])))
  }

  const save = async (brew: Brew): Promise<Brew> => {
    assertValid(brewProblems(brew))
    if (!(await beans.get(brew.beanId))) throw new NotFoundError('bean', brew.beanId)
    await brews.save(brew)
    await starUsedGear(brew.recipe)
    return brew
  }

  const draft = (beanId: Id, recipe: Recipe): BrewInput => ({
    beanId,
    brewedAt: now().toISOString(),
    recipe: structuredClone(recipe),
    notes: '',
    score: null,
    tds: null,
    cva: null,
  })

  return {
    listBrews: (beanId: Id) => brews.listByBean(beanId),
    getBrew,

    /** A new brew filled from the template. Nothing is saved. */
    draftFromTemplate: async (beanId: Id) => draft(beanId, (await template.get()) ?? createBaseRecipe()),

    /** "Brew again": the same bean and recipe, without the tasting. Nothing is saved. */
    async draftFromBrew(brewId: Id) {
      const { beanId, recipe } = await getBrew(brewId)
      return draft(beanId, recipe)
    },

    async addBrew(input: BrewInput): Promise<Brew> {
      const timestamp = now().toISOString()
      return save({ ...input, id: newId(), createdAt: timestamp, updatedAt: timestamp })
    },

    async updateBrew(id: Id, input: BrewInput): Promise<Brew> {
      const { createdAt } = await getBrew(id)
      return save({ ...input, id, createdAt, updatedAt: now().toISOString() })
    },

    deleteBrew: (id: Id) => brews.remove(id),

    /** Only the recipe is kept: never the date, notes, score or tasting. */
    useAsTemplate: async (brewId: Id) => template.save((await getBrew(brewId)).recipe),
    resetTemplate: () => template.clear(),
  }
}
