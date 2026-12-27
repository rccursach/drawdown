import { beanProblems, brewProblems, recipeProblems } from '@/domain/validation'
import { UnreadableError } from './errors'
import type { Backup, Environment, Formats, ImportMode, Repositories } from './ports'
import { createPreferenceUseCases } from './preferences'

export const createBackupUseCases = (repositories: Repositories, { now, protectData }: Environment, { backup }: Formats) => {
  const { archive, preferences } = repositories
  const { loadPreferences } = createPreferenceUseCases(repositories)

  return {
    async exportBackup(): Promise<string> {
      const data = await archive.read()
      const beanIds = new Set(data.beans.map(({ id }) => id))
      return backup.encode({
        ...data,
        brews: data.brews.filter(({ beanId }) => beanIds.has(beanId)),
        exportedAt: now().toISOString(),
        preferences: await loadPreferences([]),
      })
    },

    /** Checks the whole file. Nothing is saved. */
    async readBackup(text: string): Promise<Backup> {
      const data = backup.decode(text)
      const beanIds = new Set(data.beans.map(({ id }) => id))
      const isValid =
        data.beans.every((bean) => beanProblems(bean).length === 0) &&
        data.brews.every((brew) => brewProblems(brew).length === 0 && beanIds.has(brew.beanId)) &&
        (data.template === null || recipeProblems(data.template).length === 0)
      if (!isValid) throw new UnreadableError('damaged')
      return data
    },

    /** Merging keeps this device's settings. Replacing takes everything from the file. */
    async importBackup(data: Backup, mode: ImportMode): Promise<void> {
      await archive.write(data, mode)
      protectData()
      if (mode === 'replace') await preferences.save(data.preferences)
    },
  }
}
