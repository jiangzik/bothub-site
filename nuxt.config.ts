import { existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { normalizeDocusRoutes } from './scripts/normalize-docus-routes.mjs'

// 版本号 / 下载 URL 全部由 client 端从 https://bothub.bookab.info/version.json
// fetch 得到，build 阶段不需要知道任何版本信息。
// version.json 的权威源由 bothub 大仓的 release CI 在发版时写入。

const CONTENT_ROOT = resolve(process.cwd(), 'content')
const ORDER_PREFIX_RE = /^\d+\./

const stripOrderPrefix = (segment: string): string => segment.replace(ORDER_PREFIX_RE, '')

const walkMarkdownFiles = (rootDir: string): string[] => {
  if (!existsSync(rootDir)) {
    return []
  }

  const files: string[] = []
  const stack = [rootDir]

  while (stack.length > 0) {
    const current = stack.pop()
    if (!current) {
      continue
    }

    const entries = readdirSync(current, { withFileTypes: true })
    for (const entry of entries) {
      const fullPath = resolve(current, entry.name)
      if (entry.isDirectory()) {
        stack.push(fullPath)
        continue
      }
      if (entry.isFile() && entry.name.endsWith('.md')) {
        files.push(fullPath)
      }
    }
  }

  return files
}

const toContentRoute = (filePath: string): string => {
  const relativePath = filePath.slice(CONTENT_ROOT.length + 1).replace(/\\/g, '/')
  const withoutExt = relativePath.replace(/\.md$/, '')
  const segments = withoutExt.split('/').map(stripOrderPrefix)
  const normalizedSegments = segments.at(-1) === 'index' ? segments.slice(0, -1) : segments
  return `/${normalizedSegments.filter(Boolean).join('/')}`
}

const prerenderRoutes = (() => {
  const routes = new Set<string>(['/', '/zh', '/en', '/zh/pay', '/en/pay', '/zh/account', '/en/account', '/zh/status', '/en/status', '/zh/models', '/en/models'])
  for (const filePath of walkMarkdownFiles(CONTENT_ROOT)) {
    routes.add(toContentRoute(filePath))
  }
  return Array.from(routes)
})()

const normalizeBaseUrl = (value: string): string => {
  const trimmed = value.trim()
  if (!trimmed || trimmed === '/') {
    return '/'
  }
  return `/${trimmed.replace(/^\/+|\/+$/g, '')}/`
}

const isAbsoluteUrl = (value: string): boolean => /^(?:[a-z]+:)?\/\//i.test(value)

const withAppBaseUrl = (baseUrl: string, value?: string): string => {
  if (!value) {
    return ''
  }
  if (isAbsoluteUrl(value)) {
    return value
  }
  const normalized = value.replace(/^\/+/, '')
  if (baseUrl === '/') {
    return `/${normalized}`
  }
  return `${baseUrl}${normalized}`
}

const appBaseUrl = normalizeBaseUrl(process.env.NUXT_APP_BASE_URL || '/')
const enableRobotsTxt = appBaseUrl === '/'
const cloudApiOrigin = (process.env.NUXT_PUBLIC_CLOUD_API_BASE_URL || 'https://bothub-api.bookab.info').trim().replace(/\/+$/, '') || 'https://bothub-api.bookab.info'
const clientCloudApiBaseUrl = process.env.NUXT_PUBLIC_CLOUD_API_BASE_URL !== undefined
  ? process.env.NUXT_PUBLIC_CLOUD_API_BASE_URL.trim().replace(/\/+$/, '')
  : (appBaseUrl === '/' ? '' : cloudApiOrigin)
const siteUrl = (process.env.NUXT_PUBLIC_SITE_URL || (
  appBaseUrl === '/'
    ? 'https://bothub.bookab.info'
    : `https://jiangzik.github.io${appBaseUrl.replace(/\/$/, '')}`
)).replace(/\/+$/, '')
const siteOrigin = new URL(siteUrl).origin

export default defineNuxtConfig({
  extends: ['docus'],
  sourcemap: false,
  ssr: true,
  colorMode: {
    preference: 'light',
    fallback: 'light',
  },
  image: {
    provider: "none",
  },
  icon: {
    fallbackToApi: false,
    clientBundle: {
      icons: [
        'logos:google-play-icon',
        'simple-icons:android',
        'simple-icons:apple',
        'simple-icons:linux',
        'simple-icons:windows11',
        'lucide:arrow-down',
        'lucide:arrow-left',
        'lucide:arrow-right',
        'lucide:arrow-up',
        'lucide:arrow-up-right',
        'lucide:apple',
        'lucide:check',
        'lucide:chevron-down',
        'lucide:chevron-left',
        'lucide:chevron-right',
        'lucide:chevron-up',
        'lucide:chevrons-left',
        'lucide:chevrons-right',
        'lucide:circle-alert',
        'lucide:circle-check',
        'lucide:circle-x',
        'lucide:clock',
        'lucide:copy',
        'lucide:copy-check',
        'lucide:ellipsis',
        'lucide:eye',
        'lucide:eye-off',
        'lucide:file',
        'lucide:folder',
        'lucide:folder-open',
        'lucide:grip-vertical',
        'lucide:hash',
        'lucide:image',
        'lucide:info',
        'lucide:key-round',
        'lucide:library',
        'lucide:lightbulb',
        'lucide:loader-circle',
        'lucide:menu',
        'lucide:message-square-share',
        'lucide:minus',
        'lucide:monitor',
        'lucide:moon',
        'lucide:panel-left-close',
        'lucide:panel-left-open',
        'lucide:plus',
        'lucide:puzzle',
        'lucide:rotate-ccw',
        'lucide:search',
        'lucide:shuffle',
        'lucide:smartphone',
        'lucide:sparkles',
        'lucide:square',
        'lucide:sun',
        'lucide:triangle-alert',
        'lucide:upload',
        'lucide:wrench',
        'lucide:x',
        'lucide:app-window',
        'lucide:chevrons-down',
        'lucide:chevrons-up',
        'lucide:file-spreadsheet',
        'lucide:square-pen',
        'lucide:clock-4',
        'lucide:settings',
        'lucide:brain',
        'lucide:external-link',
        'lucide:file-text',
        'lucide:folder-search',
        'lucide:keyboard',
        'lucide:message-square',
        'lucide:mouse-pointer-2',
        'lucide:mouse-pointer-click',
        'lucide:send',
        'lucide:shield-check',
        'lucide:square-terminal',
        'lucide:star',
        'lucide:wifi',
      ],
      scan: true,
    },
  },
  app: {
    baseURL: appBaseUrl,
    head: {
      link: [
        {
          rel: 'icon',
          type: 'image/png',
          sizes: '32x32',
          href: withAppBaseUrl(appBaseUrl, 'favicon-32.png'),
        },
        {
          rel: 'icon',
          type: 'image/png',
          sizes: '192x192',
          href: withAppBaseUrl(appBaseUrl, 'favicon-192.png'),
        },
        {
          rel: 'apple-touch-icon',
          sizes: '180x180',
          href: withAppBaseUrl(appBaseUrl, 'apple-touch-icon.png'),
        },
        {
          rel: 'shortcut icon',
          href: withAppBaseUrl(appBaseUrl, 'favicon.ico'),
        },
        {
          rel: 'preconnect',
          href: 'https://fonts.googleapis.com',
        },
        {
          rel: 'preconnect',
          href: 'https://fonts.gstatic.com',
          crossorigin: '',
        },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap',
        },
      ],
    },
  },
  nitro: {
    devProxy: {
      '/v1': {
        target: `${cloudApiOrigin}/v1`,
        changeOrigin: true,
      },
    },
    prerender: {
      failOnError: true,
      autoSubfolderIndex: false,
      crawlLinks: true,
      routes: prerenderRoutes,
    },
  },
  runtimeConfig: {
    cloudApiOrigin,
    public: {
      cloudApiBaseUrl: clientCloudApiBaseUrl,
      // 登录、注册、充值、API Key 都在 BotHub Web 里只实现一份，官网只跳过去。
      webAppUrl: (process.env.NUXT_PUBLIC_WEB_APP_URL || 'https://bothub-app.bookab.info').trim(),
    },
  },
  modules: [
    '@nuxtjs/i18n',
    (_options, nuxt) => {
      nuxt.hook('modules:done', () => {
        // Docus contributes pages first; i18n alone adds locale prefixes afterwards.
        nuxt.hook('pages:extend', normalizeDocusRoutes)
        nuxt.options.appConfig.github = false as never

        const locales = nuxt.options.i18n?.locales || []
        const normalizedLocales = locales.map((locale) => {
          if (typeof locale === 'string') {
            return { code: locale, name: locale }
          }
          return { code: locale.code, name: locale.name || locale.code }
        })

        nuxt.options.runtimeConfig.public.docus = {
          ...(nuxt.options.runtimeConfig.public.docus || {}),
          filteredLocales: normalizedLocales,
        }
      })
    },
  ],
  imports: {
    transform: {
      include: [/node_modules[\\/]docus[\\/]app[\\/]/],
    },
  },
  css: ['~/assets/css/ui-overrides.css', '~/assets/css/refined-system.css'],
  i18n: {
    baseUrl: siteOrigin,
    defaultLocale: 'zh',
    strategy: 'prefix',
    langDir: 'locales',
    locales: [
      { code: 'zh', name: '中文', file: 'zh.json' },
      { code: 'en', name: 'English', file: 'en.json' },
    ],
  },
  site: {
    name: 'BotHub',
    url: siteUrl,
  },
  llms: {
    domain: siteUrl,
    title: 'BotHub',
    description: 'BotHub documentation',
  },
  robots: {
    robotsTxt: enableRobotsTxt,
  },
  devServer: {
    host: '0.0.0.0',
    port: 8090,
  },
  appConfig: {
    header: {
      title: 'BotHub',
      logo: {
        light: withAppBaseUrl(appBaseUrl, 'logo.png?v=20260522'),
        dark: withAppBaseUrl(appBaseUrl, 'logo.png?v=20260522'),
        alt: 'BotHub',
        height: '40px',
      },
    },
    ui: {
      colors: {
        primary: 'neutral',
        neutral: 'stone',
      },
      contentSearch: {
        slots: {
          modal: 'bothub-modal-surface bothub-modal--search w-[calc(100vw-1rem)] sm:w-[min(1180px,calc(100vw-2rem))] sm:max-w-none h-[min(84vh,820px)]',
          input: '[&>input]:text-base/5',
        },
      },
    },
    github: false,
  },
})
