import type { Bean, Brew, CatalogOption, Favorite, Id, Recipe } from '@/domain/entities'
import type { Preferences } from '@/domain/preferences'
import type { SharedBrew } from '@/domain/sharing'

// Everything is asynchronous, so these can be backed by a server later.

export interface BeanRepository {
  list(): Promise<Bean[]>
  get(id: Id): Promise<Bean | null>
  save(bean: Bean): Promise<void>
  /** Removes the bean and all of its brews, or nothing at all. */
  removeWithBrews(id: Id): Promise<void>
}

export interface BrewRepository {
  listByBean(beanId: Id): Promise<Brew[]>
  countByBean(beanId: Id): Promise<number>
  get(id: Id): Promise<Brew | null>
  save(brew: Brew): Promise<void>
  remove(id: Id): Promise<void>
}

/** Options added by the user, plus favorites for all options. Built-in options live in the domain. */
export interface CatalogRepository {
  listCustom(): Promise<CatalogOption[]>
  saveCustom(option: CatalogOption): Promise<void>
  /** Removes the option and empties every reference to it, or does nothing at all. */
  removeCustom(id: Id): Promise<void>
  listFavorites(): Promise<ReadonlyMap<Id, Favorite>>
  saveFavorites(favorites: ReadonlyMap<Id, Favorite>): Promise<void>
}

export interface TemplateRepository {
  /** Null when the user has not set a template. */
  get(): Promise<Recipe | null>
  save(recipe: Recipe): Promise<void>
  clear(): Promise<void>
}

export interface PreferencesRepository {
  get(): Promise<Partial<Preferences>>
  save(preferences: Preferences): Promise<void>
}

export interface StoredData {
  beans: Bean[]
  brews: Brew[]
  customOptions: CatalogOption[]
  favorites: ReadonlyMap<Id, Favorite>
  template: Recipe | null
}

/** Merge adds records and overwrites those with the same id. Replace deletes everything first. */
export type ImportMode = 'merge' | 'replace'

/** Everything at once. A write that fails changes nothing. */
export interface ArchiveRepository {
  read(): Promise<StoredData>
  write(data: StoredData, mode: ImportMode): Promise<void>
}

export interface Backup extends StoredData {
  exportedAt: string
  preferences: Preferences
}

/** Decoding throws UnreadableError. */
export interface BackupFormat {
  encode(backup: Backup): string
  decode(text: string): Backup
}

/** Decoding throws UnreadableError. */
export interface ShareCodec {
  encode(brew: SharedBrew): Promise<string>
  decode(data: string): Promise<SharedBrew>
}

export interface Formats {
  backup: BackupFormat
  share: ShareCodec
}

export interface Repositories {
  beans: BeanRepository
  brews: BrewRepository
  catalog: CatalogRepository
  template: TemplateRepository
  preferences: PreferencesRepository
  archive: ArchiveRepository
}

export interface Environment {
  now(): Date
  newId(): Id
  /** Asks the browser not to clear the data. Some ask the user, so call it only once there is data to keep. */
  protectData(): void
}
