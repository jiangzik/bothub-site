<script setup lang="ts">
import { buildCloudApiUrl, CLOUD_API_WEB_HEADERS } from '~/utils/cloud-api'
import {
  buildModelPriceDisplay,
  buildModelPromoBadge,
  type ModelKind,
  type PublicModel,
} from '~/utils/model-pricing'

type ModelFilter = 'all' | 'chat' | 'image_generation' | 'video_generation' | 'text_to_speech'

interface ModelCatalogResponse {
  object: string
  data: PublicModel[]
}

const { locale, localePath } = useDocusI18n()
const runtimeConfig = useRuntimeConfig()
const isZh = computed(() => locale.value !== 'en')
const activeFilter = ref<ModelFilter>('all')
const nowMs = ref(Date.now())

const copy = computed(() => isZh.value ? {
  index: '模型广场',
  intro: '登录就能用，按用量计费，价格都列在下面。也可以填自己的 API Key。',
  filters: {
    all: '全部',
    chat: '对话',
    image_generation: '生图',
    video_generation: '生视频',
    text_to_speech: '语音',
  },
  columns: ['模型', '类型', '价格'],
  kinds: {
    chat: '对话',
    image_generation: '生图',
    video_generation: '生视频',
    text_to_speech: '语音',
  },
  count: (n: number) => `共 ${n} 个模型`,
  syncing: '正在加载模型列表',
  loadFailed: '加载失败',
  free: '免费额度',
  metered: '按量计费',
  inputOutput: '每百万 tokens · 输入 / 输出',
  perImage: '每次生成',
  perSecond: '每秒视频',
  perAudio: '按文本用量',
  perTextBytes: '每百万文本字节',
  included: '登录即可用',
  promoDefaultBadge: '限时特惠',
  promoFreeBadge: '限时免费',
  regularPrefix: (price: string) => `原价 ${price}`,
  promoDeadlineShort: (time: string) => `活动截至 ${time} · 到期恢复原价`,
  more: '模型和价格会更新，以实际使用时为准。',
} : {
  index: 'Model Plaza',
  intro: 'Sign in and start. Pay only for what you use; prices are listed below. You can also bring your own API key.',
  filters: {
    all: 'All',
    chat: 'Chat',
    image_generation: 'Image',
    video_generation: 'Video',
    text_to_speech: 'Voice',
  },
  columns: ['Model', 'Type', 'Pricing'],
  kinds: {
    chat: 'Chat',
    image_generation: 'Image',
    video_generation: 'Video',
    text_to_speech: 'Voice',
  },
  count: (n: number) => `${n} models`,
  syncing: 'Loading models',
  loadFailed: 'Load failed',
  free: 'Free quota',
  metered: 'Usage based',
  inputOutput: 'Per 1M tokens · input / output',
  perImage: 'Per generation',
  perSecond: 'Per video second',
  perAudio: 'By text usage',
  perTextBytes: 'Per 1M text bytes',
  included: 'Available after sign-in',
  promoDefaultBadge: 'Limited offer',
  promoFreeBadge: 'Limited-time free',
  regularPrefix: (price: string) => `Regular ${price}`,
  promoDeadlineShort: (time: string) => `Ends ${time} · Reverts to regular price`,
  more: 'Models and prices change over time. What you see in the app is current.',
})

const catalogUrl = buildCloudApiUrl('/v1/ai/models', {
  publicBaseUrl: runtimeConfig.public.cloudApiBaseUrl,
  serverOrigin: runtimeConfig.cloudApiOrigin,
  isServer: import.meta.server,
})
const emptyCatalog = (): ModelCatalogResponse => ({ object: 'list', data: [] })
const fetchCatalog = async (): Promise<ModelCatalogResponse> => {
  const response = await $fetch<ModelCatalogResponse>(catalogUrl, {
    headers: CLOUD_API_WEB_HEADERS,
    query: { sort: 'marketplace' },
    timeout: 8_000,
    retry: 1,
  })

  return {
    object: response.object,
    data: (response.data || []).map(model => ({
      id: model.id,
      display_name: model.display_name,
      kind: model.kind,
      input_modalities: model.input_modalities,
      capabilities: {
        vision: model.capabilities?.vision === true,
      },
      billing: model.billing,
      summary: model.summary,
      pricing: model.pricing
        ? {
            input_yuan_per_million: model.pricing.input_yuan_per_million,
            output_yuan_per_million: model.pricing.output_yuan_per_million,
            unit_yuan: model.pricing.unit_yuan,
            promotion: model.pricing.promotion
              ? {
                  schedule_id: model.pricing.promotion.schedule_id,
                  badge_label: model.pricing.promotion.badge_label,
                  starts_at: model.pricing.promotion.starts_at,
                  ends_at: model.pricing.promotion.ends_at,
                  regular: model.pricing.promotion.regular
                    ? {
                        input_yuan_per_million: model.pricing.promotion.regular.input_yuan_per_million,
                        output_yuan_per_million: model.pricing.promotion.regular.output_yuan_per_million,
                        unit_yuan: model.pricing.promotion.regular.unit_yuan,
                      }
                    : null,
                }
              : null,
          }
        : null,
    })),
  }
}

const { data: catalog, error: catalogError, status: catalogStatus, refresh: refreshCatalog } = await useAsyncData(
  `bothub-public-model-catalog-${locale.value}`,
  fetchCatalog,
  { default: emptyCatalog },
)
let clockTimer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  nowMs.value = Date.now()
  void refreshCatalog()
  clockTimer = setInterval(() => {
    nowMs.value = Date.now()
  }, 60_000)
})
onBeforeUnmount(() => clearInterval(clockTimer))

