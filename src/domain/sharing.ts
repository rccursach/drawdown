import { builtInId } from './catalog/builtInOptions'
import type { Bean, Brew, CatalogOption, Grind, Id, OptionKind, Recipe, Tds, CvaAssessment } from './entities'

/** Ids mean nothing on another device, so options travel by share code or by name. */
export type SharedOption = { shareCode: number } | { name: string; brand: SharedOption | null }

export interface SharedBean {
  name: string
  roaster: SharedOption | null
  variety: SharedOption | null
  process: SharedOption | null
  roastDate: string | null
}

export interface SharedTasting {
  notes: string
  score: number | null
  tds: Tds | null
  cva: CvaAssessment | null
}

export interface SharedBrew {
  brewedAt: string
  recipe: Omit<Recipe, 'methodId' | 'filterId' | 'accessoryIds' | 'grind'> & {
    method: SharedOption | null
    filter: SharedOption | null
    accessories: SharedOption[]
    grind: Omit<Grind, 'grinderId'> & { grinder: SharedOption | null }
  }
  /** Null when the sender left it out. */
  bean: SharedBean | null
  /** Null when the sender left it out. */
  tasting: SharedTasting | null
}

export interface ShareChoices {
  includeBean: boolean
  includeTasting: boolean
}

export const toSharedBrew = (
  brew: Brew,
  bean: Bean,
  options: readonly CatalogOption[],
  { includeBean, includeTasting }: ShareChoices,
): SharedBrew => {
  const byId = new Map(options.map((option) => [option.id, option]))
  const share = (id: Id | null): SharedOption | null => {
    const option = id === null ? undefined : byId.get(id)
    if (!option) return null
    return option.shareCode === null
      ? { name: option.name, brand: share(option.brandId) }
      : { shareCode: option.shareCode }
  }
  const { methodId, filterId, accessoryIds, grind, ...recipe } = brew.recipe
  return {
    brewedAt: brew.brewedAt,
    recipe: {
      ...recipe,
      method: share(methodId),
      filter: share(filterId),
      accessories: accessoryIds.map(share).filter((option) => option !== null),
      grind: { grinder: share(grind.grinderId), setting: grind.setting, unit: grind.unit },
    },
    bean: includeBean
      ? {
          name: bean.name,
          roaster: share(bean.roasterId),
          variety: share(bean.varietyId),
          process: share(bean.processId),
          roastDate: bean.roastDate,
        }
      : null,
    tasting: includeTasting ? { notes: brew.notes, score: brew.score, tds: brew.tds, cva: brew.cva } : null,
  }
}

/**
 * Turns a shared brew back into records for this device. A name that exactly
 * matches an existing option reuses it. The rest are returned as `newOptions`,
 * which nothing has saved yet.
 */
export const fromSharedBrew = (shared: SharedBrew, options: readonly CatalogOption[], newId: () => Id) => {
  const newOptions: CatalogOption[] = []
  const resolve = (kind: OptionKind, option: SharedOption | null): Id | null => {
    if (option === null) return null
    if ('shareCode' in option) return builtInId(option.shareCode)
    const { name } = option
    const brandId = resolve('brand', option.brand)
    const existing = [...options, ...newOptions].find(
      (candidate) => candidate.kind === kind && candidate.name === name && candidate.brandId === brandId,
    )
    if (existing) return existing.id
    const added: CatalogOption = {
      id: newId(),
      kind,
      name,
      brandId,
      builtIn: false,
      shareCode: null,
      favorite: 'auto',
    }
    newOptions.push(added)
    return added.id
  }
  const { method, filter, accessories, grind, ...recipe } = shared.recipe
  const { bean, tasting } = shared
  return {
    bean: bean && {
      name: bean.name,
      roasterId: resolve('roaster', bean.roaster),
      varietyId: resolve('variety', bean.variety),
      processId: resolve('process', bean.process),
      roastDate: bean.roastDate,
    },
    brew: {
      brewedAt: shared.brewedAt,
      recipe: {
        ...recipe,
        methodId: resolve('method', method),
        filterId: resolve('filter', filter),
        accessoryIds: [...new Set(accessories.map((option) => resolve('accessory', option)))].filter((id) => id !== null),
        grind: { grinderId: resolve('grinder', grind.grinder), setting: grind.setting, unit: grind.unit },
      },
      notes: tasting?.notes ?? '',
      score: (tasting?.score ?? null) as Brew['score'],
      tds: tasting?.tds ?? null,
      cva: tasting?.cva ?? null,
    },
    newOptions,
  }
}
