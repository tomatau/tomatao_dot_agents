import { loadModelsAdapters } from '../adapters/index'
import { status } from '../clients/launchd'
import { routerEndpoint } from '../domains/model-router/endpoint'
import { render } from '../domains/model-router/gateway'
import {
  health,
  install,
  restart,
  start,
  stop,
  uninstall,
} from '../domains/model-router/lifecycle'
import { loadModelRouterConfig } from '../settings/model-router'
import {
  MODEL_ROUTER_LABEL,
  MODEL_ROUTER_LOG_FILE,
  MODEL_ROUTER_PLIST_REPO,
} from '../settings/paths'
import { ADAPTERS_YML, configWhere } from '../settings/yaml'

/** List the router as a provider in every harness that opted in. */
async function wire(dryRun: boolean): Promise<void> {
  const endpoint = routerEndpoint(loadModelRouterConfig())
  const adapters = await loadModelsAdapters()
  if (adapters.length === 0) {
    console.log(
      `wire — no harnesses opted in (set \`models:\` in ${configWhere(ADAPTERS_YML)})`,
    )
    return
  }
  const nameWidth = Math.max(...adapters.map(a => a.name.length)) + 1
  let failures = 0
  for (const adapter of adapters) {
    const r = dryRun
      ? await adapter.verify(endpoint)
      : await adapter.apply(endpoint)
    if (r.state === 'missing' || r.state === 'outdated') failures++
    console.log(`${r.name.padEnd(nameWidth)}${r.state.padEnd(10)}${r.detail}`)
  }
  if (dryRun && failures > 0) process.exit(1)
}

const cmd = process.argv[2] ?? 'help'
switch (cmd) {
  case 'render':
    await render()
    break
  case 'wire':
    await wire(process.argv.includes('--dry-run'))
    break
  case 'install':
    await install()
    break
  case 'uninstall':
    await uninstall()
    break
  case 'start':
    await start()
    break
  case 'stop':
    await stop()
    break
  case 'restart':
    await restart()
    break
  case 'status':
    await status({
      label: MODEL_ROUTER_LABEL,
      plist: MODEL_ROUTER_PLIST_REPO,
      installCommand: 'just model-router install',
      health,
    })
    break
  case 'logs':
    await Bun.$`tail -n 200 -F ${MODEL_ROUTER_LOG_FILE}`.nothrow()
    break
  default:
    console.log(
      'usage: model-router <render|wire [--dry-run]|install|uninstall|start|stop|restart|status|logs>',
    )
    process.exit(1)
}
