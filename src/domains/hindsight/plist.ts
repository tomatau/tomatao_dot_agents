import { mkdir, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { launchAgentPlist } from '../../clients/launchd'
import {
  HINDSIGHT_LABEL,
  HINDSIGHT_LOG_FILE,
  HINDSIGHT_LOGS_DIR,
  HINDSIGHT_PLIST_REPO,
  HINDSIGHT_WRAPPER,
  REPO,
} from '../../settings/paths'

export async function render(): Promise<void> {
  const home = homedir()
  const xml = launchAgentPlist({
    label: HINDSIGHT_LABEL,
    program: HINDSIGHT_WRAPPER,
    logFile: HINDSIGHT_LOG_FILE,
    workingDirectory: REPO,
    path: `${home}/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin`,
  })
  await mkdir(HINDSIGHT_LOGS_DIR, { recursive: true })
  await writeFile(HINDSIGHT_PLIST_REPO, xml)
  console.log(
    `rendered     hindsight/${HINDSIGHT_LABEL}.plist (review, not installed)`,
  )
}
