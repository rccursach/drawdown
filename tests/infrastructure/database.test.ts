import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { expect, it } from 'vitest'
import type { Recipe } from '@/domain/entities'
import { createBaseRecipe } from '@/domain/recipe'
import { DrawdownDatabase } from '@/infrastructure/dexie/database'

it('keeps everything saved by version 1, and gives its recipes no water', async () => {
  const oldRecipe: Partial<Recipe> = createBaseRecipe()
  delete oldRecipe.water
  const brew = { id: 'brew', beanId: 'bean', notes: 'Sweet', recipe: oldRecipe }
  const old = new Dexie('upgrade')
  old.version(1).stores({ beans: 'id', brews: 'id, beanId', customOptions: 'id', favorites: 'optionId', template: 'key' })
  await old.table('beans').put({ id: 'bean', name: 'Las Flores' })
  await old.table('brews').put(brew)
  await old.table('template').put({ key: 'template', recipe: oldRecipe })
  old.close()

  const db = new DrawdownDatabase('upgrade')
  expect(await db.beans.toArray()).toEqual([{ id: 'bean', name: 'Las Flores' }])
  expect(await db.brews.where('beanId').equals('bean').toArray()).toEqual([{ ...brew, recipe: createBaseRecipe() }])
  expect((await db.template.get('template'))?.recipe).toEqual(createBaseRecipe())
})
