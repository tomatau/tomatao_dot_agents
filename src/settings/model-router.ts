import * as v from 'valibot'
import { parseWith } from '../lib/schema'
import { MODEL_ROUTER_YML, configWhere, readConfigYaml } from './yaml'

const amount = v.pipe(v.number(), v.minValue(0, 'must be 0 or more'))

const Model = v.strictObject({
  model: v.string(),
  /** Artificial Analysis Intelligence Index. */
  score: amount,
  /** The score is a guess from other benchmarks. */
  estimated: v.optional(v.boolean(), false),
  /** $ per million tokens; absent when free. */
  price: v.optional(v.strictObject({ in: amount, out: amount })),
})

/** A provider the gateway knows by name, or any OpenAI-compatible endpoint. */
const Provider = v.pipe(
  v.strictObject({
    vendor: v.optional(v.string()),
    baseUrl: v.optional(v.pipe(v.string(), v.url())),
    /** The environment variable holding this provider's key. */
    keyEnv: v.string(),
    models: v.optional(v.array(Model), []),
  }),
  v.check(
    p => (p.vendor === undefined) !== (p.baseUrl === undefined),
    'needs either `vendor` or `baseUrl`',
  ),
)

const Band = v.pipe(
  v.tuple([v.number(), v.number()]),
  v.check(
    ([lower, upper]) => lower < upper,
    'must be [lower, upper], lower below upper',
  ),
)

const Tiers = v.pipe(
  v.record(v.string(), amount),
  v.check(
    tiers =>
      Object.values(tiers).every(
        (limit, i, all) => i === 0 || limit > all[i - 1]!,
      ),
    'must rise in price, cheapest first',
  ),
)

const Route = v.strictObject({ band: v.string(), tiers: v.array(v.string()) })

const ModelRouter = v.pipe(
  v.strictObject({
    listen: v.string(),
    /** How many input tokens are read per output token written. */
    blend: v.strictObject({ input: amount, output: amount }),
    /** Each tier's highest blended price, cheapest first. */
    tiers: Tiers,
    /** Score ranges, lower bound inclusive. */
    bands: v.record(v.string(), Band),
    /** In declared order, which breaks ties within a tier. */
    providers: v.record(v.string(), Provider),
    routes: v.record(v.string(), Route),
    /** Routes naming their targets outright, outside the bands. */
    pinned: v.optional(v.record(v.string(), v.array(v.string())), {}),
  }),
  v.rawCheck(({ dataset, addIssue }) => {
    if (!dataset.typed) return
    const { tiers, bands, providers, routes, pinned } = dataset.value
    for (const [name, route] of Object.entries(routes)) {
      if (!(route.band in bands))
        addIssue({ message: `route ${name}: unknown band \`${route.band}\`` })
      for (const tier of route.tiers.filter(t => !(t in tiers)))
        addIssue({ message: `route ${name}: unknown tier \`${tier}\`` })
      if (name in pinned) addIssue({ message: `route ${name} is also pinned` })
    }
    for (const [name, targets] of Object.entries(pinned)) {
      for (const stray of targets.filter(t => !(t.split('/')[0]! in providers)))
        addIssue({
          message: `pinned ${name}: \`${stray}\` names no declared provider`,
        })
    }
  }),
)

export type Model = v.InferOutput<typeof Model>
export type Provider = v.InferOutput<typeof Provider>
export type ModelRouterConfig = v.InferOutput<typeof ModelRouter>

export function parseModelRouterConfig(
  where: string,
  value: unknown,
): ModelRouterConfig {
  return parseWith(where, ModelRouter, value)
}

export function loadModelRouterConfig(): ModelRouterConfig {
  return parseModelRouterConfig(
    configWhere(MODEL_ROUTER_YML),
    readConfigYaml(MODEL_ROUTER_YML) ?? {},
  )
}
