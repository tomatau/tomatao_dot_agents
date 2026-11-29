import { loadMcpAdapters } from '../adapters/index'
import { loadSources, serversFor } from '../domains/mcp/sources'
import { managedNames, recordPinned } from '../domains/mcp/state'
import { ADAPTERS_YML, configWhere } from '../settings/yaml'
import { kinds } from './kinds'

const ADAPTERS_CONFIG = configWhere(ADAPTERS_YML)

const dryRun = process.argv.includes('--dry-run')

const sources = await loadSources(kinds)
const managed = await managedNames(sources)
const harnesses = await loadMcpAdapters()

if (harnesses.length === 0) {
  console.log(
    `mcp — no harnesses opted in (set \`mcp:\` in ${ADAPTERS_CONFIG})`,
  )
  process.exit(0)
}

console.log(
  `${dryRun ? 'verifying' : 'applying'} ${managed.size} managed server(s)\n`,
)
// Entry names vary in length, so the column fits the longest.
const nameWidth = Math.max(...harnesses.map(h => h.adapter.name.length)) + 1
let failures = 0
for (const { adapter, enable } of harnesses) {
  const desired = serversFor(sources, enable)
  const rows = dryRun
    ? await adapter.verify(desired, managed)
    : await adapter.apply(desired, managed)
  for (const r of rows) {
    if (r.state === 'missing' || r.state === 'wrong-url') failures++
    console.log(
      `${r.name.padEnd(nameWidth)}${r.state.padEnd(10)}${r.server.padEnd(24)}${r.detail}`,
    )
  }
}

// Only after every harness converged, so a failure leaves the old set tracked.
if (!dryRun) await recordPinned(sources)

if (dryRun && failures > 0) process.exit(1)
