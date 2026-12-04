import { mkdir, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { launchAgentPlist } from '../../clients/launchd'
import {
  MODEL_ROUTER_LABEL,
  MODEL_ROUTER_LOG_FILE,
  MODEL_ROUTER_LOGS_DIR,
  MODEL_ROUTER_PLIST_REPO,
  MODEL_ROUTER_WRAPPER,
  REPO,
} from '../../settings/paths'

export async function render(): Promise<void> {
  const home = homedir()
  const xml = launchAgentPlist({
    label: MODEL_ROUTER_LABEL,
    program: MODEL_ROUTER_WRAPPER,
    logFile: MODEL_ROUTER_LOG_FILE,
    workingDirectory: REPO,
    path: `${home}/.proto/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin`,
  })
  await mkdir(MODEL_ROUTER_LOGS_DIR, { recursive: true })
  await writeFile(MODEL_ROUTER_PLIST_REPO, xml)
  console.log(
    `rendered     model-router/${MODEL_ROUTER_LABEL}.plist (review, not installed)`,
  )
}
