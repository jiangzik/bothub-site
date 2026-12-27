import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

function loadModelPricing() {
  const source = readFileSync(new URL('../utils/model-pricing.ts', import.meta.url), 'utf8')
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const context = { exports: {}, Intl, Date }
  vm.runInNewContext(compiled, context)
  return context.exports
}

const { buildModelPriceDisplay, buildModelPromoBadge } = loadModelPricing()

const zhCopy = {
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
  promoDeadlineShort: time => `活动截至 ${time} · 到期恢复原价`,
}

test('active chat promotion displays badge, discounted price, regular price and deadline', () => {
  const now = 1_798_350_000_000
  const model = {
    id: 'gpt-6.3-astra',
    display_name: 'gpt-6.3-astra',
    kind: 'chat',
    billing: 'credits',
    pricing: {
      input_yuan_per_million: 1.5,
      output_yuan_per_million: 6,
      promotion: {
        badge_label: '限时 5 折',
        ends_at: now + 3_600_000,
        regular: {
          input_yuan_per_million: 3,
          output_yuan_per_million: 12,
        },
      },
    },
  }

  const badge = buildModelPromoBadge(model, zhCopy, now)
  const price = buildModelPriceDisplay(model, zhCopy, true, now)

  assert.equal(badge?.label, '限时 5 折')
  assert.equal(badge?.free, false)
  assert.equal(price.promo, true)
  assert.equal(price.limitedFree, false)
  assert.equal(price.value, '¥1.5 / ¥6')
  assert.equal(price.regularValue, '¥3 / ¥12')
  assert.equal(price.unit, '每百万 tokens · 输入 / 输出')
  assert.match(price.deadline, /活动截至 .+ · 到期恢复原价/)
})

test('active image unit promotion displays unit discounted and regular prices', () => {
  const now = 1_798_350_000_000
  const model = {
    id: 'gpt-image-2',
    display_name: 'gpt-image-2',
    kind: 'image_generation',
    billing: 'credits',
    pricing: {
      unit_yuan: 0.04,
      promotion: {
        badge_label: '限时 5 折',
        ends_at: now + 3_600_000,
        regular: { unit_yuan: 0.08 },
      },
    },
  }

  const price = buildModelPriceDisplay(model, zhCopy, true, now)
  assert.equal(price.promo, true)
  assert.equal(price.value, '¥0.04')
  assert.equal(price.regularValue, '¥0.08')
  assert.equal(price.unit, '每次生成')
})

test('expired promotion is hidden and falls back to plain price', () => {
  const now = 1_798_390_000_000
  const model = {
    id: 'gpt-6.3-astra',
    display_name: 'gpt-6.3-astra',
    kind: 'chat',
    billing: 'credits',
    pricing: {
      input_yuan_per_million: 3,
      output_yuan_per_million: 12,
      promotion: {
        badge_label: '限时 5 折',
        ends_at: now - 1000,
        regular: {
          input_yuan_per_million: 3,
          output_yuan_per_million: 12,
        },
      },
    },
  }

  assert.equal(buildModelPromoBadge(model, zhCopy, now), null)
  const price = buildModelPriceDisplay(model, zhCopy, true, now)
  assert.equal(price.promo, false)
  assert.equal(price.regularValue, '')
  assert.equal(price.deadline, '')
  assert.equal(price.value, '¥3 / ¥12')
})

test('limited-time free promotion highlights free badge and shows regular price', () => {
  const now = 1_798_350_000_000
  const model = {
    id: 'demo-free',
    display_name: 'demo-free',
    kind: 'chat',
    billing: 'free',
    pricing: {
      input_yuan_per_million: 0,
      output_yuan_per_million: 0,
      promotion: {
        badge_label: '',
        ends_at: now + 3_600_000,
        regular: {
          input_yuan_per_million: 2,
          output_yuan_per_million: 8,
        },
      },
    },
  }

  const badge = buildModelPromoBadge(model, zhCopy, now)
  assert.equal(badge?.label, '限时免费')
  assert.equal(badge?.free, true)
  const price = buildModelPriceDisplay(model, zhCopy, true, now)
  assert.equal(price.promo, true)
  assert.equal(price.limitedFree, true)
  assert.equal(price.value, '限时免费')
  assert.equal(price.regularValue, '¥2 / ¥8')
})
