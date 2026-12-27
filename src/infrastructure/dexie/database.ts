import Dexie, { type Table } from 'dexie'
import type { Bean, Brew, CatalogOption, Favorite, Id, Recipe } from '@/domain/entities'

export interface FavoriteRow {
  optionId: Id
  favorite: Favorite
}

export interface TemplateRow {
  key: 'template'
  recipe: Recipe
}

export class DrawdownDatabase extends Dexie {
  beans!: Table<Bean, Id>
  brews!: Table<Brew, Id>
  customOptions!: Table<CatalogOption, Id>
  favorites!: Table<FavoriteRow, Id>
  template!: Table<TemplateRow, TemplateRow['key']>

  constructor(name = 'drawdown') {
    super(name)
    // Never edit a released version. Add the next one, with an upgrade if data changes.
    this.version(1).stores({
      beans: 'id',
      brews: 'id, beanId',
      customOptions: 'id',
      favorites: 'optionId',
      template: 'key',
    })
    // Recipes gained their water.
    this.version(2).upgrade(async (transaction) => {
      const addWater = (row: { recipe: Recipe }) => void (row.recipe.water ??= null)
      await transaction.table('brews').toCollection().modify(addWater)
      await transaction.table('template').toCollection().modify(addWater)
    })
    // Recipes gained their accessories.
    this.version(3).upgrade(async (transaction) => {
      const addAccessories = (row: { recipe: Recipe }) => void (row.recipe.accessoryIds ??= [])
      await transaction.table('brews').toCollection().modify(addAccessories)
      await transaction.table('template').toCollection().modify(addAccessories)
    })
    // Recipes gained their instructions.
    this.version(4).upgrade(async (transaction) => {
      const addInstructions = (row: { recipe: Recipe }) => void (row.recipe.instructions ??= '')
      await transaction.table('brews').toCollection().modify(addInstructions)
      await transaction.table('template').toCollection().modify(addInstructions)
    })
  }
}
