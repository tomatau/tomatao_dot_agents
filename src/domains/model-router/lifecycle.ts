import {
  installAgent,
  restartAgent,
  startAgent,
  stopAgent,
  uninstallAgent,
} from '../../clients/launchd'
import { loadModelRouterConfig } from '../../settings/model-router'
import {
  MODEL_ROUTER_LABEL,
  MODEL_ROUTER_PLIST_REPO,
} from '../../settings/paths'
import * as gateway from './gateway'
import * as plist from './plist'

export async function install(): Promise<void> {
  await gateway.render()
  await plist.render()
  await installAgent(MODEL_ROUTER_LABEL, MODEL_ROUTER_PLIST_REPO)
}

export const uninstall = () => uninstallAgent(MODEL_ROUTER_LABEL)
export const start = () => startAgent(MODEL_ROUTER_LABEL)
export const stop = () => stopAgent(MODEL_ROUTER_LABEL)

/** Renders the gateway's config afresh, so a changed declaration takes effect. */
export async function restart(): Promise<void> {
  await gateway.render()
  await restartAgent(MODEL_ROUTER_LABEL)
}

/** The gateway's own health check, and where it answers. */
export async function health(): Promise<string> {
  const url = `http://${loadModelRouterConfig().listen}/healthz`
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(2000) })
    return `${response.ok ? 'healthy' : `unhealthy (${response.status})`} @ ${url}`
  } catch {
    return `unreachable @ ${url}`
  }
}
