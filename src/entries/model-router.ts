import { render } from '../domains/model-router/gateway'

const cmd = process.argv[2] ?? 'help'
switch (cmd) {
  case 'render':
    await render()
    break
  default:
    console.log('usage: model-router <render>')
    process.exit(1)
}
