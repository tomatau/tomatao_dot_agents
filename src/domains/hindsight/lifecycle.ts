import {
  installAgent,
  restartAgent,
  startAgent,
  stopAgent,
  uninstallAgent,
} from '../../clients/launchd'
import { run } from '../../lib/shell'
import { hindsightApiUrl, loadHindsightConfig } from '../../settings/hindsight'
import { HINDSIGHT_LABEL, HINDSIGHT_PLIST_REPO } from '../../settings/paths'
import { render } from './plist'

export async function install(): Promise<void> {
  await render()
  await installAgent(HINDSIGHT_LABEL, HINDSIGHT_PLIST_REPO)
}

export const uninstall = () => uninstallAgent(HINDSIGHT_LABEL)
export const start = () => startAgent(HINDSIGHT_LABEL)
export const stop = () => stopAgent(HINDSIGHT_LABEL)
export const restart = () => restartAgent(HINDSIGHT_LABEL)

/** The service's own health check, and where it answers. */
export async function health(): Promise<string> {
  const apiUrl = hindsightApiUrl((await loadHindsightConfig()).url)
  const check = await run(['hindsight', 'health'])
  const output = check.stdout + check.stderr
  const state =
    output.match(/Status:\s*(\w+)/)?.[1] ??
    (check.code === 0 ? 'healthy' : 'unreachable')
  const db = output.match(/Database:\s*(\w+)/)?.[1]
  return `${state.toLowerCase()}${db ? ` (db ${db.toLowerCase()})` : ''} @ ${apiUrl}`
}
