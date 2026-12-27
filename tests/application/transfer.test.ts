import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { createUseCases, type UseCases } from '@/application'
import { DEFAULT_GRINDER_ID } from '@/domain/catalog/builtInOptions'
import { createEmptyCva } from '@/domain/cva'
import { jsonBackupFormat } from '@/infrastructure/backupFormat'
import { DrawdownDatabase } from '@/infrastructure/dexie/database'
import { createDexieRepositories } from '@/infrastructure/dexie/repositories'
import { createPreferencesRepository } from '@/infrastructure/preferences'
import { shareCodec } from '@/infrastructure/share/codec'
import { FULL } from '../infrastructure/samples'

const createDevice = () => {
  const values = new Map<string, string>()
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  }
  const repositories = {
    ...createDexieRepositories(new DrawdownDatabase(crypto.randomUUID())),
    preferences: createPreferencesRepository(storage),
  }
  const app = createUseCases(
    repositories,
    { now: () => new Date('2026-12-27T10:00:00Z'), newId: () => crypto.randomUUID(), protectData: () => {} },
    { backup: jsonBackupFormat, share: shareCodec },
  )
  return { app, repositories }
}

/** A bean and brew that use every feature. */
const fill = async (app: UseCases) => {
  const roaster = await app.addOption('roaster', 'SEY')
  const brand = await app.addOption('brand', 'Homemade')
  const method = await app.addOption('method', 'Funnel', brand.id)
  const accessory = await app.addOption('accessory', 'Spreader', brand.id)
  const bean = await app.addBean({
    name: 'Las Flores',
    roasterId: roaster.id,
    varietyId: 'builtin-4000',
    processId: null,
    roastDate: '2026-12-01',
  })
  const draft = await app.draftFromTemplate(bean.id)
  draft.recipe.methodId = method.id
  draft.recipe.accessoryIds = ['builtin-6000', accessory.id]
  draft.recipe.instructions = 'Stir the bloom 4 times.\nOpen the switch at 2:00.'
  draft.recipe.water = { name: 'Volvic', ppm: 130, notes: 'Bottled' }
  draft.recipe.pours[1]!.technique = { mode: 'advanced', gramsPerSecond: 6.5, note: 'Slow' }
  const cva = createEmptyCva()
  cva.aroma.descriptors.push('floral')
  cva.acidity.intensity = 0
  const brew = await app.addBrew({ ...draft, notes: 'Sweet', score: 4, tds: { percent: 1.4, beverageGrams: null }, cva })
  await app.useAsTemplate(brew.id)
  await app.toggleFavorite(DEFAULT_GRINDER_ID)
  await app.savePreferences({ colorMode: 'light', language: 'es', alwaysShowAdvanced: true })
  return { roaster, brand, method, bean, brew }
}

let app: UseCases
let repositories: ReturnType<typeof createDevice>['repositories']
beforeEach(() => ({ app, repositories } = createDevice()))

describe('backup', () => {
  it('gives back identical data on an empty device', async () => {
    await fill(app)
    const file = await app.exportBackup()
    const other = createDevice()
    await other.app.importBackup(await other.app.readBackup(file), 'replace')
    expect(await other.repositories.archive.read()).toEqual(await repositories.archive.read())
    expect(JSON.parse(await other.app.exportBackup())).toEqual(JSON.parse(file))
  })

  it('replaces everything', async () => {
    const other = createDevice()
    await other.app.addBean({ name: 'Other', roasterId: null, varietyId: null, processId: null, roastDate: null })
    const file = await other.app.exportBackup()
    await fill(app)
    await app.importBackup(await app.readBackup(file), 'replace')
    expect(JSON.parse(await app.exportBackup())).toEqual(JSON.parse(file))
  })

  it('merges by id and keeps the settings of this device', async () => {
    const { bean, brew } = await fill(app)
    const file = await app.exportBackup()
    await app.updateBean(bean.id, { ...bean, name: 'Renamed' })
    await app.deleteBrew(brew.id)
    await app.savePreferences({ colorMode: 'dark', language: 'en', alwaysShowAdvanced: false })
    const extra = await app.addBean({ ...bean, name: 'Extra' })

    await app.importBackup(await app.readBackup(file), 'merge')
    expect((await app.listBeans()).map(({ name }) => name).sort()).toEqual(['Extra', 'Las Flores'])
    expect(await app.getBean(extra.id)).toEqual(extra)
    expect(await app.getBrew(brew.id)).toEqual(brew)
    expect((await app.loadPreferences([])).language).toBe('en')
  })

  it('refuses a file with any wrong value', async () => {
    await fill(app)
    const file = await app.exportBackup()
    const paths: (string | number)[][] = []
    const walk = (value: unknown, path: (string | number)[]) => {
      if (path.length > 0) paths.push(path)
      if (Array.isArray(value)) value.forEach((item, index) => walk(item, [...path, index]))
      else if (value && typeof value === 'object') for (const key in value) walk(value[key as never], [...path, key])
    }
    walk(JSON.parse(file), [])
    expect(paths.length).toBeGreaterThan(100)
    for (const path of paths) {
      const broken = JSON.parse(file)
      const parent = path.slice(0, -1).reduce((at, key) => at[key], broken)
      parent[path.at(-1)!] = [[true]]
      await expect(app.readBackup(JSON.stringify(broken)), path.join('.')).rejects.toMatchObject({ reason: 'damaged' })
    }
  })

  it.each([
    ['', 'damaged'],
    ['{"beans": []}', 'damaged'],
    ['null', 'damaged'],
    ['{"app":"drawdown","formatVersion":5}', 'newer'],
  ])('refuses %j', async (text, reason) => {
    await expect(app.readBackup(text)).rejects.toMatchObject({ reason })
  })

  it('still opens a file from version 1, which had no water, accessories or instructions', async () => {
    const { brew } = await fill(app)
    const file = JSON.parse(await app.exportBackup())
    file.formatVersion = 1
    for (const recipe of [file.brews[0].recipe, file.template]) {
      delete recipe.water
      delete recipe.accessoryIds
      delete recipe.instructions
    }
    const { brews, template } = await app.readBackup(JSON.stringify(file))
    const recipe = { ...brew.recipe, water: null, accessoryIds: [], instructions: '' }
    expect(brews).toEqual([{ ...brew, recipe }])
    expect(template).toEqual(recipe)
  })

  it('refuses a brew without its bean', async () => {
    await fill(app)
    const file = JSON.parse(await app.exportBackup())
    file.beans = []
    await expect(app.readBackup(JSON.stringify(file))).rejects.toMatchObject({ reason: 'damaged' })
  })

  it('changes nothing when writing fails halfway', async () => {
    await fill(app)
    const before = await repositories.archive.read()
    const data = await app.readBackup(await app.exportBackup())
    const failing = { ...data, beans: [], customOptions: [{ ...data.customOptions[0]!, id: null as never }] }
    await expect(app.importBackup(failing, 'replace')).rejects.toThrow()
    expect(await repositories.archive.read()).toEqual(before)
  })
})

