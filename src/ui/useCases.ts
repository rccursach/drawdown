import { inject, type InjectionKey } from 'vue'
import type { UseCases } from '@/application'

export const useCasesKey: InjectionKey<UseCases> = Symbol('useCases')

export const useUseCases = (): UseCases => {
  const useCases = inject(useCasesKey)
  if (!useCases) throw new Error('Use cases were not provided')
  return useCases
}
