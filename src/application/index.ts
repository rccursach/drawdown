import { createBackupUseCases } from './backup'
import { createBeanUseCases } from './beans'
import { createBrewUseCases } from './brews'
import { createCatalogUseCases } from './catalog'
import { createPreferenceUseCases } from './preferences'
import type { Environment, Formats, Repositories } from './ports'
import { createShareUseCases } from './sharing'

export const createUseCases = (repositories: Repositories, environment: Environment, formats: Formats) => ({
  ...createBeanUseCases(repositories, environment),
  ...createBrewUseCases(repositories, environment),
  ...createCatalogUseCases(repositories, environment),
  ...createPreferenceUseCases(repositories),
  ...createBackupUseCases(repositories, environment, formats),
  ...createShareUseCases(repositories, environment, formats),
})

export type UseCases = ReturnType<typeof createUseCases>
