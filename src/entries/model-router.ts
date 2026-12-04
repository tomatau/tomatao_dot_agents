import { status } from '../clients/launchd'
import { render } from '../domains/model-router/gateway'
import {
  health,
  install,
  restart,
  start,
  stop,
  uninstall,
} from '../domains/model-router/lifecycle'
import {
  MODEL_ROUTER_LABEL,
  MODEL_ROUTER_LOG_FILE,
  MODEL_ROUTER_PLIST_REPO,
} from '../settings/paths'

const cmd = process.argv[2] ?? 'help'
switch (cmd) {
  case 'render':
    await render()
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
      'usage: model-router <render|install|uninstall|start|stop|restart|status|logs>',
    )
    process.exit(1)
}
