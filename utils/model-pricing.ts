export type ModelKind = 'chat' | 'image_generation' | 'video_generation' | 'text_to_speech' | string

export interface ModelRegularPricing {
  input_yuan_per_million?: number | null
  output_yuan_per_million?: number | null
  unit_yuan?: number | null
}

export interface ModelPricingPromotion {
  schedule_id?: number | null
  badge_label?: string | null
  starts_at?: number | null
  ends_at: number
  regular?: ModelRegularPricing | null
}

export interface ModelPricing extends ModelRegularPricing {
  promotion?: ModelPricingPromotion | null
}

export interface PublicModel {
  id: string
  display_name: string
  kind: ModelKind
  input_modalities?: string[]
  capabilities?: { vision?: boolean }
  billing?: string
  summary?: string | null
  pricing?: ModelPricing | null
}

export interface ModelPriceCopy {
  free: string
  metered: string
  inputOutput: string
  perImage: string
  perSecond: string
  perAudio: string
  perTextBytes: string
  included: string
  promoDefaultBadge: string
  promoFreeBadge: string
  promoDeadlineShort: (time: string) => string
}

export interface ModelPromoBadge {
  label: string
  free: boolean
}

export interface ModelPriceDisplay {
  value: string
  regularValue: string
  unit: string
  deadline: string
  promo: boolean
  limitedFree: boolean
}

export function activeModelPricingPromotion(
  model: Pick<PublicModel, 'pricing'> | null | undefined,
  nowMs = Date.now(),
): ModelPricingPromotion | null {
  const promo = model?.pricing?.promotion
  if (!promo) return null
  if (!Number.isFinite(promo.ends_at) || promo.ends_at <= nowMs) return null
  return promo
}

export function isLimitedTimeFreeModel(
  model: Pick<PublicModel, 'billing' | 'pricing'> | null | undefined,
  nowMs = Date.now(),
): boolean {
  const promo = activeModelPricingPromotion(model, nowMs)
  if (!promo) return false
  return model?.billing === 'free'
}

export function formatPromoDeadline(endsAtMs: number, locale: string): string {
  const date = new Date(endsAtMs)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(locale, {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

export function formatModelAmount(value: number, isZh: boolean): string {
  return new Intl.NumberFormat(isZh ? 'zh-CN' : 'en-US', {
    minimumFractionDigits: value < 1 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(value)
}

function formatPricingFields(
  kind: ModelKind,
  fields: ModelRegularPricing | null | undefined,
  copy: ModelPriceCopy,
  isZh: boolean,
): { value: string, unit: string } | null {
  if (!fields) return null

  const unitPrice = fields.unit_yuan
  if (unitPrice != null && Number.isFinite(unitPrice) && unitPrice > 0) {
    const unit = kind === 'video_generation'
      ? copy.perSecond
      : kind === 'image_generation'
        ? copy.perImage
        : copy.perAudio
    return { value: `¥${formatModelAmount(unitPrice, isZh)}`, unit }
  }

  const inputPrice = fields.input_yuan_per_million
  const outputPrice = fields.output_yuan_per_million
  if (inputPrice != null || outputPrice != null) {
    if (kind === 'text_to_speech' && inputPrice != null && outputPrice == null) {
      return { value: `¥${formatModelAmount(inputPrice, isZh)}`, unit: copy.perTextBytes }
    }
    return {
      value: `¥${formatModelAmount(inputPrice || 0, isZh)} / ¥${formatModelAmount(outputPrice || 0, isZh)}`,
      unit: copy.inputOutput,
    }
  }

  return null
}

export function buildModelPromoBadge(
  model: PublicModel,
  copy: Pick<ModelPriceCopy, 'promoDefaultBadge' | 'promoFreeBadge'>,
  nowMs = Date.now(),
): ModelPromoBadge | null {
  const promo = activeModelPricingPromotion(model, nowMs)
  if (!promo) return null
  const limitedFree = isLimitedTimeFreeModel(model, nowMs)
  const label = promo.badge_label?.trim() || (limitedFree ? copy.promoFreeBadge : copy.promoDefaultBadge)
  return { label, free: limitedFree }
}

export function buildModelPriceDisplay(
  model: PublicModel,
  copy: ModelPriceCopy,
  isZh: boolean,
  nowMs = Date.now(),
): ModelPriceDisplay {
  const promo = activeModelPricingPromotion(model, nowMs)
  const limitedFree = isLimitedTimeFreeModel(model, nowMs)

  if (promo) {
    const current = limitedFree
      ? { value: copy.promoFreeBadge, unit: copy.included }
      : formatPricingFields(model.kind, model.pricing, copy, isZh)
    const regular = formatPricingFields(model.kind, promo.regular, copy, isZh)
    const value = current?.value || regular?.value || copy.metered
    const unit = current?.unit || regular?.unit || (model.kind === 'text_to_speech' ? copy.perAudio : '')
    const regularValue = regular && regular.value !== value ? regular.value : ''
    const deadlineText = formatPromoDeadline(promo.ends_at, isZh ? 'zh-CN' : 'en-US')
    return {
      value,
      regularValue,
      unit,
      deadline: deadlineText ? copy.promoDeadlineShort(deadlineText) : '',
      promo: true,
      limitedFree,
    }
  }

  if (model.billing === 'free') {
    return {
      value: copy.free,
      regularValue: '',
      unit: copy.included,
      deadline: '',
      promo: false,
      limitedFree: false,
    }
  }

  const normal = formatPricingFields(model.kind, model.pricing, copy, isZh)
  if (normal) {
    return {
      value: normal.value,
      regularValue: '',
      unit: normal.unit,
      deadline: '',
      promo: false,
      limitedFree: false,
    }
  }

  return {
    value: copy.metered,
    regularValue: '',
    unit: model.kind === 'text_to_speech' ? copy.perAudio : '',
    deadline: '',
    promo: false,
    limitedFree: false,
  }
}
