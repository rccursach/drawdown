import type { Score } from '@/domain/entities'

export const SCORES: readonly Score[] = [1, 2, 3, 4, 5]
export const FACES: Readonly<Record<Score, string>> = { 1: '😡', 2: '🫤', 3: '😐', 4: '🙂', 5: '🤩' }
