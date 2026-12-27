import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

const lint = async (filePath: string, code: string) => {
  const [result] = await new ESLint().lintText(code, { filePath })
  return result!.messages.map((message) => message.ruleId)
}

describe('layer rules', () => {
  it.each([
    ['src/domain/x.ts', "import '@/application/ports'"],
    ['src/domain/x.ts', "import 'vue'"],
    ['src/application/x.ts', "import '@/infrastructure/dexie/database'"],
    ['src/application/x.ts', "import '../ui/router'"],
    ['src/infrastructure/x.ts', "import '@/ui/router'"],
    ['src/ui/x.ts', "import 'dexie'"],
    ['src/ui/x.ts', "import '@/infrastructure/dexie/database'"],
  ])('%s rejects %s', async (file, code) => {
    expect(await lint(file, code)).toContain('no-restricted-imports')
  })

  it('rejects browser storage outside infrastructure', async () => {
    expect(await lint('src/ui/x.ts', "localStorage.getItem('a')")).toContain('no-restricted-globals')
  })

  it.each([
    ['src/application/x.ts', "import '@/domain/recipe'"],
    ['src/infrastructure/x.ts', "import '@/application/ports'"],
    ['src/ui/x.ts', "import '@/application/ports'"],
  ])('%s accepts %s', async (file, code) => {
    expect(await lint(file, code)).toEqual([])
  })
})
