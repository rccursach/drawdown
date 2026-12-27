import type { Bean, Id, Timestamps } from '@/domain/entities'
import { assertValid, beanProblems } from '@/domain/validation'
import { NotFoundError } from './errors'
import type { Environment, Repositories } from './ports'

export type BeanInput = Omit<Bean, 'id' | keyof Timestamps>

export const createBeanUseCases = ({ beans, brews }: Repositories, { now, newId, protectData }: Environment) => {
  const getBean = async (id: Id): Promise<Bean> => {
    const bean = await beans.get(id)
    if (!bean) throw new NotFoundError('bean', id)
    return bean
  }

  const prepare = (input: BeanInput): BeanInput => {
    assertValid(beanProblems(input))
    return { ...input, name: input.name.trim() }
  }

  return {
    listBeans: () => beans.list(),
    getBean,

    async addBean(input: BeanInput): Promise<Bean> {
      const timestamp = now().toISOString()
      const bean: Bean = { ...prepare(input), id: newId(), createdAt: timestamp, updatedAt: timestamp }
      await beans.save(bean)
      protectData()
      return bean
    },

    async updateBean(id: Id, input: BeanInput): Promise<Bean> {
      const { createdAt } = await getBean(id)
      const bean: Bean = { ...prepare(input), id, createdAt, updatedAt: now().toISOString() }
      await beans.save(bean)
      return bean
    },

    /** For the confirmation shown before deleting a bean. */
    countBrews: (beanId: Id) => brews.countByBean(beanId),
    deleteBean: (id: Id) => beans.removeWithBrews(id),
  }
}