describe('sharing', () => {
  const all = { includeBean: true, includeTasting: true }

  it('carries a brew to another device, with the options it needs', async () => {
    const { bean, brew } = await fill(app)
    const link = await app.shareBrew(brew.id, all)
    const other = createDevice()

    const opened = await other.app.openShare(link)
    expect(opened.newOptions.map(({ name }) => name).sort()).toEqual(['Funnel', 'Homemade', 'SEY', 'Spreader'])
    expect((await other.repositories.archive.read()).customOptions).toEqual([])

    const imported = await other.app.importShare(opened.shared, { newBeanName: ' Las Flores ' })
    const stored = await other.repositories.archive.read()
    expect(stored.beans).toMatchObject([{ name: bean.name, varietyId: bean.varietyId, roastDate: bean.roastDate }])
    expect(imported).toMatchObject({ notes: brew.notes, score: brew.score, tds: brew.tds, cva: brew.cva, brewedAt: brew.brewedAt })
    const { methodId, accessoryIds } = imported.recipe
    expect(imported.recipe).toEqual({ ...brew.recipe, methodId, accessoryIds })
    expect(accessoryIds[0]).toBe('builtin-6000')
    expect(stored.customOptions.find(({ id }) => id === accessoryIds[1])?.name).toBe('Spreader')
    const method = stored.customOptions.find(({ id }) => id === imported.recipe.methodId)
    expect(stored.customOptions.find(({ id }) => id === method?.brandId)?.name).toBe('Homemade')
    expect(stored.favorites.size).toBe(0)
  })

  it('reuses options that already exist here', async () => {
    const { brew } = await fill(app)
    const { shared, newOptions } = await app.openShare(await app.shareBrew(brew.id, all))
    expect(newOptions).toEqual([])
    const imported = await app.importShare(shared, { newBeanName: 'Copy' })
    expect(imported.recipe).toEqual(brew.recipe)
  })

  it('leaves out what the sender excluded', async () => {
    const { brew } = await fill(app)
    const opened = await app.openShare(await app.shareBrew(brew.id, { includeBean: false, includeTasting: false }))
    expect(opened.bean).toBeNull()
    expect(opened.brew).toMatchObject({ notes: '', score: null, tds: null, cva: null })
  })

  it('adds to an existing bean without changing it or adding its options', async () => {
    const existing = await app.addBean({ name: 'Mine', roasterId: null, varietyId: null, processId: null, roastDate: null })
    const { shared } = await app.openShare(await shareCodec.encode(FULL))
    await app.importShare(shared, { beanId: existing.id })
    expect(await app.listBeans()).toEqual([existing])
    expect(await app.countBrews(existing.id)).toBe(1)
    expect((await app.listOptions()).some(({ name }) => name === 'SEY')).toBe(false)
  })

  it('saves nothing without a bean name, or for a bean that is gone', async () => {
    const { shared } = await app.openShare(await shareCodec.encode(FULL))
    const before = await repositories.archive.read()
    await expect(app.importShare(shared, { newBeanName: ' ' })).rejects.toMatchObject({ problems: ['nameRequired'] })
    await expect(app.importShare(shared, { beanId: 'gone' })).rejects.toMatchObject({ entity: 'bean' })
    expect(await repositories.archive.read()).toEqual(before)
  })

  it('refuses values that are out of range', async () => {
    const link = await shareCodec.encode({ ...FULL, tasting: { ...FULL.tasting!, score: 9 } })
    await expect(app.openShare(link)).rejects.toMatchObject({ reason: 'damaged' })
  })
})
