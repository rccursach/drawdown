import type { Bean, Brew, Id } from '@/domain/entities'
import { fromSharedBrew, toSharedBrew, type ShareChoices, type SharedBrew } from '@/domain/sharing'
import { assertValid, beanProblems, brewProblems } from '@/domain/validation'
import { createBeanUseCases } from './beans'
import { createBrewUseCases } from './brews'
import { createCatalogUseCases } from './catalog'
import { UnreadableError } from './errors'
import type { Environment, Formats, Repositories } from './ports'

export type ImportTarget = { beanId: Id } | { newBeanName: string }

export const createShareUseCases = (repositories: Repositories, environment: Environment, { share }: Formats) => {
  const { getBean } = createBeanUseCases(repositories, environment)
  const { getBrew } = createBrewUseCases(repositories, environment)
  const { listOptions } = createCatalogUseCases(repositories, environment)
  const { now, newId, protectData } = environment

  return {
    /** The text that goes into the link. */
    async shareBrew(brewId: Id, choices: ShareChoices): Promise<string> {
      const brew = await getBrew(brewId)
      return share.encode(toSharedBrew(brew, await getBean(brew.beanId), await listOptions(), choices))
    },

    /** Reads and checks a link. Nothing is saved. */
    async openShare(data: string) {
      const shared = await share.decode(data)
      const opened = fromSharedBrew(shared, await listOptions(), newId)
      const problems = [...brewProblems(opened.brew), ...(opened.bean ? beanProblems(opened.bean) : [])]
      if (problems.length > 0) throw new UnreadableError('damaged')
      return { shared, ...opened }
    },

    /** Saves the brew, and the bean and options it needs, or nothing at all. Stars nothing. */
    async importShare(shared: SharedBrew, target: ImportTarget): Promise<Brew> {
      const timestamps = { createdAt: now().toISOString(), updatedAt: now().toISOString() }
      const isNewBean = 'newBeanName' in target
      const source = isNewBean ? shared : { ...shared, bean: null }
      const { bean: sharedBean, brew: content, newOptions } = fromSharedBrew(source, await listOptions(), newId)

      const beans: Bean[] = []
      let beanId: Id
      if (isNewBean) {
        const details = sharedBean ?? { roasterId: null, varietyId: null, processId: null, roastDate: null }
        const bean = { ...details, ...timestamps, id: newId(), name: target.newBeanName.trim() }
        assertValid(beanProblems(bean))
        beans.push(bean)
        beanId = bean.id
      } else {
        beanId = (await getBean(target.beanId)).id
      }
      const brew: Brew = { ...content, ...timestamps, id: newId(), beanId }
      assertValid(brewProblems(brew))
      await repositories.archive.write(
        { beans, brews: [brew], customOptions: newOptions, favorites: new Map(), template: null },
        'merge',
      )
      protectData()
      return brew
    },
  }
}
