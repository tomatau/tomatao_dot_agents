import type { ModelsConfig } from '../../settings/adapters'
import type { AdapterLabel, ModelsAdapter } from '../types'
import { jsonModelsAdapter } from '../json-models'

// Pi reads custom providers from `~/.pi/agent/models.json` under `providers`.
// It lists a provider's models only once it can resolve a key, so a local
// endpoint that takes none still needs a placeholder. Pi sends OpenAI's `store`
// field to an endpoint it does not recognise, and Gemini rejects it, so the
// router's Gemini models would always fall through.
export function models(
  { file }: ModelsConfig,
  { label }: AdapterLabel,
): ModelsAdapter {
  return jsonModelsAdapter({
    name: label,
    file,
    key: endpoint => ['providers', endpoint.name],
    entry: endpoint => ({
      baseUrl: endpoint.baseUrl,
      api: 'openai-completions',
      apiKey: 'local',
      compat: { supportsStore: false },
      models: endpoint.models.map(id => ({ id })),
    }),
  })
}