const models = computed(() => catalog.value?.data || [])
const liveStatusText = computed(() => {
  if (models.value.length > 0) return copy.value.count(models.value.length)
  if (catalogStatus.value === 'pending') return copy.value.syncing
  if (catalogError.value) return copy.value.loadFailed
  return copy.value.count(0)
})

const matchesFilter = (model: PublicModel, filter: ModelFilter): boolean => {
  if (filter === 'all') return true
  return model.kind === filter
}

const ALL_FILTERS: readonly ModelFilter[] = ['all', 'chat', 'image_generation', 'video_generation', 'text_to_speech']
const filterItems = computed(() => ALL_FILTERS
  .map(value => ({
    value,
    label: copy.value.filters[value],
    count: models.value.filter(model => matchesFilter(model, value)).length,
  }))
  .filter(item => item.value !== 'text_to_speech' || item.count > 0))

const visibleModels = computed(() => models.value.filter(model => matchesFilter(model, activeFilter.value)))

const kindLabel = (kind: ModelKind): string => copy.value.kinds[kind as keyof typeof copy.value.kinds] || kind.replaceAll('_', ' ')
const promoBadge = (model: PublicModel) => buildModelPromoBadge(model, copy.value, nowMs.value)
const priceInfo = (model: PublicModel) => buildModelPriceDisplay(model, copy.value, isZh.value, nowMs.value)
</script>

<template>
  <main class="site-page signal-model-plaza" aria-labelledby="model-plaza-title">
    <header class="signal-section-head signal-model-plaza-head">
      <div>
        <h1 id="model-plaza-title">{{ copy.index }}</h1>
      </div>
      <p>{{ copy.intro }}</p>
    </header>

    <div class="signal-model-browser">
      <div class="signal-model-toolbar">
        <div class="signal-model-filters" role="tablist" :aria-label="copy.index">
          <button
            v-for="item in filterItems"
            :key="item.value"
            type="button"
            role="tab"
            :aria-selected="activeFilter === item.value"
            :class="{ active: activeFilter === item.value }"
            @click="activeFilter = item.value"
          >
            {{ item.label }} <span>{{ item.count }}</span>
          </button>
        </div>
        <p class="signal-model-live" aria-live="polite">
          {{ liveStatusText }}
        </p>
      </div>

      <div class="signal-model-table-head" aria-hidden="true">
        <span v-for="column in copy.columns" :key="column">{{ column }}</span>
      </div>

      <div class="signal-model-list">
        <article v-for="model in visibleModels" :key="model.id" class="signal-model-row">
          <div class="signal-model-identity">
            <div class="signal-model-identity-head">
              <strong :title="model.display_name || model.id">{{ model.display_name || model.id }}</strong>
              <span
                v-if="promoBadge(model)"
                class="signal-model-promo-chip"
                :class="promoBadge(model)?.free ? 'signal-model-promo-chip--free' : 'signal-model-promo-chip--promo'"
              >
                {{ promoBadge(model)?.label }}
              </span>
            </div>
            <small v-if="model.summary">{{ model.summary }}</small>
          </div>
          <span class="signal-model-kind">{{ kindLabel(model.kind) }}</span>
          <div class="signal-model-price">
            <div class="signal-model-price-line">
              <strong
                :class="priceInfo(model).promo
                  ? (priceInfo(model).limitedFree ? 'signal-model-price-now--free' : 'signal-model-price-now--promo')
                  : ''"
              >
                {{ priceInfo(model).value }}
              </strong>
              <del v-if="priceInfo(model).regularValue" class="signal-model-price-regular">
                {{ copy.regularPrefix(priceInfo(model).regularValue) }}
              </del>
            </div>
            <small v-if="priceInfo(model).unit">{{ priceInfo(model).unit }}</small>
            <ClientOnly>
              <small v-if="priceInfo(model).deadline" class="signal-model-promo-deadline">
                {{ priceInfo(model).deadline }}
              </small>
            </ClientOnly>
          </div>
        </article>
        <div v-if="catalogError" class="signal-model-empty" role="alert">
          {{ isZh ? '模型列表加载失败。' : 'Could not load models.' }}
          <UButton color="neutral" variant="ghost" :loading="catalogStatus === 'pending'" @click="refreshCatalog()">{{ isZh ? '重试' : 'Retry' }}</UButton>
        </div>
        <div v-else-if="visibleModels.length === 0" class="signal-model-empty">{{ catalogStatus === 'pending' ? copy.syncing : (isZh ? '暂无匹配模型' : 'No matching models') }}</div>
      </div>

      <footer class="signal-model-footer">
        <p>{{ copy.more }}</p>
        <NuxtLink :to="localePath('/status')">{{ isZh ? '查看模型服务状态' : 'View model service status' }} →</NuxtLink>
      </footer>
    </div>
  </main>
</template>

<style scoped>
.signal-model-plaza { border-bottom: 0; }
.signal-model-plaza-head { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; margin-bottom: 32px; }
.signal-model-plaza-head > p { max-width: 680px; margin: 0; font-size: 14px; line-height: 1.8; }
h1 { margin: 0; color: var(--ink); font-size: 32px; font-weight: 700; line-height: 1.2; letter-spacing: -0.02em; }
.signal-model-footer a { font-size: 13px; text-decoration: underline; text-underline-offset: 4px; }
</style>
