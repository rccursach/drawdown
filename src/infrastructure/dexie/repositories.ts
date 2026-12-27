import type { Repositories } from '@/application/ports'
import { beanWithout, optionWithout, recipeWithout } from '@/domain/references'
import type { DrawdownDatabase } from './database'

/** IndexedDB cannot store the reactive proxies the interface may hand over. */
const plain = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

export const createDexieRepositories = (db: DrawdownDatabase): Omit<Repositories, 'preferences'> => ({
  beans: {
    list: () => db.beans.toArray(),
    get: async (id) => (await db.beans.get(id)) ?? null,
    save: async (bean) => void (await db.beans.put(plain(bean))),
    removeWithBrews: (id) =>
      db.transaction('rw', db.beans, db.brews, async () => {
        await db.brews.where('beanId').equals(id).delete()
        await db.beans.delete(id)
      }),
  },

  brews: {
    listByBean: (beanId) => db.brews.where('beanId').equals(beanId).toArray(),
    countByBean: (beanId) => db.brews.where('beanId').equals(beanId).count(),
    get: async (id) => (await db.brews.get(id)) ?? null,
    save: async (brew) => void (await db.brews.put(plain(brew))),
    remove: (id) => db.brews.delete(id),
  },

  catalog: {
    listCustom: () => db.customOptions.toArray(),
    saveCustom: async (option) => void (await db.customOptions.put(plain(option))),
    removeCustom: (id) =>
      db.transaction('rw', [db.beans, db.brews, db.customOptions, db.favorites, db.template], async () => {
        await db.customOptions.delete(id)
        await db.favorites.delete(id)
        await db.customOptions.bulkPut((await db.customOptions.toArray()).map((option) => optionWithout(option, id)))
        await db.beans.bulkPut((await db.beans.toArray()).map((bean) => beanWithout(bean, id)))
        await db.brews.bulkPut(
          (await db.brews.toArray()).map((brew) => ({ ...brew, recipe: recipeWithout(brew.recipe, id) })),
        )
        const template = await db.template.get('template')
        if (template) await db.template.put({ ...template, recipe: recipeWithout(template.recipe, id) })
      }),
    listFavorites: async () =>
      new Map((await db.favorites.toArray()).map(({ optionId, favorite }) => [optionId, favorite])),
    saveFavorites: async (favorites) =>
      void (await db.favorites.bulkPut([...favorites].map(([optionId, favorite]) => ({ optionId, favorite })))),
  },

  template: {
    get: async () => (await db.template.get('template'))?.recipe ?? null,
    save: async (recipe) => void (await db.template.put({ key: 'template', recipe: plain(recipe) })),
    clear: () => db.template.delete('template'),
  },

  archive: {
    read: () =>
      db.transaction('r', db.tables, async () => ({
        beans: await db.beans.toArray(),
        brews: await db.brews.toArray(),
        customOptions: await db.customOptions.toArray(),
        favorites: new Map((await db.favorites.toArray()).map(({ optionId, favorite }) => [optionId, favorite])),
        template: (await db.template.get('template'))?.recipe ?? null,
      })),
    write: (data, mode) =>
      db.transaction('rw', db.tables, async () => {
        if (mode === 'replace') for (const table of db.tables) await table.clear()
        await db.beans.bulkPut(plain(data.beans))
        await db.brews.bulkPut(plain(data.brews))
        await db.customOptions.bulkPut(plain(data.customOptions))
        await db.favorites.bulkPut([...data.favorites].map(([optionId, favorite]) => ({ optionId, favorite })))
        if (data.template) await db.template.put({ key: 'template', recipe: plain(data.template) })
      }),
  },
})
