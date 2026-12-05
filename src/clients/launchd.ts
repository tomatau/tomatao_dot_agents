import { unlink } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { ensureLinks } from '../lib/links'
import { run } from '../lib/shell'

/** How long launchd may take to remove a service after `bootout`. */
const BOOTOUT_TIMEOUT_MS = 10_000

async function loaded(uid: string, label: string): Promise<boolean> {
  return (await run(['launchctl', 'print', `gui/${uid}/${label}`])).code === 0
}

/** Stop a launch agent, returning once launchd has removed it. */
export async function bootout(label: string): Promise<void> {
  const uid = (await run(['id', '-u'])).stdout.trim()
  await run(['launchctl', 'bootout', `gui/${uid}/${label}`])
  // launchd removes the service after `bootout` returns, and a `bootstrap`
  // before then fails.
  const deadline = Date.now() + BOOTOUT_TIMEOUT_MS
  while (await loaded(uid, label)) {
    if (Date.now() > deadline) {
      console.error(
        `${label}: still loaded ${BOOTOUT_TIMEOUT_MS / 1000}s after bootout`,
      )
      process.exit(1)
    }
    await Bun.sleep(200)
  }
}

/** Start a launch agent from its plist. Already loaded is the desired state. */
export async function bootstrap(label: string, plist: string): Promise<void> {
  const uid = (await run(['id', '-u'])).stdout.trim()
  const { code, stderr } = await run([
    'launchctl',
    'bootstrap',
    `gui/${uid}`,
    plist,
  ])
  // launchd fails a bootstrap of a loaded service with the same error 5 it
  // gives for other failures, so ask whether the service is loaded.
  if (code !== 0 && !(await loaded(uid, label))) {
    console.error(stderr.trim())
    process.exit(code)
  }
}

export async function print(label: string): Promise<void> {
  const uid = (await run(['id', '-u'])).stdout.trim()
  const { code, stdout } = await run([
    'launchctl',
    'print',
    `gui/${uid}/${label}`,
  ])
  process.stdout.write(stdout)
  process.exit(code)
}

export interface LaunchAgent {
  label: string
  /** The one program launchd runs and keeps alive. */
  program: string
  logFile: string
  workingDirectory: string
  /** The PATH the program starts with. */
  path: string
}

/** Where launchd looks for a person's agents. */
export const installedPlist = (label: string): string =>
  join(homedir(), 'Library/LaunchAgents', `${label}.plist`)

/** A launch agent that starts at login and restarts whenever it exits. */
export function launchAgentPlist(agent: LaunchAgent): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>${agent.label}</string>
  <key>ProgramArguments</key><array><string>${agent.program}</string></array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>${agent.logFile}</string>
  <key>StandardErrorPath</key><string>${agent.logFile}</string>
  <key>WorkingDirectory</key><string>${agent.workingDirectory}</string>
  <key>EnvironmentVariables</key><dict>
    <key>HOME</key><string>${homedir()}</string>
    <key>PATH</key><string>${agent.path}</string>
  </dict>
</dict>
</plist>
`
}

/** Link the repo's plist into launchd's folder and start it. */
export async function installAgent(
  label: string,
  plist: string,
): Promise<void> {
  const dest = installedPlist(label)
  const [enforced] = await ensureLinks({ links: [{ dest, target: plist }] })
  console.log(
    `${enforced.result.padEnd(13)}${enforced.link.dest} -> ${enforced.link.target}`,
  )
  await bootstrap(label, dest)
  console.log(`bootstrapped ${label} (RunAtLoad + KeepAlive)`)
}

export async function uninstallAgent(label: string): Promise<void> {
  await bootout(label)
  try {
    await unlink(installedPlist(label))
    console.log(`unlinked     ${installedPlist(label)}`)
  } catch {}
  console.log(`booted out   ${label}`)
}

export async function startAgent(label: string): Promise<void> {
  await bootstrap(label, installedPlist(label))
  console.log(`started      ${label}`)
}

export async function stopAgent(label: string): Promise<void> {
  await bootout(label)
  console.log(`stopped      ${label}`)
}

export async function restartAgent(label: string): Promise<void> {
  await bootout(label)
  await bootstrap(label, installedPlist(label))
  console.log(`restarted    ${label}`)
}

export interface StatusOptions {
  label: string
  /** The plist rendered in this repo, shown for review. */
  plist: string
  /** The command that installs it, named when it is missing. */
  installCommand: string
  /** A one-line health report for a running service. */
  health: () => Promise<string>
}

export async function status({
  label,
  plist,
  installCommand,
  health,
}: StatusOptions): Promise<void> {
  const uid = (await run(['id', '-u'])).stdout.trim()
  const res = await run(['launchctl', 'print', `gui/${uid}/${label}`])
  const prettyPlist = plist.replace(homedir(), '~')
  if (res.code !== 0) {
    if (await Bun.file(installedPlist(label)).exists()) {
      console.log(`${label}: stopped`)
      console.log(`plist:  ${prettyPlist}`)
      return
    }
    console.log(`${label}: not installed (run \`${installCommand}\`)`)
    process.exit(1)
  }
  const out = res.stdout
  const state = out.match(/state = (\w+)/)?.[1] ?? 'unknown'
  const pid = out.match(/pid = (\d+)/)?.[1]
  const exitCode = out.match(/last exit code = ([^\n]+)/)?.[1]?.trim()
  const runs = out.match(/runs = (\d+)/)?.[1]

  const isRunning = state === 'running'
  console.log(
    `${label}: ${isRunning ? `running${pid ? ` (pid ${pid})` : ''}` : `stopped (${state})`}`,
  )
  console.log(`plist:  ${prettyPlist}`)
  if (isRunning) {
    console.log(`health: ${await health()}`)
  } else if (exitCode && exitCode !== '(never exited)') {
    console.log(`exit:   ${exitCode}${runs ? ` (runs ${runs})` : ''}`)
  }
}

/** Whether this machine has a launchd to install the service into. */
export const launchdSupported = process.platform === 'darwin'

export function launchdHome(): string {
  return homedir()
}
