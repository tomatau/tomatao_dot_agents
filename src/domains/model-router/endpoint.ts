import type { ModelRouterConfig } from '../../settings/model-router'

/**
 * What a harness lists to reach the router: its OpenAI-compatible address, and
 * the banded routes as models. Those answer chat; a pinned route names its
 * targets outright, such as a decision model, so a harness cannot assume it
 * chats.
 */
export function routerEndpoint({ listen, routes }: ModelRouterConfig) {
  return {
    name: 'model-router',
    baseUrl: `http://${listen}/v1`,
    models: Object.keys(routes),
  }
}
