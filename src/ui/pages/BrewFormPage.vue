<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { BrewInput } from '@/application/brews'
import { createEmptyCva, cvaOrNull } from '@/domain/cva'
import type { Grind, Id, Temperature } from '@/domain/entities'
import { TEMPERATURE } from '@/domain/limits'
import { formatRatio } from '@/domain/recipe'
import { createEmptyWater, waterOrNull } from '@/domain/water'
import AccessoriesField from '../components/AccessoriesField.vue'
import AdvancedSection from '../components/AdvancedSection.vue'
import CvaField from '../components/CvaField.vue'
import DurationField from '../components/DurationField.vue'
import ErrorList from '../components/ErrorList.vue'
import LoadStatus from '../components/LoadStatus.vue'
import NumberField from '../components/NumberField.vue'
import OptionPicker from '../components/OptionPicker.vue'
import PoursField from '../components/PoursField.vue'
import ScoreField from '../components/ScoreField.vue'
import SegmentedField from '../components/SegmentedField.vue'
import TdsField from '../components/TdsField.vue'
import UpLink from '../components/UpLink.vue'
import WaterField from '../components/WaterField.vue'
import { fromLocalInput, sliderFill, toLocalInput } from '../format'
import { useCatalogStore } from '../stores/catalog'
import { useLoad } from '../useLoad'
import { useGoUp } from '../goUp'
import { useSave } from '../useSave'
import { useUseCases } from '../useCases'

/** Editing has a brewId. A new brew has a beanId, and maybe the brew it repeats. */
const props = defineProps<{ beanId?: Id; brewId?: Id; fromBrewId?: Id }>()
const { t } = useI18n()
const { leaveFor } = useGoUp()
const catalog = useCatalogStore()
const { getBean, getBrew, draftFromTemplate, draftFromBrew, addBrew, updateBrew } = useUseCases()
const { errors, saving, run } = useSave()

const loadInput = async (): Promise<BrewInput> => {
  if (props.brewId) {
    const { beanId, brewedAt, recipe, notes, score, tds, cva } = await getBrew(props.brewId)
    return { beanId, brewedAt, recipe, notes, score, tds, cva }
  }
  return props.fromBrewId ? draftFromBrew(props.fromBrewId) : draftFromTemplate(props.beanId!)
}
const { data, failure } = useLoad(async () => {
  const brew = reactive(await loadInput())
  const water = ref(brew.recipe.water ?? createEmptyWater())
  return { brew, water, cva: ref(brew.cva ?? createEmptyCva()), bean: await getBean(brew.beanId) }
})

const brewedAt = computed({
  get: () => toLocalInput(data.value!.brew.brewedAt),
  set: (value) => (data.value!.brew.brewedAt = fromLocalInput(value)),
})
// Each mode has its own range, so switching starts from that mode's default.
const temperatureMode = computed({
  get: () => data.value!.brew.recipe.temperature.mode,
  set: (mode: Temperature['mode']) =>
    (data.value!.brew.recipe.temperature = { mode, celsius: TEMPERATURE[mode].initial }),
})
// Settings do not carry over between grinders.
const grinderId = computed({
  get: () => data.value!.brew.recipe.grind.grinderId,
  set: (id) => {
    const { grind } = data.value!.brew.recipe
    if (id !== grind.grinderId) Object.assign(grind, { grinderId: id, setting: '' })
  },
})
const temperatureModes = computed(() =>
  (['hot', 'cold'] satisfies Temperature['mode'][]).map((value) => ({ value, label: t(`recipe.${value}`) })),
)
const grindUnits = computed(() =>
  (['clicks', 'dial', 'turns'] satisfies Grind['unit'][]).map((value) => ({ value, label: t(`recipe.${value}`) })),
)

// An error inside a collapsed section would be hard to find.
const advanced = ref<InstanceType<typeof AdvancedSection>>()
watch(errors, (keys) => {
  const inside = ['problems.mineralsInvalid', 'problems.tdsInvalid', 'problems.cvaInvalid']
  if (keys.some((key) => inside.includes(key))) advanced.value?.show()
})

const save = () =>
  run(async () => {
    const { brew, water, cva } = data.value!
    const recipe = { ...brew.recipe, water: waterOrNull(water.value), instructions: brew.recipe.instructions.trim() }
    const input = { ...brew, recipe, cva: cvaOrNull(cva.value) }
    const { id } = props.brewId ? await updateBrew(props.brewId, input) : await addBrew(input)
    await catalog.load() // Saving stars the gear that was used.
    await leaveFor({ name: 'brew', params: { brewId: id } })
  })
</script>

