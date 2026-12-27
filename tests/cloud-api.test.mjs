import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { createRequire } from 'node:module'
import { parse, compileScript } from '@vue/compiler-sfc'
import { createSSRApp, h, ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { renderToString } from '@vue/server-renderer'

function loadUtility(file) {
  const source = readFileSync(new URL(`../utils/${file}.ts`, import.meta.url), 'utf8')
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const context = { exports: {}, URL, Intl, Date }
  vm.runInNewContext(compiled, context)
  return context.exports
}

const cloudApi = loadUtility('cloud-api')
const modelPricing = loadUtility('model-pricing')

test('browser uses same-origin /v1 paths when cloudApiBaseUrl is empty', () => {
  assert.equal(
    cloudApi.buildCloudApiUrl('/v1/ai/models', { publicBaseUrl: '', serverOrigin: 'https://bothub-api.bookab.info', isServer: false }),
    '/v1/ai/models',
  )
  assert.equal(
    cloudApi.buildCloudApiUrl('/v1/ai/status', { publicBaseUrl: '', isServer: false }),
    '/v1/ai/status',
  )
})

test('server prerender always resolves an absolute Cloud API origin', () => {
  assert.equal(
    cloudApi.buildCloudApiUrl('/v1/ai/models', { publicBaseUrl: '', serverOrigin: 'https://bothub-api.bookab.info', isServer: true }),
    'https://bothub-api.bookab.info/v1/ai/models',
  )
  assert.equal(
    cloudApi.buildCloudApiUrl('/v1/ai/models', { publicBaseUrl: '', serverOrigin: '', isServer: true }),
    'https://bothub-api.bookab.info/v1/ai/models',
  )
})

test('explicit cloudApiBaseUrl is respected in the browser (e.g. GitHub Pages)', () => {
  assert.equal(
    cloudApi.buildCloudApiUrl('/v1/ai/models', { publicBaseUrl: 'https://bothub-api.bookab.info/', isServer: false }),
    'https://bothub-api.bookab.info/v1/ai/models',
  )
})

test('download mirror config URL on bothub-api is rewritten to same-origin when proxied', () => {
  assert.equal(
    cloudApi.resolveCloudApiConfigUrl('https://bothub-api.bookab.info/v1/release/download-mirrors', {
      publicBaseUrl: '',
      isServer: false,
    }),
    '/v1/release/download-mirrors',
  )
  assert.equal(
    cloudApi.resolveCloudApiConfigUrl('https://bothub-api.bookab.info/v1/release/download-mirrors', {
      publicBaseUrl: 'https://bothub-api.bookab.info',
      isServer: false,
    }),
    'https://bothub-api.bookab.info/v1/release/download-mirrors',
  )
  assert.equal(
    cloudApi.resolveCloudApiConfigUrl('https://cdn.example.com/mirrors.json', {
      publicBaseUrl: '',
      isServer: false,
    }),
    'https://cdn.example.com/mirrors.json',
  )
})

const require = createRequire(import.meta.url)

test('ModelPlaza does not show loading copy in the toolbar when loading fails', async () => {
  const source = readFileSync(new URL('../components/ModelPlaza.vue', import.meta.url), 'utf8')
  const { descriptor } = parse(source, { filename: 'ModelPlaza.vue' })
  const script = compileScript(descriptor, { id: 'model-plaza-test', inlineTemplate: true })
  const compiled = ts.transpileModule(
    script.content.replaceAll('import.meta.server', 'false'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
  ).outputText

  const context = {
    exports: {},
    ref,
    computed,
    onMounted,
    onBeforeUnmount,
    setInterval,
    clearInterval,
    Date,
    Intl,
    require: (id) => {
      if (id === '~/utils/cloud-api') return cloudApi
      if (id === '~/utils/model-pricing') return modelPricing
      return require(id)
    },
    useDocusI18n: () => ({ locale: ref('zh'), localePath: path => `/zh${path === '/' ? '' : path}` }),
    useRuntimeConfig: () => ({ cloudApiOrigin: 'https://bothub-api.bookab.info', public: { cloudApiBaseUrl: '' } }),
    useAsyncData: () => Promise.resolve({
      data: ref({ object: 'list', data: [] }),
      error: ref(new Error('Network error')),
      status: ref('error'),
      refresh: () => {},
    }),
  }
  vm.runInNewContext(compiled, context)
  const app = createSSRApp({ render: () => h(context.exports.default) })
  app.component('UButton', { template: '<button><slot /></button>' })
  app.component('NuxtLink', { template: '<a><slot /></a>' })
  app.component('ClientOnly', { template: '<slot />' })
  const html = await renderToString(app)

  assert.match(html, /模型列表加载失败。/)
  assert.match(html, /加载失败/)
  assert.doesNotMatch(html, /正在加载模型列表/)
  assert.doesNotMatch(html, /免费额度/)
  assert.doesNotMatch(html, /视觉/)
  assert.match(html, /生图/)
  assert.match(html, /生视频/)
})
