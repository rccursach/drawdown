import 'fake-indexeddb/auto'
import { reactive } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'
import { createUseCases, type UseCases } from '@/application'
import type { BeanInput } from '@/application/beans'
import { DEFAULT_GRINDER_ID } from '@/domain/catalog/builtInOptions'
import { createBaseRecipe } from '@/domain/recipe'
import { jsonBackupFormat } from '@/infrastructure/backupFormat'
import { DrawdownDatabase } from '@/infrastructure/dexie/database'
import { createDexieRepositories } from '@/infrastructure/dexie/repositories'
import { createPreferencesRepository } from '@/infrastructure/preferences'
import { shareCodec } from '@/infrastructure/share/codec'

const bean = (changes: Partial<BeanInput> = {}): BeanInput => ({
  name: 'Las Flores',
  roasterId: null,
  varietyId: null,
  processId: null,
  roastDate: null,
  ...changes,
})

let databaseName: string
let clock: Date
let storage: Pick<Storage, 'getItem' | 'setItem'>
let app: UseCases
let protectionRequests: number

/** A second call with the same name acts like reloading the page. */
const open = () =>
  createUseCases({
    ...createDexieRepositories(new DrawdownDatabase(databaseName)),
    preferences: createPreferencesRepository(storage),
  }, {
    now: () => clock,
    newId: () => crypto.randomUUID(),
    protectData: () => void protectionRequests++,
  }, { backup: jsonBackupFormat, share: shareCodec })

const favoriteOf = async (id: string) => (await app.listOptions()).find((option) => option.id === id)?.favorite

beforeEach(() => {
  databaseName = crypto.randomUUID()
  protectionRequests = 0
  clock = new Date('2026-12-27T10:00:00Z')
  const values = new Map<string, string>()
  storage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => void values.set(key, value) }
  app = open()
})

describe('beans', () => {
  it('survive a reload', async () => {
    const saved = await app.addBean(bean({ name: '  Las Flores ' }))
    expect(saved.name).toBe('Las Flores')
    expect(await open().listBeans()).toEqual([saved])
  })

  it('ask the browser to keep the data once there is some', async () => {
    await app.listBeans()
    expect(protectionRequests).toBe(0)
    await app.addBean(bean())
    expect(protectionRequests).toBe(1)
  })

  it('need a name', async () => {
    await expect(app.addBean(bean({ name: ' ' }))).rejects.toMatchObject({ problems: ['nameRequired'] })
    expect(await app.listBeans()).toEqual([])
  })

  it('keep their creation date when edited', async () => {
    const saved = await app.addBean(bean())
    clock = new Date('2026-12-28T10:00:00Z')
    const updated = await app.updateBean(saved.id, bean({ name: 'New name' }))
    expect(updated).toMatchObject({ createdAt: saved.createdAt, updatedAt: clock.toISOString(), name: 'New name' })
  })

  it('take their brews with them when deleted, and no others', async () => {
    const [first, second] = [await app.addBean(bean()), await app.addBean(bean())]
    await app.addBrew(await app.draftFromTemplate(first.id))
    await app.addBrew(await app.draftFromTemplate(first.id))
    const kept = await app.addBrew(await app.draftFromTemplate(second.id))
    expect(await app.countBrews(first.id)).toBe(2)

    await app.deleteBean(first.id)

    expect(await app.listBeans()).toEqual([second])
    expect(await app.listBrews(first.id)).toEqual([])
    expect(await app.listBrews(second.id)).toEqual([kept])
  })
})

describe('brews', () => {
  it('start from the base recipe and can be saved from a reactive form', async () => {
    const { id } = await app.addBean(bean())
    const draft = await app.draftFromTemplate(id)
    expect(draft).toMatchObject({ recipe: createBaseRecipe(), notes: '', score: null, tds: null, cva: null })
    const saved = await app.addBrew(reactive(draft))
    expect(await open().getBrew(saved.id)).toEqual(saved)
  })

  it('are not saved when invalid or without a bean', async () => {
    const { id } = await app.addBean(bean())
    const draft = await app.draftFromTemplate(id)
    await expect(app.addBrew({ ...draft, recipe: { ...draft.recipe, pours: [] } })).rejects.toMatchObject({
      problems: ['pourRequired'],
    })
    await expect(app.addBrew({ ...draft, beanId: 'gone' })).rejects.toMatchObject({ entity: 'bean' })
    expect(await app.listBrews(id)).toEqual([])
  })

  it('can be brewed again with the recipe but not the tasting', async () => {
    const { id } = await app.addBean(bean())
    const draft = await app.draftFromTemplate(id)
    draft.recipe.grind.setting = '27'
    const brew = await app.addBrew({ ...draft, notes: 'Sweet', score: 5, tds: { percent: 1.5, beverageGrams: null } })
    clock = new Date('2026-12-29T08:00:00Z')

    expect(await app.draftFromBrew(brew.id)).toEqual({
      beanId: id,
      brewedAt: clock.toISOString(),
      recipe: brew.recipe,
      notes: '',
      score: null,
      tds: null,
      cva: null,
    })
    expect(await app.countBrews(id)).toBe(1)
  })
})

