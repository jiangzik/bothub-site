import type { ServiceStatusResponse } from '~/types/service-status'
import { buildCloudApiUrl, CLOUD_API_WEB_HEADERS } from '~/utils/cloud-api'

export function useModelServiceStatus() {
  const config = useRuntimeConfig()
  const statusUrl = buildCloudApiUrl('/v1/ai/status', {
    publicBaseUrl: config.public.cloudApiBaseUrl,
    serverOrigin: config.cloudApiOrigin,
    isServer: import.meta.server,
  })
  // Status is fetched in the browser, never baked into a static build.
  const result = useAsyncData('bothub-model-service-status', (_app, { signal }) =>
    $fetch<ServiceStatusResponse>(statusUrl, { headers: CLOUD_API_WEB_HEADERS, signal, timeout: 10_000, retry: 0 }),
  { server: false, immediate: false })
  let timer: ReturnType<typeof setInterval> | undefined
  onMounted(() => {
    void result.execute()
    timer = setInterval(() => {
      if (document.visibilityState === 'visible' && result.status.value !== 'pending') void result.refresh()
    }, 60_000)
  })
  onBeforeUnmount(() => clearInterval(timer))
  return result
}
