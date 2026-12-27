import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { displayName } from '@/domain/catalog/displayName'
import type { CatalogOption, Id, OptionKind } from '@/domain/entities'
import { i18n } from '../i18n'
import { useUseCases } from '../useCases'

export const useCatalogStore = defineStore('catalog', () => {
  const useCases = useUseCases()
  const stored = ref<CatalogOption[]>([])

  const load = async () => {
    stored.value = await useCases.listOptions()
  }

  /** "Other" is the only built-in name that is translated. */
  const options = computed(() =>
    stored.value.map((option) =>
      option.builtIn && option.name === 'Other' ? { ...option, name: i18n.global.t('catalog.other') } : option,
    ),
  )
  const byId = computed(() => new Map(options.value.map((option) => [option.id, option])))

  /** With its brand, or null when the reference is empty. */
  const nameOf = (id: Id | null) => displayName(id, byId.value)
  const ofKind = (kind: OptionKind) => options.value.filter((option) => option.kind === kind)

  const add = async (kind: OptionKind, name: string, brandId: Id | null = null) => {
    const option = await useCases.addOption(kind, name, brandId)
    await load()
    return option
  }
  const toggleFavorite = async (id: Id) => {
    await useCases.toggleFavorite(id)
    await load()
  }
  const remove = async (id: Id) => {
    await useCases.deleteOption(id)
    await load()
  }

  return { byId, nameOf, ofKind, load, add, toggleFavorite, remove }
})