<template>
  <h1>{{ t(brewId ? 'brews.edit' : 'brews.new') }}</h1>
  <LoadStatus v-if="!data" :failure="failure" />
  <form v-else class="stack" novalidate @submit.prevent="save">
    <p class="subtitle muted">{{ data.bean.name }}</p>

    <section class="card stack">
      <h2>{{ t('brews.gear') }}</h2>
      <div class="wide-columns">
        <OptionPicker v-model="data.brew.recipe.methodId" kind="method" :label="t('brews.method')" />
        <OptionPicker v-model="data.brew.recipe.filterId" kind="filter" :label="t('brews.filter')" />
      </div>
      <AccessoriesField v-model="data.brew.recipe.accessoryIds" />
      <OptionPicker v-model="grinderId" kind="grinder" :label="t('recipe.grinder')" />
      <div class="grind">
        <label class="field">
          <span class="label">{{ t('recipe.grindSetting') }}</span>
          <input v-model="data.brew.recipe.grind.setting" type="text" autocomplete="off" />
        </label>
        <SegmentedField
          v-model="data.brew.recipe.grind.unit"
          :label="t('recipe.grindUnit')"
          :options="grindUnits"
          hide-label
        />
      </div>
    </section>

    <section class="card stack">
      <h2>{{ t('brews.recipe') }}</h2>
      <div class="dose">
        <NumberField v-model="data.brew.recipe.coffeeGrams" :label="t('recipe.coffee')" unit="g" />
        <NumberField v-model="data.brew.recipe.waterGrams" :label="t('recipe.water')" unit="g" />
        <div class="field">
          <span id="ratio-label" class="label">{{ t('brews.ratio') }}</span>
          <output class="ratio readout" aria-labelledby="ratio-label">{{
            formatRatio(data.brew.recipe.coffeeGrams, data.brew.recipe.waterGrams) ?? t('common.none')
          }}</output>
        </div>
      </div>
      <div class="wide-columns">
        <DurationField v-model="data.brew.recipe.totalSeconds" :label="t('brews.totalTime')" />
        <div class="stack">
          <SegmentedField v-model="temperatureMode" :label="t('recipe.temperature')" :options="temperatureModes" />
          <label class="slider">
            <span class="visually-hidden">{{ t('recipe.temperature') }}</span>
            <!-- Keyed by mode: the browser clamps a new value to the old range if the element is reused. -->
            <input
              :key="temperatureMode"
              v-model.number="data.brew.recipe.temperature.celsius"
              type="range"
              :min="TEMPERATURE[temperatureMode].min"
              :max="TEMPERATURE[temperatureMode].max"
              :style="sliderFill(data.brew.recipe.temperature.celsius, TEMPERATURE[temperatureMode])"
              :aria-valuetext="`${data.brew.recipe.temperature.celsius} °C`"
            />
            <output class="readout">{{ data.brew.recipe.temperature.celsius }} °C</output>
          </label>
        </div>
      </div>
    </section>

    <section class="stack">
      <h2>{{ t('pours.title') }}</h2>
      <PoursField
        v-model="data.brew.recipe.pours"
        :water-grams="data.brew.recipe.waterGrams"
        :total-seconds="data.brew.recipe.totalSeconds"
      />
      <label class="field">
        <span class="label">{{ t('recipe.instructions') }}</span>
        <textarea
          v-model="data.brew.recipe.instructions"
          rows="4"
          :placeholder="t('recipe.instructionsExample')"
        />
      </label>
    </section>

    <section class="card stack">
      <h2>{{ t('brews.tasting') }}</h2>
      <ScoreField v-model="data.brew.score" />
      <label class="field">
        <span class="label">{{ t('brews.notes') }}</span>
        <textarea v-model="data.brew.notes" rows="4" />
      </label>
      <label class="field">
        <span class="label">{{ t('brews.date') }}</span>
        <input v-model="brewedAt" type="datetime-local" />
      </label>
      <!-- The water carries over from the last recipe, so its name shows even when collapsed. -->
      <AdvancedSection ref="advanced" :summary="data.water.value.name">
        <WaterField v-model="data.water.value" />
        <TdsField
          v-model="data.brew.tds"
          :coffee-grams="data.brew.recipe.coffeeGrams"
          :water-grams="data.brew.recipe.waterGrams"
        />
        <CvaField v-model="data.cva.value" />
      </AdvancedSection>
    </section>

    <div class="save-bar">
      <ErrorList :errors="errors" />
      <div class="actions">
        <UpLink
          :to="brewId ? { name: 'brew', params: { brewId } } : { name: 'bean', params: { beanId: data.brew.beanId } }"
          class="button"
        >
          {{ t('common.cancel') }}
        </UpLink>
        <button type="submit" class="primary" :disabled="saving">{{ t('common.save') }}</button>
      </div>
    </div>
  </form>
</template>

<style scoped>
.subtitle {
  margin: -0.75rem 0 0;
}
.dose {
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  gap: 0.75rem;
}
.ratio {
  display: flex;
  align-items: center;
  min-width: 4rem;
  min-height: 2.75rem;
  font-size: 1.5rem;
}
.grind {
  display: grid;
  grid-template-columns: minmax(6rem, 1fr) 2fr;
  gap: 0.75rem;
  align-items: end;
}
.slider {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.slider output {
  min-width: 4.5rem;
  font-size: 1.4rem;
  text-align: right;
}
.save-bar {
  position: sticky;
  bottom: 0;
  margin: 0 -1rem;
  padding: 0.75rem 1rem;
  border-top: 1px solid var(--line);
  background: var(--bg);
}
/* Back to the end of the form while typing. See keyboard.ts. */
:root[data-typing] .save-bar {
  position: static;
}
</style>
