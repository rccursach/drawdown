import { createPinia } from 'pinia'
import { createApp } from 'vue'
import { createUseCases } from '@/application'
import { jsonBackupFormat } from '@/infrastructure/backupFormat'
import { DrawdownDatabase } from '@/infrastructure/dexie/database'
import { createDexieRepositories } from '@/infrastructure/dexie/repositories'
import { createPreferencesRepository } from '@/infrastructure/preferences'
import { protectData } from '@/infrastructure/protectData'
import { shareCodec } from '@/infrastructure/share/codec'
import App from '@/ui/App.vue'
import { i18n } from '@/ui/i18n'
import { makeRoomForKeyboard } from '@/ui/keyboard'
import { createAppRouter } from '@/ui/router'
import { usePreferencesStore } from '@/ui/stores/preferences'
import '@/ui/styles/dots.css'
import '@/ui/styles/base.css'
import { useCasesKey } from '@/ui/useCases'

const start = async () => {
  // To move to a backend, replace the repositories here.
  const repositories = {
    ...createDexieRepositories(new DrawdownDatabase()),
    preferences: createPreferencesRepository(localStorage),
  }
  const useCases = createUseCases(
    repositories,
    { now: () => new Date(), newId: () => crypto.randomUUID(), protectData },
    { backup: jsonBackupFormat, share: shareCodec },
  )

  const app = createApp(App).provide(useCasesKey, useCases).use(createPinia()).use(i18n)
  // Before the first render, so the page never flashes in the wrong theme or language.
  await usePreferencesStore().load(navigator.languages)
  app.use(createAppRouter()).mount('#app')
  makeRoomForKeyboard()
}

void start()
