import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { expect, it } from 'vitest'
import type { Recipe } from '@/domain/entities'
import { createBaseRecipe } from '@/domain/recipe'
import { DrawdownDatabase } from '@/infrastructure/dexie/database'

it('keeps everything saved by version 1, and leaves what recipes gained later empty', async () => {
  const oldRecipe: Partial<Recipe> = createBaseRecipe()
  delete oldRecipe.water
  delete oldRecipe.accessoryIds
  delete oldRecipe.instructions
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

it('keeps the water saved by version 2, and adds no accessories', async () => {
  const oldRecipe: Partial<Recipe> = { ...createBaseRecipe(), water: { name: 'Volvic', ppm: 130, notes: '' } }
  delete oldRecipe.accessoryIds
  const old = new Dexie('upgrade2')
  old.version(2).stores({ beans: 'id', brews: 'id, beanId', customOptions: 'id', favorites: 'optionId', template: 'key' })
  await old.table('brews').put({ id: 'brew', beanId: 'bean', recipe: oldRecipe })
  old.close()

  const brew = await new DrawdownDatabase('upgrade2').brews.get('brew')
  expect(brew?.recipe).toEqual({ ...oldRecipe, accessoryIds: [] })
})

it('keeps the accessories saved by version 3, and adds empty instructions', async () => {
  const oldRecipe: Partial<Recipe> = { ...createBaseRecipe(), accessoryIds: ['builtin-6000'] }
  delete oldRecipe.instructions
  const old = new Dexie('upgrade3')
  old.version(3).stores({ beans: 'id', brews: 'id, beanId', customOptions: 'id', favorites: 'optionId', template: 'key' })
  await old.table('brews').put({ id: 'brew', beanId: 'bean', recipe: oldRecipe })
  old.close()

  const brew = await new DrawdownDatabase('upgrade3').brews.get('brew')
  expect(brew?.recipe).toEqual({ ...oldRecipe, instructions: '' })
})