describe('template', () => {
  it('can be promoted from a brew and reset, without changing saved brews', async () => {
    const { id } = await app.addBean(bean())
    const draft = await app.draftFromTemplate(id)
    draft.recipe.coffeeGrams = 15
    const brew = await app.addBrew({ ...draft, notes: 'Sweet', score: 4 })

    await app.useAsTemplate(brew.id)
    expect(await open().draftFromTemplate(id)).toMatchObject({ recipe: brew.recipe, notes: '', score: null })

    await app.resetTemplate()
    expect((await app.draftFromTemplate(id)).recipe).toEqual(createBaseRecipe())
    expect(await app.getBrew(brew.id)).toEqual(brew)
  })
})

describe('catalog', () => {
  it('stars used gear, and leaves it unstarred once removed by hand', async () => {
    const { id } = await app.addBean(bean())
    expect(await favoriteOf(DEFAULT_GRINDER_ID)).toBe('auto')
    await app.addBrew(await app.draftFromTemplate(id))
    expect(await favoriteOf(DEFAULT_GRINDER_ID)).toBe('starred')
    await app.toggleFavorite(DEFAULT_GRINDER_ID)
    await app.addBrew(await app.draftFromTemplate(id))
    expect(await favoriteOf(DEFAULT_GRINDER_ID)).toBe('unstarred')
  })

  it('stars every accessory that was used', async () => {
    const { id } = await app.addBean(bean())
    const draft = await app.draftFromTemplate(id)
    await app.addBrew({ ...draft, recipe: { ...draft.recipe, accessoryIds: ['builtin-6000', 'builtin-6002'] } })
    expect(await favoriteOf('builtin-6000')).toBe('starred')
    expect(await favoriteOf('builtin-6002')).toBe('starred')
  })

  it('leaves empty references when an added option is deleted', async () => {
    const roaster = await app.addOption('roaster', 'SEY')
    const brand = await app.addOption('brand', 'Homemade')
    const method = await app.addOption('method', 'Funnel', brand.id)
    const accessory = await app.addOption('accessory', 'Spreader')
    const { id } = await app.addBean(bean({ roasterId: roaster.id }))
    const draft = await app.draftFromTemplate(id)
    const brew = await app.addBrew({ ...draft, recipe: { ...draft.recipe, methodId: method.id, accessoryIds: [accessory.id] } })
    await app.useAsTemplate(brew.id)

    await app.deleteOption(brand.id)
    expect((await app.listOptions()).find((option) => option.id === method.id)?.brandId).toBeNull()
    await app.deleteOption(roaster.id)
    await app.deleteOption(method.id)
    await app.deleteOption(accessory.id)

    expect((await app.getBean(id)).roasterId).toBeNull()
    expect((await app.getBrew(brew.id)).recipe).toEqual(createBaseRecipe())
    expect((await app.draftFromTemplate(id)).recipe.methodId).toBeNull()
    expect((await app.listOptions()).some((option) => !option.builtIn)).toBe(false)
  })
})

describe('preferences', () => {
  it('start dark, in the browser language or English', async () => {
    expect(await app.loadPreferences(['fr-FR', 'es-CL'])).toEqual({ colorMode: 'dark', language: 'es', alwaysShowAdvanced: false })
    expect(await app.loadPreferences(['fr-FR'])).toEqual({ colorMode: 'dark', language: 'en', alwaysShowAdvanced: false })
  })

  it('survive a reload, and damaged storage falls back to the defaults', async () => {
    await app.savePreferences({ colorMode: 'light', language: 'es', alwaysShowAdvanced: true })
    expect(await open().loadPreferences(['en'])).toEqual({ colorMode: 'light', language: 'es', alwaysShowAdvanced: true })
    storage.setItem('drawdown.preferences', '{broken')
    expect(await open().loadPreferences(['en'])).toEqual({ colorMode: 'dark', language: 'en', alwaysShowAdvanced: false })
  })
})
