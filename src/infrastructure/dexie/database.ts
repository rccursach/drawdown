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
  }
}
