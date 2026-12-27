export const DEFAULT_CLOUD_API_ORIGIN = 'https://bothub-api.bookab.info'

/**
 * Cloud API 官网调用统一身份头（与 bothub 主仓 `web/src/api/http.ts` 对齐）。
 *
 * `cloud-api` 在客户端最低兼容版本越过 1.0.155 后，会把完全不带身份头的 `client` 受众请求视为旧版客户端（426 `CLIENT_UPGRADE_REQUIRED`）；
 * 声明 `web` 平台后按非桌面/移动端放行，不受客户端版本号下限约束。
 */
export const CLOUD_API_WEB_HEADERS: Readonly<Record<string, string>> = Object.freeze({
  'x-bothub-client-platform': 'web',
})

export interface CloudApiUrlOptions {
  publicBaseUrl?: unknown
  serverOrigin?: unknown
  isServer: boolean
}

const stripTrailingSlash = (value: string): string => value.trim().replace(/\/+$/, '')

/**
 * 解析官网访问 Cloud API 的根地址：
 * - 服务端渲染 / 静态预渲染必须使用绝对地址（无浏览器同源上下文）。
 * - 浏览器在根路径部署（官网 `bothub.bookab.info` 由 Nginx 反代 `/v1/`，本地开发由 Nitro devProxy 代理 `/v1/`）默认走同源 `/v1/...`，
 *   避免向独立 API 域名发起跨域请求与 OPTIONS 预检（与 `bothub-app.bookab.info` 一致）。
 * - 若显式设置了 `NUXT_PUBLIC_CLOUD_API_BASE_URL` 或部署在子路径（如 GitHub Pages），则使用对应外部地址。
 */
export function resolveCloudApiBaseUrl(options: CloudApiUrlOptions): string {
  const publicBase = stripTrailingSlash(String(options.publicBaseUrl ?? ''))
  if (!options.isServer) {
    return publicBase
  }
  const serverOrigin = stripTrailingSlash(String(options.serverOrigin ?? ''))
  return publicBase || serverOrigin || DEFAULT_CLOUD_API_ORIGIN
}

export function buildCloudApiUrl(path: string, options: CloudApiUrlOptions): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const base = resolveCloudApiBaseUrl(options)
  return base ? `${base}${normalizedPath}` : normalizedPath
}

/**
 * 在同源代理可用时，将 `version.json` 中指向 `bothub-api` 的 `/v1/...` 配置地址改写为同源相对路径，
 * 避免浏览器跨域读取被拦截；其他外部 HTTPS 地址保持原样。
 */
export function resolveCloudApiConfigUrl(rawUrl: string | undefined, options: CloudApiUrlOptions): string {
  const fallback = buildCloudApiUrl('/v1/release/download-mirrors', options)
  if (!rawUrl) {
    return fallback
  }
  if (rawUrl.startsWith('/v1/')) {
    return buildCloudApiUrl(rawUrl, options)
  }
  try {
    const parsed = new URL(rawUrl)
    const clientBase = resolveCloudApiBaseUrl(options)
    const configuredOrigin = stripTrailingSlash(String(options.serverOrigin ?? '')) || DEFAULT_CLOUD_API_ORIGIN
    if (
      !options.isServer
      && !clientBase
      && parsed.pathname.startsWith('/v1/')
      && (parsed.origin === new URL(configuredOrigin).origin || parsed.origin === new URL(DEFAULT_CLOUD_API_ORIGIN).origin)
    ) {
      return `${parsed.pathname}${parsed.search}`
    }
    return parsed.toString()
  }
  catch {
    return fallback
  }
}
