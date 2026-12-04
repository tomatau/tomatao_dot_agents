import type { ModelRouterConfig } from '../../settings/model-router'

/**
 * Every declared model as a target, in the cheapest tier its price is within. A
 * price blends input and output by how much a task reads; a model with none is
 * free.
 */
function pricedModels({ blend, tiers, providers }: ModelRouterConfig) {
  const limits = Object.entries(tiers)
  return Object.entries(providers).flatMap(([provider, { models }]) =>
    models.map(({ model, score, price }) => {
      const target = `${provider}/${model}`
      const blended = price
        ? (price.in * blend.input + price.out * blend.output) /
          (blend.input + blend.output)
        : 0
      const tier = limits.find(([, limit]) => blended <= limit)
      if (!tier) {
        throw new Error(
          `${target}: blended price ${blended.toFixed(2)} is above every tier`,
        )
      }
      return { target, score, tier: tier[0] }
    }),
  )
}

/**
 * Every route's targets, in the order they are tried. A banded route takes the
 * models whose score falls in its band: its tiers in order; within a tier, by
 * score, highest first, ties keeping declared order. A pinned route keeps its
 * targets as declared.
 */
export function assembleRoutes(
  config: ModelRouterConfig,
): Map<string, string[]> {
  const models = pricedModels(config)
  const banded = Object.entries(config.routes).map(([name, route]) => {
    const [lower, upper] = config.bands[route.band]!
    const inBand = models.filter(m => m.score >= lower && m.score < upper)
    const targets = route.tiers.flatMap(tier =>
      inBand
        .filter(m => m.tier === tier)
        .sort((a, b) => b.score - a.score)
        .map(m => m.target),
    )
    if (!targets.length)
      throw new Error(`route ${name}: no model in its band and tiers`)
    return [name, targets] as const
  })
  return new Map([...banded, ...Object.entries(config.pinned)])
}
